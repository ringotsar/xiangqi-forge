/**
 * Pure waypoint calculations for the horse and cannon move animations.
 *
 * @remarks
 * Extracted from `XiangqiBoard.tsx` (issue #347, lot 4). These formulas were
 * previously copied inside `board-animation.test.ts` instead of exercising the
 * production code; the test now imports them from here. The board component
 * keeps the animation state (alternating keyframes, signatures) and only the
 * geometry lives in this module.
 *
 * @packageDocumentation
 */
import type { CannonMovementWaypoints } from './types';

/** Board SVG coordinates of one intersection. */
export interface BoardCoordinates {
  readonly x: number;
  readonly y: number;
}

/** Cannon waypoints without the animation keyframe state the board owns. */
export type CannonWaypoints = Omit<CannonMovementWaypoints, 'isAltKeyframe' | 'moveSig'>;

/**
 * Orthogonal leg pivot of a horse move.
 *
 * @param from Departure intersection.
 * @param to Arrival intersection; the move must be a horse move (a 2-by-1 or 1-by-2 displacement).
 * @returns The intersection reached by the first orthogonal step.
 */
export function calculateHorsePivot(
  from: { readonly col: number; readonly row: number },
  to: { readonly col: number; readonly row: number },
): { readonly col: number; readonly row: number } {
  const dCol = to.col - from.col;
  const dRow = to.row - from.row;
  if (Math.abs(dCol) === 2) {
    return { col: from.col + Math.sign(dCol), row: from.row };
  }
  return { col: from.col, row: from.row + Math.sign(dRow) };
}

/**
 * Ballistic waypoints of a capturing cannon jump.
 *
 * @remarks
 * Convention A: a horizontal capture vaults towards the top of the screen
 * (−Y in SVG coordinates), a vertical capture vaults towards the left of the
 * screen (−X). Scaling is strictly proportional to altitude (+20% at apex).
 * @param fromCoords Departure intersection in SVG coordinates.
 * @param toCoords Arrival intersection in SVG coordinates.
 * @param isHorizontal Whether the capture runs horizontally.
 * @param altitude Apex height above the capture line, in SVG pixels.
 * @returns Waypoints and scales, without keyframe state.
 */
export function calculateCannonWaypoints(
  fromCoords: BoardCoordinates,
  toCoords: BoardCoordinates,
  isHorizontal: boolean,
  altitude = 28,
): CannonWaypoints {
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
    // Convention A: Vault towards top of screen (-Y in SVG coords)
    apexX = (fromCoords.x + toCoords.x) / 2;
    apexY = fromCoords.y - altitude;

    w1X = fromCoords.x + 0.25 * (toCoords.x - fromCoords.x);
    w1Y = fromCoords.y - 0.75 * altitude;

    w2X = fromCoords.x + 0.75 * (toCoords.x - fromCoords.x);
    w2Y = fromCoords.y - 0.75 * altitude;
  } else {
    // Vertical capture: always vault towards LEFT of screen (-X)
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
}
