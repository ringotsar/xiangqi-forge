/**
 * Re-exports the visual style and theme contracts used by board components.
 *
 * @remarks
 * This type surface keeps rendering contracts separate from game state and rules.
 *
 * @packageDocumentation
 */
/** Visual representation used to draw Xiangqi pieces. */
export type PieceStyleMode = 'traditional' | 'western' | 'icons';

/** Re-exports the board and piece theme types from the theme definitions. */
export type {
  BoardTheme,
  PieceTheme,
  ThemePreset,
  BoardPieceThemeState,
  ThemeCategory,
} from './themes';

export { CLASSIC_WOOD_BOARD as CLASSIC_WOOD_THEME } from './themes';

/**
 * Waypoint coordinates for the two-segment L-shaped animation of a knight.
 *
 * @remarks
 * In Xiangqi, a knight steps one intersection orthogonally before moving one
 * intersection diagonally. All values are in board SVG pixel coordinates.
 */
export interface HorseMovementWaypoints {
  readonly fromX: number;
  readonly fromY: number;
  readonly pivotX: number;
  readonly pivotY: number;
  readonly toX: number;
  readonly toY: number;
  readonly isAltKeyframe: boolean;
}

/**
 * Waypoint coordinates and visual parameters for the ballistic jump of a capturing cannon.
 *
 * @remarks
 * In Xiangqi, a cannon jumps over an intermediate screen piece during captures.
 * Horizontal captures vault towards the top of the screen (-Y), and vertical captures
 * always vault towards the left of the screen (-X).
 * Scaling is strictly proportional to altitude (+20% max at apex).
 */
export interface CannonMovementWaypoints {
  readonly fromX: number;
  readonly fromY: number;
  readonly w1X: number;
  readonly w1Y: number;
  readonly w1Scale: number;
  readonly apexX: number;
  readonly apexY: number;
  readonly apexScale: number;
  readonly w2X: number;
  readonly w2Y: number;
  readonly w2Scale: number;
  readonly toX: number;
  readonly toY: number;
  readonly isAltKeyframe: boolean;
  readonly moveSig?: string | undefined;
}
