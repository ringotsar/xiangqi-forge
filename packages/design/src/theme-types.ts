/**
 * Declares the portable data shapes shared by board and piece theme catalogs.
 *
 * @remarks
 * Kept free of React, DOM, storage, and catalog data so apps, renderers,
 * and validators can depend on the shapes without pulling UI or catalog code.
 *
 * @packageDocumentation
 */

/** Visual representation used to draw Xiangqi pieces. */
export type PieceStyleMode = 'traditional' | 'western' | 'icons';

/** Categories available when browsing board and piece themes. */
export type ThemeCategory = 'chinese' | 'western' | 'fantasy' | 'personalized';

/** Platform rendering capabilities a board or piece theme may rely on. */
export type ThemeFeatureCapability = 'svg-filter' | 'custom-font' | 'bitmap-texture';

/** Fill and stroke pair used to render one board overlay or annotation layer. */
export interface OverlayColorPair {
  readonly fill: string;
  readonly stroke: string;
}

/** Semantic color tokens for every board highlight and tactical overlay role. */
export interface BoardOverlayTokens {
  readonly lastMoveFrom: OverlayColorPair;
  readonly lastMoveTo: OverlayColorPair;
  readonly checkWarning: OverlayColorPair;
  readonly selectedSquare: OverlayColorPair;
  readonly legalTargetQuiet: OverlayColorPair;
  readonly legalTargetCapture: OverlayColorPair;
  readonly pvArrow: OverlayColorPair;
}

/** Color, decoration, and capability settings for one board theme. */
export interface BoardTheme {
  id: string;
  name: string;
  category: 'chinese' | 'western' | 'fantasy';
  description?: string;
  boardBg: string;
  bgGradient: [string, string, string, string];
  boardBorder: string;
  borderTrim?: string;
  gridLine: string;
  riverText: string;
  riverLabel?: { left: string; right: string };
  palaceLine: string;
  coordColor: string;
  markerColor?: string;
  lastMoveHighlight: string;
  checkAura: string;
  isChildDrawing?: boolean;
  requiredFeatures?: readonly ThemeFeatureCapability[];
  overlays?: Partial<BoardOverlayTokens>;
}

/** Piece rendering styles, colors, and capability settings for one piece theme. */
export interface PieceTheme {
  id: string;
  name: string;
  category: 'chinese' | 'western' | 'fantasy';
  description?: string;
  styleMode: PieceStyleMode;
  iconSet?: 'chess' | 'child-drawing';
  fontFamily?: string;
  // Red piece styling
  redDiscGradient: [string, string, string, string];
  redRimColor: string;
  redTextColor: string;
  redTextShadow: string;
  // Black piece styling
  blackDiscGradient: [string, string, string, string];
  blackRimColor: string;
  blackTextColor: string;
  blackTextShadow: string;
  highlightColor?: string;
  requiredFeatures?: readonly ThemeFeatureCapability[];
}

/** Pairing of a board and piece theme shown as one selectable preset. */
export interface ThemePreset {
  id: string;
  name: string;
  category: 'chinese' | 'western' | 'fantasy';
  description: string;
  boardThemeId: string;
  pieceThemeId: string;
  badge?: string;
}

/** Persisted selection of the active board theme and piece theme. */
export interface BoardPieceThemeState {
  category: ThemeCategory;
  presetId: string | null;
  boardThemeId: string;
  pieceThemeId: string;
}
