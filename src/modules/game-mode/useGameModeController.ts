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
import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import {
  type GameMode,
  type NavigationTarget,
  type MatchStatus,
  isLiveGame,
  isSoloMode,
} from './index';
import {
  type BotDifficulty,
  type BotPresetDifficulty,
  type PlayerSideChoice,
  type BotCustomSettings,
  DEFAULT_BOT_CUSTOM_SETTINGS,
  getDifficultyConfig,
  getBotPersona,
  type GameResult,
} from '../solo-game';
import {
  DEFAULT_TIME_CONTROL,
  TimeControlSchema,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';
import { useGameClock } from '../time-control/useGameClock';
import { useI18n } from '../i18n';
import { timeoutResult } from '@xiangqi-forge/core/game-mode';
import { opponentDifficultyInMode, type SimulationSetup } from '@xiangqi-forge/core/game-mode';
import { useModeSwitch } from './useModeSwitch';
import { useSimulationPauseState } from './useSimulationPauseState';
import { useMatchSetup } from './useMatchSetup';
import { useResignationControls } from './useResignationControls';
import { useSoloMatchSnapshot } from './useSoloMatchSnapshot';
import { useSimulationControls } from './useSimulationControls';
import { useMoveHandlers } from './useMoveHandlers';
import { useMatchActions } from './useMatchActions';
import { useGameOverController } from './useGameOverController';
import { useBotRequestGate, useBotMoveScheduler } from './useBotMoveScheduler';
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

  const { t, formatDecimal, language } = useI18n();

  const [gameMode, setGameMode] = useState<GameMode>(initialGameMode ?? 'analysis');
  const modeRef = useRef(gameMode);
  modeRef.current = gameMode;
  const [matchStatus, setMatchStatus] = useState<MatchStatus>(() => {
    const mode = initialGameMode ?? 'analysis';
    if (!isLiveGame(mode)) return 'idle';
    if (currentPly > 0 || (parsedPgn.mainLine && parsedPgn.mainLine.length > 0)) {
      return 'playing';
    }
    return 'setup';
  });
  const matchStatusRef = useRef<MatchStatus>(matchStatus);
  matchStatusRef.current = matchStatus;
  const humanColorRef = useRef<PieceColor>(options.initialHumanColor ?? 'red');
  const {
    isBotVsBotPaused,
    isBotVsBotPausedRef,
    setSimulationPaused,
    resetSimulationPause,
    pausedSimulationClock,
  } = useSimulationPauseState();
  const simulationRef = useRef<SimulationSetup | null>(null);
  const soloOpponentRef = useRef<SoloOpponent | null>(null);
  /** Engine build and resources frozen for the current solo match. */
  const soloResourcesRef = useRef<SoloEngineResources | null>(null);
  const [resumePly, setResumePly] = useState(0);
  const latestPlyRef = useRef(currentPly);
  latestPlyRef.current = parsedPgn.mainLine.length;
  const botRequests = useBotRequestGate();
  const { isBotThinking, setIsBotThinking, cancelPendingBot } = botRequests;
  const [timeControl, setTimeControlState] = useState<TimeControl>({ ...DEFAULT_TIME_CONTROL });
  const timeControlRef = useRef(timeControl);
  const setTimeControl = useCallback((control: TimeControl) => {
    const validated = TimeControlSchema.parse(control);
    timeControlRef.current = validated;
    setTimeControlState(validated);
  }, []);
  const matchClock = useGameClock((color) => {
    if (gameResultRef.current || !isLiveGame(modeRef.current)) return;
    handleGameOver(
      timeoutResult(
        { mode: modeRef.current, humanColor: humanColorRef.current, flagged: color },
        { totalPlies: latestPlyRef.current },
      ),
      0,
    );
  });
  const {
    start: startClock,
    reset: resetClock,
    stop: stopClock,
    refresh: checkClock,
    completeMove: completeClockMove,
    undoToPly: undoClockToPly,
    getRemainingMs,
  } = matchClock;

  const [playerSideChoice, setPlayerSideChoice] = useState<PlayerSideChoice>(
    options.initialHumanColor === 'black' ? 'black' : 'red',
  );
  const [actualHumanColor, setActualHumanColor] = useState<PieceColor>(
    options.initialHumanColor ?? 'red',
  );
  // Difficulty last picked among the bots; the laboratory plays the custom bot whatever it is.
  const [pickedDifficulty, setBotDifficulty] = useState<BotPresetDifficulty>(
    options.initialBotDifficulty ?? 'medium',
  );
  const botDifficulty = opponentDifficultyInMode(gameMode, pickedDifficulty);
  const [customBotSettings, setCustomBotSettings] = useState<BotCustomSettings>(
    () => options.initialCustomSettings ?? { ...DEFAULT_BOT_CUSTOM_SETTINGS },
  );
  /**
   * Presentation pace chosen for the next solo game, in milliseconds.
   *
   * @remarks
   * `null` plays the persona's own delay. This only paces the presentation of a
   * move the bot already found; it never changes its search settings, which
   * stay in the laboratory. Read through a ref so a game started in the same
   * tick as the choice uses it.
   */
  const [soloResponsePaceMs, setSoloResponsePaceMs] = useState<number | null>(null);
  const soloResponsePaceRef = useRef<number | null>(soloResponsePaceMs);
  soloResponsePaceRef.current = soloResponsePaceMs;

  const [isCustomDifficultyModalOpen, setIsCustomDifficultyModalOpen] = useState<boolean>(false);
  const [drawOfferNotification, setDrawOfferNotificationState] = useState<string | null>(null);
  const drawOfferNotificationRef = useRef<string | null>(null);

  const setDrawOfferNotification = useCallback((notification: string | null) => {
    drawOfferNotificationRef.current = notification;
    setDrawOfferNotificationState(notification);
  }, []);
  const currentDiffConfig = useMemo(() => {
    return getDifficultyConfig(botDifficulty, customBotSettings, language);
  }, [botDifficulty, customBotSettings, language]);

  const currentBotPersona = useMemo(() => {
    return getBotPersona(botDifficulty, customBotSettings);
  }, [botDifficulty, customBotSettings]);

  const currentBotName = t(`soloGame.bots.${botDifficulty}.name`);

  const {
    isGameOverModalOpen,
    setIsGameOverModalOpen,
    gameResultRef,
    setGameResult,
    clearGameOverModalTimer,
    handleGameOver,
  } = useGameOverController({
    matchStatusRef,
    setMatchStatus,
    stopClock,
    cancelPendingBot,
    setIsBotThinking,
    setSelectedSquare,
    setIsPlaying,
    setParsedPgn,
    releaseOpponentEngine,
  });

  const { triggerBotMove } = useBotMoveScheduler({
    requestGate: botRequests,
    modeRef,
    gameResultRef,
    isSimulationPausedRef: isBotVsBotPausedRef,
    latestPlyRef,
    pickedDifficulty,
    customBotSettings,
    humanColorRef,
    simulationRef,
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
  const {
    resumeSoloGame,
    startSoloGame,
    setupSoloLobby,
    setupHumanVsHumanLocalLobby,
    startHumanVsHumanLocalGame,
    startBotVsBotGame,
    setupBotVsBotLobby,
    enterAnalysisMode,
  } = useMatchSetup({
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

  const { captureSoloMatch } = useSoloMatchSnapshot({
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

  const {
    pendingModeChange,
    pendingModeChangeRef,
    setPendingModeChange,
    checkIsGameInProgress,
    selectMode,
    requestGoHome,
    requestReconfigure,
    confirmPendingModeChange,
    cancelPendingModeChange,
  } = useModeSwitch({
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
    onGoHome: options.onGoHome,
  });

  const { executeMove, handleSquareClick, handlePieceDrop } = useMoveHandlers({
    currentGame,
    currentPly,
    currentTurn,
    parsedPgn,
    gameMode,
    matchStatusRef,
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
  const { handleUndo, handleRestart, handleResign, handleOfferDraw, handleClaim60MovesDraw } =
    useMatchActions({
      gameMode,
      matchStatusRef,
      gameResultRef,
      latestPlyRef,
      currentGame,
      currentPly,
      currentTurn,
      parsedPgn,
      isBotThinking,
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

  /**
   * Resets mode-specific state when switching to analysis or loading external games.
   */
  const resetModeState = useCallback(() => {
    cancelPendingBot();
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
  ]);

  const { capture: captureClock, resume: resumeClock, stop: freezeClock } = matchClock;
  const { toggleBotVsBotPause } = useSimulationControls({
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
  });

  const { canResign, pendingResign, requestResign, confirmResign, cancelResign } =
    useResignationControls({
      gameMode,
      matchStatus,
      isBotThinking,
      totalPlies,
      handleResign,
    });

  useEffect(
    () => () => {
      cancelPendingBot();
      releaseOpponentEngine();
    },
    [cancelPendingBot],
  );

  return {
    timeControl,
    setTimeControl,
    clock: matchClock.snapshot,
    captureSoloMatch,
    resumeSoloGame,
    resumePly,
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
    get botDifficulty(): BotDifficulty {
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
    get gameResult(): GameResult | null {
      return gameResultRef.current;
    },
    setGameResult,
    isBotThinking,
    isBotVsBotPaused,
    toggleBotVsBotPause,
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
    get pendingModeChange(): NavigationTarget | null {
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
