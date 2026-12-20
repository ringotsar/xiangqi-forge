/**
 * Tokenizes and parses Xiangqi PGN into headers and a branching move tree.
 *
 * @remarks
 * This module owns text-to-domain conversion only: file access and user-facing
 * error presentation belong to the importing UI.
 *
 * @packageDocumentation
 */
import { XiangqiGame } from '../xiangqi-core/game';
import { INITIAL_XIANGQI_FEN } from '../xiangqi-core/constants';
import { PgnMetadata, PgnMetadataSchema } from '../xiangqi-core/types';
import { ParsedPgn, ParsePgnOptions, PgnMoveNode } from './types';

interface Token {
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

interface ParseFrame {
  game: XiangqiGame;
  currentNode: PgnMoveNode | null;
  parentForNext: PgnMoveNode | null;
}

interface ParseContext {
  baseGame: XiangqiGame;
  strict: boolean;
  errors: string[];
  warnings: string[];
  rootMoves: PgnMoveNode[];
  allNodes: Map<string, PgnMoveNode>;
  stack: ParseFrame[];
  nodeIdCounter: number;
  pendingComment: string | undefined;
  pendingNags: string[];
}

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

/**
 * Converts standard numeric annotation glyphs to their symbolic forms.
 *
 * @param nag Numeric or symbolic annotation glyph.
 * @returns The matching symbol for `$1` through `$6`, or the original value otherwise.
 */
export function normalizeNagSymbol(nag: string): string {
  switch (nag) {
    case '$1':
      return '!';
    case '$2':
      return '?';
    case '$3':
      return '!!';
    case '$4':
      return '??';
    case '$5':
      return '!?';
    case '$6':
      return '?!';
    default:
      return nag;
  }
}

function extractHeaders(tokens: Token[]): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const token of tokens) {
    if (token.type === 'tag' && token.tagName && token.tagValue !== undefined) {
      headers[token.tagName] = token.tagValue;
    }
  }
  return headers;
}

function buildMetadata(headers: Record<string, string>): PgnMetadata {
  const rawMeta: Record<string, string | undefined> = {
    event: headers['Event'],
    site: headers['Site'],
    date: headers['Date'],
    round: headers['Round'],
    red: headers['Red'] || headers['White'],
    redElo: headers['WhiteElo'] || headers['RedElo'],
    black: headers['Black'],
    blackElo: headers['BlackElo'],
    result: headers['Result'],
    fen: headers['FEN'],
    variant: headers['Variant'] || 'xiangqi',
    redType: headers['RedType'] || headers['WhiteType'],
    whiteType: headers['WhiteType'] || headers['RedType'],
    blackType: headers['BlackType'],
    redEngine: headers['RedEngine'] || headers['WhiteEngine'],
    whiteEngine: headers['WhiteEngine'] || headers['RedEngine'],
    blackEngine: headers['BlackEngine'],
    redTitle: headers['RedTitle'] || headers['WhiteTitle'],
    whiteTitle: headers['WhiteTitle'] || headers['RedTitle'],
    blackTitle: headers['BlackTitle'],
  };

  for (const key of Object.keys(rawMeta)) {
    if (rawMeta[key] === undefined) delete rawMeta[key];
  }

  const metaParse = PgnMetadataSchema.safeParse(rawMeta);
  if (metaParse.success) {
    return metaParse.data;
  }

  return {
    event: 'Xiangqi Game',
    site: 'Xiangqi Forge',
    date: new Date().toISOString().slice(0, 10),
    round: '1',
    red: 'Rouge',
    black: 'Noir',
    result: '*',
    variant: 'xiangqi',
  };
}

function createBaseGame(initialFen: string, errors: string[]): XiangqiGame {
  try {
    return new XiangqiGame(initialFen);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    errors.push(`Position FEN initiale invalide: ${message}`);
    return new XiangqiGame(INITIAL_XIANGQI_FEN);
  }
}

function appendCommentToken(context: ParseContext, comment: string): void {
  const top = context.stack.at(-1);
  if (!top) return;
  if (top.currentNode) {
    top.currentNode.comment = top.currentNode.comment
      ? `${top.currentNode.comment}\n${comment}`
      : comment;
  } else {
    context.pendingComment = context.pendingComment
      ? `${context.pendingComment}\n${comment}`
      : comment;
  }
}

function appendNagToken(context: ParseContext, rawNag: string): void {
  const top = context.stack.at(-1);
  if (!top) return;
  const normalizedNag = normalizeNagSymbol(rawNag);
  if (top.currentNode) {
    top.currentNode.nags.push(normalizedNag);
  } else {
    context.pendingNags.push(normalizedNag);
  }
}

