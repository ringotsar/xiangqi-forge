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
 * @typedef {{ repo: { owner: string, repo: string }, issue?: { number?: number } }} PublicationContext
 * @typedef {{ start: number, end: number, contentEnd: number, indentation: number, blank: boolean }} SourceLine
 * @typedef {(start: number, length: number) => OffsetRange | null} InlineClosingFinder
 * @typedef {{ lastDot: number, extensionState: number, extensionHasLetter: boolean }} ExtensionState
 */

const REVIEW_PATH = '.gemini-review/review.md';
const MAX_COMMENT_LENGTH = 65000;
const PARTIAL_HEADER =
  '## Revue de code Gemini — résultats partiels\n\n> **Revue partielle :** Gemini a été interrompu avant de terminer (délai d’attente ou erreur). Les découvertes récupérées sont publiées telles quelles et peuvent être incomplètes.\n\n';
const FULL_HEADER = '## Revue de code Gemini\n\n';
const TRUNCATION_SUFFIX = '\n\n[... résumé tronqué car dépassant la limite GitHub]';

const PROGRESS_PATTERNS = [
  /^revue de code gemini(?: — résultats partiels)?$/u,
  /^revue(?: de code(?: pr)?| de la pr| de la pull request)? en cours$/u,
  /^revue partielle$/u,
  /^revue de code(?: pr)?$/u,
  /^initialisation(?: de la revue(?: de code)?| de la pr| de la pull request)?(?: en cours)?$/u,
  /^analyse(?: en cours| des modifications(?: en cours)?| du diff| du code| de la pr| de la pull request)?$/u,
  /^analysis(?: in progress)?$/u,
  /^analysis of (?:the )?(?:diff|code|changes|pr|pull request)(?: in progress)?$/u,
  /^analy[sz](?:ing|e)(?: the)?(?: changes| diff| code| pr| pull request)(?: in progress)?$/u,
  /^initiali[sz]ation(?: of (?:the )?(?:review|code review|pr|pull request))?$/u,
  /^review(?: in progress)?$/u,
  /^reviewing(?: the)?(?: diff| code| changes| pr| pull request)$/u,
  /^(?:code review|pending|placeholder|todo|brouillon|draft)$/u,
];

/**
 * Finds the first index whose value is strictly greater than `target` (or `>= target` when `inclusive` is true).
 * @param {number[]} values
 * @param {number} target
 * @param {boolean} [inclusive]
 */
function binarySearchIndex(values, target, inclusive = false) {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const goRight = inclusive ? values[middle] < target : values[middle] <= target;
    if (goRight) low = middle + 1;
    else high = middle;
  }
  return low;
}

/**
 * @template {OffsetRange} T
 * @param {T[]} ranges
 * @param {number} target
 * @param {boolean} [inclusive]
 */
function binarySearchRangeIndex(ranges, target, inclusive = false) {
  let low = 0;
  let high = ranges.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const goRight = inclusive ? ranges[middle].start < target : ranges[middle].start <= target;
    if (goRight) low = middle + 1;
    else high = middle;
  }
  return low;
}

/**
 * @template {OffsetRange} T
 * @param {T[]} ranges
 * @param {number} start
 * @returns {T | null}
 */
function rangeAt(ranges, start) {
  const index = binarySearchRangeIndex(ranges, start, false);
  const range = ranges[index - 1];
  return range && range.start <= start && start < range.end ? range : null;
}

/**
 * @param {string} value
 * @param {number} start
 */
function countBacktickRunEnd(value, start) {
  let end = start;
  while (value[end] === '`') end += 1;
  return end;
}

/**
 * @param {string} value
 * @param {number} start
 */
function isEscapedAt(value, start) {
  let cursor = start - 1;
  let backslashes = 0;
  while (value[cursor] === '\\') {
    backslashes += 1;
    cursor -= 1;
  }
  return backslashes % 2 === 1;
}

/**
 * @param {string} value
 * @param {number} start
 */
function abruptHtmlCommentAt(value, start) {
  if (!value.startsWith('<!--', start)) return null;
  if (value[start + 4] === '>') return { start, end: start + 5 };
  if (value.startsWith('->', start + 4)) return { start, end: start + 6 };
  return null;
}

/**
 * @param {string} value
 * @param {number} start
 * @param {boolean} [blockOnly]
 */
