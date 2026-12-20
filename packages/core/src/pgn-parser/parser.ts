/**
 * Parses tokenized Xiangqi PGN into headers and a branching move tree.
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
import { tokenizePgn, type Token } from './tokenizer';
import { ParsedPgn, ParsePgnOptions, PgnMoveNode } from './types';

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
