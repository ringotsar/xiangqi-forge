/**
 * Coordinates protected mode changes and the pending confirmation.
 *
 * @remarks
 * Reads the caller's synchronous mode/match/result refs so a confirmation in
 * the same tick observes the pending target before React has rendered it.
 * Starting or resetting a match remains the caller's responsibility.
 *
 * @packageDocumentation
 */
import { useCallback, useRef, useState, type MutableRefObject } from 'react';
import type { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { GameResult } from '@xiangqi-forge/core/solo-game';
import {
  isLiveGame,
  isSoloMode,
  modeUsesSetupScreen,
  type GameMode,
  type MatchStatus,
  type NavigationTarget,
  type SoloMode,
} from '@xiangqi-forge/core/game-mode';

interface UseModeSwitchOptions {
  gameMode: GameMode;
  modeRef: MutableRefObject<GameMode>;
  matchStatusRef: MutableRefObject<MatchStatus>;
  gameResultRef: MutableRefObject<GameResult | null>;
  currentGame: XiangqiGame;
  clearGameOverModalTimer: () => void;
  setIsGameOverModalOpen: (open: boolean) => void;
  setupSoloLobby: (target?: SoloMode) => void;
  setupHumanVsHumanLocalLobby: () => void;
  setupBotVsBotLobby: () => void;
  enterAnalysisMode: () => void;
  /** Pause lock (round-2 review B1bis): setup cannot reopen while paused. */
  isHumanVsBotPausedRef?: MutableRefObject<boolean> | undefined;
  onGoHome?: (() => void) | undefined;
}

/** Guards an ongoing match and applies the caller's corresponding mode or home transition. */
export function useModeSwitch({
  gameMode,
  modeRef,
  matchStatusRef,
  gameResultRef,
  currentGame,
  clearGameOverModalTimer,
  setIsGameOverModalOpen,
  setupSoloLobby,
  setupHumanVsHumanLocalLobby,
  setupBotVsBotLobby,
  enterAnalysisMode,
  isHumanVsBotPausedRef,
  onGoHome,
}: UseModeSwitchOptions) {
  const [pendingModeChange, setPendingModeChangeState] = useState<NavigationTarget | null>(null);
  const pendingModeChangeRef = useRef<NavigationTarget | null>(null);

  const setPendingModeChange = useCallback((target: NavigationTarget | null) => {
    pendingModeChangeRef.current = target;
    setPendingModeChangeState(target);
  }, []);

  /** An active live match cannot be abandoned without confirmation. */
  const checkIsGameInProgress = useCallback(() => {
    const currentMode = modeRef.current;
    if (!isLiveGame(currentMode)) {
      return false;
    }
    return (
      matchStatusRef.current === 'playing' &&
      gameResultRef.current === null &&
      !currentGame.isCheckmate() &&
      !currentGame.isStalemate()
    );
  }, [currentGame, modeRef, matchStatusRef, gameResultRef]);

  const applyModeChange = useCallback(
    (target: NavigationTarget) => {
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setPendingModeChange(null);
      if (target === 'home') {
        enterAnalysisMode();
        onGoHome?.();
      } else if (isSoloMode(target)) {
        setupSoloLobby(target);
      } else if (target === 'humanVsHumanLocal') {
        setupHumanVsHumanLocalLobby();
      } else if (target === 'botVsBot') {
        setupBotVsBotLobby();
      } else {
        enterAnalysisMode();
      }
    },
    [
      setupSoloLobby,
      setupHumanVsHumanLocalLobby,
      setupBotVsBotLobby,
      enterAnalysisMode,
      onGoHome,
      clearGameOverModalTimer,
      setIsGameOverModalOpen,
      setPendingModeChange,
    ],
  );

  const selectMode = useCallback(
    (newMode: GameMode, force: boolean = false) => {
      if (newMode === gameMode) return;
      if (!force && checkIsGameInProgress()) {
        setPendingModeChange(newMode);
        return;
      }
      applyModeChange(newMode);
    },
    [gameMode, checkIsGameInProgress, applyModeChange, setPendingModeChange],
  );

  const requestGoHome = useCallback(
    (force: boolean = false) => {
      if (!force && checkIsGameInProgress()) {
        setPendingModeChange('home');
        return;
      }
      applyModeChange('home');
    },
    [checkIsGameInProgress, applyModeChange, setPendingModeChange],
  );

  /**
   * Re-opens the pre-game `setup` screen for the current mode (`humanVsBot`,
   * `humanVsHumanLocal`, or `lab`), prompting via `InterruptGameModal` if a live
   * game is still in progress.
   */
  const requestReconfigure = useCallback(
    (force: boolean = false) => {
      if (isHumanVsBotPausedRef?.current) return;
      const activeMode = modeRef.current ?? gameMode;
      if (!modeUsesSetupScreen(activeMode)) return;
      if (!force && checkIsGameInProgress()) {
        setPendingModeChange(activeMode);
        return;
      }
      applyModeChange(activeMode);
    },
    [
      modeRef,
      gameMode,
      checkIsGameInProgress,
      applyModeChange,
      setPendingModeChange,
      isHumanVsBotPausedRef,
    ],
  );

  const confirmPendingModeChange = useCallback(() => {
    const target = pendingModeChangeRef.current;
    if (target) {
      applyModeChange(target);
    }
  }, [applyModeChange]);

  const cancelPendingModeChange = useCallback(() => {
    setPendingModeChange(null);
  }, [setPendingModeChange]);

  return {
    pendingModeChange,
    pendingModeChangeRef,
    setPendingModeChange,
    checkIsGameInProgress,
    selectMode,
    requestGoHome,
    requestReconfigure,
    confirmPendingModeChange,
    cancelPendingModeChange,
  };
}
