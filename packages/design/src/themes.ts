/**
 * Defines portable board and piece theme catalogs, presets, capabilities, and resolvers.
 *
 * @remarks
 * Kept free of React, DOM, storage, and platform APIs so web and future native
 * renderers share one source of truth for visual theme tokens.
 *
 * @packageDocumentation
 */
import themesCatalog from './data/themes.json';
import type {
  BoardTheme,
  PieceStyleMode,
  PieceTheme,
  ThemeFeatureCapability,
  ThemePreset,
} from './theme-types';
import { ALL_PRESETS } from './theme-presets';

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
} from './theme-types';
export { ALL_PRESETS, CHINESE_PRESETS, FANTASY_PRESETS, WESTERN_PRESETS } from './theme-presets';
export {
  CRIMSON_BOARD_OVERLAY_TOKENS,
  DARK_BOARD_OVERLAY_TOKENS,
  DEFAULT_BOARD_OVERLAY_TOKENS,
  LIGHT_BOARD_OVERLAY_TOKENS,
  MEDIUM_BOARD_OVERLAY_TOKENS,
  WARM_DARK_BOARD_OVERLAY_TOKENS,
  computeContrastRatio,
  computeRelativeLuminance,
  resolveBoardOverlayTokens,
} from './overlay-tokens';

type BuiltinCategory = BoardTheme['category'];

interface RawBoardTheme {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly description?: string;
  readonly boardBg: string;
  readonly bgGradient: readonly string[];
  readonly boardBorder: string;
  readonly borderTrim?: string;
  readonly gridLine: string;
  readonly riverText: string;
  readonly riverLabel?: { readonly left: string; readonly right: string };
  readonly palaceLine: string;
  readonly coordColor: string;
  readonly markerColor?: string;
  readonly lastMoveHighlight: string;
  readonly checkAura: string;
  readonly isChildDrawing?: boolean;
  readonly requiredFeatures?: readonly string[];
}

interface RawPieceColors {
  readonly redDiscGradient: readonly string[];
  readonly redRimColor: string;
  readonly redTextColor: string;
  readonly redTextShadow: string;
  readonly blackDiscGradient: readonly string[];
  readonly blackRimColor: string;
  readonly blackTextColor: string;
  readonly blackTextShadow: string;
  readonly highlightColor?: string;
}

interface RawPieceTheme extends Partial<RawPieceColors> {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly description?: string;
  readonly styleMode: string;
  readonly iconSet?: string;
  readonly fontFamily?: string;
  readonly useWoodColors?: boolean;
  readonly requiredFeatures?: readonly string[];
}

const toCategory = (value: string): BuiltinCategory => {
  if (value === 'chinese' || value === 'western' || value === 'fantasy') return value;
  throw new Error(`Unsupported theme category: ${value}`);
};

const toStyleMode = (value: string): PieceStyleMode => {
  if (value === 'traditional' || value === 'western' || value === 'icons') return value;
  throw new Error(`Unsupported piece styleMode: ${value}`);
};

const toIconSet = (value: string): NonNullable<PieceTheme['iconSet']> => {
  if (value === 'chess' || value === 'child-drawing') return value;
  throw new Error(`Unsupported piece iconSet: ${value}`);
};

const toColorStops = (
  colors: readonly string[],
  label: string,
): [string, string, string, string] => {
  const [c0, c1, c2, c3] = colors;
  if (c0 === undefined || c1 === undefined || c2 === undefined || c3 === undefined) {
    throw new Error(`Expected 4 gradient stops for ${label}`);
  }
  return [c0, c1, c2, c3];
};

const toCapabilities = (values: readonly string[]): ThemeFeatureCapability[] =>
  values.map((value) => {
    if (value === 'svg-filter' || value === 'custom-font' || value === 'bitmap-texture') {
      return value;
    }
    throw new Error(`Unsupported theme capability: ${value}`);
  });

const toBoardTheme = (raw: RawBoardTheme): BoardTheme => ({
  id: raw.id,
  name: raw.name,
  category: toCategory(raw.category),
  ...(raw.description !== undefined ? { description: raw.description } : {}),
  boardBg: raw.boardBg,
  bgGradient: toColorStops(raw.bgGradient, `${raw.id}.bgGradient`),
  boardBorder: raw.boardBorder,
  ...(raw.borderTrim !== undefined ? { borderTrim: raw.borderTrim } : {}),
  gridLine: raw.gridLine,
  riverText: raw.riverText,
  ...(raw.riverLabel !== undefined
    ? { riverLabel: { left: raw.riverLabel.left, right: raw.riverLabel.right } }
    : {}),
  palaceLine: raw.palaceLine,
  coordColor: raw.coordColor,
  ...(raw.markerColor !== undefined ? { markerColor: raw.markerColor } : {}),
  lastMoveHighlight: raw.lastMoveHighlight,
  checkAura: raw.checkAura,
  ...(raw.isChildDrawing !== undefined ? { isChildDrawing: raw.isChildDrawing } : {}),
  ...(raw.requiredFeatures !== undefined
    ? { requiredFeatures: toCapabilities(raw.requiredFeatures) }
    : {}),
});

