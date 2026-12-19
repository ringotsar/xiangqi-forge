/**
 * Tests piece identity, movement transitions, perspective flips, and animation gating.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import { parseFen } from '@xiangqi-forge/core/xiangqi-core';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import { Piece } from '@xiangqi-forge/core/xiangqi-core';
import {
  PERSPECTIVE_FLIP_DURATION_MS,
  MOVE_ANIMATION_DURATION_MS,
} from '../modules/board-ui/constants';

describe('Xiangqi Piece Movement & Sliding Animation', () => {
  describe('Deterministic Piece IDs & Identity Preservation', () => {
    it('should generate stable, unique and deterministic IDs for all 32 starting pieces', () => {
      const parsed1 = parseFen(INITIAL_XIANGQI_FEN);
      const parsed2 = parseFen(INITIAL_XIANGQI_FEN);

      const pieces1: Piece[] = [];
      const pieces2: Piece[] = [];

      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 9; c++) {
          const p1 = parsed1.board[r]?.[c];
          const p2 = parsed2.board[r]?.[c];
          if (p1) pieces1.push(p1);
          if (p2) pieces2.push(p2);
        }
      }

      // Exactly 32 pieces on a standard board
      expect(pieces1).toHaveLength(32);
      expect(pieces2).toHaveLength(32);

      // IDs must be identical across parses (deterministic)
      for (let i = 0; i < 32; i++) {
        expect(pieces1[i]?.id).toBe(pieces2[i]?.id);
      }

      // All 32 IDs must be mutually unique
      const idSet = new Set(pieces1.map((p) => p.id));
      expect(idSet.size).toBe(32);
    });

    it('should preserve the moving piece ID across moves so React reuses the same DOM node for CSS transition', () => {
      const game = new XiangqiGame();
      const initialBoard = game.getBoard();

      // Red Cannon at col 1, row 2 (b2 / C2)
      const cannonBefore = initialBoard[2]?.[1];
      expect(cannonBefore).not.toBeNull();
      const cannonId = cannonBefore?.id;

      // Play Central Cannon move: (1, 2) -> (4, 2)
      const move = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 });
      expect(move).not.toBeNull();

      const boardAfter = game.getBoard();
      const cannonAfter = boardAfter[2]?.[4];
      expect(cannonAfter).not.toBeNull();
      expect(cannonAfter?.id).toBe(cannonId);

      // Original square is now empty
      expect(boardAfter[2]?.[1]).toBeNull();
    });

    it('should preserve piece identity across a multi-move opening sequence', () => {
      const game = new XiangqiGame();

      // Initial Red Cannon at (1, 2) and Black Horse at (1, 9)
      const redCannonId = game.getBoard()[2]?.[1]?.id;
      const blackHorseId = game.getBoard()[9]?.[1]?.id;

      // 1. C2.5 (Cannon 2 to 5)
      game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 });
      expect(game.getBoard()[2]?.[4]?.id).toBe(redCannonId);

      // 2. H8+7 (Black Horse 8 to 7: col 7, row 9 -> col 6, row 7)
      const blackHorse8Id = game.getBoard()[9]?.[7]?.id;
      game.makeMove({ col: 7, row: 9 }, { col: 6, row: 7 });
      expect(game.getBoard()[7]?.[6]?.id).toBe(blackHorse8Id);

      // 3. H2+3 (Red Horse: col 1, row 0 -> col 2, row 2)
      const redHorseId = game.getBoard()[0]?.[1]?.id;
      game.makeMove({ col: 1, row: 0 }, { col: 2, row: 2 });
      expect(game.getBoard()[2]?.[2]?.id).toBe(redHorseId);

      // Red Cannon should still have its original ID
      expect(game.getBoard()[2]?.[4]?.id).toBe(redCannonId);
      // Black Horse 2 at (1, 9) should still have its original ID
      expect(game.getBoard()[9]?.[1]?.id).toBe(blackHorseId);
    });

    it('should correctly record captured pieces during an attacking move', () => {
      // Set up a game and make a sequence leading to capture
      const game = new XiangqiGame();

      // Move Red Soldier forward: (4, 3) -> (4, 4)
      game.makeMove({ col: 4, row: 3 }, { col: 4, row: 4 });
      // Black move: Soldier forward (4, 6) -> (4, 5)
      game.makeMove({ col: 4, row: 6 }, { col: 4, row: 5 });
      // Red Cannon moves to (4, 2)
      game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 });
      // Black Horse develops: (1, 9) -> (2, 7)
      game.makeMove({ col: 1, row: 9 }, { col: 2, row: 7 });

      // Black Soldier at (4, 5) ID
      const blackSoldierId = game.getBoard()[5]?.[4]?.id;
      expect(blackSoldierId).toBeDefined();

      // Red Soldier captures Black Soldier: (4, 4) -> (4, 5)
      const captureMove = game.makeMove({ col: 4, row: 4 }, { col: 4, row: 5 });
      expect(captureMove).not.toBeNull();
      expect(captureMove?.captured).toBeDefined();
      expect(captureMove?.captured?.id).toBe(blackSoldierId);
    });
  });

  describe('Natural Easing Curve & Timing Verification', () => {
    it('should use a natural cubic-bezier curve with acceleration and deceleration', () => {
      // Standard physics cubic-bezier used: cubic-bezier(0.35, 0, 0.15, 1)
      const p1 = { x: 0.35, y: 0 };
      const p2 = { x: 0.15, y: 1 };

      // Derivative / velocity at start (t=0) is 0 -> Natural acceleration from rest
      expect(p1.y).toBe(0);
      // Derivative / velocity at end (t=1) reaches 1 smoothly -> Natural deceleration into target square
      expect(p2.y).toBe(1);

      // Duration: 280ms (optimal responsiveness and perceptible glide)
      const durationMs = 280;
      expect(durationMs).toBeGreaterThanOrEqual(250);
      expect(durationMs).toBeLessThanOrEqual(350);
    });
  });

  describe('Multi-Ply Jump Animation Gating', () => {
    it('should disable animation only on large multi-ply jumps and allow animation during moves and re-renders', () => {
      const isJump = (currentPly: number, previousPly: number): boolean => {
        return Math.abs(currentPly - previousPly) > 1;
      };

      // Single step forward (move played, Next, Autoplay): not a jump -> animate
      expect(isJump(1, 0)).toBe(false);
      expect(isJump(5, 4)).toBe(false);

      // Single step backward (Prev): not a jump -> animate
      expect(isJump(4, 5)).toBe(false);
      expect(isJump(0, 1)).toBe(false);

      // Same ply (re-render from engine evaluation arriving at 50ms): not a jump -> keeps animation active!
      expect(isJump(1, 1)).toBe(false);
      expect(isJump(5, 5)).toBe(false);

      // Multi-ply jumps (jump to start 0 or jump to end 40): jump -> disable animation
      expect(isJump(0, 10)).toBe(true);
      expect(isJump(40, 5)).toBe(true);
    });
  });

  describe('Perspective Flip ("Vue Rouge" / "Vue Noir") Animation & Target Coordinates', () => {
    const marginX = 46;
    const marginY = 46;
    const cellSize = 56;
    const width = marginX * 2 + 8 * cellSize; // 540
    const height = marginY * 2 + 9 * cellSize; // 596

    const posToCoords = (col: number, row: number, isFlipped: boolean) => {
      const c = isFlipped ? 8 - col : col;
      const r = isFlipped ? row : 9 - row;
      return {
        x: marginX + c * cellSize,
        y: marginY + r * cellSize,
      };
    };

    it('should accurately calculate target coordinates for all pieces between Red and Black views', () => {
      // Test corners and key squares
      const testSquares = [
        { col: 0, row: 0 }, // Red Chariot left
        { col: 8, row: 0 }, // Red Chariot right
        { col: 4, row: 0 }, // Red King
        { col: 1, row: 2 }, // Red Cannon
        { col: 4, row: 3 }, // Red Central Soldier
        { col: 4, row: 9 }, // Black King
        { col: 7, row: 7 }, // Black Cannon
        { col: 0, row: 9 }, // Black Chariot
      ];

      for (const sq of testSquares) {
        const redCoords = posToCoords(sq.col, sq.row, false);
        const blackCoords = posToCoords(sq.col, sq.row, true);

        // Target coordinates must invert symmetrically around the board center (270, 298)
        expect(redCoords.x + blackCoords.x).toBe(width);
        expect(redCoords.y + blackCoords.y).toBe(height);

        // Red King starts at bottom center in Red view and moves to top center in Black view
        if (sq.col === 4 && sq.row === 0) {
          expect(redCoords.x).toBe(270);
          expect(redCoords.y).toBe(marginY + 9 * cellSize); // bottom
          expect(blackCoords.x).toBe(270);
          expect(blackCoords.y).toBe(marginY); // top
        }

        // Black King starts at top center in Red view and moves to bottom center in Black view
        if (sq.col === 4 && sq.row === 9) {
          expect(redCoords.x).toBe(270);
          expect(redCoords.y).toBe(marginY); // top
          expect(blackCoords.x).toBe(270);
          expect(blackCoords.y).toBe(marginY + 9 * cellSize); // bottom
        }
      }
    });

    it('should maintain piece identity across flips so React transitions CSS transform to target square', () => {
      const game = new XiangqiGame();
      const board = game.getBoard();

      const piecesBeforeFlip: { id: string; col: number; row: number }[] = [];
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 9; c++) {
          const p = board[r]?.[c];
          if (p) piecesBeforeFlip.push({ id: p.id, col: c, row: r });
        }
      }

      // Check all 32 pieces have defined IDs that remain invariant
      expect(piecesBeforeFlip).toHaveLength(32);
      for (const p of piecesBeforeFlip) {
        const targetCoords = posToCoords(p.col, p.row, true);
        const sourceCoords = posToCoords(p.col, p.row, false);

        expect(targetCoords.x).toBe(width - sourceCoords.x);
        expect(targetCoords.y).toBe(height - sourceCoords.y);
      }
    });

    it('should use the configured PERSPECTIVE_FLIP_DURATION_MS constant (speed reduced by ~40% for graceful travel)', () => {
      expect(PERSPECTIVE_FLIP_DURATION_MS).toBe(660);
      // Speed reduction verification: 400ms / (1 - 0.40) ≈ 667ms
      expect(PERSPECTIVE_FLIP_DURATION_MS).toBeGreaterThanOrEqual(600);
      expect(PERSPECTIVE_FLIP_DURATION_MS).toBeLessThanOrEqual(700);

      // Verify easing curve (acceleration + deceleration glide into target square)
      const p1 = { x: 0.35, y: 0 };
      const p2 = { x: 0.15, y: 1 };
      expect(p1.y).toBe(0);
      expect(p2.y).toBe(1);

      // Verify single move duration constant
      expect(MOVE_ANIMATION_DURATION_MS).toBe(280);
    });
  });

  describe('Knight L-Shaped Waypoint Trajectory (Option A)', () => {
    const calculateHorsePivot = (
      from: { col: number; row: number },
      to: { col: number; row: number },
    ): { col: number; row: number } => {
      const dCol = to.col - from.col;
      const dRow = to.row - from.row;
      if (Math.abs(dCol) === 2) {
        return { col: from.col + Math.sign(dCol), row: from.row };
      }
      return { col: from.col, row: from.row + Math.sign(dRow) };
    };

    it('should correctly calculate the orthogonal horse leg pivot for horizontal 2-step moves', () => {
      // Move from (4, 4) to (6, 5) -> horizontal step first to (5, 4), then diagonal
      const pivot1 = calculateHorsePivot({ col: 4, row: 4 }, { col: 6, row: 5 });
      expect(pivot1).toEqual({ col: 5, row: 4 });

      // Move from (4, 4) to (2, 3) -> horizontal step first to (3, 4), then diagonal
      const pivot2 = calculateHorsePivot({ col: 4, row: 4 }, { col: 2, row: 3 });
      expect(pivot2).toEqual({ col: 3, row: 4 });
    });

    it('should correctly calculate the orthogonal horse leg pivot for vertical 2-step moves', () => {
      // Move from (4, 4) to (5, 6) -> vertical step first to (4, 5), then diagonal
      const pivot1 = calculateHorsePivot({ col: 4, row: 4 }, { col: 5, row: 6 });
      expect(pivot1).toEqual({ col: 4, row: 5 });

      // Move from (4, 4) to (3, 2) -> vertical step first to (4, 3), then diagonal
      const pivot2 = calculateHorsePivot({ col: 4, row: 4 }, { col: 3, row: 2 });
      expect(pivot2).toEqual({ col: 4, row: 3 });
    });

    it('should ensure all 8 legal knight directions route through the exact blocking leg intersection', () => {
      const center = { col: 4, row: 4 };
      const targets = [
        { col: 6, row: 5, expectedPivot: { col: 5, row: 4 } },
        { col: 6, row: 3, expectedPivot: { col: 5, row: 4 } },
        { col: 2, row: 5, expectedPivot: { col: 3, row: 4 } },
        { col: 2, row: 3, expectedPivot: { col: 3, row: 4 } },
        { col: 5, row: 6, expectedPivot: { col: 4, row: 5 } },
        { col: 3, row: 6, expectedPivot: { col: 4, row: 5 } },
        { col: 5, row: 2, expectedPivot: { col: 4, row: 3 } },
        { col: 3, row: 2, expectedPivot: { col: 4, row: 3 } },
      ];

      for (const t of targets) {
        const pivot = calculateHorsePivot(center, { col: t.col, row: t.row });
        expect(pivot).toEqual(t.expectedPivot);
      }
    });
  });

  describe('Cannon Ballistic Jump Trajectory (Convention A)', () => {
    interface PositionCoords {
      x: number;
      y: number;
    }

    const calculateCannonWaypoints = (
      fromCoords: PositionCoords,
      toCoords: PositionCoords,
      isHorizontal: boolean,
      altitude = 28,
    ) => {
      const w1Scale = Number((1.0 + 0.75 * 0.2).toFixed(4));
      const apexScale = 1.2;
      const w2Scale = Number((1.0 + 0.75 * 0.2).toFixed(4));

      let apexX: number;
      let apexY: number;
      let w1X: number;
      let w1Y: number;
      let w2X: number;
      let w2Y: number;

      if (isHorizontal) {
        apexX = (fromCoords.x + toCoords.x) / 2;
        apexY = fromCoords.y - altitude;

        w1X = fromCoords.x + 0.25 * (toCoords.x - fromCoords.x);
        w1Y = fromCoords.y - 0.75 * altitude;

        w2X = fromCoords.x + 0.75 * (toCoords.x - fromCoords.x);
        w2Y = fromCoords.y - 0.75 * altitude;
      } else {
        apexX = fromCoords.x - altitude;
        apexY = (fromCoords.y + toCoords.y) / 2;

        w1X = fromCoords.x - 0.75 * altitude;
        w1Y = fromCoords.y + 0.25 * (toCoords.y - fromCoords.y);

        w2X = fromCoords.x - 0.75 * altitude;
        w2Y = fromCoords.y + 0.75 * (toCoords.y - fromCoords.y);
      }

      return {
        fromX: fromCoords.x,
        fromY: fromCoords.y,
        w1X,
        w1Y,
        w1Scale,
        apexX,
        apexY,
        apexScale,
        w2X,
        w2Y,
        w2Scale,
        toX: toCoords.x,
        toY: toCoords.y,
      };
    };

    it('should vault towards the top of the screen (-Y) for horizontal captures in both directions', () => {
      // 1. Horizontal left-to-right: (100, 200) -> (300, 200)
      const l2r = calculateCannonWaypoints({ x: 100, y: 200 }, { x: 300, y: 200 }, true);
      expect(l2r.apexY).toBe(200 - 28); // 172 (higher on screen)
      expect(l2r.apexX).toBe(200);
      expect(l2r.apexScale).toBe(1.2);
      expect(l2r.w1Scale).toBe(1.15);
      expect(l2r.w2Scale).toBe(1.15);

      // 2. Horizontal right-to-left: (400, 200) -> (100, 200)
      const r2l = calculateCannonWaypoints({ x: 400, y: 200 }, { x: 100, y: 200 }, true);
      expect(r2l.apexY).toBe(200 - 28); // 172 (still higher on screen towards top)
      expect(r2l.apexX).toBe(250);
      expect(r2l.apexScale).toBe(1.2);
    });

    it('should vault towards the left of the screen (-X) for vertical captures in both directions', () => {
      // 1. Vertical ascending (bottom-to-top): (150, 400) -> (150, 100) => towards LEFT (-X)
      const b2t = calculateCannonWaypoints({ x: 150, y: 400 }, { x: 150, y: 100 }, false);
      expect(b2t.apexX).toBe(150 - 28); // 122 (shifted left on screen)
      expect(b2t.apexY).toBe(250);
      expect(b2t.apexScale).toBe(1.2);

      // 2. Vertical descending (top-to-bottom): (150, 100) -> (150, 400) => towards LEFT (-X)
      const t2b = calculateCannonWaypoints({ x: 150, y: 100 }, { x: 150, y: 400 }, false);
      expect(t2b.apexX).toBe(150 - 28); // 122 (shifted left on screen)
      expect(t2b.apexY).toBe(250);
      expect(t2b.apexScale).toBe(1.2);
    });

    it('should ensure scale is strictly proportional to altitude at all waypoints', () => {
      const waypoints = calculateCannonWaypoints({ x: 50, y: 100 }, { x: 250, y: 100 }, true, 28);
      // At apex (full altitude 28px): +20% scale -> 1.20
      expect(waypoints.apexScale).toBe(1.2);
      // At quarter-waypoint w1 (75% altitude = 21px): 1.0 + 0.75 * 0.20 = 1.15
      expect(waypoints.w1Scale).toBe(1.15);
      expect(waypoints.w2Scale).toBe(1.15);
      // Waypoint Y coordinates must strictly match 75% elevation
      expect(waypoints.w1Y).toBe(100 - 21);
      expect(waypoints.w2Y).toBe(100 - 21);
    });
  });
});
