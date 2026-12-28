/**
 * Shares the colour palette of the child-drawing piece icon set.
 *
 * @remarks
 * Visual asset helper only; piece identity stays in the Xiangqi core.
 *
 * @packageDocumentation
 */

/** Marker colours used by every child-drawing piece of one side. */
export interface ChildDrawingPalette {
  /** True when the piece belongs to the red side. */
  isRed: boolean;
  /** Main outline colour (red or blue marker). */
  strokeColor: string;
  /** Brighter fill used for cushions, cheeks and accents. */
  accentColor: string;
  /** Pale tint used for soft fills. */
  lightTint: string;
}

/**
 * Resolves the palette from the piece side, falling back to a heuristic on the
 * disc colour when the side is unknown.
 */
export function resolveChildDrawingPalette(
  color: string,
  pieceColor: 'red' | 'black' | undefined,
): ChildDrawingPalette {
  const isRed =
    pieceColor === 'red' ||
    color.includes('dc') ||
    color.includes('e1') ||
    color.includes('b9') ||
    color.includes('99') ||
    color.includes('a8');

  return {
    isRed,
    strokeColor: isRed ? '#dc2626' : '#2563eb',
    accentColor: isRed ? '#ef4444' : '#3b82f6',
    lightTint: isRed ? '#fee2e2' : '#dbeafe',
  };
}
