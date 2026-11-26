/**
 * Pause, resume and continuation of an autonomous bot-vs-bot match.
 *
 * @remarks
 * Extracted from `useGameModeController`, which owns the pause flag (the bot
 * scheduler reads it through a ref) and passes every dependency in. Pausing
 * settles the search in flight and the presentation wait; resuming restarts
 * from the last played move with the frozen remaining times. The continuation
 * runs after each committed move, not after display ticks.
 *
 * @packageDocumentation
 */
import { useCallback, useEffect, type MutableRefObject } from 'react';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import {
  isUntimedSimulation,
  type GameMode,
  type MatchStatus,
  type SimulationSetup,
} from '@xiangqi-forge/core/game-mode';
import type { GameResult } from '../solo-game';
import type { useGameClock } from '../time-control/useGameClock';
import type { SimulationPauseState } from './useSimulationPauseState';

type ClockControls = ReturnType<typeof useGameClock>;

/** Session state and callbacks the simulation controls read and drive. */
export interface SimulationControlsOptions extends Omit<
  SimulationPauseState,
  'resetSimulationPause'
> {
  gameMode: GameMode;
  matchStatus: MatchStatus;
  currentPly: number;
  currentGame: XiangqiGame;
  parsedPgn: ParsedPgn;
  isBotThinking: boolean;
  modeRef: MutableRefObject<GameMode>;
  matchStatusRef: MutableRefObject<MatchStatus>;
  gameResultRef: MutableRefObject<GameResult | null>;
  simulationRef: MutableRefObject<SimulationSetup | null>;
  latestPlyRef: MutableRefObject<number>;
  checkClock: ClockControls['refresh'];
  captureClock: ClockControls['capture'];
  resumeClock: ClockControls['resume'];
  freezeClock: ClockControls['stop'];
  setCurrentPly: (value: number | ((prev: number) => number)) => void;
  cancelPendingBot: () => void;
  setIsBotThinking: (thinking: boolean) => void;
  triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
}

/** The autonomous match's pause toggle and its move-continuation. */
export function useSimulationControls(options: SimulationControlsOptions): {
  toggleBotVsBotPause: () => void;
} {
  const {
    gameMode,
    matchStatus,
    currentPly,
    currentGame,
    parsedPgn,
    isBotThinking,
    isBotVsBotPaused,
    isBotVsBotPausedRef,
    setSimulationPaused,
    pausedSimulationClock,
    modeRef,
    matchStatusRef,
    gameResultRef,
    simulationRef,
    latestPlyRef,
    checkClock,
    captureClock,
    resumeClock,
    freezeClock,
    setCurrentPly,
    cancelPendingBot,
    setIsBotThinking,
    triggerBotMove,
  } = options;

  /**
   * Pauses or resumes an autonomous match.
   *
   * @remarks
   * Pausing settles the search in flight and the presentation wait, so no move
   * lands while frozen; resuming restarts from the last played move with the
   * frozen remaining times, so the cadence is neither reset nor double-counted.
   * An untimed simulation keeps no clock, so it never fails this toggle on a
   * flag left by an earlier timed match.
   */
  const toggleBotVsBotPause = useCallback(() => {
    if (modeRef.current !== 'botVsBot' || matchStatusRef.current !== 'playing') return;
    if (gameResultRef.current) return;
    const untimed = isUntimedSimulation(simulationRef.current);
    if (!untimed && !checkClock()) return;

    if (isBotVsBotPausedRef.current) {
      const paused = pausedSimulationClock.current;
      pausedSimulationClock.current = null;
      if (paused) resumeClock(paused.saved, paused.turn, paused.ply);
      setCurrentPly(latestPlyRef.current);
      setSimulationPaused(false);
      return;
    }
    const ply = latestPlyRef.current;
    const saved = captureClock();
    pausedSimulationClock.current = saved
      ? { saved, ply, turn: ply % 2 === 0 ? 'red' : 'black' }
      : null;
    if (saved) freezeClock();
    cancelPendingBot();
    setIsBotThinking(false);
    setSimulationPaused(true);
  }, [
    gameResultRef,
    matchStatusRef,
    modeRef,
    isBotVsBotPausedRef,
    pausedSimulationClock,
    simulationRef,
    latestPlyRef,
    checkClock,
    resumeClock,
    setCurrentPly,
    captureClock,
    freezeClock,
    cancelPendingBot,
    setIsBotThinking,
    setSimulationPaused,
  ]);

  // Continue the autonomous match after each committed move, not after display ticks.
  useEffect(() => {
    if (
      gameMode === 'botVsBot' &&
      matchStatus === 'playing' &&
      !isBotVsBotPaused &&
      !isBotThinking &&
      !gameResultRef.current
    ) {
      let head = currentGame;
      if (currentPly !== parsedPgn.mainLine.length) {
        head = new XiangqiGame(parsedPgn.initialFen);
        for (const { move } of parsedPgn.mainLine) head.makeMove(move.from, move.to);
      }
      void triggerBotMove(head, parsedPgn.mainLine);
    }
  }, [
    gameMode,
    matchStatus,
    isBotVsBotPaused,
    isBotThinking,
    gameResultRef,
    currentPly,
    currentGame,
    parsedPgn.initialFen,
    parsedPgn.mainLine,
    triggerBotMove,
  ]);

  return { toggleBotVsBotPause };
}
