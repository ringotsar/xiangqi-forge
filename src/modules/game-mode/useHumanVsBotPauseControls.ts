/**
 * Pause and resume of a live human-vs-bot match (PMB-06).
 *
 * @remarks
 * Extracted from `useGameModeController`, which owns the pause flag (see
 * `useHumanVsBotPauseState`) and passes every dependency in. Pausing cancels the
 * pending bot search and freezes the clock in place; resuming unfreezes it
 * and re-arms the bot when it is the bot's turn. The freeze preserves the
 * clock history, so undo keeps reaching plies played before the pause —
 * the simulation's `capture` + `stop` + `resume` patron is deliberately not
 * reused here. Match status never changes: a paused humanVsBot match is still
 * `playing`, only inert.
 *
 * @packageDocumentation
 */
import { useCallback, useEffect, useState, type MutableRefObject } from 'react';
import type { XiangqiGame, PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';
import type { GameResult } from '../solo-game';
import type { useGameClock } from '../time-control/useGameClock';
import type { HumanVsBotPauseState } from './useHumanVsBotPauseState';

type ClockControls = ReturnType<typeof useGameClock>;

/** Session state and callbacks the humanVsBot pause toggle reads and drives. */
export interface HumanVsBotPauseControlsOptions extends Omit<
  HumanVsBotPauseState,
  'resetHumanVsBotPause'
> {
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
export function useHumanVsBotPauseControls(options: HumanVsBotPauseControlsOptions): {
  toggleHumanVsBotPause: () => void;
  /** True when the last resume attempt could not unfreeze the clock. */
  humanVsBotResumeClockFailed: boolean;
  clearHumanVsBotResumeClockFailed: () => void;
} {
  const {
    currentGame,
    parsedPgn,
    modeRef,
    matchStatusRef,
    gameResultRef,
    humanColorRef,
    isHumanVsBotPaused,
    isHumanVsBotPausedRef,
    setHumanVsBotPaused,
    freezeClock,
    unfreezeClock,
    cancelPendingBot,
    setIsBotThinking,
    triggerBotMove,
  } = options;

  /**
   * Pauses or resumes the live humanVsBot match.
   *
   * @remarks
   * Pausing cancels the bot search in flight (its token is invalidated, so a
   * late engine answer can never be applied) and freezes the clock; the
   * scheduler and board input additionally refuse while the pause flag is
   * set. Resuming unfreezes the clock and, when the bot is to move, asks it
   * for its move again from the unchanged position.
   */
  const [humanVsBotResumeClockFailed, setResumeClockFailed] = useState(false);
  // A failed unfreeze must not outlive the match: any pause reset (new
  // match, game over) clears the alert with the pause itself.
  useEffect(() => {
    if (!isHumanVsBotPaused) setResumeClockFailed(false);
  }, [isHumanVsBotPaused]);
  const clearHumanVsBotResumeClockFailed = useCallback(() => {
    setResumeClockFailed(false);
  }, []);

  const toggleHumanVsBotPause = useCallback(() => {
    if (modeRef.current !== 'humanVsBot' || matchStatusRef.current !== 'playing') return;
    if (gameResultRef.current) return;

    if (isHumanVsBotPausedRef.current) {
      // Mirror of the freeze guard below: if the clock refuses to unfreeze,
      // stay paused (and surface the failure) instead of re-arming the bot
      // against an inconsistent clock.
      if (!unfreezeClock()) {
        setResumeClockFailed(true);
        return;
      }
      setResumeClockFailed(false);
      setHumanVsBotPaused(false);
      if (currentGame.getTurn() !== humanColorRef.current) {
        void triggerBotMove(currentGame, parsedPgn.mainLine);
      }
      return;
    }

    // Freeze first (M7): if the clock refuses, the pending bot keeps running.
    if (!freezeClock()) return;
    setResumeClockFailed(false);
    cancelPendingBot();
    setIsBotThinking(false);
    setHumanVsBotPaused(true);
  }, [
    modeRef,
    matchStatusRef,
    gameResultRef,
    isHumanVsBotPausedRef,
    currentGame,
    parsedPgn.mainLine,
    humanColorRef,
    unfreezeClock,
    setHumanVsBotPaused,
    triggerBotMove,
    cancelPendingBot,
    setIsBotThinking,
    freezeClock,
  ]);

  return {
    toggleHumanVsBotPause,
    humanVsBotResumeClockFailed,
    clearHumanVsBotResumeClockFailed,
  };
}
