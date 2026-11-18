/**
 * Defines parsed PGN move-tree, metadata, and parser-option contracts.
 *
 * @remarks
 * These types describe parser output without introducing UI, storage, or file
 * handling dependencies.
 *
 * @packageDocumentation
 */
import { Move, PieceColor, PgnMetadata } from '../xiangqi-core/types';

/** A node in a PGN move tree, including its parent, alternatives, and annotations. */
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

/** Parsed PGN document with both the complete move tree and its primary line. */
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

/** Controls how move legality problems are reported while parsing PGN. */
export interface ParsePgnOptions {
  strictLegality?: boolean | undefined;
}
