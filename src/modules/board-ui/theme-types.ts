/**
 * Declares the data shapes shared by board and piece theme catalogs.
 *
 * @remarks
 * Kept free of catalog data so presets, resolvers and UI components can depend
 * on the shapes without pulling the whole theme catalog.
 *
 * @packageDocumentation
 */
import { PieceStyleMode } from './types';

/** Categories available when browsing board and piece themes. */
export type ThemeCategory = 'chinese' | 'western' | 'fantasy' | 'personalized';

/** Color and decoration settings for one board theme. */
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
}

/** Piece rendering styles and colors for one piece theme. */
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
