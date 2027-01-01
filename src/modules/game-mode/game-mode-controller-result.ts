/**
 * Assembles the public result of `useGameModeController`.
 *
 * @remarks
 * Extracted from the controller hook (issue #347, lot 3): the hook keeps the
 * session state, the mirrored refs and every sub-hook call in their original
 * order, and this module only builds the returned object. Several properties
 * are getters that read the mirrored refs at access time — they are preserved
 * verbatim, together with the comment that explains why. Sub-hook results are
 * passed as the grouped objects the hook already holds, so the call site does
 * not repeat every field.
 *
 * @packageDocumentation
 */
import { isSoloMode, opponentDifficultyInMode } from '@xiangqi-forge/core/game-mode';
import type { GameModeController } from './game-mode-controller-types';
import type { GameMode, MatchStatus } from './index';
import type { useTimeControlState } from './useTimeControlState';
import type { useMatchSetup } from './useMatchSetup';
import type { useModeSwitch } from './useModeSwitch';
import type { useSoloSelectionState } from './useSoloSelectionState';
import type { useBotPresentation } from './useBotPresentation';
import type { useGameOverController } from './useGameOverController';
import type { useBotRequestGate } from './useBotMoveScheduler';
import type { useMoveHandlers } from './useMoveHandlers';
import type { useMatchActions } from './useMatchActions';
import type { useMatchPauseControls } from './useMatchPauseControls';

/** Values, grouped sub-hook results and mirrored refs the controller result is built from. */
export interface BuildGameModeControllerResultOptions {
  readonly timeControlState: Pick<
    ReturnType<typeof useTimeControlState>,
    'timeControl' | 'setTimeControl'
  >;
  readonly matchClock: { readonly snapshot: GameModeController['clock'] };
  readonly captureHumanVsBotMatch: GameModeController['captureHumanVsBotMatch'];
  readonly matchSetup: Pick<
    ReturnType<typeof useMatchSetup>,
    | 'resumeHumanVsBotGame'
    | 'setupSoloLobby'
    | 'setupHumanVsHumanLocalLobby'
    | 'startSoloGame'
    | 'startHumanVsHumanLocalGame'
    | 'startBotVsBotGame'
  >;
  readonly resumePly: GameModeController['resumePly'];
  readonly totalPlies: GameModeController['totalPlies'];
  readonly gameMode: GameMode;
  readonly modeRef: { current: GameMode };
  readonly setGameMode: GameModeController['setGameMode'];
  readonly matchStatus: MatchStatus;
  readonly matchStatusRef: { current: MatchStatus };
  readonly modeSwitch: Pick<
    ReturnType<typeof useModeSwitch>,
    | 'pendingModeChange'
    | 'pendingModeChangeRef'
    | 'confirmPendingModeChange'
    | 'cancelPendingModeChange'
    | 'selectMode'
    | 'requestGoHome'
    | 'requestReconfigure'
    | 'checkIsGameInProgress'
  >;
  readonly soloSelection: Pick<
    ReturnType<typeof useSoloSelectionState>,
    | 'playerSideChoice'
    | 'setPlayerSideChoice'
    | 'actualHumanColor'
    | 'setActualHumanColor'
    | 'pickedDifficulty'
    | 'setBotDifficulty'
    | 'customBotSettings'
    | 'setCustomBotSettings'
    | 'soloResponsePaceMs'
    | 'setSoloResponsePaceMs'
  >;
  readonly botPresentation: ReturnType<typeof useBotPresentation>;
  readonly isCustomDifficultyModalOpen: GameModeController['isCustomDifficultyModalOpen'];
  readonly setIsCustomDifficultyModalOpen: GameModeController['setIsCustomDifficultyModalOpen'];
  readonly gameOver: Pick<
    ReturnType<typeof useGameOverController>,
    | 'isGameOverModalOpen'
    | 'setIsGameOverModalOpen'
    | 'gameResultRef'
    | 'setGameResult'
    | 'clearGameOverModalTimer'
    | 'handleGameOver'
  >;
  readonly botRequests: Pick<
    ReturnType<typeof useBotRequestGate>,
    'isBotThinking' | 'botMoveEngineKinds' | 'cancelPendingBot'
  >;
  readonly isBotVsBotPaused: GameModeController['isBotVsBotPaused'];
  readonly isHumanVsBotPaused: GameModeController['isHumanVsBotPaused'];
  readonly drawOffer: {
    readonly value: string | null;
    readonly ref: { current: string | null };
    readonly set: (notification: string | null) => void;
  };
  readonly triggerBotMove: GameModeController['triggerBotMove'];
  readonly moveHandlers: ReturnType<typeof useMoveHandlers>;
  readonly matchActions: Pick<
    ReturnType<typeof useMatchActions>,
    'handleUndo' | 'handleRestart' | 'handleResign' | 'handleOfferDraw' | 'handleClaim60MovesDraw'
  >;
  readonly pauseControls: ReturnType<typeof useMatchPauseControls>;
  readonly currentGame: { readonly canClaim60MovesDraw: () => boolean };
  readonly resetModeState: GameModeController['resetModeState'];
}

/**
 * Builds the controller result the application shell consumes.
 *
 * @param options Grouped sub-hook results, session values and mirrored refs.
 * @returns The same object the hook returned before the extraction, getters included.
 */
