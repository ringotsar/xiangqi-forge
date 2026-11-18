/**
 * Canonical Xiangqi material values, starting army counts, and captured-piece analysis.
 *
 * @remarks
 * Single source of truth shared by static evaluation, game review sacrifice detection,
 * and UI capture/material displays so centipawn and pawn-point scales never diverge.
 * Pure TypeScript: contains no React, DOM, storage, or i18n dependencies.
 *
 * @packageDocumentation
 */
import type { Piece, PieceColor, PieceType } from './types';

/**
 * Canonical material value of each Xiangqi piece type in centipawns (1 soldier = 100 cp).
 *
 * @remarks
 * Matches the evaluation scale used by the in-process fallback evaluator, game review,
 * and the planned MIT Rust engine (`P=100, A=200, E=200, H=400, C=450, R=900, K=10000`).
 */
export const PIECE_CENTIPAWN_VALUES: Readonly<Record<PieceType, number>> = {
  k: 10000,
  r: 900,
  c: 450,
  h: 400,
  e: 200,
  a: 200,
  p: 100,
};

/**
 * Material values in pawn units used to calculate the displayed piece balance.
 *
 * @remarks
 * Derived directly from {@link PIECE_CENTIPAWN_VALUES} (`cp / 100`) for all capturable
 * pieces; the General (`k`) has value `0` because it is never captured in legal play
 * and is excluded from material-differential totals.
 */
export const PIECE_MATERIAL_VALUES: Readonly<Record<PieceType, number>> = {
  k: 0,
  r: PIECE_CENTIPAWN_VALUES.r / 100,
  c: PIECE_CENTIPAWN_VALUES.c / 100,
  h: PIECE_CENTIPAWN_VALUES.h / 100,
  e: PIECE_CENTIPAWN_VALUES.e / 100,
  a: PIECE_CENTIPAWN_VALUES.a / 100,
  p: PIECE_CENTIPAWN_VALUES.p / 100,
};

/** Standard starting quantity of each Xiangqi piece type per side. */
export const STARTING_PIECE_COUNTS: Readonly<Record<PieceType, number>> = {
  k: 1,
  r: 2,
  c: 2,
  h: 2,
  e: 2,
  a: 2,
  p: 5,
};

/** Capturable Xiangqi piece types sorted by descending material value. */
export const CAPTURABLE_PIECE_TYPES: readonly Exclude<PieceType, 'k'>[] = [
  'r',
  'c',
  'h',
  'e',
  'a',
  'p',
];

/** Standard sorting order for displaying pieces by descending material value. */
export const PIECE_DISPLAY_ORDER: readonly PieceType[] = [...CAPTURABLE_PIECE_TYPES, 'k'];

/** Count and pawn-unit material value of captured pieces grouped by type and side. */
export interface CapturedPieceGroup {
  type: PieceType;
  color: PieceColor;
  count: number;
  value: number;
  totalValue: number;
}

/** Material counts, captured groups, and advantage summary for both sides on a board. */
export interface MaterialAnalysis {
  redAliveCounts: Record<PieceType, number>;
  blackAliveCounts: Record<PieceType, number>;
  /** Pieces of the Red army that have been eliminated. */
  redEliminated: CapturedPieceGroup[];
  /** Pieces of the Black army that have been eliminated. */
  blackEliminated: CapturedPieceGroup[];
  /** Pieces captured by Red (eliminated Black pieces). */
  redCaptured: CapturedPieceGroup[];
  /** Pieces captured by Black (eliminated Red pieces). */
  blackCaptured: CapturedPieceGroup[];
  redMaterial: number;
  blackMaterial: number;
  /** Net pawn-unit difference (`redMaterial - blackMaterial`; positive favours Red). */
  netDiff: number;
  advantageCamp: 'red' | 'black' | 'equal';
  advantageValue: number;
}

/**
 * Computes alive counts, eliminated/captured groups, and material balance for a board.
 *
 * @param board 10×9 Xiangqi board array (read-only; never mutated).
 * @returns Structured material totals and grouped captures for both camps.
 *
 * @example
 * ```ts
 * import { parseFenToBoard } from './board';
 * import { INITIAL_XIANGQI_FEN } from './constants';
 * import { computeMaterialAnalysis } from './material';
 *
 * const analysis = computeMaterialAnalysis(parseFenToBoard(INITIAL_XIANGQI_FEN).board);
 * analysis.advantageCamp; // 'equal'
 * analysis.netDiff; // 0
 * ```
 */
export function computeMaterialAnalysis(
  board: readonly (readonly (Piece | null)[])[],
): MaterialAnalysis {
  const redAliveCounts: Record<PieceType, number> = { k: 0, r: 0, c: 0, h: 0, e: 0, a: 0, p: 0 };
  const blackAliveCounts: Record<PieceType, number> = { k: 0, r: 0, c: 0, h: 0, e: 0, a: 0, p: 0 };

  for (let r = 0; r < board.length; r++) {
    const row = board[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const piece = row[c];
      if (!piece) continue;
      if (piece.color === 'red') {
        redAliveCounts[piece.type] = (redAliveCounts[piece.type] || 0) + 1;
      } else {
        blackAliveCounts[piece.type] = (blackAliveCounts[piece.type] || 0) + 1;
      }
    }
  }

  const redEliminated: CapturedPieceGroup[] = [];
  const blackEliminated: CapturedPieceGroup[] = [];

  for (const type of PIECE_DISPLAY_ORDER) {
    const redLost = Math.max(0, STARTING_PIECE_COUNTS[type] - redAliveCounts[type]);
    if (redLost > 0) {
      const val = PIECE_MATERIAL_VALUES[type];
      redEliminated.push({
        type,
        color: 'red',
        count: redLost,
        value: val,
        totalValue: redLost * val,
      });
    }

    const blackLost = Math.max(0, STARTING_PIECE_COUNTS[type] - blackAliveCounts[type]);
    if (blackLost > 0) {
      const val = PIECE_MATERIAL_VALUES[type];
      blackEliminated.push({
        type,
        color: 'black',
        count: blackLost,
        value: val,
        totalValue: blackLost * val,
      });
    }
  }

  let redMaterial = 0;
  let blackMaterial = 0;

  for (const type of CAPTURABLE_PIECE_TYPES) {
    redMaterial += redAliveCounts[type] * PIECE_MATERIAL_VALUES[type];
    blackMaterial += blackAliveCounts[type] * PIECE_MATERIAL_VALUES[type];
  }

  redMaterial = Math.round(redMaterial * 10) / 10;
  blackMaterial = Math.round(blackMaterial * 10) / 10;
  const netDiff = Math.round((redMaterial - blackMaterial) * 10) / 10;

  let advantageCamp: 'red' | 'black' | 'equal' = 'equal';
  let advantageValue = 0;
  if (netDiff > 0) {
    advantageCamp = 'red';
    advantageValue = netDiff;
  } else if (netDiff < 0) {
    advantageCamp = 'black';
    advantageValue = Math.abs(netDiff);
  }

  return {
    redAliveCounts,
    blackAliveCounts,
    redEliminated,
    blackEliminated,
    redCaptured: blackEliminated,
    blackCaptured: redEliminated,
    redMaterial,
    blackMaterial,
    netDiff,
    advantageCamp,
    advantageValue,
  };
}
