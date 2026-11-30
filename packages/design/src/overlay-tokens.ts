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
import type { BoardOverlayTokens, BoardTheme } from './theme-types';

/** Semantic overlay tokens calibrated for very light boards (e.g. marble, parchment). */
export const LIGHT_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = {
  lastMoveFrom: { fill: 'rgba(29, 78, 216, 0.24)', stroke: '#1d4ed8' },
  lastMoveTo: { fill: 'rgba(180, 83, 9, 0.28)', stroke: '#b45309' },
  checkWarning: { fill: 'rgba(220, 38, 38, 0.28)', stroke: '#dc2626' },
  selectedSquare: { fill: 'none', stroke: '#047857' },
  legalTargetQuiet: { fill: 'rgba(3, 105, 161, 0.22)', stroke: '#0369a1' },
  legalTargetCapture: { fill: 'rgba(220, 38, 38, 0.20)', stroke: '#dc2626' },
  pvArrow: { fill: '#0e7490', stroke: '#0e7490' },
};

/** Semantic overlay tokens calibrated for medium-tone boards (e.g. classic wood, bamboo, jade). */
export const MEDIUM_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = {
  lastMoveFrom: { fill: 'rgba(30, 64, 175, 0.24)', stroke: '#1e40af' },
  lastMoveTo: { fill: 'rgba(146, 64, 14, 0.28)', stroke: '#92400e' },
  checkWarning: { fill: 'rgba(185, 28, 28, 0.30)', stroke: '#b91c1c' },
  selectedSquare: { fill: 'none', stroke: '#065f46' },
  legalTargetQuiet: { fill: 'rgba(7, 89, 133, 0.22)', stroke: '#075985' },
  legalTargetCapture: { fill: 'rgba(185, 28, 28, 0.20)', stroke: '#b91c1c' },
  pvArrow: { fill: '#155e75', stroke: '#155e75' },
};

/** Semantic overlay tokens calibrated for darker warm wood and leather boards. */
export const WARM_DARK_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = {
  lastMoveFrom: { fill: 'rgba(30, 58, 138, 0.26)', stroke: '#1e3a8a' },
  lastMoveTo: { fill: 'rgba(120, 53, 15, 0.28)', stroke: '#78350f' },
  checkWarning: { fill: 'rgba(127, 29, 29, 0.32)', stroke: '#7f1d1d' },
  selectedSquare: { fill: 'none', stroke: '#064e3b' },
  legalTargetQuiet: { fill: 'rgba(12, 74, 110, 0.24)', stroke: '#0c4a6e' },
  legalTargetCapture: { fill: 'rgba(127, 29, 29, 0.24)', stroke: '#7f1d1d' },
  pvArrow: { fill: '#164e63', stroke: '#164e63' },
};

/** Semantic overlay tokens calibrated for dark neutral boards (e.g. slate OLED). */
export const DARK_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = {
  lastMoveFrom: { fill: 'rgba(96, 165, 250, 0.28)', stroke: '#60a5fa' },
  lastMoveTo: { fill: 'rgba(251, 191, 36, 0.34)', stroke: '#fbbf24' },
  checkWarning: { fill: 'rgba(248, 113, 113, 0.34)', stroke: '#f87171' },
  selectedSquare: { fill: 'none', stroke: '#34d399' },
  legalTargetQuiet: { fill: 'rgba(56, 189, 248, 0.28)', stroke: '#38bdf8' },
  legalTargetCapture: { fill: 'rgba(248, 113, 113, 0.24)', stroke: '#f87171' },
  pvArrow: { fill: '#22d3ee', stroke: '#22d3ee' },
};

/** Semantic overlay tokens calibrated for dark crimson lacquer boards. */
export const CRIMSON_BOARD_OVERLAY_TOKENS: BoardOverlayTokens = {
  lastMoveFrom: { fill: 'rgba(56, 189, 248, 0.28)', stroke: '#38bdf8' },
  lastMoveTo: { fill: 'rgba(251, 191, 36, 0.34)', stroke: '#fbbf24' },
  checkWarning: { fill: 'rgba(253, 164, 175, 0.34)', stroke: '#fda4af' },
  selectedSquare: { fill: 'none', stroke: '#34d399' },
  legalTargetQuiet: { fill: 'rgba(125, 211, 252, 0.28)', stroke: '#7dd3fc' },
  legalTargetCapture: { fill: 'rgba(253, 164, 175, 0.26)', stroke: '#fda4af' },
  pvArrow: { fill: '#22d3ee', stroke: '#22d3ee' },
};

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

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return null;
  }
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function linearizeChannel(value255: number): number {
  const normalized = value255 / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

/**
 * Computes the WCAG 2.1 relative luminance for a `#rrggbb` hex color.
 *
 * @returns Luminance in `[0, 1]`, or `null` when the string is not a 6-digit hex color.
 */
export function computeRelativeLuminance(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb;
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

/**
 * Computes the WCAG 2.1 contrast ratio between two `#rrggbb` hex colors.
 *
 * @returns Contrast ratio in `[1, 21]`, or `null` when either color is invalid.
 */
export function computeContrastRatio(hexA: string, hexB: string): number | null {
  const lumA = computeRelativeLuminance(hexA);
  const lumB = computeRelativeLuminance(hexB);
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
