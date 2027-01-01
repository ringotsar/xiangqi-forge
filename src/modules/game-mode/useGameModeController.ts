/**
 * Coordinates mode transitions, match interruptions, and game-session resets.
 *
 * @remarks
 * This hook is the stateful boundary between mode-specific UI and the game
 * session; it does not implement the rules engine. It composes the clock,
 * protected mode switches, match results and the opponent move scheduler.
 * What a move or a player's action means is decided by pure `game-flow.ts`
 * (recording a move, endings and results), `game-records.ts` (the record of a
 * new game) and `bot-move.ts` (a playable move from the engine's answer).
 *
 * @packageDocumentation
 */
import type {
  UseGameModeControllerOptions,
  GameModeController,
} from './game-mode-controller-types';
import type { SoloEngineResources, SoloOpponent } from './solo-opponent';
import { useState, useRef, useLayoutEffect } from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import { type GameMode, type MatchStatus, isLiveGame } from './index';
import { useGameClock } from '../time-control/useGameClock';
import { useI18n } from '../i18n';
import type { SimulationSetup } from '@xiangqi-forge/core/game-mode';
import { useModeSwitch } from './useModeSwitch';
import { useSimulationPauseState } from './useSimulationPauseState';
import { useHumanVsBotPauseState } from './useHumanVsBotPauseState';
import { useSoloSelectionState } from './useSoloSelectionState';
import { useModeResetState } from './useModeResetState';
import { useTimeControlState, handleClockFlag } from './useTimeControlState';
import { useMatchSetup } from './useMatchSetup';
import { useMirroredState } from './useMirroredState';
import { useBotPresentation } from './useBotPresentation';
import { useHumanVsBotMatchSnapshot } from './useHumanVsBotMatchSnapshot';
import { useMoveHandlers } from './useMoveHandlers';
import { useMatchActions } from './useMatchActions';
import { useGameOverController } from './useGameOverController';
import { useBotRequestGate, useBotMoveScheduler } from './useBotMoveScheduler';
import { useMatchPauseControls } from './useMatchPauseControls';
import { buildGameModeControllerResult } from './game-mode-controller-result';
import { opponentEngine } from '../engine/opponent-engine';

/**
 * Frees the opponent's worker once the match that used it is over.
 *
 * @remarks
 * A worker reserves its linear memory as soon as it is instantiated and never
 * gives it back while alive, so an engine that outlives its match keeps it until
 * the page is reloaded. Every ending goes through this single function: mate,
 * resignation, agreed draw, 60-move claim, timeout, abandoned match, leaving for
 * analysis and unmount of the controller. A match that simply starts needs no
 * call — the previous one already released its worker before it ended.
 */
function releaseOpponentEngine(): void {
  opponentEngine.releaseIdle();
}

export type { UseGameModeControllerOptions, GameModeController };

/**
 * Orchestrates game modes, clocks, move execution and the public match actions.
 *
 * @remarks
 * Setup, protected switches, results, bot scheduling and player controls are
 * delegated to focused hooks; this controller keeps `executeMove` and board input.
 * @param options Current game state and callbacks for mode transitions.
 * @returns Mode-controller state and actions for the application shell.
 */
