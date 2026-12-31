/**
 * Mode reset and controller teardown of the game-mode controller.
 *
 * @remarks
 * Extracted from `useGameModeController` for the 500-line cap. `resetModeState`
 * abandons the current match back to analysis: it cancels any bot search,
 * clears the humanVsBot pause, frees the opponent's worker and stops the clock.
 * The unmount cleanup performs the same worker release, so an engine never
 * outlives the page that created it.
 *
 * @packageDocumentation
 */
import { useCallback, useEffect, type MutableRefObject } from 'react';
import type { GameMode, MatchStatus, NavigationTarget } from '@xiangqi-forge/core/game-mode';
import type { GameResult } from '../solo-game';

/** Session state and callbacks the mode reset reads and drives. */
export interface ModeResetStateOptions {
  modeRef: MutableRefObject<GameMode>;
  matchStatusRef: MutableRefObject<MatchStatus>;
  cancelPendingBot: () => void;
  resetHumanVsBotPause: () => void;
  releaseOpponentEngine: () => void;
  clearGameOverModalTimer: () => void;
  setIsBotThinking: (thinking: boolean) => void;
  setGameResult: (result: GameResult | null) => void;
  setIsGameOverModalOpen: (open: boolean) => void;
  setDrawOfferNotification: (notification: string | null) => void;
  setPendingModeChange: (target: NavigationTarget | null) => void;
  setGameMode: (mode: GameMode) => void;
  setMatchStatus: (status: MatchStatus) => void;
  stopClock: () => void;
}

/** The mode reset plus the controller's unmount cleanup. */
export function useModeResetState(options: ModeResetStateOptions): {
  resetModeState: () => void;
} {
  const {
    modeRef,
    matchStatusRef,
    cancelPendingBot,
    resetHumanVsBotPause,
    releaseOpponentEngine,
    clearGameOverModalTimer,
    setIsBotThinking,
    setGameResult,
    setIsGameOverModalOpen,
    setDrawOfferNotification,
    setPendingModeChange,
    setGameMode,
    setMatchStatus,
    stopClock,
  } = options;

  /**
   * Resets mode-specific state when switching to analysis or loading external games.
   */
  const resetModeState = useCallback(() => {
    cancelPendingBot();
    resetHumanVsBotPause();
    // Loading another game abandons the match the bot was playing in.
    releaseOpponentEngine();
    clearGameOverModalTimer();
    setIsBotThinking(false);
    setGameResult(null);
    setIsGameOverModalOpen(false);
    setDrawOfferNotification(null);
    setPendingModeChange(null);
    setGameMode('analysis');
    modeRef.current = 'analysis';
    setMatchStatus('idle');
    matchStatusRef.current = 'idle';
    stopClock();
  }, [
    cancelPendingBot,
    clearGameOverModalTimer,
    setIsBotThinking,
    setGameResult,
    setIsGameOverModalOpen,
    setDrawOfferNotification,
    setPendingModeChange,
    stopClock,
    resetHumanVsBotPause,
    releaseOpponentEngine,
    modeRef,
    matchStatusRef,
    setGameMode,
    setMatchStatus,
  ]);

  useEffect(
    () => () => {
      cancelPendingBot();
      releaseOpponentEngine();
    },
    [cancelPendingBot, releaseOpponentEngine],
  );

  return { resetModeState };
}
