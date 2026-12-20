/**
 * Tokenizes Xiangqi PGN text into tags, moves, comments, variations, annotations, and results.
 *
 * @remarks
 * Keeps tag values single-line and preserves escaped quotes/backslashes as well as
 * unescaped backslashes found in third-party PGN files.
 *
 * @packageDocumentation
 */

/**
 * Single lexical token produced from raw PGN text.
 */
export interface Token {
  type: 'tag' | 'moveNumber' | 'move' | 'comment' | 'varOpen' | 'varClose' | 'nag' | 'result';
  value: string;
  tagName?: string;
  tagValue?: string;
}

const TAG_PAIR_REGEX = /^\s*(\w+)\s+"((?:\\.|[^"\\])*)"\s*$/;
const MOVE_NUMBER_REGEX = /^\d+\.+$/;
const NUMERIC_NAG_REGEX = /^\$\d+$/;
const DIGIT_REGEX = /\d/;
const RESULT_TOKENS = new Set(['1-0', '0-1', '1/2-1/2', '*']);
const WORD_DELIMITERS = new Set(['[', ']', '{', '}', '(', ')', ';', '%']);

function readLineComment(pgnText: string, start: number): { token: Token; nextIndex: number } {
  let comment = '';
  let index = start + 1;
  while (index < pgnText.length && pgnText[index] !== '\n' && pgnText[index] !== '\r') {
    comment += pgnText[index];
    index++;
  }
  return { token: { type: 'comment', value: comment.trim() }, nextIndex: index };
}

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

function readTagToken(pgnText: string, start: number): { token: Token | null; nextIndex: number } {
  const { tagContent, nextIndex, closed } = readRawTagContent(pgnText, start);
  if (!closed) {
    return { token: null, nextIndex };
  }

  // Disjoint alternatives keep matching linear while still accepting
  // unescaped backslashes from third-party PGNs (e.g. Windows paths).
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

function readNagToken(pgnText: string, start: number): { token: Token; nextIndex: number } {
  let nag = '$';
  let index = start + 1;
  while (index < pgnText.length && DIGIT_REGEX.test(pgnText[index] ?? '')) {
    nag += pgnText[index];
    index++;
  }
  return { token: { type: 'nag', value: nag }, nextIndex: index };
}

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

function readWordTokens(pgnText: string, start: number): { tokens: Token[]; nextIndex: number } {
  let word = '';
  let index = start;
  while (index < pgnText.length) {
    const ch = pgnText[index] ?? '';
    if (/\s/.test(ch) || WORD_DELIMITERS.has(ch)) break;
    word += ch;
    index++;
  }
  return { tokens: word ? classifyWordTokens(word) : [], nextIndex: index };
}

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
 * @param pgnText PGN content to tokenize.
 * @returns Tokens in source order; malformed or incomplete tokens are skipped where possible.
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