export function useGameModeController(options: UseGameModeControllerOptions): GameModeController {
  const {
    currentGame,
    currentPly,
    totalPlies,
    currentTurn,
    parsedPgn,
    setParsedPgn,
    setCurrentPly,
    selectedSquare,
    setSelectedSquare,
    setIsPlaying,
    onBoardFlipChange,
    onResetAuxiliaryState,
    initialGameMode,
  } = options;

  const { t, formatDecimal } = useI18n();

  const [gameMode, setGameMode] = useState<GameMode>(initialGameMode ?? 'analysis');
  // Callbacks read the mirror, the interface reads the state. Filled in a layout effect so an
  // abandoned render leaves no trace, and so a callback never sees a stale value.
  const modeRef = useRef(gameMode);
  useLayoutEffect(() => {
    modeRef.current = gameMode;
  }, [gameMode]);
  const [matchStatus, setMatchStatus] = useState<MatchStatus>(() => {
    const mode = initialGameMode ?? 'analysis';
    if (!isLiveGame(mode)) return 'idle';
    if (currentPly > 0 || (parsedPgn.mainLine && parsedPgn.mainLine.length > 0)) {
      return 'playing';
    }
    return 'setup';
  });
  const matchStatusRef = useRef<MatchStatus>(matchStatus);
  useLayoutEffect(() => {
    matchStatusRef.current = matchStatus;
  }, [matchStatus]);
  const humanColorRef = useRef<PieceColor>(options.initialHumanColor ?? 'red');
  const simulationPauseState = useSimulationPauseState();
  const { isBotVsBotPaused, isBotVsBotPausedRef, resetSimulationPause } = simulationPauseState;
  const humanPauseState = useHumanVsBotPauseState();
  const { isHumanVsBotPaused, isHumanVsBotPausedRef, resetHumanVsBotPause } = humanPauseState;
  const simulationRef = useRef<SimulationSetup | null>(null);
  const soloOpponentRef = useRef<SoloOpponent | null>(null);
  /** Engine build and resources frozen for the current solo match. */
  const soloResourcesRef = useRef<SoloEngineResources | null>(null);
  const [resumePly, setResumePly] = useState(0);
  // Read by the bot callbacks, never during render (see `modeRef` above).
  const latestPlyRef = useRef(currentPly);
  useLayoutEffect(() => {
    latestPlyRef.current = parsedPgn.mainLine.length;
  }, [parsedPgn.mainLine.length]);
  const botRequests = useBotRequestGate();
  const { isBotThinking, setIsBotThinking, cancelPendingBot } = botRequests;
  const timeControlState = useTimeControlState();
  const { timeControlRef, setTimeControl } = timeControlState;
  const matchClock = useGameClock((color) =>
    handleClockFlag({ gameResultRef, modeRef, humanColorRef, latestPlyRef, handleGameOver }, color),
  );
  const {
    start: startClock,
    reset: resetClock,
    stop: stopClock,
    refresh: checkClock,
    completeMove: completeClockMove,
    undoToPly: undoClockToPly,
    getRemainingMs,
  } = matchClock;

  const soloSelection = useSoloSelectionState({
    gameMode,
    initialHumanColor: options.initialHumanColor,
    initialBotDifficulty: options.initialBotDifficulty,
    initialCustomSettings: options.initialCustomSettings,
  });
  const {
    playerSideChoice,
    setPlayerSideChoice,
    actualHumanColor,
    setActualHumanColor,
    pickedDifficulty,
    setBotDifficulty,
    botDifficulty,
    customBotSettings,
    soloResponsePaceRef,
  } = soloSelection;

  const [isCustomDifficultyModalOpen, setIsCustomDifficultyModalOpen] = useState<boolean>(false);
  const drawOffer = useMirroredState<string | null>(null);
  const setDrawOfferNotification = drawOffer.set;
  const botPresentation = useBotPresentation(botDifficulty, customBotSettings);

  const gameOver = useGameOverController({
    matchStatusRef,
    setMatchStatus,
    stopClock,
    cancelPendingBot,
    setIsBotThinking,
    setSelectedSquare,
    setIsPlaying,
    setParsedPgn,
    releaseOpponentEngine,
    resetHumanVsBotPause,
  });
  const {
    setIsGameOverModalOpen,
    gameResultRef,
    setGameResult,
    clearGameOverModalTimer,
    handleGameOver,
  } = gameOver;

  const { triggerBotMove } = useBotMoveScheduler({
    requestGate: botRequests,
    modeRef,
    gameResultRef,
    isSimulationPausedRef: isBotVsBotPausedRef,
    isHumanVsBotPausedRef,
    latestPlyRef,
    pickedDifficulty,
    customBotSettings,
    humanColorRef,
    simulationRef,
    timeControlRef,
    soloOpponentRef,
    soloResourcesRef,
    checkClock,
    completeClockMove,
    getRemainingMs,
    setParsedPgn,
    setCurrentPly,
    handleGameOver,
    t,
  });

  // Match setup follows the result hook and bot scheduler: new sessions can
  // cancel old requests, while a new bot game may immediately request a move.
  const matchSetup = useMatchSetup({
    modeRef,
    matchStatusRef,
    humanColorRef,
    latestPlyRef,
    timeControlRef,
    playerSideChoice,
    pickedDifficulty,
    customBotSettings,
    setActualHumanColor,
    setGameMode,
    setMatchStatus,
    cancelPendingBot,
    releaseOpponentEngine,
    clearGameOverModalTimer,
    setIsGameOverModalOpen,
    setIsBotThinking,
    setSelectedSquare,
    setGameResult,
    setDrawOfferNotification,
    setIsPlaying,
    simulationRef,
    soloOpponentRef,
    soloResourcesRef,
    setResumePly,
    setPickedDifficulty: setBotDifficulty,
    setPlayerSideChoice,
    setTimeControl,
    resumeClock: matchClock.resume,
    resetSimulationPause,
    resetHumanVsBotPause,
    soloResponsePaceRef,
    startClock,
    resetClock,
    stopClock,
    triggerBotMove,
    setParsedPgn,
    setCurrentPly,
    onBoardFlipChange,
    onResetAuxiliaryState,
    t,
  });

  const {
    setupSoloLobby,
    setupHumanVsHumanLocalLobby,
    setupBotVsBotLobby,
    startSoloGame,
    startHumanVsHumanLocalGame,
    startBotVsBotGame,
    enterAnalysisMode,
  } = matchSetup;

  const { captureHumanVsBotMatch } = useHumanVsBotMatchSnapshot({
    modeRef,
    matchStatusRef,
    gameResultRef,
    humanColorRef,
    soloOpponentRef,
    soloResourcesRef,
    parsedPgn,
    pickedDifficulty,
    customBotSettings,
    captureClock: matchClock.capture,
  });

  const modeSwitch = useModeSwitch({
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
    onGoHome: options.onGoHome,
  });

  const { setPendingModeChange } = modeSwitch;

  const moveHandlers = useMoveHandlers({
    currentGame,
    currentPly,
    currentTurn,
    parsedPgn,
    gameMode,
    matchStatusRef,
    isHumanVsBotPausedRef,
    gameResultRef,
    timeControlRef,
    latestPlyRef,
    actualHumanColor,
    isBotThinking,
    selectedSquare,
    setSelectedSquare,
    setParsedPgn,
    setCurrentPly,
    setMatchStatus,
    startClock,
    completeClockMove,
    checkClock,
    handleGameOver,
    triggerBotMove,
  });

  // Player controls use the same clock/result refs and session starters as
  // moves and protected mode switches; executeMove remains in this controller.
  const matchActions = useMatchActions({
    gameMode,
    matchStatusRef,
    gameResultRef,
    latestPlyRef,
    currentGame,
    currentPly,
    currentTurn,
    parsedPgn,
    isBotThinking,
    isHumanVsBotPausedRef,
    actualHumanColor,
    playerSideChoice,
    pickedDifficulty,
    botDifficulty,
    customBotSettings,
    checkClock,
    undoClockToPly,
    cancelPendingBot,
    setIsBotThinking,
    clearGameOverModalTimer,
    setGameResult,
    setIsGameOverModalOpen,
    setParsedPgn,
    setCurrentPly,
    setSelectedSquare,
    startSoloGame,
    setupSoloLobby,
    startHumanVsHumanLocalGame,
    setupHumanVsHumanLocalLobby,
    startBotVsBotGame,
    handleGameOver,
    setDrawOfferNotification,
    t,
    formatDecimal,
  });

  const { handleResign } = matchActions;

  const { resetModeState } = useModeResetState({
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
  });

  const pauseControls = useMatchPauseControls({
    gameMode,
    matchStatus,
    totalPlies,
    currentPly,
    currentGame,
    parsedPgn,
    isBotThinking,
    setIsBotThinking,
    simulationPause: simulationPauseState,
    humanPause: humanPauseState,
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
  });

  return buildGameModeControllerResult({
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
  });
}
