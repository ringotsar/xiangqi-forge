/**
 * Re-exports the portable board and piece theme type contracts from `@xiangqi-forge/design`.
 *
 * @remarks
 * Kept as a compatibility facade for `board-ui` callers while theme definitions
 * live in `@xiangqi-forge/design`.
 *
 * @packageDocumentation
 */
export type {
  BoardOverlayTokens,
  BoardPieceThemeState,
  BoardTheme,
  OverlayColorPair,
  PieceStyleMode,
  PieceTheme,
  ThemeCategory,
  ThemeFeatureCapability,
  ThemePreset,
} from '@xiangqi-forge/design/themes';
