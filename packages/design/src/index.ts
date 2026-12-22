/**
 * Public entry point for `@xiangqi-forge/design`.
 *
 * @remarks
 * Exposes portable design tokens, theme catalogs, presets, capabilities, and
 * pure theme resolvers without browser, React, or native dependencies.
 *
 * @packageDocumentation
 */
export {
  ALL_PRESETS,
  BOARD_THEMES,
  CHINESE_PRESETS,
  CLASSIC_WOOD_BOARD,
  CRIMSON_BOARD_OVERLAY_TOKENS,
  DARK_BOARD_OVERLAY_TOKENS,
  DEFAULT_BOARD_OVERLAY_TOKENS,
  DEFAULT_PIECE_THEME,
  FANTASY_PRESETS,
  LIGHT_BOARD_OVERLAY_TOKENS,
  MEDIUM_BOARD_OVERLAY_TOKENS,
  PIECE_THEMES,
  WARM_DARK_BOARD_OVERLAY_TOKENS,
  WESTERN_PRESETS,
  computeContrastRatio,
  computeRelativeLuminance,
  getBoardTheme,
  getBoardThemeCapabilities,
  getPieceTheme,
  getPieceThemeCapabilities,
  getPreset,
  resolveBoardOverlayTokens,
  type BoardOverlayTokens,
  type BoardPieceThemeState,
  type BoardTheme,
  type OverlayColorPair,
  type PieceStyleMode,
  type PieceTheme,
  type ThemeCategory,
  type ThemeFeatureCapability,
  type ThemePreset,
} from './themes';

export {
  UI_INTERFACE_TOKEN_MAP,
  UI_INTERFACE_TOKENS,
  type UiInterfaceToken,
  type UiInterfaceTokenName,
} from './ui-tokens';

export {
  blendRgbaOverHex,
  classifyContrastRating,
  computeBoardLayerContrast,
  formatContrastRatioFr,
  parseRgbaString,
  resolveArrowCasing,
  thirdVariantAlpha,
  type ArrowCasingSpec,
  type BoardLayerContrastInput,
  type BoardLayerContrastResult,
  type ContrastRating,
} from './contrast';