function htmlCommentAt(value, start, blockOnly = false) {
  if (!value.startsWith('<!--', start)) return null;
  if (blockOnly) {
    // Only up to three spaces may precede a block comment.
    let prefixStart = start;
    while (prefixStart > 0 && start - prefixStart < 3 && value[prefixStart - 1] === ' ') {
      prefixStart -= 1;
    }
    if (prefixStart > 0 && value[prefixStart - 1] !== '\n') return null;
  }
  const abrupt = abruptHtmlCommentAt(value, start);
  if (abrupt) return abrupt;
  const close = value.indexOf('-->', start + 4);
  return { start, end: close < 0 ? value.length : close + 3 };
}

/**
 * @param {string} value
 * @param {number} end
 * @param {string} marker
 * @param {number} length
 * @param {string} currentMarker
 * @param {number} currentLength
 */
function closingFenceEnd(value, end, marker, length, currentMarker, currentLength) {
  if (marker !== currentMarker || length < currentLength) return null;
  let cursor = end;
  while (value[cursor] === ' ' || value[cursor] === '\t') cursor += 1;
  if (cursor < value.length && value[cursor] !== '\n' && value[cursor] !== '\r') return null;
  return cursor;
}

/**
 * @param {string} value
 * @param {number} end
 */
function hasBacktickInInfoString(value, end) {
  let info = end;
  while (info < value.length && value[info] !== '\n' && value[info] !== '\r') {
    if (value[info] === '`') return true;
    info += 1;
  }
  return false;
}

/**
 * @param {string} value
 * @param {number} start
 * @param {boolean} closing
 * @param {string} currentMarker
 * @param {number} currentLength
 */
function fenceAt(value, start, closing, currentMarker, currentLength) {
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
    const closeEnd = closingFenceEnd(value, end, marker, length, currentMarker, currentLength);
    return closeEnd === null ? null : { end: closeEnd, marker, length };
  }
  // CommonMark forbids backticks in a backtick fence info string.
  if (marker === '`' && hasBacktickInInfoString(value, end)) return null;
  return { end, marker, length };
}

