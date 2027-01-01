/**
 * Pause and resignation controls of a live match, composed in one place.
 *
 * @remarks
 * Extracted from `useGameModeController` (issue #347, lot 3), which calls, in
 * this order, `useSimulationControls` (autonomous bot-vs-bot pause),
 * `useHumanVsBotPauseControls` (live human-vs-bot pause and clock-unfreeze
 * failure) and `useResignationControls`. The controller now passes the two
 * pause-state objects it already owns (`useSimulationPauseState`,
 * `useHumanVsBotPauseState`) and the clock controls, instead of repeating
 * their fields in three separate option lists. Call order, clock wiring and
 * the resignation rule are unchanged.
 *
 * @packageDocumentation
 */
import type { MutableRefObject } from 'react';
import type { XiangqiGame, PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { GameMode, MatchStatus, SimulationSetup } from '@xiangqi-forge/core/game-mode';
import type { GameResult } from '../solo-game';
import type { useGameClock } from '../time-control/useGameClock';
import { useSimulationControls } from './useSimulationControls';
import { useHumanVsBotPauseControls } from './useHumanVsBotPauseControls';
import { useResignationControls } from './useResignationControls';
import type { SimulationPauseState } from './useSimulationPauseState';
import type { HumanVsBotPauseState } from './useHumanVsBotPauseState';

type ClockControls = ReturnType<typeof useGameClock>;

/** Session state, pause states and callbacks the composed pause controls read and drive. */
export interface MatchPauseControlsOptions {
  gameMode: GameMode;
  matchStatus: MatchStatus;
  totalPlies: number;
  currentPly: number;
  currentGame: XiangqiGame;
  parsedPgn: ParsedPgn;
  isBotThinking: boolean;
  setIsBotThinking: (thinking: boolean) => void;
  simulationPause: SimulationPauseState;
  humanPause: HumanVsBotPauseState;
  matchClock: ClockControls;
  modeRef: MutableRefObject<GameMode>;
  matchStatusRef: MutableRefObject<MatchStatus>;
  gameResultRef: MutableRefObject<GameResult | null>;
  simulationRef: MutableRefObject<SimulationSetup | null>;
  latestPlyRef: MutableRefObject<number>;
  humanColorRef: MutableRefObject<PieceColor>;
  checkClock: ClockControls['refresh'];
  setCurrentPly: (value: number | ((prev: number) => number)) => void;
  cancelPendingBot: () => void;
  triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
  handleResign: () => void;
}

/**
 * Composes the simulation pause, the human-vs-bot pause and the resignation offer.
 *
 * @param options Session state, both pause states, clock controls and callbacks.
 * @returns The pause toggles, the resume-clock failure state and the resignation controls.
 */
export function useMatchPauseControls(options: MatchPauseControlsOptions) {
  const {
    gameMode,
    matchStatus,
    totalPlies,
    currentPly,
    currentGame,
    parsedPgn,
    isBotThinking,
    setIsBotThinking,
    simulationPause,
    humanPause,
    matchClock,
    modeRef,
    matchStatusRef,
    gameResultRef,
    simulationRef,
    latestPlyRef,
    humanColorRef,
    checkClock,
    setCurrentPly,
    cancelPendingBot,
    triggerBotMove,
    handleResign,
  } = options;

  const { toggleBotVsBotPause } = useSimulationControls({
    gameMode,
    matchStatus,
    currentPly,
    currentGame,
    parsedPgn,
    isBotThinking,
    isBotVsBotPaused: simulationPause.isBotVsBotPaused,
    isBotVsBotPausedRef: simulationPause.isBotVsBotPausedRef,
    setSimulationPaused: simulationPause.setSimulationPaused,
    pausedSimulationClock: simulationPause.pausedSimulationClock,
    modeRef,
    matchStatusRef,
    gameResultRef,
    simulationRef,
    latestPlyRef,
    checkClock,
    captureClock: matchClock.capture,
    resumeClock: matchClock.resume,
    freezeClock: matchClock.stop,
    setCurrentPly,
    cancelPendingBot,
    setIsBotThinking,
    triggerBotMove,
  });

  const { toggleHumanVsBotPause, humanVsBotResumeClockFailed, clearHumanVsBotResumeClockFailed } =
    useHumanVsBotPauseControls({
      currentGame,
      parsedPgn,
      isHumanVsBotPaused: humanPause.isHumanVsBotPaused,
      isHumanVsBotPausedRef: humanPause.isHumanVsBotPausedRef,
      setHumanVsBotPaused: humanPause.setHumanVsBotPaused,
      modeRef,
      matchStatusRef,
      gameResultRef,
      humanColorRef,
      freezeClock: matchClock.freeze,
      unfreezeClock: matchClock.unfreeze,
      cancelPendingBot,
      setIsBotThinking,
      triggerBotMove,
    });

  const { canResign, pendingResign, requestResign, confirmResign, cancelResign } =
    useResignationControls({
      gameMode,
      matchStatus,
      isBotThinking,
      totalPlies,
      isHumanVsBotPaused: humanPause.isHumanVsBotPaused,
      handleResign,
    });

  return {
    toggleBotVsBotPause,
    toggleHumanVsBotPause,
    humanVsBotResumeClockFailed,
    clearHumanVsBotResumeClockFailed,
    canResign,
    pendingResign,
    requestResign,
    confirmResign,
    cancelResign,
  };
}
