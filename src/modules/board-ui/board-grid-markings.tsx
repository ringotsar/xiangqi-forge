/**
 * Star-point cross markers and nine-palace diagonals of the board grid.
 *
 * @remarks
 * Pure SVG geometry for the inert grid layers: the star-point table is domain
 * data (cannon and soldier setups), the palace diagonals derive from board
 * coordinates. The parent grid owns element order and theme colors.
 *
 * @packageDocumentation
 */

/** Converts a board position (col 0..8, row 0..9) to SVG coordinates. */
export type PosToCoords = (col: number, row: number) => { x: number; y: number };

/** Marker corner identifiers around a star point. */
export type MarkerCorner = 'tl' | 'tr' | 'bl' | 'br';

/** One cross-marker point of the grid. */
export interface CrossMarkerPoint {
  col: number;
  row: number;
  corners: MarkerCorner[];
}

/** Endpoints of an SVG straight segment. */
export interface LineSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// Cross markers definition
export const STAR_POINTS: readonly CrossMarkerPoint[] = [
  // Cannons
  { col: 1, row: 2, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 7, row: 2, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 1, row: 7, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 7, row: 7, corners: ['tl', 'tr', 'bl', 'br'] },
  // Soldiers Red
  { col: 0, row: 3, corners: ['tr', 'br'] },
  { col: 2, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 4, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 6, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 8, row: 3, corners: ['tl', 'bl'] },
  // Soldiers Black
  { col: 0, row: 6, corners: ['tr', 'br'] },
  { col: 2, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 4, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 6, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
  { col: 8, row: 6, corners: ['tl', 'bl'] },
];

/**
 * Computes the two diagonals of one nine-palace.
 *
 * @param posToCoords - Converts (col, row) to SVG (x, y).
 * @param palace - `'red'` (south, rows 0–2) or `'black'` (north, rows 7–9).
 * @returns The two crossing segments, from the palace's top row to its bottom row.
 */
export function palaceDiagonalLines(
  posToCoords: PosToCoords,
  palace: 'red' | 'black',
): LineSegment[] {
  const topRow = palace === 'red' ? 0 : 7;
  const bottomRow = palace === 'red' ? 2 : 9;
  const p1 = posToCoords(3, topRow);
  const p2 = posToCoords(5, bottomRow);
  const p3 = posToCoords(5, topRow);
  const p4 = posToCoords(3, bottomRow);
  return [
    { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y },
    { x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y },
  ];
}

/** Cross-markers corner drawings at one star point. */
export function CrossMarker({
  col,
  row,
  corners,
  posToCoords,
  stroke,
}: {
  col: number;
  row: number;
  corners: readonly MarkerCorner[];
  posToCoords: PosToCoords;
  stroke: string;
}) {
  const { x, y } = posToCoords(col, row);
  const d = 4;
  const len = 7;

  return (
    <g>
      {corners.includes('tl') && (
        <path
          d={`M ${x - d - len} ${y - d} H ${x - d} V ${y - d - len}`}
          stroke={stroke}
          strokeWidth="1.5"
          fill="none"
        />
      )}
      {corners.includes('tr') && (
        <path
          d={`M ${x + d + len} ${y - d} H ${x + d} V ${y - d - len}`}
          stroke={stroke}
          strokeWidth="1.5"
          fill="none"
        />
      )}
      {corners.includes('bl') && (
        <path
          d={`M ${x - d - len} ${y + d} H ${x - d} V ${y + d + len}`}
          stroke={stroke}
          strokeWidth="1.5"
          fill="none"
        />
      )}
      {corners.includes('br') && (
        <path
          d={`M ${x + d + len} ${y + d} H ${x + d} V ${y + d + len}`}
          stroke={stroke}
          strokeWidth="1.5"
          fill="none"
        />
      )}
    </g>
  );
}
