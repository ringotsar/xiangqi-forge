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
  type GameMode,
  type MatchStatus,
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
  startBotVsBotGame: () => void;
  enterAnalysisMode: () => void;
}

/** Guards an ongoing match and applies the caller's corresponding mode transition. */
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
  startBotVsBotGame,
  enterAnalysisMode,
}: UseModeSwitchOptions) {
  const [pendingModeChange, setPendingModeChangeState] = useState<GameMode | null>(null);
  const pendingModeChangeRef = useRef<GameMode | null>(null);

  const setPendingModeChange = useCallback((mode: GameMode | null) => {
    pendingModeChangeRef.current = mode;
    setPendingModeChangeState(mode);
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
    (newMode: GameMode) => {
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setPendingModeChange(null);
      if (isSoloMode(newMode)) {
        setupSoloLobby(newMode);
      } else if (newMode === 'humanVsHumanLocal') {
        setupHumanVsHumanLocalLobby();
      } else if (newMode === 'botVsBot') {
        startBotVsBotGame();
      } else {
        enterAnalysisMode();
      }
    },
    [
      setupSoloLobby,
      setupHumanVsHumanLocalLobby,
      startBotVsBotGame,
      enterAnalysisMode,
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
    confirmPendingModeChange,
    cancelPendingModeChange,
  };
}
