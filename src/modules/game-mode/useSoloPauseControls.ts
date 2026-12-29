/**
 * Pause and resume of a live human-vs-bot match (PMB-06).
 *
 * @remarks
 * Extracted from `useGameModeController`, which owns the pause flag (see
 * `useSoloPauseState`) and passes every dependency in. Pausing cancels the
 * pending bot search and freezes the clock in place; resuming unfreezes it
 * and re-arms the bot when it is the bot's turn. The freeze preserves the
 * clock history, so undo keeps reaching plies played before the pause —
 * the simulation's `capture` + `stop` + `resume` patron is deliberately not
 * reused here. Match status never changes: a paused solo match is still
 * `playing`, only inert.
 *
 * @packageDocumentation
 */
import { useCallback, type MutableRefObject } from 'react';
import type { XiangqiGame, PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';
import type { GameResult } from '../solo-game';
import type { useGameClock } from '../time-control/useGameClock';
import type { SoloPauseState } from './useSoloPauseState';

type ClockControls = ReturnType<typeof useGameClock>;

/** Session state and callbacks the solo pause toggle reads and drives. */
export interface SoloPauseControlsOptions extends Omit<SoloPauseState, 'resetSoloPause'> {
  currentGame: XiangqiGame;
  parsedPgn: ParsedPgn;
  modeRef: MutableRefObject<GameMode>;
  matchStatusRef: MutableRefObject<MatchStatus>;
  gameResultRef: MutableRefObject<GameResult | null>;
  humanColorRef: MutableRefObject<PieceColor>;
  freezeClock: ClockControls['freeze'];
  unfreezeClock: ClockControls['unfreeze'];
  cancelPendingBot: () => void;
  setIsBotThinking: (thinking: boolean) => void;
  triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
}

/** The solo match's pause toggle. */
export function useSoloPauseControls(options: SoloPauseControlsOptions): {
  toggleSoloPause: () => void;
} {
  const {
    currentGame,
    parsedPgn,
    modeRef,
    matchStatusRef,
    gameResultRef,
    humanColorRef,
    isSoloPausedRef,
    setSoloPaused,
    freezeClock,
    unfreezeClock,
    cancelPendingBot,
    setIsBotThinking,
    triggerBotMove,
  } = options;

  /**
   * Pauses or resumes the live solo match.
   *
   * @remarks
   * Pausing cancels the bot search in flight (its token is invalidated, so a
   * late engine answer can never be applied) and freezes the clock; the
   * scheduler and board input additionally refuse while the pause flag is
   * set. Resuming unfreezes the clock and, when the bot is to move, asks it
   * for its move again from the unchanged position.
   */
  const toggleSoloPause = useCallback(() => {
    if (modeRef.current !== 'humanVsBot' || matchStatusRef.current !== 'playing') return;
    if (gameResultRef.current) return;

    if (isSoloPausedRef.current) {
      unfreezeClock();
      setSoloPaused(false);
      if (currentGame.getTurn() !== humanColorRef.current) {
        void triggerBotMove(currentGame, parsedPgn.mainLine);
      }
      return;
    }

    cancelPendingBot();
    setIsBotThinking(false);
    if (!freezeClock()) return;
    setSoloPaused(true);
  }, [
    modeRef,
    matchStatusRef,
    gameResultRef,
    isSoloPausedRef,
    currentGame,
    parsedPgn.mainLine,
    humanColorRef,
    unfreezeClock,
    setSoloPaused,
    triggerBotMove,
    cancelPendingBot,
    setIsBotThinking,
    freezeClock,
  ]);

  return { toggleSoloPause };
}
