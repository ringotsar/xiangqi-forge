/**
 * Tests for engine best move (PV) arrow geometry calculations.
 *
 * @remarks
 * Validates piece-specific tactical trajectory alignment:
 * - Knight (Cheval / 馬) L-shaped waypoint arrow.
 * - Cannon (Canon / 炮) ballistic vault on captures (Convention A).
 * - Standard straight directional arrow for linear moves and non-captures.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import { computePvArrow } from '../modules/board-ui/pv-arrow';
import { Piece } from '@xiangqi-forge/core/xiangqi-core';

describe('Engine Best Move Arrow Geometry (computePvArrow)', () => {
  const posToCoords = (col: number, row: number) => ({
    x: 68 + col * 56,
    y: 68 + (9 - row) * 56,
  });

  const emptyBoard = (): (Piece | null)[][] => {
    return Array.from({ length: 10 }, () => Array.from({ length: 9 }, () => null));
  };

  it('returns null when pvMove is null or coordinates are identical', () => {
    const board = emptyBoard();
    expect(computePvArrow(null, board, posToCoords)).toBeNull();

    const zeroMove = {
      uci: 'e2e2',
      from: { col: 4, row: 2 },
      to: { col: 4, row: 2 },
    };
    expect(computePvArrow(zeroMove, board, posToCoords)).toBeNull();
  });

  describe('Knight (Cheval / 馬) L-shaped Arrow Trajectory', () => {
    it('produces an L-shaped path passing through the orthogonal leg pivot for horizontal 2-step moves', () => {
      const board = emptyBoard();
      // Place Red Horse at (4, 4)
      board[4]![4] = { id: 'r_h1', type: 'h', color: 'red' };

      // Horse from (4, 4) to (6, 5): 2 steps right, 1 step up -> pivot is (5, 4)
      const pvMove = {
        uci: 'e4g5',
        from: { col: 4, row: 4 },
        to: { col: 6, row: 5 },
      };

      const result = computePvArrow(pvMove, board, posToCoords);
      expect(result).not.toBeNull();
      expect(result?.type).toBe('path');

      const start = posToCoords(4, 4);
      const pivot = posToCoords(5, 4);
      const end = posToCoords(6, 5);

      expect(result?.d).toContain(`M ${start.x} ${start.y} L ${pivot.x} ${pivot.y} L `);
      expect(result?.targetX).toBe(end.x);
      expect(result?.targetY).toBe(end.y);
    });

    it('produces an L-shaped path passing through the orthogonal leg pivot for vertical 2-step moves', () => {
      const board = emptyBoard();
      board[4]![4] = { id: 'r_h1', type: 'h', color: 'red' };

      // Horse from (4, 4) to (5, 6): 1 step right, 2 steps up -> pivot is (4, 5)
      const pvMove = {
        uci: 'e4f6',
        from: { col: 4, row: 4 },
        to: { col: 5, row: 6 },
      };

      const result = computePvArrow(pvMove, board, posToCoords);
      expect(result).not.toBeNull();
      expect(result?.type).toBe('path');

      const start = posToCoords(4, 4);
      const pivot = posToCoords(4, 5);
      const end = posToCoords(5, 6);

      expect(result?.d).toContain(`M ${start.x} ${start.y} L ${pivot.x} ${pivot.y} L `);
      expect(result?.targetX).toBe(end.x);
      expect(result?.targetY).toBe(end.y);
    });

    it('routes correctly across all 8 legal knight directions', () => {
      const board = emptyBoard();
      board[4]![4] = { id: 'r_h1', type: 'h', color: 'red' };

      const directions = [
        { to: { col: 6, row: 5 }, expectedPivot: { col: 5, row: 4 } },
        { to: { col: 6, row: 3 }, expectedPivot: { col: 5, row: 4 } },
        { to: { col: 2, row: 5 }, expectedPivot: { col: 3, row: 4 } },
        { to: { col: 2, row: 3 }, expectedPivot: { col: 3, row: 4 } },
        { to: { col: 5, row: 6 }, expectedPivot: { col: 4, row: 5 } },
        { to: { col: 3, row: 6 }, expectedPivot: { col: 4, row: 5 } },
        { to: { col: 5, row: 2 }, expectedPivot: { col: 4, row: 3 } },
        { to: { col: 3, row: 2 }, expectedPivot: { col: 4, row: 3 } },
      ];

      for (const { to, expectedPivot } of directions) {
        const result = computePvArrow(
          { uci: 'move', from: { col: 4, row: 4 }, to },
          board,
          posToCoords,
        );
        expect(result?.type).toBe('path');
        const pivotCoords = posToCoords(expectedPivot.col, expectedPivot.row);
        expect(result?.d).toContain(`L ${pivotCoords.x} ${pivotCoords.y} L `);
      }
    });
  });

  describe('Cannon (Canon / 炮) Ballistic Jump Arrow (Convention A)', () => {
    it('produces a quadratic parabolic curve vaulting towards top of screen (-Y) for horizontal captures', () => {
      const board = emptyBoard();
      // Cannon at (1, 2), screen piece at (4, 2), target enemy at (7, 2)
      board[2]![1] = { id: 'r_c1', type: 'c', color: 'red' };
      board[2]![4] = { id: 'b_p1', type: 'p', color: 'black' };
      board[2]![7] = { id: 'b_r1', type: 'r', color: 'black' };

      const pvMove = {
        uci: 'b2h2',
        from: { col: 1, row: 2 },
        to: { col: 7, row: 2 },
      };

      const result = computePvArrow(pvMove, board, posToCoords);
      expect(result).not.toBeNull();
      expect(result?.type).toBe('path');

      const start = posToCoords(1, 2);
      // Under Convention A, control point Y must be strictly above start Y (smaller Y in SVG)
      // cy = start.y - 2 * 28 = start.y - 56
      const expectedCy = start.y - 56;
      expect(result?.d).toContain(`Q ${posToCoords(4, 2).x} ${expectedCy} `);
    });

    it('produces a quadratic parabolic curve vaulting towards left in ascending moves and right in descending moves for vertical captures', () => {
      const board = emptyBoard();
      // Cannon at (1, 2), screen piece at (1, 5), target enemy at (1, 9)
      board[2]![1] = { id: 'r_c1', type: 'c', color: 'red' };
      board[5]![1] = { id: 'b_p1', type: 'p', color: 'black' };
      board[9]![1] = { id: 'b_r1', type: 'r', color: 'black' };

      // 1. Ascending vertical capture: (1, 2) -> (1, 9) (vaults towards LEFT -X in SVG)
      const pvMoveAscending = {
        uci: 'b2b9',
        from: { col: 1, row: 2 },
        to: { col: 1, row: 9 },
      };

      const resultAsc = computePvArrow(pvMoveAscending, board, posToCoords);
      expect(resultAsc).not.toBeNull();
      expect(resultAsc?.type).toBe('path');

      const startAsc = posToCoords(1, 2);
      const expectedCxAsc = startAsc.x - 56;
      expect(resultAsc?.d).toContain(`Q ${expectedCxAsc} `);

      // 2. Descending vertical capture: (1, 9) -> (1, 2) (also vaults towards LEFT -X in SVG)
      board[9]![1] = { id: 'b_c1', type: 'c', color: 'black' };
      board[2]![1] = { id: 'r_r1', type: 'r', color: 'red' };

      const pvMoveDescending = {
        uci: 'b9b2',
        from: { col: 1, row: 9 },
        to: { col: 1, row: 2 },
      };

      const resultDesc = computePvArrow(pvMoveDescending, board, posToCoords);
      expect(resultDesc).not.toBeNull();
      expect(resultDesc?.type).toBe('path');

      const startDesc = posToCoords(1, 9);
      const expectedCxDesc = startDesc.x - 56;
      expect(resultDesc?.d).toContain(`Q ${expectedCxDesc} `);
    });

    it('renders a straight directional arrow when the cannon moves without capturing', () => {
      const board = emptyBoard();
      // Cannon at (1, 2), target square (4, 2) is empty (e.g. C2.5 central cannon)
      board[2]![1] = { id: 'r_c1', type: 'c', color: 'red' };

      const pvMove = {
        uci: 'b2e2',
        from: { col: 1, row: 2 },
        to: { col: 4, row: 2 },
      };

      const result = computePvArrow(pvMove, board, posToCoords);
      expect(result).not.toBeNull();
      // Non-captures must remain standard straight arrows!
      expect(result?.type).toBe('straight');
      expect(result?.d).toMatch(/^M \d+ \d+ L \d+ \d+$/);
    });
  });

  describe('Standard Linear Moves (Chariot, Pawn, etc.)', () => {
    it('renders a straight line for chariot moves', () => {
      const board = emptyBoard();
      board[0]![0] = { id: 'r_r1', type: 'r', color: 'red' };

      const pvMove = {
        uci: 'a0a5',
        from: { col: 0, row: 0 },
        to: { col: 0, row: 5 },
      };

      const result = computePvArrow(pvMove, board, posToCoords);
      expect(result?.type).toBe('straight');
      expect(result?.d).toMatch(/^M \d+ \d+ L \d+ \d+$/);
    });
  });
});
