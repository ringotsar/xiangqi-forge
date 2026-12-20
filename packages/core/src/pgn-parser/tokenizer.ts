/**
 * Tokenizes Xiangqi PGN text into tags, moves, comments, variations, annotations, and results.
 *
 * @remarks
 * Isolated as a pure lexical pass so `parser.ts` only handles move-tree assembly and
 * metadata validation. Performs no game-rule, DOM, storage, or file I/O work.
 * Keeps tag values single-line and preserves escaped quotes/backslashes as well as
 * unescaped backslashes found in third-party PGN files.
 *
 * @packageDocumentation
 */

/**
 * Single lexical token produced from raw PGN text.
 */
export interface Token {
  /** Lexical category identifying how the parser should consume this token. */
  type: 'tag' | 'moveNumber' | 'move' | 'comment' | 'varOpen' | 'varClose' | 'nag' | 'result';
  /** Raw token text (or trimmed inner text for comments). */
  value: string;
  /** Header key extracted from a `tag` token, e.g. `"Red"` or `"Event"`. */
  tagName?: string;
  /** Unescaped header value extracted from a `tag` token. */
  tagValue?: string;
}

// Disjoint alternatives (`\\.` vs `[^"\\]`) keep matching linear while still
// accepting unescaped backslashes from third-party PGNs (e.g. Windows paths).
const TAG_PAIR_REGEX = /^\s*(\w+)\s+"((?:\\.|[^"\\])*)"\s*$/s;
const MOVE_NUMBER_REGEX = /^\d+\.+$/;
const NUMERIC_NAG_REGEX = /^\$\d+$/;
const DIGIT_REGEX = /\d/;
const RESULT_TOKENS = new Set(['1-0', '0-1', '1/2-1/2', '*']);
const WORD_DELIMITERS = new Set(['[', ']', '{', '}', '(', ')', ';', '%']);

/**
 * Reads a line comment starting with `;` or `%` up to the next CR or LF character.
 *
 * @param pgnText - Source PGN text being scanned.
 * @param start - Index of the leading `;` or `%` delimiter.
 * @returns The trimmed comment token and the index immediately following the comment text.
 */
function readLineComment(pgnText: string, start: number): { token: Token; nextIndex: number } {
  let comment = '';
  let index = start + 1;
  while (index < pgnText.length && pgnText[index] !== '\n' && pgnText[index] !== '\r') {
    comment += pgnText[index];
    index++;
  }
  return { token: { type: 'comment', value: comment.trim() }, nextIndex: index };
}

/**
 * Decodes PGN-escaped backslashes and double quotes inside a tag value.
 *
 * @param encodedValue - Raw text captured between a tag's opening and closing quotes.
 * @returns The unescaped value, preserving any backslash not followed by `\` or `"`.
 */
function unescapeTagValue(encodedValue: string): string {
  let tagValue = '';
  for (let valueIndex = 0; valueIndex < encodedValue.length; valueIndex++) {
    const valueChar = encodedValue[valueIndex] ?? '';
    if (valueChar === '\\' && valueIndex + 1 < encodedValue.length) {
      const nextChar = encodedValue[valueIndex + 1] ?? '';
      if (nextChar === '\\' || nextChar === '"') {
        tagValue += nextChar;
        valueIndex++;
        continue;
      }
    }
    tagValue += valueChar;
  }
  return tagValue;
}

/**
 * Scans the inner content of a PGN tag starting at `[` until its closing `]` or a raw line break.
 *
 * @param pgnText - Source PGN text being scanned.
 * @param start - Index of the opening `[` delimiter.
 * @returns The raw inner tag text, the next cursor index, and whether a closing `]` was consumed.
 *
 * @remarks
 * Stopping on raw `\r` or `\n` keeps a malformed unclosed quote from swallowing
 * subsequent tags or moves.
 */
