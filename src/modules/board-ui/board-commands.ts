/**
 * Declares the board commands, once, for every surface that offers them.
 *
 * @remarks
 * The board is driven by three surfaces: the desktop toolbar (`BoardToolbar`),
 * the desktop playback strip (`PlaybackControls`) and the mobile action bar
 * (`MobileBoardActionBar`, `layout="bar" | "rail"`). Their layouts legitimately
 * differ — the desktop splits its commands over two bands, the mobile bar packs
 * them into one — but their *rules* must not. This module owns the three mode
 * predicates (`isSpectatorBoardMode`, `canAutoplayInMode`, `canFlipBoardInMode`)
 * and the single command list, {@link boardCommandsFor}, which says for a given
 * mode and game state which commands exist and which are enabled.
 *
 * A surface never re-derives a condition: it asks {@link hasBoardCommand} and
 * {@link isBoardCommandEnabled}. Adding a command, or changing when it is
 * offered, happens here — and `board-commands.test.tsx` asserts that the
 * surfaces still agree.
 *
 * @packageDocumentation
 */
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';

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

/** The commands a board surface can offer, whatever its layout. */
export type BoardCommandId =
  | 'first'
  | 'prev'
  | 'playPause'
  | 'next'
  | 'last'
  | 'undo'
  | 'pause'
  | 'leave'
  | 'draw'
  | 'claimDraw'
  | 'resign'
  | 'restart'
  | 'reconfigure'
  | 'review'
  | 'aids'
  | 'flip';

/**
 * Which kind of command this is, so a surface can take the ones it lays out.
 *
 * @remarks
 * - `navigation` — walk the move history, and replay where a replay is allowed;
 * - `match` — act on the match being played (undo, humanVsBot pause, draw, resign);
 * - `session` — leave or revisit a match (humanVsBot leave, restart, reconfigure, review, aids);
 * - `board` — how the board is drawn (flip).
 */
export type BoardCommandGroup = 'navigation' | 'match' | 'session' | 'board';

/** One command, as the surfaces receive it. */
export interface BoardCommand {
  readonly id: BoardCommandId;
  readonly group: BoardCommandGroup;
  /** False when the command is offered but cannot be used right now. */
  readonly enabled: boolean;
}

/** The facts a surface must supply to know which commands exist. */
export interface BoardCommandState {
  readonly mode: GameMode;
  readonly matchStatus: MatchStatus;
  readonly currentPly: number;
  readonly totalPlies: number;
  readonly canUndo: boolean;
  readonly canOfferDraw: boolean;
  readonly canClaimDraw60: boolean;
  readonly canResign: boolean;
  readonly isReviewLoading: boolean;
  /** True while the humanVsBot match is paused (PMB-06): board inert, clock frozen. */
  readonly isHumanVsBotPaused: boolean;
  /** False when leaving cannot save the humanVsBot match (custom difficulty, PMB-07). */
  readonly canLeave: boolean;
}

/**
 * Lists the board commands offered in this mode and state, in display order.
 *
 * @param state Mode, match status, ply and the facts owned by the controller.
 * @returns The commands that exist, each with its group and enabled flag.
 */
export function boardCommandsFor(state: BoardCommandState): readonly BoardCommand[] {
  const { mode, matchStatus, currentPly, totalPlies } = state;
  const commands: BoardCommand[] = [];

  const add = (id: BoardCommandId, group: BoardCommandGroup, enabled = true): void => {
    commands.push({ id, group, enabled });
  };

  // Walking the history is always possible; the bounds decide what is usable.
  const hasPrevious = currentPly > 0;
  const hasNext = currentPly < totalPlies;
  add('first', 'navigation', hasPrevious);
  add('prev', 'navigation', hasPrevious);
  add('next', 'navigation', hasNext);
  add('last', 'navigation', hasNext);
  // Replaying needs either a spectator board or a match that no longer runs a
  // clock; during a live human match the board follows the game instead.
  if (canAutoplayInMode(mode) || matchStatus === 'ended') {
    add('playPause', 'navigation', mode === 'botVsBot' || totalPlies > 0);
  }

  const isLiveHumanMatch =
    (mode === 'humanVsBot' || mode === 'humanVsHumanLocal' || mode === 'lab') &&
    matchStatus === 'playing';
  if (isLiveHumanMatch) {
    add('undo', 'match', state.canUndo);
    // The humanVsBot pause toggle exists only against the bot (PMB-06); the desktop
    // surfaces simply do not draw it, and the mobile bar does.
    if (mode === 'humanVsBot') {
      add('pause', 'match', true);
    }
    add('draw', 'match', state.canOfferDraw);
    // The claimable draw replaces the offered one, but both rules stay here.
    add('claimDraw', 'match', state.canClaimDraw60);
    add('resign', 'match', state.canResign);
  }

  // Leaving saves the humanVsBot match (PMB-07); unavailable when no snapshot can
  // be cut (custom difficulty), where the command stays visible but disabled.
  if (mode === 'humanVsBot' && matchStatus === 'playing') {
    add('leave', 'session', state.canLeave);
  }

  const hasEnded = matchStatus === 'ended';
  if (mode === 'botVsBot' || hasEnded) {
    add('restart', 'session');
  }
  if (hasEnded) {
    add('reconfigure', 'session');
    if (mode !== 'lab') {
      add('review', 'session', totalPlies > 0 && !state.isReviewLoading);
    }
  }
  if (mode === 'lab') {
    add('aids', 'session');
  }

  if (canFlipBoardInMode(mode)) {
    add('flip', 'board');
  }

  return commands;
}

/** True when the command is offered on this board. */
export function hasBoardCommand(commands: readonly BoardCommand[], id: BoardCommandId): boolean {
  return commands.some((command) => command.id === id);
}

/** True when the command is offered and usable right now. */
export function isBoardCommandEnabled(
  commands: readonly BoardCommand[],
  id: BoardCommandId,
): boolean {
  return commands.some((command) => command.id === id && command.enabled);
}
