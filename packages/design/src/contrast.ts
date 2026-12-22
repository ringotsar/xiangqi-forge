/**
 * Pure WCAG 2.1 composite contrast helpers for semi-transparent board overlays
 * and arrow legibility casings.
 *
 * @remarks
 * Strictly portable and DOM-free so both the compiled design system lab and
 * unit tests share one contrast formula. Preserves `thirdVariantAlpha`
 * (`Math.round(alpha * 80) / 100`) to match the interactive charter contract
 * (`e2e/design-system.spec.ts`).
 *
 * @packageDocumentation
 */
import { computeContrastRatio, computeRelativeLuminance } from './overlay-tokens';

/** Parsed RGBA channels with alpha in `[0, 1]` and preformatted CSS string. */
export interface ArrowCasingSpec {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
  readonly css: string;
}

/** Result of evaluating an overlay layer's contrast over a board background. */
export interface BoardLayerContrastResult {
  /** Highest reliable contrast ratio (direct, or casing-assisted when enabled). */
  readonly effective: number;
  /** Direct contrast ratio between the alpha-blended layer and the board background. */
  readonly direct: number;
  /** Contrast between the layer and the blended casing (only when casing is active). */
  readonly onCasing?: number;
  /** Contrast between the blended casing and the board background (only when casing is active). */
  readonly casingOnBoard?: number;
}

/** Visual rating bucket for a graphical contrast ratio against WCAG 3.0:1. */
export type ContrastRating = 'ok' | 'warn' | 'ko';

const DARK_BOARD_LUMINANCE_THRESHOLD = 0.22;
const RGBA_RE =
  /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(\d+(?:\.\d+)?|\.\d+))?\s*\)$/i;

function parseHexChannels(hex: string): readonly [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = Number.parseInt(`${clean[0]}${clean[0]}`, 16);
    const g = Number.parseInt(`${clean[1]}${clean[1]}`, 16);
    const b = Number.parseInt(`${clean[2]}${clean[2]}`, 16);
    return [r, g, b];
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

function toHexByte(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');
}

/**
 * Extracts an opaque `#rrggbb` colour and alpha `[0, 1]` from a hex or `rgb`/`rgba` string.
 *
 * @returns Parsed `{ hex, alpha }`, or `null` when the string format is unsupported.
 */
export function parseRgbaString(
  color: string,
): { readonly hex: string; readonly alpha: number } | null {
  const trimmed = color.trim();
  const hexChannels = parseHexChannels(trimmed);
  if (hexChannels) {
    const [r, g, b] = hexChannels;
    return { hex: `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`, alpha: 1 };
  }
  const match = RGBA_RE.exec(trimmed);
  if (!match) return null;
  const r = Number.parseInt(match[1] ?? '', 10);
  const g = Number.parseInt(match[2] ?? '', 10);
  const b = Number.parseInt(match[3] ?? '', 10);
  const a = match[4] !== undefined ? Number.parseFloat(match[4]) : 1;
  if (r > 255 || g > 255 || b > 255 || Number.isNaN(a) || a < 0 || a > 1) return null;
  return { hex: `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`, alpha: a };
}

/**
 * Composites a foreground RGB colour at `alpha` over an opaque `#rrggbb` background.
 *
 * @param colorHex - Foreground colour in `#rgb` or `#rrggbb` format.
 * @param alpha - Foreground opacity in `[0, 1]`.
 * @param backgroundHex - Opaque background colour in `#rgb` or `#rrggbb` format.
 * @returns Blended `#rrggbb` hexadecimal colour.
 */
export function blendRgbaOverHex(colorHex: string, alpha: number, backgroundHex: string): string {
  const fg = parseHexChannels(colorHex);
  const bg = parseHexChannels(backgroundHex);
  if (!fg || !bg) return colorHex;
  const a = Math.max(0, Math.min(1, alpha));
  return `#${toHexByte(fg[0] * a + bg[0] * (1 - a))}${toHexByte(
    fg[1] * a + bg[1] * (1 - a),
  )}${toHexByte(fg[2] * a + bg[2] * (1 - a))}`;
}

/**
 * Chooses a high-contrast halo casing matching the board background luminance.
 *
 * @remarks
 * Dark boards (luminance `< 0.22`, such as `slate-dark` or `red-lacquer`) receive
 * a white casing; lighter boards receive a dark slate casing.
 */
export function resolveArrowCasing(boardBg: string): ArrowCasingSpec {
  const luminance = computeRelativeLuminance(boardBg) ?? 0.5;
  if (luminance < DARK_BOARD_LUMINANCE_THRESHOLD) {
    return { r: 255, g: 255, b: 255, a: 0.85, css: 'rgba(255,255,255,0.85)' };
  }
  return { r: 15, g: 23, b: 42, a: 0.55, css: 'rgba(15,23,42,0.55)' };
}

/**
 * Derives the third Multi-PV arrow opacity from the second variant opacity (`80 %`, rounded to 2 decimals).
 */
export function thirdVariantAlpha(alpha: number): number {
  return Math.round(alpha * 80) / 100;
}

/** Input parameters for {@link computeBoardLayerContrast}. */
export interface BoardLayerContrastInput {
  readonly boardBg: string;
  readonly colorHex: string;
  readonly alpha: number;
  readonly isArrow: boolean;
  readonly useCasing: boolean;
}

/**
 * Evaluates the effective WCAG 2.1 contrast ratio of an overlay layer over `boardBg`.
 *
 * @remarks
 * When `useCasing && isArrow`, the effective ratio accounts for the blended halo
 * casing via `max(direct, min(onCasing, casingOnBoard))`.
 */
export function computeBoardLayerContrast({
  boardBg,
  colorHex,
  alpha,
  isArrow,
  useCasing,
}: BoardLayerContrastInput): BoardLayerContrastResult {
  const rendered = blendRgbaOverHex(colorHex, alpha, boardBg);
  const direct = computeContrastRatio(rendered, boardBg) ?? 1;

  if (useCasing && isArrow) {
    const casing = resolveArrowCasing(boardBg);
    const casingHex = `#${toHexByte(casing.r)}${toHexByte(casing.g)}${toHexByte(casing.b)}`;
    const blendedCasing = blendRgbaOverHex(casingHex, casing.a * alpha, boardBg);
    const onCasing = computeContrastRatio(rendered, blendedCasing) ?? 1;
    const casingOnBoard = computeContrastRatio(blendedCasing, boardBg) ?? 1;
    return {
      effective: Math.max(direct, Math.min(onCasing, casingOnBoard)),
      direct,
      onCasing,
      casingOnBoard,
    };
  }

  return { effective: direct, direct };
}

/** Formats a contrast ratio using French decimal punctuation (e.g. `2,2 : 1`). */
export function formatContrastRatioFr(ratio: number): string {
  return `${ratio.toFixed(1).replace('.', ',')} : 1`;
}

/** Classifies a graphical contrast ratio against the WCAG 3.0:1 threshold. */
export function classifyContrastRating(ratio: number): ContrastRating {
  if (ratio >= 3) return 'ok';
  if (ratio >= 2) return 'warn';
  return 'ko';
}