function readRawTagContent(
  pgnText: string,
  start: number,
): { tagContent: string; nextIndex: number; closed: boolean } {
  let tagContent = '';
  let index = start + 1;
  let inQuotes = false;
  let escaped = false;

  while (index < pgnText.length) {
    const tagChar = pgnText[index] ?? '';
    // A PGN tag value must stay on one line; stop on raw line breaks so a
    // malformed unclosed quote cannot swallow subsequent tags or moves.
    if (tagChar === '\n' || tagChar === '\r') break;
    if (tagChar === ']' && !inQuotes) break;

    if (escaped) {
      escaped = false;
    } else if (tagChar === '\\' && inQuotes) {
      escaped = true;
    } else if (tagChar === '"') {
      inQuotes = !inQuotes;
    }
    tagContent += tagChar;
    index++;
  }

  const closed = index < pgnText.length && pgnText[index] === ']';
  if (closed) {
    index++;
  }
  return { tagContent, nextIndex: index, closed };
}

/**
 * Parses a PGN header tag `[Name "Value"]` starting at `[`.
 *
 * @param pgnText - Source PGN text being scanned.
 * @param start - Index of the opening `[` delimiter.
 * @returns A `tag` token (or `null` if the tag is unclosed or malformed) and the next cursor index.
 *
 * @remarks
 * Requires a closing `]` before running `TAG_PAIR_REGEX` so truncated lines are discarded.
 */
function readTagToken(pgnText: string, start: number): { token: Token | null; nextIndex: number } {
  const { tagContent, nextIndex, closed } = readRawTagContent(pgnText, start);
  if (!closed) {
    return { token: null, nextIndex };
  }

  const match = TAG_PAIR_REGEX.exec(tagContent);
  if (!match) {
    return { token: null, nextIndex };
  }

  return {
    token: {
      type: 'tag',
      value: tagContent,
      tagName: match[1] ?? '',
      tagValue: unescapeTagValue(match[2] ?? ''),
    },
    nextIndex,
  };
}

/**
 * Reads a braced PGN comment `{...}`, tracking nested braces so inner pairs stay grouped.
 *
 * @param pgnText - Source PGN text being scanned.
 * @param start - Index of the opening `{` delimiter.
 * @returns The trimmed comment token and the index immediately after the matching `}`.
 */
function readBracedComment(pgnText: string, start: number): { token: Token; nextIndex: number } {
  let comment = '';
  let index = start + 1;
  let depth = 1;
  while (index < pgnText.length && depth > 0) {
    const ch = pgnText[index];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;

    if (depth > 0) {
      comment += ch;
    }
    index++;
  }
  return { token: { type: 'comment', value: comment.trim() }, nextIndex: index };
}

/**
 * Reads a standalone numeric annotation glyph such as `$1` or `$6`.
 *
 * @param pgnText - Source PGN text being scanned.
 * @param start - Index of the leading `$` character.
 * @returns The `nag` token and the index of the first non-digit character after it.
 */
function readNagToken(pgnText: string, start: number): { token: Token; nextIndex: number } {
  let nag = '$';
  let index = start + 1;
  while (index < pgnText.length && DIGIT_REGEX.test(pgnText[index] ?? '')) {
    nag += pgnText[index];
    index++;
  }
  return { token: { type: 'nag', value: nag }, nextIndex: index };
}

/**
 * Classifies a whitespace- and delimiter-separated word into one or two PGN tokens.
 *
 * @param word - Non-empty raw word read from the move-text stream.
 * @returns A single result/move-number/move token, or a `[move, nag]` pair when trailing
 * glyph punctuation (`!`, `?`) or a numeric NAG (`$n`) is attached.
 *
 * @remarks
 * Uses a backwards scan for trailing `!`/`?` and an anchored check for trailing `$n`
 * to guarantee linear-time matching without regex backtracking.
 */
