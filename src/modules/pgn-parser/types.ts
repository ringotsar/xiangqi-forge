import { Move, PieceColor, PgnMetadata } from '../xiangqi-core/types';

export interface PgnMoveNode {
  id: string;
  ply: number;
  moveNumber: number;
  turn: PieceColor;
  rawMove: string;
  move: Move;
  comment?: string | undefined;
  nags: string[];
  parentId: string | null;
  children: PgnMoveNode[]; // children[0] is mainline, others are subvariations
}

export interface ParsedPgn {
  headers: Record<string, string>;
  metadata: PgnMetadata;
  rootMoves: PgnMoveNode[]; // First moves (usually 1. move by Red)
  allNodes: Map<string, PgnMoveNode>;
  mainLine: PgnMoveNode[];
  initialFen: string;
  errors: string[];
  warnings: string[];
}

export interface ParsePgnOptions {
  strictLegality?: boolean | undefined;
}
