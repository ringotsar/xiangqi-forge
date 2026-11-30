/**
 * Defines semantic board overlay tokens and resolves high-contrast palettes per board theme.
 *
 * @remarks
 * Replaces hardcoded overlay colors in board highlight renderers with a single
 * DOM-free semantic palette calibrated for WCAG 2.1 graphical contrast (>= 3:1)
 * across light, medium, warm-dark, and OLED/lacquer board themes.
 *
 * @packageDocumentation
 */
import overlayCatalog from './data/overlay-tokens.json';
import type { BoardOverlayTokens, BoardTheme } from './theme-types';

/** Semantic overlay tokens calibrated for very light boards (e.g. marble, parchment). */
export const LIGHT_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = overlayCatalog.light;

/** Semantic overlay tokens calibrated for medium-tone boards (e.g. classic wood, bamboo, jade). */
export const MEDIUM_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = overlayCatalog.medium;

/** Semantic overlay tokens calibrated for darker warm wood and leather boards. */
export const WARM_DARK_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = overlayCatalog.warmDark;

/** Semantic overlay tokens calibrated for dark neutral boards (e.g. slate OLED). */
export const DARK_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = overlayCatalog.dark;

/** Semantic overlay tokens calibrated for dark crimson lacquer boards. */
export const CRIMSON_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = overlayCatalog.crimson;

/** Default overlay palette matching the classic wood board theme. */
export const DEFAULT_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = MEDIUM_BOARD_OVERLAY_TOKENS;

const BOARD_OVERLAY_BY_ID: Readonly<Record<string, BoardOverlayTokens>> = {
  'marble-white': LIGHT_BOARD_OVERLAY_TOKENS,
  'child-drawing-board': LIGHT_BOARD_OVERLAY_TOKENS,
  'ink-parchment': LIGHT_BOARD_OVERLAY_TOKENS,
  bamboo: MEDIUM_BOARD_OVERLAY_TOKENS,
  'imperial-jade': MEDIUM_BOARD_OVERLAY_TOKENS,
  'classic-wood': MEDIUM_BOARD_OVERLAY_TOKENS,
  walnut: WARM_DARK_BOARD_OVERLAY_TOKENS,
  'vintage-leather': WARM_DARK_BOARD_OVERLAY_TOKENS,
  'slate-dark': DARK_BOARD_OVERLAY_TOKENS,
  'red-lacquer': CRIMSON_BOARD_OVERLAY_TOKENS,
};

const RGB_FUNCTION_RE =
  /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(?:\d+(?:\.\d+)?|\.\d+))?\s*\)$/i;

function parseRgbColor(color: string): [number, number, number] | null {
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const clean = trimmed.slice(1);
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      const [r, g, b] = clean.split('').map((ch) => Number.parseInt(ch + ch, 16));
      return r !== undefined && g !== undefined && b !== undefined ? [r, g, b] : null;
    }
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return [
        Number.parseInt(clean.slice(0, 2), 16),
        Number.parseInt(clean.slice(2, 4), 16),
        Number.parseInt(clean.slice(4, 6), 16),
      ];
    }
    return null;
  }

  const rgbMatch = RGB_FUNCTION_RE.exec(trimmed);
  if (!rgbMatch) return null;
  const r = Number.parseInt(rgbMatch[1] ?? '', 10);
  const g = Number.parseInt(rgbMatch[2] ?? '', 10);
  const b = Number.parseInt(rgbMatch[3] ?? '', 10);
  if (r > 255 || g > 255 || b > 255) return null;
  return [r, g, b];
}

function linearizeChannel(value255: number): number {
  const normalized = value255 / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

/**
 * Computes the WCAG 2.1 relative luminance for `#rrggbb`, `#rgb`, or `rgb(...)` / `rgba(...)` colors.
 *
 * @returns Luminance in `[0, 1]`, or `null` when the color format is unsupported.
 */
export function computeRelativeLuminance(color: string): number | null {
  const rgb = parseRgbColor(color);
  if (!rgb) return null;
  const [r, g, b] = rgb;
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

/**
 * Computes the WCAG 2.1 contrast ratio between two `#rrggbb`, `#rgb`, or `rgb(...)` / `rgba(...)` colors.
 *
 * @returns Contrast ratio in `[1, 21]`, or `null` when either color is invalid.
 */
export function computeContrastRatio(colorA: string, colorB: string): number | null {
  const lumA = computeRelativeLuminance(colorA);
  const lumB = computeRelativeLuminance(colorB);
  if (lumA === null || lumB === null) return null;
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function resolveFallbackOverlaysByLuminance(boardBg: string): BoardOverlayTokens {
  const luminance = computeRelativeLuminance(boardBg);
  if (luminance === null) return DEFAULT_BOARD_OVERLAY_TOKENS;
  if (luminance < 0.22) return DARK_BOARD_OVERLAY_TOKENS;
  if (luminance < 0.5) return WARM_DARK_BOARD_OVERLAY_TOKENS;
  if (luminance < 0.7) return MEDIUM_BOARD_OVERLAY_TOKENS;
  return LIGHT_BOARD_OVERLAY_TOKENS;
}

/**
 * Resolves the complete semantic overlay palette for a given board theme.
 *
 * @param boardTheme - Active board theme descriptor.
 * @returns Complete semantic overlay color tokens for highlights and PV arrows.
 */
export function resolveBoardOverlayTokens(boardTheme: BoardTheme): BoardOverlayTokens {
  const base =
    BOARD_OVERLAY_BY_ID[boardTheme.id] ?? resolveFallbackOverlaysByLuminance(boardTheme.boardBg);

  if (!boardTheme.overlays) {
    return base;
  }

  return {
    lastMoveFrom: boardTheme.overlays.lastMoveFrom ?? base.lastMoveFrom,
    lastMoveTo: boardTheme.overlays.lastMoveTo ?? base.lastMoveTo,
    checkWarning: boardTheme.overlays.checkWarning ?? base.checkWarning,
    selectedSquare: boardTheme.overlays.selectedSquare ?? base.selectedSquare,
    legalTargetQuiet: boardTheme.overlays.legalTargetQuiet ?? base.legalTargetQuiet,
    legalTargetCapture: boardTheme.overlays.legalTargetCapture ?? base.legalTargetCapture,
    pvArrow: boardTheme.overlays.pvArrow ?? base.pvArrow,
  };
}