const WOOD_COLORS: RawPieceColors = themesCatalog.woodPieceColors;

const requireColorString = (value: string | undefined, label: string): string => {
  if (!value) {
    throw new Error(`Missing required color string for ${label}`);
  }
  return value;
};

const toPieceTheme = (raw: RawPieceTheme): PieceTheme => {
  const colors: RawPieceColors = raw.useWoodColors
    ? WOOD_COLORS
    : {
        redDiscGradient: raw.redDiscGradient ?? [],
        redRimColor: requireColorString(raw.redRimColor, `${raw.id}.redRimColor`),
        redTextColor: requireColorString(raw.redTextColor, `${raw.id}.redTextColor`),
        redTextShadow: requireColorString(raw.redTextShadow, `${raw.id}.redTextShadow`),
        blackDiscGradient: raw.blackDiscGradient ?? [],
        blackRimColor: requireColorString(raw.blackRimColor, `${raw.id}.blackRimColor`),
        blackTextColor: requireColorString(raw.blackTextColor, `${raw.id}.blackTextColor`),
        blackTextShadow: requireColorString(raw.blackTextShadow, `${raw.id}.blackTextShadow`),
        ...(raw.highlightColor !== undefined ? { highlightColor: raw.highlightColor } : {}),
      };

  return {
    id: raw.id,
    name: raw.name,
    category: toCategory(raw.category),
    ...(raw.description !== undefined ? { description: raw.description } : {}),
    styleMode: toStyleMode(raw.styleMode),
    ...(raw.iconSet !== undefined ? { iconSet: toIconSet(raw.iconSet) } : {}),
    ...(raw.fontFamily !== undefined ? { fontFamily: raw.fontFamily } : {}),
    redDiscGradient: toColorStops(colors.redDiscGradient, `${raw.id}.redDiscGradient`),
    redRimColor: colors.redRimColor,
    redTextColor: colors.redTextColor,
    redTextShadow: colors.redTextShadow,
    blackDiscGradient: toColorStops(colors.blackDiscGradient, `${raw.id}.blackDiscGradient`),
    blackRimColor: colors.blackRimColor,
    blackTextColor: colors.blackTextColor,
    blackTextShadow: colors.blackTextShadow,
    ...(colors.highlightColor !== undefined ? { highlightColor: colors.highlightColor } : {}),
    ...(raw.requiredFeatures !== undefined
      ? { requiredFeatures: toCapabilities(raw.requiredFeatures) }
      : {}),
  };
};

/** Classic wood board theme used as the board-theme fallback. */
export const CLASSIC_WOOD_BOARD: BoardTheme = toBoardTheme(themesCatalog.classicWoodBoard);

/** Built-in board themes indexed by theme ID. */
export const BOARD_THEMES: Record<string, BoardTheme> = Object.fromEntries(
  [CLASSIC_WOOD_BOARD, ...themesCatalog.boards.map(toBoardTheme)].map((theme) => [theme.id, theme]),
);

/** Traditional wood piece theme used as the piece-theme fallback. */
export const DEFAULT_PIECE_THEME: PieceTheme = toPieceTheme(themesCatalog.traditionalWoodPiece);

/** Built-in piece themes indexed by theme ID. */
export const PIECE_THEMES: Record<string, PieceTheme> = Object.fromEntries(
  [DEFAULT_PIECE_THEME, ...themesCatalog.pieces.map(toPieceTheme)].map((theme) => [
    theme.id,
    theme,
  ]),
);

/** Looks up a board theme, falling back to the classic wood board for unknown IDs. */
export function getBoardTheme(id: string): BoardTheme {
  return BOARD_THEMES[id] ?? CLASSIC_WOOD_BOARD;
}

/** Looks up a piece theme, falling back to traditional wood pieces for unknown IDs. */
export function getPieceTheme(id: string): PieceTheme {
  return PIECE_THEMES[id] ?? DEFAULT_PIECE_THEME;
}

/** Finds a built-in theme preset by ID. */
export function getPreset(id: string): ThemePreset | undefined {
  return ALL_PRESETS.find((p) => p.id === id);
}

/**
 * Returns the platform capabilities required to render a board theme cleanly.
 *
 * @param theme - Board theme descriptor.
 * @returns Deduplicated capability list in declaration order.
 */
export function getBoardThemeCapabilities(theme: BoardTheme): ThemeFeatureCapability[] {
  const capabilities = new Set<ThemeFeatureCapability>(theme.requiredFeatures ?? []);
  if (theme.isChildDrawing) {
    capabilities.add('svg-filter');
  }
  return [...capabilities];
}

/**
 * Returns the platform capabilities required to render a piece theme cleanly.
 *
 * @param theme - Piece theme descriptor.
 * @returns Deduplicated capability list in declaration order.
 */
export function getPieceThemeCapabilities(theme: PieceTheme): ThemeFeatureCapability[] {
  return [...new Set<ThemeFeatureCapability>(theme.requiredFeatures ?? [])];
}