/** @param {string} value */
function indexBlockRanges(value) {
  /** @type {MarkdownRange[]} */
  const blockRanges = [];
  let scanMode = 'text';
  let scanMarker = '';
  let scanLength = 0;
  let scanStart = -1;
  for (let start = 0; start < value.length;) {
    if (scanMode === 'fence') {
      const closing = fenceAt(value, start, true, scanMarker, scanLength);
      if (!closing) {
        start += 1;
        continue;
      }
      blockRanges.push({ start: scanStart, end: closing.end, kind: 'fence' });
      start = closing.end;
      scanMode = 'text';
      continue;
    }
    const comment = htmlCommentAt(value, start, true);
    if (comment) {
      blockRanges.push({ start: comment.start, end: comment.end, kind: 'comment' });
      start = comment.end;
      continue;
    }
    const opening = fenceAt(value, start, false, '', 0);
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
  return blockRanges;
}

/**
 * @param {string} value
 * @param {number} start
 * @param {number} contentEnd
 */
function measureIndentation(value, start, contentEnd) {
  let cursor = start;
  let indentation = 0;
  while (cursor < contentEnd) {
    if (value[cursor] === ' ') indentation += 1;
    else if (value[cursor] === '\t') indentation += 4 - (indentation % 4);
    else break;
    cursor += 1;
  }
  return { indentation, blank: cursor === contentEnd };
}

/** @param {string} value @returns {SourceLine[]} */
function indexSourceLines(value) {
  /** @type {SourceLine[]} */
  const sourceLines = [];
  for (let start = 0; start < value.length;) {
    const newline = value.indexOf('\n', start);
    const end = newline < 0 ? value.length : newline + 1;
    let contentEnd = end;
    if (contentEnd > start && value[contentEnd - 1] === '\n') contentEnd -= 1;
    if (contentEnd > start && value[contentEnd - 1] === '\r') contentEnd -= 1;
    const { indentation, blank } = measureIndentation(value, start, contentEnd);
    sourceLines.push({ start, end, contentEnd, indentation, blank });
    start = end;
  }
  return sourceLines;
}

/**
 * @param {MarkdownRange[]} blockRanges
 * @param {number} index
 * @param {number} lineStart
 */
function advanceRangeIndex(blockRanges, index, lineStart) {
  let next = index;
  while (next < blockRanges.length && blockRanges[next].end <= lineStart) next += 1;
  return next;
}

/**
 * @param {string} value
 * @param {MarkdownRange[]} blockRanges
 */
function indexIndentedRanges(value, blockRanges) {
  const sourceLines = indexSourceLines(value);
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
    existingRangeIndex = advanceRangeIndex(blockRanges, existingRangeIndex, line.start);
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
  return indentedRanges;
}

/** @param {string} value */
function indexParagraphBreaks(value) {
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
  return paragraphBreaks;
}

/** @param {string} value */
function indexBacktickRuns(value) {
  /** @type {Map<number, OffsetRange[]>} */
  const runsByLength = new Map();
  for (let start = 0; start < value.length;) {
    if (value[start] !== '`') {
      start += 1;
      continue;
    }
    const end = countBacktickRunEnd(value, start);
    const length = end - start;
    const runs = runsByLength.get(length) || [];
    runs.push({ start, end });
    runsByLength.set(length, runs);
    start = end;
  }
  return runsByLength;
}

/**
 * @param {Map<number, OffsetRange[]>} runsByLength
 * @param {MarkdownRange[]} inlineBlockRanges
 * @param {number[]} paragraphBreaks
 * @param {number} start
 * @param {number} length
 */
function findInlineClosing(runsByLength, inlineBlockRanges, paragraphBreaks, start, length) {
  const runs = runsByLength.get(length);
  if (!runs) return null;
  const closing = runs[binarySearchRangeIndex(runs, start, true)] || null;
  if (!closing) return null;
  const range = inlineBlockRanges[binarySearchRangeIndex(inlineBlockRanges, start, true)];
  if (range && range.start <= closing.start) return null;
  const breakIndex = binarySearchIndex(paragraphBreaks, start, true);
  return breakIndex < paragraphBreaks.length && paragraphBreaks[breakIndex] <= closing.start
    ? null
    : closing;
}

/**
 * @param {string} value
 * @param {MarkdownRange[]} inlineBlockRanges
 * @param {InlineClosingFinder} inlineClosing
 */
function indexIgnoredCommentRanges(value, inlineBlockRanges, inlineClosing) {
  /** @type {OffsetRange[]} */
  const inlineCodeRanges = [];
  /** @type {OffsetRange[]} */
  const abruptCommentRanges = [];
  for (let cursor = 0; cursor < value.length;) {
    const block = rangeAt(inlineBlockRanges, cursor);
    if (block) {
      cursor = block.end;
      continue;
    }
    const abruptComment = abruptHtmlCommentAt(value, cursor);
    if (abruptComment && !isEscapedAt(value, cursor)) {
      abruptCommentRanges.push(abruptComment);
      cursor = abruptComment.end;
      continue;
    }
    if (value[cursor] !== '`') {
      cursor += 1;
      continue;
    }
    const end = countBacktickRunEnd(value, cursor);
    const closing = isEscapedAt(value, cursor) ? null : inlineClosing(end, end - cursor);
    if (closing) {
      inlineCodeRanges.push({ start: cursor, end: closing.end });
      cursor = closing.end;
      continue;
    }
    cursor = end;
  }
  return { inlineCodeRanges, abruptCommentRanges };
}

/**
 * @param {string} value
 * @param {MarkdownRange[]} inlineBlockRanges
 * @param {InlineClosingFinder} inlineClosing
 */
function computeOutsideCommentCloses(value, inlineBlockRanges, inlineClosing) {
  const { inlineCodeRanges, abruptCommentRanges } = indexIgnoredCommentRanges(
    value,
    inlineBlockRanges,
    inlineClosing,
  );
  /** @type {number[]} */
  const positions = [];
  for (let cursor = 0; cursor < value.length;) {
    const close = value.indexOf('-->', cursor);
    if (close < 0) break;
    const insideIgnored =
      rangeAt(inlineBlockRanges, close) ||
      rangeAt(inlineCodeRanges, close) ||
      rangeAt(abruptCommentRanges, close);
    if (!insideIgnored) positions.push(close);
    cursor = close + 3;
  }
  return positions;
}

/**
 * @param {string} value
 * @param {number} index
 * @param {MarkdownRange[]} inlineBlockRanges
 * @param {InlineClosingFinder} inlineClosing
 * @param {(text: string, content?: string) => void} append
 */
function stepDiscardedComment(value, index, inlineBlockRanges, inlineClosing, append) {
  const block = rangeAt(inlineBlockRanges, index);
  if (block) {
    // Keep literal code visible, but never let it establish substantive
    // content or terminate the outer comment.
    if (block.kind !== 'comment') append(value.slice(index, block.end), '');
    return { nextIndex: block.end, closed: false };
  }
  const abruptComment = abruptHtmlCommentAt(value, index);
  if (abruptComment && !isEscapedAt(value, index)) {
    return { nextIndex: abruptComment.end, closed: false };
  }
  if (value.startsWith('-->', index)) {
    return { nextIndex: index + 3, closed: true };
  }
  if (value[index] === '`') {
    const end = countBacktickRunEnd(value, index);
    const closing = isEscapedAt(value, index) ? null : inlineClosing(end, end - index);
    return { nextIndex: closing ? closing.end : end, closed: false };
  }
  const ch = value[index];
  if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
    append(ch, '');
  }
  return { nextIndex: index + 1, closed: false };
}

