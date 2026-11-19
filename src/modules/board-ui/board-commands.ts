/**
 * Declares when a board command is available, for every surface that offers it.
 *
 * @remarks
 * The board commands are shown by three surfaces: the desktop toolbar
 * (`BoardToolbar`), the desktop playback strip (`PlaybackControls`) and the
 * mobile action bar (`MobileBoardActionBar`, `layout="bar" | "rail"`). Their
 * layouts legitimately differ; their *rules* must not. Each rule lives here
 * once, and each surface asks this module instead of re-deriving it, so a
 * command cannot appear on one surface and vanish on another for the same mode.
 *
 * These helpers answer "is this command offered in this mode?", never "what does
 * the game state allow?" — undo, draw and resign also depend on the ply, the
 * clock and the opponent, and stay with the controller that owns those.
 *
 * @packageDocumentation
 */
import type { GameMode } from '@xiangqi-forge/core/game-mode';

/**
 * True in the modes where no human plays a colour.
 *
 * @remarks
 * In analysis and in a bot-vs-bot game nobody is waiting behind the board, which
 * is exactly what makes a replay and a flipped board harmless.
 */
export function isSpectatorBoardMode(mode: GameMode): boolean {
  return mode === 'analysis' || mode === 'botVsBot';
}

/**
 * True where the play/pause control may start a replay.
 *
 * @remarks
 * In a live human match the board follows the game, so an automatic replay would
 * make the player look at an earlier position while their clock runs.
 */
export function canAutoplayInMode(mode: GameMode): boolean {
  return isSpectatorBoardMode(mode);
}

/**
 * True where the board may be flipped.
 *
 * @remarks
 * Flipping is hidden in a human match: the player's side is fixed at the start,
 * and a flipped board drawn under a fixed "your side" label simply misleads.
 */
export function canFlipBoardInMode(mode: GameMode): boolean {
  return isSpectatorBoardMode(mode);
}
