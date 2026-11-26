/**
 * Tests the grid markings module: star points and palace diagonals.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest';
import {
  STAR_POINTS,
  palaceDiagonalLines,
  type PosToCoords,
} from '../modules/board-ui/board-grid-markings';

const grid: PosToCoords = (col, row) => ({ x: col * 10, y: row * 10 });

describe('palaceDiagonalLines', () => {
  it('computes the two crossing diagonals of the red palace (rows 0–2)', () => {
    expect(palaceDiagonalLines(grid, 'red')).toEqual([
      { x1: 30, y1: 0, x2: 50, y2: 20 },
      { x1: 50, y1: 0, x2: 30, y2: 20 },
    ]);
  });

  it('computes the two crossing diagonals of the black palace (rows 7–9)', () => {
    expect(palaceDiagonalLines(grid, 'black')).toEqual([
      { x1: 30, y1: 70, x2: 50, y2: 90 },
      { x1: 50, y1: 70, x2: 30, y2: 90 },
    ]);
  });
});

describe('STAR_POINTS', () => {
  it('marks the four cannon points with all four corners', () => {
    const cannons = STAR_POINTS.filter(
      (point) =>
        (point.col === 1 || point.col === 7) && (point.row === 2 || point.row === 7),
    );
    expect(cannons).toHaveLength(4);
    for (const point of cannons) expect(point.corners).toEqual(['tl', 'tr', 'bl', 'br']);
  });

  it('marks the soldier rows 3 and 6, edge points with two corners and inner points with four', () => {
    const soldiers = STAR_POINTS.filter((point) => point.row === 3 || point.row === 6);
    expect(soldiers).toHaveLength(10);
    for (const point of soldiers) {
      const expected = point.col === 0 || point.col === 8 ? 2 : 4;
      expect(point.corners).toHaveLength(expected);
    }
  });
});