/**
 * @typedef {{
 *   mode: string,
 *   fenceMarker: string,
 *   fenceLength: number,
 *   inlineStart: number,
 *   inlineClose: OffsetRange | null,
 *   discardingComment: boolean,
 *   index: number
 * }} SanitizeState
 */

/**
 * @param {string} value
 * @param {SanitizeState} state
 * @param {(text: string, content?: string) => void} append
 * @param {string[]} contentParts
 */
function stepInlineMode(value, state, append, contentParts) {
  if (state.index === state.inlineClose?.start) {
    append(value.slice(state.index, state.inlineClose.end), '');
    const inline = value.slice(state.inlineStart, state.inlineClose.end);
    if (hasFileLineReference(inline)) contentParts.push(inline);
    state.index = state.inlineClose.end;
    state.inlineClose = null;
    state.inlineStart = -1;
    state.mode = 'text';
    return;
  }
  append(value[state.index], '');
  state.index += 1;
}

/**
 * @param {string} value
 * @param {SanitizeState} state
 * @param {(text: string, content?: string) => void} append
 */
function stepFenceMode(value, state, append) {
  const closing = fenceAt(value, state.index, true, state.fenceMarker, state.fenceLength);
  if (closing) {
    append(value.slice(state.index, closing.end), '');
    state.index = closing.end;
    state.mode = 'text';
    return;
  }
  append(value[state.index], '');
  state.index += 1;
}

/**
 * @param {string} value
 * @param {SanitizeState} state
 * @param {MarkdownRange[]} inlineBlockRanges
 * @param {(start: number) => boolean} hasCommentCloseOutsideCode
 */
function stepHtmlCommentInText(value, state, inlineBlockRanges, hasCommentCloseOutsideCode) {
  if (!value.startsWith('<!--', state.index) || isEscapedAt(value, state.index)) return false;
  const comment = htmlCommentAt(value, state.index);
  if (!comment) return false;
  const blockComment = htmlCommentAt(value, state.index, true);
  const nextBlock =
    inlineBlockRanges[binarySearchRangeIndex(inlineBlockRanges, state.index, false)];
  const nestedBlock =
    !blockComment && nextBlock && nextBlock.start < comment.end ? nextBlock : null;
  if (nestedBlock) {
    state.discardingComment = hasCommentCloseOutsideCode(nestedBlock.end);
    state.index = nestedBlock.start;
    return true;
  }
  state.index = comment.end;
  return true;
}

/**
 * @param {string} value
 * @param {SanitizeState} state
 * @param {MarkdownRange[]} inlineBlockRanges
 * @param {InlineClosingFinder} inlineClosing
 * @param {(start: number) => boolean} hasCommentCloseOutsideCode
 * @param {(text: string, content?: string) => void} append
 */
function stepTextMode(
  value,
  state,
  inlineBlockRanges,
  inlineClosing,
  hasCommentCloseOutsideCode,
  append,
) {
  const opening = fenceAt(value, state.index, false, state.fenceMarker, state.fenceLength);
  if (opening) {
    append(value.slice(state.index, opening.end), '');
    state.index = opening.end;
    state.mode = 'fence';
    state.fenceMarker = opening.marker;
    state.fenceLength = opening.length;
    return;
  }
  if (value[state.index] === '`') {
    const end = countBacktickRunEnd(value, state.index);
    const closing = isEscapedAt(value, state.index) ? null : inlineClosing(end, end - state.index);
    if (!closing) {
      append(value.slice(state.index, end));
      state.index = end;
      return;
    }
    append(value.slice(state.index, end), '');
    state.inlineClose = closing;
    state.inlineStart = state.index;
    state.index = end;
    state.mode = 'inline';
    return;
  }
  if (stepHtmlCommentInText(value, state, inlineBlockRanges, hasCommentCloseOutsideCode)) return;
  append(value[state.index]);
  state.index += 1;
}

