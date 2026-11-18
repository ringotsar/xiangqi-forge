/**
 * Adapts canonical `xiangqi-core` material analysis and localized differential
 * formatting for web board presentation.
 *
 * @remarks
 * All piece material values, starting army counts, sorting order, and capture
 * calculations live in `@xiangqi-forge/core/xiangqi-core`; this module owns no
 * domain constants and only binds locale-aware point formatting.
 *
 * @packageDocumentation
 */
import { formatMaterialDiff, type SupportedLanguage } from '@xiangqi-forge/core/i18n';

export {
  CAPTURABLE_PIECE_TYPES,
  PIECE_CENTIPAWN_VALUES,
  PIECE_DISPLAY_ORDER,
  PIECE_MATERIAL_VALUES,
  STARTING_PIECE_COUNTS,
  computeMaterialAnalysis,
  type CapturedPieceGroup,
  type MaterialAnalysis,
} from '@xiangqi-forge/core/xiangqi-core';

/**
 * Formats a point differential value (e.g. `3` -> `"+3"`, `4.5` -> `"+4.5"` in English or `"+4,5"` in French).
 * Defaults to dot decimal notation when `language` is omitted.
 */
export function formatDiffValue(val: number, language?: SupportedLanguage): string {
  if (language) {
    return formatMaterialDiff(val, language);
  }
  const rounded = Math.round(val * 10) / 10;
  if (rounded <= 0) return '0';
  return rounded % 1 === 0 ? `+${rounded.toFixed(0)}` : `+${rounded.toFixed(1)}`;
}