function classifyWordTokens(word: string): Token[] {
  if (RESULT_TOKENS.has(word)) {
    return [{ type: 'result', value: word }];
  }

  if (MOVE_NUMBER_REGEX.test(word)) {
    return [{ type: 'moveNumber', value: word }];
  }

  // Zero-regex backwards scan avoids ReDoS/backtracking on trailing glyphs.
  if (word.endsWith('!') || word.endsWith('?')) {
    let nagStart = word.length - 1;
    while (nagStart >= 0 && (word[nagStart] === '!' || word[nagStart] === '?')) {
      nagStart--;
    }
    nagStart++;
    if (nagStart > 0) {
      return [
        { type: 'move', value: word.slice(0, nagStart) },
        { type: 'nag', value: word.slice(nagStart) },
      ];
    }
  }

  // Anchored check avoids greedy backtracking on trailing numeric NAGs.
  const dollarIdx = word.lastIndexOf('$');
  if (dollarIdx > 0) {
    const nagCandidate = word.slice(dollarIdx);
    if (NUMERIC_NAG_REGEX.test(nagCandidate)) {
      return [
        { type: 'move', value: word.slice(0, dollarIdx) },
        { type: 'nag', value: nagCandidate },
      ];
    }
  }

  return [{ type: 'move', value: word }];
}

/**
 * Reads the next word up to whitespace or a PGN delimiter and classifies it into tokens.
 *
 * @param pgnText - Source PGN text being scanned.
 * @param start - Index where word scanning begins.
 * @returns Zero, one, or two classified tokens and the next cursor index (after the word,
 * or `start + 1` when skipping an unhandled stray delimiter such as `]` or `}`).
 */
function readWordTokens(pgnText: string, start: number): { tokens: Token[]; nextIndex: number } {
  let word = '';
  let index = start;
  while (index < pgnText.length) {
    const ch = pgnText[index] ?? '';
    if (/\s/.test(ch) || WORD_DELIMITERS.has(ch)) break;
    word += ch;
    index++;
  }
  // A delimiter with no branch of its own (a stray `]` or `}`) yields an empty word:
  // skip that character so the cursor always advances and malformed input cannot hang.
  if (!word) {
    return { tokens: [], nextIndex: index + 1 };
  }
  return { tokens: classifyWordTokens(word), nextIndex: index };
}

/**
 * Dispatches the character at `index` to the matching lexical reader.
 *
 * @param pgnText - Source PGN text being scanned.
 * @param index - Current cursor index (strictly less than `pgnText.length`).
 * @returns Tokens produced at `index` (empty for whitespace or invalid tags) and the next index.
 */
function readNextTokens(pgnText: string, index: number): { tokens: Token[]; nextIndex: number } {
  const ch = pgnText[index] ?? '';

  if (/\s/.test(ch)) {
    return { tokens: [], nextIndex: index + 1 };
  }

  switch (ch) {
    case ';':
    case '%': {
      const result = readLineComment(pgnText, index);
      return { tokens: [result.token], nextIndex: result.nextIndex };
    }
    case '[': {
      const result = readTagToken(pgnText, index);
      return { tokens: result.token ? [result.token] : [], nextIndex: result.nextIndex };
    }
    case '{': {
      const result = readBracedComment(pgnText, index);
      return { tokens: [result.token], nextIndex: result.nextIndex };
    }
    case '(':
      return { tokens: [{ type: 'varOpen', value: '(' }], nextIndex: index + 1 };
    case ')':
      return { tokens: [{ type: 'varClose', value: ')' }], nextIndex: index + 1 };
    case '$': {
      const result = readNagToken(pgnText, index);
      return { tokens: [result.token], nextIndex: result.nextIndex };
    }
    default:
      return readWordTokens(pgnText, index);
  }
}

/**
 * Splits PGN text into headers, moves, comments, variations, annotations, and results.
 *
 * @param pgnText - Raw PGN content to scan from start to end.
 * @returns Tokens in source order. Never throws on malformed input; truncated or
 * invalid tag pairs and stray closing delimiters (`]`, `}`) are skipped so tokenization
 * can continue.
 *
 * @remarks
 * Runs in linear time with respect to `pgnText.length`: tag matching uses disjoint
 * regex alternatives and trailing glyph detection scans backwards without regexes.
 *
 * @example
 * ```ts
 * const tokens = tokenizePgn('[Red "Alice"] 1. C2=5! *');
 * // [{ type: 'tag', ... }, { type: 'moveNumber', value: '1.' }, ...]
 * ```
 */
export function tokenizePgn(pgnText: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;

  while (index < pgnText.length) {
    const result = readNextTokens(pgnText, index);
    tokens.push(...result.tokens);
    index = result.nextIndex;
  }

  return tokens;
}