/**
 * @param {string} value
 * @param {SanitizeState} state
 * @param {MarkdownRange[]} indentedRanges
 * @param {(text: string, content?: string) => void} append
 */
function stepIndentedBlockInText(value, state, indentedRanges, append) {
  if (state.mode !== 'text') return false;
  if (state.index !== 0 && value[state.index - 1] !== '\n') return false;
  const indented = rangeAt(indentedRanges, state.index);
  if (!indented) return false;
  append(value.slice(state.index, indented.end), '');
  state.index = indented.end;
  return true;
}

/** @param {string} value */
function sanitizeMarkdown(value) {
  /** @type {string[]} */
  const textParts = [];
  /** @type {string[]} */
  const contentParts = [];
  /** @param {string} text @param {string} [content] */
  const append = (text, content = text) => {
    textParts.push(text);
    if (content) contentParts.push(content);
  };

  const blockRanges = indexBlockRanges(value);
  const indentedRanges = indexIndentedRanges(value, blockRanges);
  const inlineBlockRanges = [...blockRanges, ...indentedRanges].sort(
    (left, right) => left.start - right.start,
  );
  const paragraphBreaks = indexParagraphBreaks(value);
  const runsByLength = indexBacktickRuns(value);

  /** @type {InlineClosingFinder} */
  const inlineClosing = (start, length) =>
    findInlineClosing(runsByLength, inlineBlockRanges, paragraphBreaks, start, length);

  /** @type {number[] | null} */
  let outsideCommentCloses = null;
  /** @param {number} start */
  const hasCommentCloseOutsideCode = (start) => {
    if (outsideCommentCloses === null) {
      outsideCommentCloses = computeOutsideCommentCloses(value, inlineBlockRanges, inlineClosing);
    }
    return binarySearchIndex(outsideCommentCloses, start, true) < outsideCommentCloses.length;
  };

  /** @type {SanitizeState} */
  const state = {
    mode: 'text',
    fenceMarker: '',
    fenceLength: 0,
    inlineStart: -1,
    inlineClose: null,
    discardingComment: false,
    index: 0,
  };

  while (state.index < value.length) {
    if (state.discardingComment && state.mode === 'text') {
      const step = stepDiscardedComment(
        value,
        state.index,
        inlineBlockRanges,
        inlineClosing,
        append,
      );
      state.index = step.nextIndex;
      if (step.closed) state.discardingComment = false;
      continue;
    }
    if (stepIndentedBlockInText(value, state, indentedRanges, append)) continue;
    if (state.mode === 'inline') {
      stepInlineMode(value, state, append, contentParts);
      continue;
    }
    if (state.mode === 'fence') {
      stepFenceMode(value, state, append);
      continue;
    }
    stepTextMode(
      value,
      state,
      inlineBlockRanges,
      inlineClosing,
      hasCommentCloseOutsideCode,
      append,
    );
  }
  return { text: textParts.join(''), content: contentParts.join('') };
}

/** @param {string} segment */
function isProgressSegment(segment) {
  // Iterate by Unicode code points so surrogate pairs (non-BMP letters/digits) stay intact.
  const codePoints = Array.from(segment.toLowerCase());
  let start = 0;
  let end = codePoints.length;
  while (start < end && !/[\p{L}\p{N}]/u.test(codePoints[start])) start += 1;
  while (end > start && !/[\p{L}\p{N}]/u.test(codePoints[end - 1])) end -= 1;
  const normalized = codePoints.slice(start, end).join('').replace(/\s+/g, ' ').trim();
  return PROGRESS_PATTERNS.some((pattern) => pattern.test(normalized));
}

/** @param {string} character */
function isAsciiLetter(character) {
  return (character >= 'A' && character <= 'Z') || (character >= 'a' && character <= 'z');
}

