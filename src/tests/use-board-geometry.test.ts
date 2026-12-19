/**
 * Tests the board geometry conversions: board positions to SVG coordinates and
 * back, for both perspectives. The board renders from these conversions, so a
 * regression here moves every piece and every click target.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import { createBoardGeometry } from '../modules/board-ui/use-board-geometry';

describe('createBoardGeometry', () => {
  it('computes the default board picture dimensions', () => {
    const geometry = createBoardGeometry(false);

    expect(geometry.marginX).toBe(68);
    expect(geometry.marginY).toBe(68);
    expect(geometry.cellSize).toBe(56);
    expect(geometry.width).toBe(584);
    expect(geometry.height).toBe(640);
    expect(geometry.pieceRadius).toBe(24);
  });

  it('honors margin overrides', () => {
    const geometry = createBoardGeometry(false, 10, 20);

    expect(geometry.width).toBe(10 * 2 + 8 * 56);
    expect(geometry.height).toBe(20 * 2 + 9 * 56);
  });

  it('maps the red perspective: origin at the bottom-left of the picture', () => {
    const { posToCoords } = createBoardGeometry(false);

    expect(posToCoords(0, 0)).toEqual({ x: 68, y: 68 + 9 * 56 });
    expect(posToCoords(8, 9)).toEqual({ x: 68 + 8 * 56, y: 68 });
  });

  it('maps the black perspective: the board is seen from the other side', () => {
    const { posToCoords } = createBoardGeometry(true);

    expect(posToCoords(0, 0)).toEqual({ x: 68 + 8 * 56, y: 68 });
    expect(posToCoords(8, 9)).toEqual({ x: 68, y: 68 + 9 * 56 });
  });

  it('round-trips every intersection in both perspectives', () => {
    for (const isFlipped of [false, true]) {
      const { posToCoords, coordsToPos } = createBoardGeometry(isFlipped);
      for (let col = 0; col <= 8; col++) {
        for (let row = 0; row <= 9; row++) {
          const coords = posToCoords(col, row);
          expect(coordsToPos(coords.x, coords.y)).toEqual({ col, row });
        }
      }
    }
  });

  it('snaps SVG points to the nearest intersection', () => {
    const { coordsToPos } = createBoardGeometry(false);

    expect(coordsToPos(68 + 2 * 56 + 20, 68 + 3 * 56 - 20)).toEqual({ col: 2, row: 6 });
  });
});
