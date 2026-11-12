/**
 * Re-exports the visual style and theme contracts used by board components.
 *
 * @remarks
 * This type surface keeps rendering contracts separate from game state and rules.
 *
 * @packageDocumentation
 */
/** Visual representation used to draw Xiangqi pieces. */
export type PieceStyleMode = 'traditional' | 'western' | 'icons';

/** Re-exports the board and piece theme types from the theme definitions. */
export type {
  BoardTheme,
  PieceTheme,
  ThemePreset,
  BoardPieceThemeState,
  ThemeCategory,
} from './themes';

export { CLASSIC_WOOD_BOARD as CLASSIC_WOOD_THEME } from './themes';