/** @param {string} character */
function isSchemeCharacter(character) {
  return (
    isAsciiLetter(character) ||
    (character >= '0' && character <= '9') ||
    character === '+' ||
    character === '.' ||
    character === '-'
  );
}

/** @param {string} value */
function withoutUrls(value) {
  /** @type {string[]} */
  const parts = [];
  let copied = 0;
  let cursor = 0;
  while (cursor < value.length) {
    if (!isAsciiLetter(value[cursor]) || (cursor > 0 && isSchemeCharacter(value[cursor - 1]))) {
      cursor += 1;
      continue;
    }
    let schemeEnd = cursor + 1;
    while (schemeEnd < value.length && isSchemeCharacter(value[schemeEnd])) schemeEnd += 1;
    if (!value.startsWith('://', schemeEnd)) {
      cursor = schemeEnd;
      continue;
    }
    let urlEnd = schemeEnd + 3;
    while (urlEnd < value.length && !/\s/u.test(value[urlEnd])) urlEnd += 1;
    parts.push(value.slice(copied, cursor), ' ');
    copied = urlEnd;
    cursor = urlEnd;
  }
  parts.push(value.slice(copied));
  return parts.join('');
}

/** @param {string} value @param {number} start */
function hasPositiveLineNumber(value, start) {
  let cursor = start;
  while (cursor < value.length && value[cursor] >= '0' && value[cursor] <= '9') {
    cursor += 1;
  }
  return cursor > start;
}

/**
 * @param {ExtensionState} state
 * @param {string} character
 * @param {number} index
 * @param {number} candidateStart
 */
function updateReferenceExtension(state, character, index, candidateStart) {
  if (character === '/') {
    state.lastDot = -1;
    state.extensionState = 0;
    state.extensionHasLetter = false;
    return;
  }
  if (character === '.') {
    state.lastDot = index;
    state.extensionState = 0;
    state.extensionHasLetter = false;
    return;
  }
  if (state.lastDot < candidateStart || state.extensionState < 0) return;
  if (/\p{L}/u.test(character)) {
    state.extensionHasLetter = true;
    if (state.extensionState === 0) state.extensionState = 1;
  } else if (/\p{N}/u.test(character)) {
    if (state.extensionState === 0) state.extensionState = 1;
  } else {
    state.extensionState = -1;
  }
}

/**
 * @param {ExtensionState} ext
 * @param {number} candidateStart
 * @param {boolean} candidateHasLetter
 */
function hasValidReferenceName(ext, candidateStart, candidateHasLetter) {
  if (candidateStart < 0) return false;
  const hasExtension =
    ext.lastDot >= candidateStart && ext.extensionState === 1 && ext.extensionHasLetter;
  const hasExtensionlessName = ext.lastDot < candidateStart && candidateHasLetter;
  return hasExtension || hasExtensionlessName;
}

