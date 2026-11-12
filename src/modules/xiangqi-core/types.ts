/**
 * Defines shared data shapes and PGN metadata validation for Xiangqi core logic.
 *
 * @remarks
 * Keep these contracts framework-agnostic so rules, parsers, and UI can share
 * them without introducing runtime side effects.
 *
 * @packageDocumentation
 */
import { z } from 'zod';
import type { GameStatus, GameTermination } from './termination';

export * from './termination';

/** Identifies one of the two Xiangqi sides. */
export type PieceColor = 'red' | 'black';

/** Identifies a general, advisor, elephant, horse, rook, cannon, or soldier. */
export type PieceType = 'k' | 'a' | 'e' | 'h' | 'r' | 'c' | 'p';

/** Zero-based location on the Xiangqi board. */
export interface Position {
  col: number; // 0 to 8 (a to i)
  row: number; // 0 to 9 (0 is Red back rank, 9 is Black back rank)
}

/** A colored Xiangqi piece with a stable identifier. */
export interface Piece {
  type: PieceType;
  color: PieceColor;
  id: string;
}

/** A played move, including its notation and resulting position metadata. */
export interface Move {
  from: Position;
  to: Position;
  piece: Piece;
  captured?: Piece | undefined;
  uci: string;         // Standard 1-based (e.g. b1c3) or 0-based
  uciRaw?: string | undefined;      // As entered if parsed from PGN
  wxf: string;         // World Xiangqi Federation (e.g. C2.5, H2+3)
  chinese: string;     // Traditional Chinese notation (e.g. 炮二平五)
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  fenAfter: string;
}

/** Complete serializable state of a Xiangqi game at a particular ply. */
export interface XiangqiGameState {
  board: (Piece | null)[][]; // 10 rows (0..9) x 9 columns (0..8)
  turn: PieceColor;
  fullMoveNumber: number;
  halfMoveClock: number;
  history: Move[];
  fen: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  canClaim60MovesDraw?: boolean | undefined;
  status: GameStatus;
  termination: GameTermination | null;
}

/**
 * Validates PGN metadata and supplies defaults for omitted standard headers.
 *
 * @remarks
 * The schema accepts both legacy White and Xiangqi Red header fields in the parser.
 */
export const PgnMetadataSchema = z.object({
  event: z.string().default('Xiangqi Game'),
  site: z.string().default('Xiangqi Forge'),
  date: z.string().default(() => new Date().toISOString().slice(0, 10)),
  round: z.string().default('1'),
  red: z.string().default('Rouge'),
  redElo: z.string().optional(),
  black: z.string().default('Noir'),
  blackElo: z.string().optional(),
  result: z.string().default('*'),
  fen: z.string().optional(),
  variant: z.string().default('xiangqi'),
  redType: z.string().optional(),
  whiteType: z.string().optional(),
  blackType: z.string().optional(),
  redEngine: z.string().optional(),
  whiteEngine: z.string().optional(),
  blackEngine: z.string().optional(),
  redTitle: z.string().optional(),
  whiteTitle: z.string().optional(),
  blackTitle: z.string().optional(),
});

/** Metadata shape inferred from {@link PgnMetadataSchema}. */
export type PgnMetadata = z.infer<typeof PgnMetadataSchema>;
