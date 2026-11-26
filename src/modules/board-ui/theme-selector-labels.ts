/**
 * Display-label resolvers of the appearance window.
 *
 * @remarks
 * Presentation helpers shared by the theme selector and its sub-panels: each
 * resolves copy through the i18n translate function, so no display label is
 * hardcoded in components.
 *
 * @packageDocumentation
 */
import { useI18n } from '../i18n';

/** Label resolvers bound to the current language. */
export interface ThemeLabels {
  getPresetName: (preset: { id: string; name: string }) => string;
  getPresetDesc: (preset: { id: string; description: string }) => string;
  getPresetBadge: (preset: { id: string; badge?: string }) => string | undefined;
  getBoardName: (board: { id: string; name: string }) => string;
  getPieceName: (piece: { id: string; name: string }) => string;
}

/** Builds the theme-label resolvers of the current language. */
export function useThemeLabels(): ThemeLabels {
  const { t } = useI18n();
  return {
    getPresetName: (preset) => t(`themeModal.presets.${preset.id}.name`),
    getPresetDesc: (preset) => t(`themeModal.presets.${preset.id}.description`),
    getPresetBadge: (preset) =>
      preset.badge ? t(`themeModal.presets.${preset.id}.badge`) : undefined,
    getBoardName: (board) => t(`themeModal.boards.${board.id}.name`),
    getPieceName: (piece) => t(`themeModal.pieces.${piece.id}.name`),
  };
}