/** @param {string} line */
function hasFileLineReference(line) {
  const normalizedLine = withoutUrls(line).replace(/#L(?=\d)/g, ':');
  let candidateStart = -1;
  let candidateHasLetter = false;
  const ext = { lastDot: -1, extensionState: 0, extensionHasLetter: false };
  for (let index = 0; index < normalizedLine.length;) {
    const codePoint = normalizedLine.codePointAt(index);
    if (codePoint === undefined) break;
    const character = String.fromCodePoint(codePoint);
    if (/[\p{L}\p{N}_./-]/u.test(character)) {
      if (candidateStart < 0) {
        candidateStart = index;
        candidateHasLetter = false;
        ext.extensionHasLetter = false;
      }
      if (/\p{L}/u.test(character)) candidateHasLetter = true;
      updateReferenceExtension(ext, character, index, candidateStart);
      index += character.length;
      continue;
    }
    if (
      character === ':' &&
      hasValidReferenceName(ext, candidateStart, candidateHasLetter) &&
      hasPositiveLineNumber(normalizedLine, index + 1)
    ) {
      return true;
    }
    candidateStart = -1;
    candidateHasLetter = false;
    ext.lastDot = -1;
    ext.extensionState = 0;
    ext.extensionHasLetter = false;
    index += character.length;
  }
  return false;
}

/** @param {string} value */
function hasAlphabeticWord(value) {
  return value.split(/[^\p{L}\p{N}]+/u).some((word) => /^\p{L}+$/u.test(word));
}

/** @param {string} content */
function hasSubstantiveContent(content) {
  const contentWithoutUrls = withoutUrls(content);
  const hasFindingLine = contentWithoutUrls.split('\n').some((line) => {
    const trimmed = line.trim();
    const marker = /^(?:#{1,6}|[-+*]|\d+[.)])[ \t]+/.exec(trimmed);
    if (marker) {
      const finding = trimmed.slice(marker[0].length).replace(/^\d+[.)][ \t]+/, '');
      return (
        !isProgressSegment(finding) && (hasFileLineReference(finding) || hasAlphabeticWord(finding))
      );
    }
    return hasFileLineReference(trimmed) && !isProgressSegment(trimmed);
  });
  if (hasFindingLine) return true;
  return contentWithoutUrls.split(/[\n.!?…]+/).some((segment) => {
    if (isProgressSegment(segment)) return false;
    const words = segment.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const wordList = words.split(' ').filter(Boolean);
    const letterWords = wordList.filter((word) => /\p{L}/u.test(word)).length;
    return letterWords >= 1 && wordList.length >= 2 && /\s/u.test(segment.trim());
  });
}

/** @param {string} value */
function escapeTruncatedMarkdown(value) {
  return value
    .replaceAll('\\', String.raw`\\`)
    .replaceAll('`', String.raw`\``)
    .replaceAll('~', String.raw`\~`)
    .replaceAll('$', String.raw`\$`)
    .replaceAll('<!--', '&lt;!--')
    .replace(/<([!?])/g, '&lt;$1')
    .replace(/<([A-Za-z][A-Za-z0-9-]*)(?=[\s/>]|$)/g, '&lt;$1');
}

/**
 * Avoids splitting a UTF-16 surrogate pair at `end`.
 * @param {string} text
 * @param {number} end
 */
function safeSurrogateEnd(text, end) {
  if (end <= 0 || end >= text.length) return end;
  const codePoint = text.codePointAt(end - 1);
  return codePoint !== undefined && codePoint > 0xffff ? end - 1 : end;
}

/**
 * @param {string} body
 * @param {number} headerLength
 */
function truncateReviewBody(body, headerLength) {
  if (body.length <= MAX_COMMENT_LENGTH - headerLength) return body;
  const maxBodyLength = MAX_COMMENT_LENGTH - headerLength - TRUNCATION_SUFFIX.length;
  // Do not try to repair arbitrary CommonMark at an arbitrary cut.
  // A literal-text prefix keeps the suffix outside code, comments and math.
  let low = 0;
  let high = Math.min(body.length, maxBodyLength);
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const end = safeSurrogateEnd(body, mid);
    const candidate = escapeTruncatedMarkdown(body.slice(0, end));
    if (candidate.length <= maxBodyLength) low = mid;
    else high = mid - 1;
  }
  return `${escapeTruncatedMarkdown(body.slice(0, safeSurrogateEnd(body, low)))}${TRUNCATION_SUFFIX}`;
}

/** @param {Record<string, string | undefined>} env */
function readDiagnosticsEnv(env) {
  const outcome = env.GEMINI_OUTCOME || '';
  const diagnosticsOutcome = env.GEMINI_DIAGNOSTICS_OUTCOME || '';
  const writeFileSucceededRaw = env.WRITE_FILE_SUCCEEDED_COUNT || '';
  const writeFileTelemetryRaw = env.WRITE_FILE_TELEMETRY_COMPLETE || '';
  const writeFileSucceededCount = Number(writeFileSucceededRaw);
  const validCount =
    /^(?:0|[1-9]\d*)$/.test(writeFileSucceededRaw) && Number.isSafeInteger(writeFileSucceededCount);
  const validTelemetry = writeFileTelemetryRaw === 'true' || writeFileTelemetryRaw === 'false';
  return {
    outcome,
    diagnosticsOutcome,
    writeFileSucceededCount,
    writeFileTelemetryComplete: writeFileTelemetryRaw === 'true',
    complete: diagnosticsOutcome === 'success' && validCount && validTelemetry,
    interrupted: outcome === 'failure' || outcome === 'cancelled',
  };
}

/**
 * @param {string} savedBody
 * @param {string} summaryBody
 */
