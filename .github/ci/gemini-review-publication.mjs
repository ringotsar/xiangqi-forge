// @ts-check
/**
 * @typedef {{ start: number, end: number }} OffsetRange
 * @typedef {OffsetRange & { kind: string }} MarkdownRange
 * @typedef {{
 *   existsSync(path: string): boolean,
 *   readFileSync(path: string, encoding: 'utf8'): string
 * }} PublicationFs
 * @typedef {{
 *   info(message: string): void,
 *   notice(message: string): void,
 *   setFailed(message: string): void
 * }} PublicationCore
 * @typedef {{ owner: string, repo: string, issue_number: number, body: string }} CommentInput
 * @typedef {{
 *   rest: { issues: { createComment(comment: CommentInput): Promise<unknown> } }
 * }} PublicationGithub
 * @typedef {{ repo: { owner: string, repo: string }, issue: { number: number } }} PublicationContext
 */

/**
 * Publishes or recovers a review with explicit dependencies so the deployed logic is directly testable.
 * @param {{
 *   fs: PublicationFs,
 *   env: Record<string, string | undefined>,
 *   core: PublicationCore,
 *   github: PublicationGithub,
 *   context: PublicationContext
 * }} dependencies
 */
export async function runPublication({ fs, env, core, github, context }) {
  const reviewPath = '.gemini-review/review.md';
  const savedBody = fs.existsSync(reviewPath) ? fs.readFileSync(reviewPath, 'utf8').trimEnd() : '';
  const summaryBody = env.REVIEW_BODY?.trimEnd() || '';
  const outcome = env.GEMINI_OUTCOME || '';
  const diagnosticsOutcome = env.GEMINI_DIAGNOSTICS_OUTCOME || '';
  const writeFileSucceededRaw = env.WRITE_FILE_SUCCEEDED_COUNT || '';
  const writeFileTelemetryRaw = env.WRITE_FILE_TELEMETRY_COMPLETE || '';
  const writeFileSucceededCount = Number(writeFileSucceededRaw);
  const validWriteFileSucceededCount =
    /^(?:0|[1-9]\d*)$/.test(writeFileSucceededRaw) && Number.isSafeInteger(writeFileSucceededCount);
  const validWriteFileTelemetry =
    writeFileTelemetryRaw === 'true' || writeFileTelemetryRaw === 'false';
  const diagnosticsOutputsComplete =
    diagnosticsOutcome === 'success' && validWriteFileSucceededCount && validWriteFileTelemetry;
  const writeFileTelemetryComplete = writeFileTelemetryRaw === 'true';
  const interrupted = outcome === 'failure' || outcome === 'cancelled';
  // Valid 0/false outputs describe incomplete telemetry and still allow
  // recovery; failed, missing or malformed outputs must fail closed.
  if (!diagnosticsOutputsComplete) {
    core.setFailed(
      'Gemini diagnostics did not complete successfully; review publication was blocked.',
    );
    return;
  }
  /** @param {string} value */
  const sanitizeMarkdown = (value) => {
    /** @type {string[]} */
    const textParts = [];
    /** @type {string[]} */
    const contentParts = [];
    /** @param {string} text @param {string} [content] */
    const append = (text, content = text) => {
      textParts.push(text);
      if (content) contentParts.push(content);
    };
    let fenceMarker = '';
    let fenceLength = 0;
    /**
     * @param {number} start
     * @param {boolean} closing
     * @param {string} [currentMarker]
     * @param {number} [currentLength]
     */
    const fenceAt = (start, closing, currentMarker = fenceMarker, currentLength = fenceLength) => {
      if (start > 0 && value[start - 1] !== '\n') return null;
      let cursor = start;
      let spaces = 0;
      while (value[cursor] === ' ' && spaces < 3) {
        cursor += 1;
        spaces += 1;
      }
      const marker = value[cursor];
      if (marker !== '`' && marker !== '~') return null;
      let end = cursor;
      while (value[end] === marker) end += 1;
      const length = end - cursor;
      if (length < 3) return null;
      if (closing) {
        if (marker !== currentMarker || length < currentLength) return null;
        while (value[end] === ' ' || value[end] === '\t') end += 1;
        if (end < value.length && value[end] !== '\n' && value[end] !== '\r') {
          return null;
        }
      } else if (marker === '`') {
        // CommonMark forbids backticks in a backtick fence info string.
        let info = end;
        while (info < value.length && value[info] !== '\n' && value[info] !== '\r') {
          if (value[info] === '`') return null;
          info += 1;
        }
      }
      return { end, marker, length };
    };

    /** @param {number} start */
    const abruptHtmlCommentAt = (start) => {
      if (!value.startsWith('<!--', start)) return null;
      if (value[start + 4] === '>') return { start, end: start + 5 };
      if (value.startsWith('->', start + 4)) {
        return { start, end: start + 6 };
      }
      return null;
    };
    /** @param {number} start @param {boolean} [blockOnly] */
    const htmlCommentAt = (start, blockOnly = false) => {
      if (!value.startsWith('<!--', start)) return null;
      if (blockOnly) {
        // Only up to three spaces may precede a block comment. Check
        // that bounded prefix directly: lastIndexOf + slice would
        // rescan a long line for every repeated comment opener.
        let prefixStart = start;
        while (prefixStart > 0 && start - prefixStart < 3 && value[prefixStart - 1] === ' ') {
          prefixStart -= 1;
        }
        if (prefixStart > 0 && value[prefixStart - 1] !== '\n') return null;
      }
      const abrupt = abruptHtmlCommentAt(start);
      if (abrupt) return abrupt;
      const close = value.indexOf('-->', start + 4);
      return { start, end: close < 0 ? value.length : close + 3 };
    };
    /** @param {number} start */
    const isEscaped = (start) => {
      let cursor = start - 1;
      let backslashes = 0;
      while (value[cursor] === '\\') {
        backslashes += 1;
        cursor -= 1;
      }
      return backslashes % 2 === 1;
    };

    // Block fences and HTML comments take precedence over inline code
    // spans. Index their ranges so an inline pair cannot cross a block
    // that opens later. A closed inline file:line reference also feeds
    // the substantive-content stream; original Markdown stays in text.
    /** @type {MarkdownRange[]} */
    const blockRanges = [];
    let scanMode = 'text';
    let scanMarker = '';
    let scanLength = 0;
    let scanStart = -1;
    for (let start = 0; start < value.length;) {
      if (scanMode === 'fence') {
        const closing = fenceAt(start, true, scanMarker, scanLength);
        if (!closing) {
          start += 1;
          continue;
        }
        blockRanges.push({ start: scanStart, end: closing.end, kind: 'fence' });
        start = closing.end;
        scanMode = 'text';
        continue;
      }
      const comment = htmlCommentAt(start, true);
      if (comment) {
        blockRanges.push({ start: comment.start, end: comment.end, kind: 'comment' });
        start = comment.end;
        continue;
      }
      const opening = fenceAt(start, false);
      if (!opening) {
        start += 1;
        continue;
      }
      scanMode = 'fence';
      scanMarker = opening.marker;
      scanLength = opening.length;
      scanStart = start;
      start = opening.end;
    }
    if (scanMode === 'fence') {
      blockRanges.push({ start: scanStart, end: value.length, kind: 'fence' });
    }

    // Indented code is literal too, but unlike a fence it cannot
    // interrupt an open paragraph. Index only lines which can start
    // a block; this keeps a four-space continuation in a paragraph
    // on the normal inline-comment path.
    const sourceLines = [];
    for (let start = 0; start < value.length;) {
      let end = value.indexOf('\n', start);
      if (end < 0) end = value.length;
      else end += 1;
      let contentEnd = end;
      if (contentEnd > start && value[contentEnd - 1] === '\n') contentEnd -= 1;
      if (contentEnd > start && value[contentEnd - 1] === '\r') contentEnd -= 1;
      let cursor = start;
      let indentation = 0;
      while (cursor < contentEnd) {
        if (value[cursor] === ' ') indentation += 1;
        else if (value[cursor] === '\t') indentation += 4 - (indentation % 4);
        else break;
        cursor += 1;
      }
      sourceLines.push({
        start,
        end,
        contentEnd,
        indentation,
        blank: cursor === contentEnd,
      });
      start = end;
    }
    /** @type {MarkdownRange[]} */
    const indentedRanges = [];
    let indentedStart = -1;
    let canStartIndented = true;
    let existingRangeIndex = 0;
    /** @param {number} end */
    const closeIndented = (end) => {
      if (indentedStart < 0) return;
      indentedRanges.push({ start: indentedStart, end, kind: 'indented' });
      indentedStart = -1;
    };
    for (const line of sourceLines) {
      while (
        existingRangeIndex < blockRanges.length &&
        blockRanges[existingRangeIndex].end <= line.start
      ) {
        existingRangeIndex += 1;
      }
      const existing = blockRanges[existingRangeIndex];
      if (existing && existing.start < line.end && existing.end > line.start) {
        closeIndented(line.start);
        canStartIndented = true;
        continue;
      }
      if (indentedStart >= 0) {
        if (line.blank || line.indentation >= 4) continue;
        closeIndented(line.start);
        canStartIndented = false;
      }
      if (line.blank) {
        canStartIndented = true;
        continue;
      }
      if (line.indentation >= 4 && canStartIndented) {
        indentedStart = line.start;
        continue;
      }
      const lineText = value.slice(line.start, line.contentEnd);
      canStartIndented = /^ {0,3}(?:#{1,6}(?:[ \t]|$)|>)/.test(lineText);
    }
    closeIndented(value.length);
    const inlineBlockRanges = [...blockRanges, ...indentedRanges].sort(
      (left, right) => left.start - right.start,
    );
    /**
     * @template {OffsetRange} T
     * @param {T[]} ranges
     * @param {number} start
     * @returns {T | null}
     */
    const rangeAt = (ranges, start) => {
      let low = 0;
      let high = ranges.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (ranges[middle].start <= start) low = middle + 1;
        else high = middle;
      }
      const range = ranges[low - 1];
      return range && range.start <= start && start < range.end ? range : null;
    };
    /** @param {number} start */
    const indentedRangeAt = (start) => rangeAt(indentedRanges, start);
    /** @param {number} start */
    const blockRangeAt = (start) => rangeAt(inlineBlockRanges, start);
    /** @param {number} start @param {number} end */
    const blockRangeInside = (start, end) => {
      let low = 0;
      let high = inlineBlockRanges.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (inlineBlockRanges[middle].start <= start) low = middle + 1;
        else high = middle;
      }
      const range = inlineBlockRanges[low];
      return range && range.start < end ? range : null;
    };

    // CommonMark inline code spans cannot cross a blank line. Index
    // blank-line starts once so pairing remains linear overall.
    /** @type {number[]} */
    const paragraphBreaks = [];
    let lineStart = 0;
    for (let index = 0; index <= value.length; index += 1) {
      if (index < value.length && value[index] !== '\n') continue;
      let cursor = lineStart;
      while (
        cursor < index &&
        (value[cursor] === ' ' || value[cursor] === '\t' || value[cursor] === '\r')
      ) {
        cursor += 1;
      }
      if (cursor === index && lineStart > 0) paragraphBreaks.push(lineStart);
      lineStart = index + 1;
    }

    /** @type {Map<number, OffsetRange[]>} */
    const runsByLength = new Map();
    for (let start = 0; start < value.length;) {
      if (value[start] !== '`') {
        start += 1;
        continue;
      }
      let end = start;
      while (value[end] === '`') end += 1;
      const length = end - start;
      const runs = runsByLength.get(length) || [];
      runs.push({ start, end });
      runsByLength.set(length, runs);
      start = end;
    }
    /** @param {number} start @param {number} length */
    const inlineClosing = (start, length) => {
      const runs = runsByLength.get(length);
      if (!runs) return null;
      let low = 0;
      let high = runs.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (runs[middle].start < start) low = middle + 1;
        else high = middle;
      }
      const closing = runs[low] || null;
      if (!closing) return null;
      low = 0;
      high = inlineBlockRanges.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (inlineBlockRanges[middle].start < start) low = middle + 1;
        else high = middle;
      }
      const range = inlineBlockRanges[low];
      if (range && range.start <= closing.start) return null;
      low = 0;
      high = paragraphBreaks.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (paragraphBreaks[middle] < start) low = middle + 1;
        else high = middle;
      }
      return low < paragraphBreaks.length && paragraphBreaks[low] <= closing.start ? null : closing;
    };

    /** @type {number[] | null} */
    let outsideCommentClosePositions = null;
    /** @param {number} start */
    const hasCommentCloseOutsideCode = (start) => {
      if (outsideCommentClosePositions === null) {
        /** @type {OffsetRange[]} */
        const inlineCodeRanges = [];
        /** @type {OffsetRange[]} */
        const abruptCommentRanges = [];
        for (let cursor = 0; cursor < value.length;) {
          const block = blockRangeAt(cursor);
          if (block) {
            cursor = block.end;
            continue;
          }
          const abruptComment = abruptHtmlCommentAt(cursor);
          if (abruptComment && !isEscaped(cursor)) {
            abruptCommentRanges.push(abruptComment);
            cursor = abruptComment.end;
            continue;
          }
          if (value[cursor] !== '`') {
            cursor += 1;
            continue;
          }
          let end = cursor;
          while (value[end] === '`') end += 1;
          if (!isEscaped(cursor)) {
            const closing = inlineClosing(end, end - cursor);
            if (closing) {
              inlineCodeRanges.push({ start: cursor, end: closing.end });
              cursor = closing.end;
              continue;
            }
          }
          cursor = end;
        }
        const positions = [];
        for (let cursor = 0; cursor < value.length;) {
          const close = value.indexOf('-->', cursor);
          if (close < 0) break;
          if (
            !rangeAt(inlineBlockRanges, close) &&
            !rangeAt(inlineCodeRanges, close) &&
            !rangeAt(abruptCommentRanges, close)
          ) {
            positions.push(close);
          }
          cursor = close + 3;
        }
        outsideCommentClosePositions = positions;
      }
      let low = 0;
      let high = outsideCommentClosePositions.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (outsideCommentClosePositions[middle] < start) low = middle + 1;
        else high = middle;
      }
      return low < outsideCommentClosePositions.length;
    };

    let mode = 'text';
    let inlineStart = -1;
    let inlineClose = null;
    let discardingComment = false;
    let index = 0;
    while (index < value.length) {
      if (discardingComment && mode === 'text') {
        const block = blockRangeAt(index);
        if (block) {
          if (block.kind === 'comment') {
            index = block.end;
          } else {
            // Keep literal code visible, but never let it establish
            // substantive content or terminate the outer comment.
            append(value.slice(index, block.end), '');
            index = block.end;
          }
          continue;
        }
        const abruptComment = abruptHtmlCommentAt(index);
        if (abruptComment && !isEscaped(index)) {
          index = abruptComment.end;
          continue;
        }
        if (value.startsWith('-->', index)) {
          discardingComment = false;
          index += 3;
          continue;
        }
        if (value[index] === '`') {
          let end = index;
          while (value[end] === '`') end += 1;
          if (!isEscaped(index)) {
            const closing = inlineClosing(end, end - index);
            if (closing) {
              index = closing.end;
              continue;
            }
          }
          index = end;
          continue;
        }
        if (
          value[index] === ' ' ||
          value[index] === '\t' ||
          value[index] === '\r' ||
          value[index] === '\n'
        ) {
          append(value[index], '');
        }
        index += 1;
        continue;
      }
      if (mode === 'text' && (index === 0 || value[index - 1] === '\n')) {
        const indented = indentedRangeAt(index);
        if (indented) {
          append(value.slice(index, indented.end), '');
          index = indented.end;
          continue;
        }
      }
      if (mode === 'inline') {
        if (inlineClose && index === inlineClose.start) {
          append(value.slice(index, inlineClose.end), '');
          const inline = value.slice(inlineStart, inlineClose.end);
          if (hasFileLineReference(inline)) contentParts.push(inline);
          index = inlineClose.end;
          inlineClose = null;
          inlineStart = -1;
          mode = 'text';
        } else {
          append(value[index], '');
          index += 1;
        }
        continue;
      }
      if (mode === 'fence') {
        const closing = fenceAt(index, true);
        if (closing) {
          append(value.slice(index, closing.end), '');
          index = closing.end;
          mode = 'text';
        } else {
          append(value[index], '');
          index += 1;
        }
        continue;
      }

      const opening = fenceAt(index, false);
      if (opening) {
        append(value.slice(index, opening.end), '');
        index = opening.end;
        mode = 'fence';
        fenceMarker = opening.marker;
        fenceLength = opening.length;
        continue;
      }
      if (value[index] === '`') {
        let end = index;
        while (value[end] === '`') end += 1;
        if (isEscaped(index)) {
          // Backslash escapes an opener in text, but not a closer in
          // an already-open span; runsByLength therefore stays intact.
          append(value.slice(index, end));
          index = end;
          continue;
        }
        const closing = inlineClosing(end, end - index);
        if (!closing) {
          // With the complete body indexed, a genuinely unmatched
          // run is ordinary text and cannot hide a later fence.
          append(value.slice(index, end));
          index = end;
          continue;
        }
        append(value.slice(index, end), '');
        inlineClose = closing;
        inlineStart = index;
        index = end;
        mode = 'inline';
        continue;
      }
      if (value.startsWith('<!--', index) && !isEscaped(index)) {
        const comment = htmlCommentAt(index);
        if (comment) {
          const blockComment = htmlCommentAt(index, true);
          const nestedBlock = blockComment ? null : blockRangeInside(index, comment.end);
          if (nestedBlock) {
            // A block at a line start interrupts an inline-comment
            // paragraph. Do not publish the ambiguous comment prefix;
            // jump straight to the block instead of rescanning openers.
            discardingComment = hasCommentCloseOutsideCode(nestedBlock.end);
            index = nestedBlock.start;
            continue;
          }
          // An unclosed comment outside code is discarded through EOF.
          index = comment.end;
          continue;
        }
      }
      append(value[index]);
      index += 1;
    }
    return { text: textParts.join(''), content: contentParts.join('') };
  };
  /** @param {string} segment */
  const isProgressSegment = (segment) => {
    const normalized = segment
      .toLowerCase()
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
    return /^(?:revue de code gemini(?: — résultats partiels)?|revue(?: de code(?: pr)?| de la pr| de la pull request)? en cours|revue partielle|initialisation(?: de la revue(?: de code)?| de la pr| de la pull request)? en cours|revue de code(?: pr)?|code review|analyse(?: en cours| des modifications(?: en cours)?| du diff| du code| de la pr| de la pull request)?|initialisation(?: de la revue(?: de code)?| de la pr| de la pull request)?|analysis(?: in progress| of (?:the )?(?:diff|code|changes|pr|pull request))?(?: in progress)?|analy[sz](?:ing|e)(?: the)?(?: changes| diff| code| pr| pull request)(?: in progress)?|initiali[sz]ation(?: of (?:the )?(?:review|code review|pr|pull request))?|review(?: in progress)?|reviewing(?: the)?(?: diff| code| changes| pr| pull request)|pending|placeholder|todo|brouillon|draft)$/u.test(
      normalized,
    );
  };
  /** @param {string} value */
  const withoutUrls = (value) => {
    /** @param {string} character */
    const isLetter = (character) =>
      (character >= 'A' && character <= 'Z') || (character >= 'a' && character <= 'z');
    /** @param {string} character */
    const isSchemeCharacter = (character) =>
      isLetter(character) ||
      (character >= '0' && character <= '9') ||
      character === '+' ||
      character === '-' ||
      character === '.';
    /** @type {string[]} */
    const parts = [];
    let copied = 0;
    let cursor = 0;
    while (cursor < value.length) {
      if (!isLetter(value[cursor]) || (cursor > 0 && isSchemeCharacter(value[cursor - 1]))) {
        cursor += 1;
        continue;
      }
      let schemeEnd = cursor + 1;
      while (schemeEnd < value.length && isSchemeCharacter(value[schemeEnd])) {
        schemeEnd += 1;
      }
      if (!value.startsWith('://', schemeEnd)) {
        cursor = schemeEnd;
        continue;
      }
      let urlEnd = schemeEnd + 3;
      while (urlEnd < value.length && !/\s/u.test(value[urlEnd])) {
        urlEnd += 1;
      }
      parts.push(value.slice(copied, cursor), ' ');
      copied = urlEnd;
      cursor = urlEnd;
    }
    parts.push(value.slice(copied));
    return parts.join('');
  };
  /** @param {string} line */
  const hasFileLineReference = (line) => {
    const normalizedLine = withoutUrls(line).replace(/#L(?=\d)/g, ':');
    let candidateStart = -1;
    let candidateHasLetter = false;
    let lastDot = -1;
    let extensionState = 0;
    let extensionHasLetter = false;
    for (let index = 0; index < normalizedLine.length;) {
      const codePoint = normalizedLine.codePointAt(index);
      if (codePoint === undefined) break;
      const character = String.fromCodePoint(codePoint);
      if (/[\p{L}\p{N}_./-]/u.test(character)) {
        if (candidateStart < 0) {
          candidateStart = index;
          candidateHasLetter = false;
          extensionHasLetter = false;
        }
        if (/[\p{L}]/u.test(character)) candidateHasLetter = true;
        if (character === '/') {
          lastDot = -1;
          extensionState = 0;
          extensionHasLetter = false;
        } else if (character === '.') {
          lastDot = index;
          extensionState = 0;
          extensionHasLetter = false;
        } else if (lastDot >= candidateStart && extensionState >= 0) {
          if (/[\p{L}]/u.test(character)) {
            extensionHasLetter = true;
            if (extensionState === 0) extensionState = 1;
          } else if (/[\p{N}]/u.test(character)) {
            if (extensionState === 0) extensionState = 1;
          } else {
            extensionState = -1;
          }
        }
        index += character.length;
        continue;
      }
      const hasExtension = lastDot >= candidateStart && extensionState === 1 && extensionHasLetter;
      const hasExtensionlessName = lastDot < candidateStart && candidateHasLetter;
      if (character === ':' && candidateStart >= 0 && (hasExtension || hasExtensionlessName)) {
        let cursor = index + 1;
        let digits = 0;
        while (
          cursor < normalizedLine.length &&
          normalizedLine[cursor] >= '0' &&
          normalizedLine[cursor] <= '9'
        ) {
          digits += 1;
          cursor += 1;
        }
        if (digits > 0) return true;
      }
      candidateStart = -1;
      candidateHasLetter = false;
      lastDot = -1;
      extensionState = 0;
      extensionHasLetter = false;
      index += character.length;
    }
    return false;
  };
  /** @param {string} value */
  const hasAlphabeticWord = (value) =>
    value.split(/[^\p{L}\p{N}]+/u).some((word) => /^\p{L}+$/u.test(word));
  /** @param {string} content */
  const hasSubstantiveContent = (content) => {
    // URLs are not findings by themselves. Mask them only for this
    // decision; the original sanitized Markdown remains publishable.
    const contentWithoutUrls = withoutUrls(content);
    // Check complete lines before sentence punctuation splits file
    // extensions and numbered-list markers into misleading fragments.
    const hasFindingLine = contentWithoutUrls.split('\n').some((line) => {
      const trimmed = line.trim();
      const marker = trimmed.match(/^(?:#{1,6}[ \t]+|[-+*][ \t]+|\d+[.)][ \t]+)(.*)$/);
      if (marker) {
        const finding = marker[1].replace(/^\d+[.)][ \t]+/, '');
        return (
          !isProgressSegment(finding) &&
          (hasFileLineReference(finding) || hasAlphabeticWord(finding))
        );
      }
      return hasFileLineReference(trimmed) && !isProgressSegment(trimmed);
    });
    if (hasFindingLine) return true;
    return contentWithoutUrls.split(/[\n.!?…]+/).some((segment) => {
      if (isProgressSegment(segment)) return false;
      const words = segment.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      const wordList = words.split(' ').filter(Boolean);
      const letterWords = wordList.filter((word) => /[\p{L}]/u.test(word)).length;
      return letterWords >= 1 && wordList.length >= 2 && /\s/u.test(segment.trim());
    });
  };
  const sanitizedFile = sanitizeMarkdown(savedBody);
  const sanitizedSummary = sanitizeMarkdown(summaryBody);
  const fileHasSubstantiveContent = hasSubstantiveContent(sanitizedFile.content);
  const summaryHasSubstantiveContent = hasSubstantiveContent(sanitizedSummary.content);
  let body = '';
  let selectedSource = 'none';
  if (fileHasSubstantiveContent) {
    body = sanitizedFile.text.trimEnd();
    selectedSource = 'file';
  } else if (summaryHasSubstantiveContent) {
    body = sanitizedSummary.text.trimEnd();
    selectedSource = 'summary';
  }
  core.notice(
    `Gemini review diagnostics: ${JSON.stringify({
      outcome,
      diagnosticsOutcome,
      fileCharacters: savedBody.length,
      summaryCharacters: summaryBody.length,
      fileHasSubstantiveContent,
      summaryHasSubstantiveContent,
      selectedSource,
      writeFileSucceededCount,
      writeFileTelemetryComplete,
    })}`,
  );
  if (!body) {
    if (interrupted) {
      core.setFailed('Gemini was interrupted before writing any review findings.');
    } else {
      core.info('Empty review, skipping comment.');
    }
    return;
  }
  // Batched telemetry can omit the final write after an interruption. Only a
  // substantive durable draft may bypass that proof then; summary fallback and
  // non-interrupted outcomes remain fail-closed.
  const completeZeroWriteProof =
    writeFileTelemetryComplete &&
    (!Number.isInteger(writeFileSucceededCount) || writeFileSucceededCount < 1);
  const recoversInterruptedDraft = interrupted && selectedSource === 'file';
  if (completeZeroWriteProof && !recoversInterruptedDraft) {
    core.setFailed('Gemini produced review content without a successful confined draft write.');
    return;
  }
  const header = interrupted
    ? '## Revue de code Gemini — résultats partiels\n\n> **Revue partielle :** Gemini a été interrompu avant de terminer (délai d’attente ou erreur). Les découvertes récupérées sont publiées telles quelles et peuvent être incomplètes.\n\n'
    : '## Revue de code Gemini\n\n';
  const suffix = '\n\n[... résumé tronqué car dépassant la limite GitHub]';
  const maxBodyLength = 65000 - header.length - suffix.length;
  /** @param {string} value */
  const escapeTruncatedMarkdown = (value) =>
    value
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/~/g, '\\~')
      .replace(/\$/g, '\\$')
      .replace(/<!--/g, '&lt;!--')
      .replace(/<([!?])/g, '&lt;$1')
      .replace(/<([A-Za-z][A-Za-z0-9-]*)(?=[\s/>]|$)/g, '&lt;$1');
  let trimmed = body;
  if (body.length > 65000 - header.length) {
    // Do not try to repair arbitrary CommonMark at an arbitrary cut.
    // A literal-text prefix keeps the suffix outside code, comments and math.
    let low = 0;
    let high = Math.min(body.length, maxBodyLength);
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      let end = mid;
      const last = body.charCodeAt(end - 1);
      const next = body.charCodeAt(end);
      if (last >= 0xd800 && last <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
        end -= 1;
      }
      const candidate = escapeTruncatedMarkdown(body.slice(0, end));
      if (candidate.length <= maxBodyLength) low = mid;
      else high = mid - 1;
    }
    let end = low;
    const last = body.charCodeAt(end - 1);
    const next = body.charCodeAt(end);
    if (last >= 0xd800 && last <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
      end -= 1;
    }
    trimmed = `${escapeTruncatedMarkdown(body.slice(0, end))}${suffix}`;
  }
  await github.rest.issues.createComment({
    owner: context.repo.owner,
    repo: context.repo.repo,
    issue_number: context.issue.number,
    body: `${header}${trimmed}`,
  });
}