function openVariationFrame(context: ParseContext): void {
  const top = context.stack.at(-1);
  if (!top) return;
  // Fork from the parent of the current node, or from the root if at start of line.
  const parentNode = top.currentNode?.parentId
    ? (context.allNodes.get(top.currentNode.parentId) ?? null)
    : null;

  const branchGame = context.baseGame.clone();
  if (parentNode) {
    const path: PgnMoveNode[] = [];
    let curr: PgnMoveNode | null = parentNode;
    while (curr) {
      path.unshift(curr);
      curr = curr.parentId ? (context.allNodes.get(curr.parentId) ?? null) : null;
    }
    for (const node of path) {
      branchGame.makeMove(node.move.from, node.move.to);
    }
  }

  context.stack.push({
    game: branchGame,
    currentNode: null,
    parentForNext: parentNode,
  });
}

function applyMoveToken(context: ParseContext, rawMove: string): void {
  const top = context.stack.at(-1);
  if (!top) return;
  const turn = top.game.getTurn();
  const ply = top.game.getHistory().length + 1;
  const moveNumber = Math.floor((ply - 1) / 2) + 1;

  const appliedMove = top.game.makeMoveByNotation(rawMove);
  if (!appliedMove) {
    const errorMsg = `Coup illégal ou non reconnu au demi-coup (ply) ${ply} [${turn}]: "${rawMove}"`;
    if (context.strict) {
      context.errors.push(errorMsg);
    } else {
      context.warnings.push(errorMsg);
    }
    return;
  }

  const newNodeId = `node_${++context.nodeIdCounter}`;
  const parentId = top.currentNode ? top.currentNode.id : (top.parentForNext?.id ?? null);

  const newNode: PgnMoveNode = {
    id: newNodeId,
    ply,
    moveNumber,
    turn,
    rawMove,
    move: appliedMove,
    comment: context.pendingComment,
    nags: context.pendingNags,
    parentId,
    children: [],
  };

  context.pendingComment = undefined;
  context.pendingNags = [];
  context.allNodes.set(newNodeId, newNode);

  if (parentId) {
    context.allNodes.get(parentId)?.children.push(newNode);
  } else {
    context.rootMoves.push(newNode);
  }

  top.currentNode = newNode;
  top.parentForNext = null;
}

function extractMainLine(rootMoves: PgnMoveNode[]): PgnMoveNode[] {
  const mainLine: PgnMoveNode[] = [];
  let curr = rootMoves[0];
  while (curr) {
    mainLine.push(curr);
    curr = curr.children[0];
  }
  return mainLine;
}

/**
 * Parses a Xiangqi PGN document into headers, a move tree, and its main line.
 *
 * @param pgnText PGN text containing optional headers and move text.
 * @param options Parsing options, including whether illegal moves are errors or warnings.
 * @returns Parsed metadata and move tree, with parse issues reported in `errors` and `warnings`.
 * @remarks
 * An invalid initial FEN is reported in `errors`; parsing continues from the standard
 * starting position. Invalid moves are skipped and reported according to `strictLegality`.
 */
export function parsePgn(pgnText: string, options: ParsePgnOptions = {}): ParsedPgn {
  const errors: string[] = [];
  const warnings: string[] = [];
  const tokens = tokenizePgn(pgnText);
  const headers = extractHeaders(tokens);
  const initialFen = headers['FEN'] || INITIAL_XIANGQI_FEN;
  const metadata = buildMetadata(headers);
  const baseGame = createBaseGame(initialFen, errors);

  const context: ParseContext = {
    baseGame,
    strict: options.strictLegality ?? false,
    errors,
    warnings,
    rootMoves: [],
    allNodes: new Map<string, PgnMoveNode>(),
    stack: [{ game: baseGame.clone(), currentNode: null, parentForNext: null }],
    nodeIdCounter: 0,
    pendingComment: undefined,
    pendingNags: [],
  };

  for (const token of tokens) {
    switch (token.type) {
      case 'comment':
        appendCommentToken(context, token.value);
        break;
      case 'nag':
        appendNagToken(context, token.value);
        break;
      case 'varOpen':
        openVariationFrame(context);
        break;
      case 'varClose':
        if (context.stack.length > 1) context.stack.pop();
        break;
      case 'move':
        applyMoveToken(context, token.value);
        break;
      case 'tag':
      case 'moveNumber':
      case 'result':
        break;
    }
  }

  return {
    headers,
    metadata,
    rootMoves: context.rootMoves,
    allNodes: context.allNodes,
    mainLine: extractMainLine(context.rootMoves),
    initialFen,
    errors: context.errors,
    warnings: context.warnings,
  };
}