function selectReviewBody(savedBody, summaryBody) {
  const sanitizedFile = sanitizeMarkdown(savedBody);
  const sanitizedSummary = sanitizeMarkdown(summaryBody);
  const fileHasSubstantiveContent = hasSubstantiveContent(sanitizedFile.content);
  const summaryHasSubstantiveContent = hasSubstantiveContent(sanitizedSummary.content);
  if (fileHasSubstantiveContent) {
    return {
      body: sanitizedFile.text.trimEnd(),
      selectedSource: 'file',
      fileHasSubstantiveContent,
      summaryHasSubstantiveContent,
    };
  }
  if (summaryHasSubstantiveContent) {
    return {
      body: sanitizedSummary.text.trimEnd(),
      selectedSource: 'summary',
      fileHasSubstantiveContent,
      summaryHasSubstantiveContent,
    };
  }
  return {
    body: '',
    selectedSource: 'none',
    fileHasSubstantiveContent,
    summaryHasSubstantiveContent,
  };
}

/**
 * Resolves the target pull request number from `env.PR_NUMBER` or `context.issue.number`.
 * @param {Record<string, string | undefined>} env
 * @param {PublicationContext} context
 * @returns {{ ok: true, issueNumber: number | null } | { ok: false, reason: 'invalid' }}
 */
function resolveIssueNumber(env, context) {
  if (env.PR_NUMBER !== undefined && env.PR_NUMBER !== '') {
    const trimmed = env.PR_NUMBER.trim();
    const parsed = Number(trimmed);
    if (!/^[1-9]\d*$/.test(trimmed) || !Number.isSafeInteger(parsed)) {
      return { ok: false, reason: 'invalid' };
    }
    return { ok: true, issueNumber: parsed };
  }
  const contextNumber = context.issue?.number;
  if (
    typeof contextNumber === 'number' &&
    Number.isSafeInteger(contextNumber) &&
    contextNumber > 0
  ) {
    return { ok: true, issueNumber: contextNumber };
  }
  return { ok: true, issueNumber: null };
}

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
  const diagnostics = readDiagnosticsEnv(env);
  if (!diagnostics.complete) {
    core.setFailed(
      'Gemini diagnostics did not complete successfully; review publication was blocked.',
    );
    return;
  }
  const resolvedIssue = resolveIssueNumber(env, context);
  if (!resolvedIssue.ok) {
    core.setFailed('Invalid PR_NUMBER for review publication.');
    return;
  }
  const savedBody = fs.existsSync(REVIEW_PATH)
    ? fs.readFileSync(REVIEW_PATH, 'utf8').trimEnd()
    : '';
  const summaryBody = env.REVIEW_BODY?.trimEnd() || '';
  const selected = selectReviewBody(savedBody, summaryBody);
  core.notice(
    `Gemini review diagnostics: ${JSON.stringify({
      outcome: diagnostics.outcome,
      diagnosticsOutcome: diagnostics.diagnosticsOutcome,
      fileCharacters: savedBody.length,
      summaryCharacters: summaryBody.length,
      fileHasSubstantiveContent: selected.fileHasSubstantiveContent,
      summaryHasSubstantiveContent: selected.summaryHasSubstantiveContent,
      selectedSource: selected.selectedSource,
      writeFileSucceededCount: diagnostics.writeFileSucceededCount,
      writeFileTelemetryComplete: diagnostics.writeFileTelemetryComplete,
    })}`,
  );
  if (!selected.body) {
    if (diagnostics.interrupted) {
      core.setFailed('Gemini was interrupted before writing any review findings.');
    } else {
      core.info('Empty review, skipping comment.');
    }
    return;
  }
  const completeZeroWriteProof =
    diagnostics.writeFileTelemetryComplete &&
    (!Number.isInteger(diagnostics.writeFileSucceededCount) ||
      diagnostics.writeFileSucceededCount < 1);
  const recoversInterruptedDraft = diagnostics.interrupted && selected.selectedSource === 'file';
  if (completeZeroWriteProof && !recoversInterruptedDraft) {
    core.setFailed('Gemini produced review content without a successful confined draft write.');
    return;
  }
  if (resolvedIssue.issueNumber === null) {
    core.setFailed('Missing pull request number for review publication.');
    return;
  }
  const header = diagnostics.interrupted ? PARTIAL_HEADER : FULL_HEADER;
  const trimmed = truncateReviewBody(selected.body, header.length);
  await github.rest.issues.createComment({
    owner: context.repo.owner,
    repo: context.repo.repo,
    issue_number: resolvedIssue.issueNumber,
    body: `${header}${trimmed}`,
  });
}
