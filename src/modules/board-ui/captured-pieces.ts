/**
 * Computes material counts and captured-piece groups for board presentation.
 *
 * @remarks
 * The calculations are derived from the supplied board and do not mutate it or
 * own game state.
 *
 * @packageDocumentation
 */
import { Piece, PieceColor, PieceType } from '../xiangqi-core/types';
import type { SupportedLanguage } from '../i18n';
import { formatMaterialDiff } from '../i18n/formatters';

/** Material values used to calculate the displayed piece balance. */
export const PIECE_MATERIAL_VALUES: Record<PieceType, number> = {
  k: 0, // Roi / Général (non comptabilisé dans le différentiel numérique)
  r: 9, // Char / Tour
  c: 4.5, // Canon
  h: 4, // Cavalier / Cheval
  e: 2, // Éléphant
  a: 2, // Conseiller / Garde
  p: 1, // Soldat / Pion
};

/** Standard starting quantity of each Xiangqi piece type per side. */
export const STARTING_PIECE_COUNTS: Record<PieceType, number> = {
  k: 1,
  r: 2,
  c: 2,
  h: 2,
  e: 2,
  a: 2,
  p: 5,
};

/**
 * Standard sorting order for displaying captured pieces by relative value descending
 */
export const PIECE_DISPLAY_ORDER: PieceType[] = ['r', 'c', 'h', 'e', 'a', 'p', 'k'];

/** Count and material value of captured pieces grouped by type and side. */
export interface CapturedPieceGroup {
  type: PieceType;
  color: PieceColor;
  count: number;
  value: number;
  totalValue: number;
}

/** Material counts and advantage summary for both sides on a board. */
export interface MaterialAnalysis {
  redAliveCounts: Record<PieceType, number>;
  blackAliveCounts: Record<PieceType, number>;
  /** Pieces of the Red army that have been eliminated */
  redEliminated: CapturedPieceGroup[];
  /** Pieces of the Black army that have been eliminated */
  blackEliminated: CapturedPieceGroup[];
  /** Pieces captured BY Red (i.e. eliminated Black pieces) */
  redCaptured: CapturedPieceGroup[];
  /** Pieces captured BY Black (i.e. eliminated Red pieces) */
  blackCaptured: CapturedPieceGroup[];
  redMaterial: number;
  blackMaterial: number;
  /** Net difference: redMaterial - blackMaterial (>0 Red advantage, <0 Black advantage) */
  netDiff: number;
  advantageCamp: 'red' | 'black' | 'equal';
  advantageValue: number;
  /** Formatted string, e.g. "+3 pour Rouge", "+5 pour Noir", or "" */
  formattedAdvantage: string;
}

/**
 * Formats a point differential value (e.g. 3 -> "+3", 4.5 -> "+4.5" in English or "+4,5" in French).
 * Defaults to 'en' when language is omitted for backwards compatibility.
 */
export function formatDiffValue(val: number, language?: SupportedLanguage): string {
  if (language) {
    return formatMaterialDiff(val, language);
  }
  const rounded = Math.round(val * 10) / 10;
  if (rounded <= 0) return '0';
  return rounded % 1 === 0 ? `+${rounded.toFixed(0)}` : `+${rounded.toFixed(1)}`;
}

/**
 * Computes the full material analysis, eliminated and captured pieces for both camps
 */
export function computeMaterialAnalysis(
  board: (Piece | null)[][],
  language?: SupportedLanguage
): MaterialAnalysis {
  const redAliveCounts: Record<PieceType, number> = { k: 0, r: 0, c: 0, h: 0, e: 0, a: 0, p: 0 };
  const blackAliveCounts: Record<PieceType, number> = { k: 0, r: 0, c: 0, h: 0, e: 0, a: 0, p: 0 };

  for (let r = 0; r < board.length; r++) {
    const row = board[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const piece = row[c];
      if (piece) {
        if (piece.color === 'red') {
          redAliveCounts[piece.type] = (redAliveCounts[piece.type] || 0) + 1;
        } else {
          blackAliveCounts[piece.type] = (blackAliveCounts[piece.type] || 0) + 1;
        }
      }
    }
  }

  // Calculate eliminated groups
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

  // Pieces captured by Red are Black's eliminated pieces
  const redCaptured = blackEliminated;
  // Pieces captured by Black are Red's eliminated pieces
  const blackCaptured = redEliminated;

  // Material total (excluding kings)
  let redMaterial = 0;
  let blackMaterial = 0;

  for (const type of PIECE_DISPLAY_ORDER) {
    if (type === 'k') continue;
    redMaterial += redAliveCounts[type] * PIECE_MATERIAL_VALUES[type];
    blackMaterial += blackAliveCounts[type] * PIECE_MATERIAL_VALUES[type];
  }

  redMaterial = Math.round(redMaterial * 10) / 10;
  blackMaterial = Math.round(blackMaterial * 10) / 10;

  const netDiff = Math.round((redMaterial - blackMaterial) * 10) / 10;

  let advantageCamp: 'red' | 'black' | 'equal' = 'equal';
  let advantageValue = 0;
  let formattedAdvantage = '';

  if (netDiff > 0) {
    advantageCamp = 'red';
    advantageValue = netDiff;
    formattedAdvantage = `${formatDiffValue(netDiff, language)} pour Rouge`;
  } else if (netDiff < 0) {
    advantageCamp = 'black';
    advantageValue = Math.abs(netDiff);
    formattedAdvantage = `${formatDiffValue(Math.abs(netDiff), language)} pour Noir`;
  }

  return {
    redAliveCounts,
    blackAliveCounts,
    redEliminated,
    blackEliminated,
    redCaptured,
    blackCaptured,
    redMaterial,
    blackMaterial,
    netDiff,
    advantageCamp,
    advantageValue,
    formattedAdvantage,
  };
}