export function buildGameModeControllerResult(
  options: BuildGameModeControllerResultOptions,
): GameModeController {
  const {
    timeControlState,
    matchClock,
    captureHumanVsBotMatch,
    matchSetup,
    resumePly,
    totalPlies,
    gameMode,
    modeRef,
    setGameMode,
    matchStatus,
    matchStatusRef,
    modeSwitch,
    soloSelection,
    botPresentation,
    isCustomDifficultyModalOpen,
    setIsCustomDifficultyModalOpen,
    gameOver,
    botRequests,
    isBotVsBotPaused,
    isHumanVsBotPaused,
    drawOffer,
    triggerBotMove,
    moveHandlers,
    matchActions,
    pauseControls,
    currentGame,
    resetModeState,
  } = options;
  const { timeControl, setTimeControl } = timeControlState;
  const {
    resumeHumanVsBotGame,
    setupSoloLobby,
    setupHumanVsHumanLocalLobby,
    startSoloGame,
    startHumanVsHumanLocalGame,
    startBotVsBotGame,
  } = matchSetup;
  const {
    pendingModeChange,
    pendingModeChangeRef,
    confirmPendingModeChange,
    cancelPendingModeChange,
    selectMode,
    requestGoHome,
    requestReconfigure,
    checkIsGameInProgress,
  } = modeSwitch;
  const {
    playerSideChoice,
    setPlayerSideChoice,
    actualHumanColor,
    setActualHumanColor,
    pickedDifficulty,
    setBotDifficulty,
    customBotSettings,
    setCustomBotSettings,
    soloResponsePaceMs,
    setSoloResponsePaceMs,
  } = soloSelection;
  const { currentDiffConfig, currentBotPersona, currentBotName } = botPresentation;
  const {
    isGameOverModalOpen,
    setIsGameOverModalOpen,
    gameResultRef,
    setGameResult,
    clearGameOverModalTimer,
    handleGameOver,
  } = gameOver;
  const { isBotThinking, botMoveEngineKinds, cancelPendingBot } = botRequests;
  const drawOfferNotification = drawOffer.value;
  const drawOfferNotificationRef = drawOffer.ref;
  const setDrawOfferNotification = drawOffer.set;
  const { executeMove, handleSquareClick, handlePieceDrop } = moveHandlers;
  const { handleUndo, handleRestart, handleResign, handleOfferDraw, handleClaim60MovesDraw } =
    matchActions;
  const {
    toggleBotVsBotPause,
    toggleHumanVsBotPause,
    humanVsBotResumeClockFailed,
    clearHumanVsBotResumeClockFailed,
    canResign,
    pendingResign,
    requestResign,
    confirmResign,
    cancelResign,
  } = pauseControls;

  return {
    timeControl,
    setTimeControl,
    clock: matchClock.snapshot,
    captureHumanVsBotMatch,
    resumeHumanVsBotGame,
    resumePly,
    totalPlies,
    // Read the mirror, not the state: `useMatchSetup.applyMode` writes it before asking for a
    // render, and the rest of that handler must see the new mode without waiting for it.
    get gameMode(): GameMode {
      return modeRef.current ?? gameMode;
    },
    setGameMode,
    get isSoloGame(): boolean {
      return isSoloMode(modeRef.current ?? gameMode);
    },
    get matchStatus(): MatchStatus {
      return matchStatusRef.current ?? matchStatus;
    },
    get isSoloGameStarted(): boolean {
      return (
        isSoloMode(modeRef.current ?? gameMode) &&
        (matchStatusRef.current === 'playing' || matchStatusRef.current === 'ended')
      );
    },
    get isHumanVsHumanLocalGameStarted(): boolean {
      return (
        (modeRef.current ?? gameMode) === 'humanVsHumanLocal' &&
        (matchStatusRef.current === 'playing' || matchStatusRef.current === 'ended')
      );
    },
    setupSoloLobby,
    setupHumanVsHumanLocalLobby,
    playerSideChoice,
    setPlayerSideChoice,
    actualHumanColor,
    setActualHumanColor,
    get botDifficulty(): GameModeController['botDifficulty'] {
      return opponentDifficultyInMode(modeRef.current ?? gameMode, pickedDifficulty);
    },
    setBotDifficulty,
    customBotSettings,
    setCustomBotSettings,
    soloResponsePaceMs,
    setSoloResponsePaceMs,
    currentDiffConfig,
    currentBotPersona,
    currentBotName,
    isCustomDifficultyModalOpen,
    setIsCustomDifficultyModalOpen,
    isGameOverModalOpen,
    setIsGameOverModalOpen,
    get gameResult(): GameModeController['gameResult'] {
      return gameResultRef.current;
    },
    setGameResult,
    isBotThinking,
    botMoveEngineKinds,
    isBotVsBotPaused,
    toggleBotVsBotPause,
    isHumanVsBotPaused,
    humanVsBotResumeClockFailed,
    clearHumanVsBotResumeClockFailed,
    toggleHumanVsBotPause,
    cancelPendingBot,
    get drawOfferNotification(): string | null {
      return drawOfferNotificationRef.current ?? drawOfferNotification;
    },
    setDrawOfferNotification,
    clearGameOverModalTimer,
    handleGameOver,
    triggerBotMove,
    startSoloGame,
    startHumanVsHumanLocalGame,
    startBotVsBotGame,
    selectMode,
    requestGoHome,
    requestReconfigure,
    get pendingModeChange(): GameModeController['pendingModeChange'] {
      return pendingModeChangeRef.current ?? pendingModeChange;
    },
    confirmPendingModeChange,
    cancelPendingModeChange,
    get isGameInProgress(): boolean {
      return checkIsGameInProgress();
    },
    executeMove,
    handleSquareClick,
    handlePieceDrop,
    handleUndo,
    handleRestart,
    canResign,
    pendingResign,
    requestResign,
    confirmResign,
    cancelResign,
    handleResign,
    handleOfferDraw,
    get canClaim60MovesDraw(): boolean {
      return currentGame.canClaim60MovesDraw();
    },
    handleClaim60MovesDraw,
    resetModeState,
  };
}
