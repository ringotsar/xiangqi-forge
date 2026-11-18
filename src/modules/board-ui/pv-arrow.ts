/**
 * Computes SVG geometry for engine principal variation (PV) / best move arrows.
 *
 * @remarks
 * Normalizes trajectories according to piece mechanics:
 * - Knights (Cheval / 馬) follow a two-segment L-shaped waypoint path.
 * - Cannons (Canon / 炮) on capture follow a parabolic vault (Convention A).
 * - All other moves follow a straight directional vector.
 *
 * Designed as a pure geometric function to facilitate multi-platform reuse.
 *
 * @packageDocumentation
 */
import type { Piece } from '@xiangqi-forge/core/xiangqi-core';
import type { EnginePvMove } from '@xiangqi-forge/core/engine';

export type PvArrowType = 'straight' | 'path';

export interface PvArrowGeometry {
  readonly type: PvArrowType;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly d: string;
  readonly targetX: number;
  readonly targetY: number;
}

/**
 * Computes the SVG path and marker coordinates for an engine tactical arrow.
 *
 * @param pvMove - The engine PV move containing from/to board positions.
 * @param board - The current board grid used to resolve piece types.
 * @param posToCoords - Perspective-aware board-to-SVG coordinate mapping.
 * @returns Arrow geometry, or null if from and to positions coincide.
 */
export function computePvArrow(
  pvMove: EnginePvMove | null,
  board: (Piece | null)[][],
  posToCoords: (col: number, row: number) => { x: number; y: number },
): PvArrowGeometry | null {
  if (!pvMove) return null;

  const fromCoords = posToCoords(pvMove.from.col, pvMove.from.row);
  const toCoords = posToCoords(pvMove.to.col, pvMove.to.row);

  const dx = toCoords.x - fromCoords.x;
  const dy = toCoords.y - fromCoords.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return null;

  const movingPiece = board[pvMove.from.row]?.[pvMove.from.col];
  const targetPiece = board[pvMove.to.row]?.[pvMove.to.col];
  const shortenEnd = 16;

  // Case 1: Horse (Cavalier / 馬) L-shaped waypoint trajectory
  if (movingPiece?.type === 'h') {
    const dCol = pvMove.to.col - pvMove.from.col;
    const dRow = pvMove.to.row - pvMove.from.row;
    const isHorseVector =
      (Math.abs(dCol) === 2 && Math.abs(dRow) === 1) ||
      (Math.abs(dCol) === 1 && Math.abs(dRow) === 2);

    if (isHorseVector) {
      let pivotCol = pvMove.from.col;
      let pivotRow = pvMove.from.row;
      if (Math.abs(dCol) === 2) {
        pivotCol = pvMove.from.col + Math.sign(dCol);
      } else {
        pivotRow = pvMove.from.row + Math.sign(dRow);
      }

      const pivotCoords = posToCoords(pivotCol, pivotRow);
      const diagDx = toCoords.x - pivotCoords.x;
      const diagDy = toCoords.y - pivotCoords.y;
      const diagDist = Math.hypot(diagDx, diagDy);

      const x2 = toCoords.x - (diagDx / diagDist) * shortenEnd;
      const y2 = toCoords.y - (diagDy / diagDist) * shortenEnd;
      const d = `M ${fromCoords.x} ${fromCoords.y} L ${pivotCoords.x} ${pivotCoords.y} L ${x2} ${y2}`;

      return {
        type: 'path',
        x1: fromCoords.x,
        y1: fromCoords.y,
        x2,
        y2,
        d,
        targetX: toCoords.x,
        targetY: toCoords.y,
      };
    }
  }

  // Case 2: Cannon (Canon / 炮) capture ballistic vault (Convention A)
  const isCannonCapture =
    movingPiece?.type === 'c' && targetPiece !== null && targetPiece !== undefined;

  if (isCannonCapture) {
    const isHorizontal = pvMove.from.row === pvMove.to.row;
    const isVertical = pvMove.from.col === pvMove.to.col;

    if (isHorizontal || isVertical) {
      const altitude = 28;
      let cx: number;
      let cy: number;

      if (isHorizontal) {
        // Convention A: Vault towards top of screen (-Y in SVG)
        cx = (fromCoords.x + toCoords.x) / 2;
        cy = fromCoords.y - 2 * altitude;
      } else {
        // Vertical capture: always vault towards LEFT of screen (-X in SVG)
        cx = fromCoords.x - 2 * altitude;
        cy = (fromCoords.y + toCoords.y) / 2;
      }

      // Final tangent direction approaching target: (to - C)
      const tx = toCoords.x - cx;
      const ty = toCoords.y - cy;
      const tDist = Math.hypot(tx, ty);

      const x2 = toCoords.x - (tx / tDist) * shortenEnd;
      const y2 = toCoords.y - (ty / tDist) * shortenEnd;
      const d = `M ${fromCoords.x} ${fromCoords.y} Q ${cx} ${cy} ${x2} ${y2}`;

      return {
        type: 'path',
        x1: fromCoords.x,
        y1: fromCoords.y,
        x2,
        y2,
        d,
        targetX: toCoords.x,
        targetY: toCoords.y,
      };
    }
  }

  // Case 3: Standard straight directional arrow
  const x2 = toCoords.x - (dx / dist) * shortenEnd;
  const y2 = toCoords.y - (dy / dist) * shortenEnd;
  const d = `M ${fromCoords.x} ${fromCoords.y} L ${x2} ${y2}`;

  return {
    type: 'straight',
    x1: fromCoords.x,
    y1: fromCoords.y,
    x2,
    y2,
    d,
    targetX: toCoords.x,
    targetY: toCoords.y,
  };
}
