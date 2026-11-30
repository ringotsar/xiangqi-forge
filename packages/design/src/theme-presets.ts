/**
 * Lists the built-in board and piece theme combinations offered as presets.
 *
 * @remarks
 * Preset ids key the `themeModal.presets.<id>.*` translation entries, so adding
 * or renaming one requires the matching locale update (AGENTS.md §5.3).
 *
 * @packageDocumentation
 */
import presetCatalog from './data/theme-presets.json';
import type { ThemePreset } from './theme-types';

interface RawPreset {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly boardThemeId: string;
  readonly pieceThemeId: string;
  readonly badge?: string;
}

const buildPresets = (
  entries: readonly RawPreset[],
  category: ThemePreset['category'],
): ThemePreset[] =>
  entries.map((entry) => ({
    id: entry.id,
    name: entry.name,
    category,
    description: entry.description,
    boardThemeId: entry.boardThemeId,
    pieceThemeId: entry.pieceThemeId,
    ...(entry.badge !== undefined ? { badge: entry.badge } : {}),
  }));

/** Ready-to-use combinations of Chinese-style themes. */
export const CHINESE_PRESETS: ThemePreset[] = buildPresets(presetCatalog.chinese, 'chinese');

/** Ready-to-use combinations of Western-style themes. */
export const WESTERN_PRESETS: ThemePreset[] = buildPresets(presetCatalog.western, 'western');

/** Ready-to-use combinations of fantasy-style themes. */
export const FANTASY_PRESETS: ThemePreset[] = buildPresets(presetCatalog.fantasy, 'fantasy');

/** All built-in board and piece theme combinations. */
export const ALL_PRESETS: ThemePreset[] = [
  ...CHINESE_PRESETS,
  ...WESTERN_PRESETS,
  ...FANTASY_PRESETS,
];
