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
import type { SoloEngineResources, SoloOpponent } from './solo-opponent';
import {
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { INITIAL_XIANGQI_FEN, XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { Position, PieceColor, Move } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import {
  type GameMode,
  type NavigationTarget,
  type SoloMode,
  type MatchStatus,
  isLiveGame,
  isHumanTurnInMode,
  isSoloMode,
} from './index';
import {
  type BotDifficulty,
  type BotPresetDifficulty,
  type PlayerSideChoice,
  type BotCustomSettings,
  type BotPersona,
  DEFAULT_BOT_CUSTOM_SETTINGS,
  getDifficultyConfig,
  getBotPersona,
  type GameResult,
} from '../solo-game';
import {
  DEFAULT_TIME_CONTROL,
  TimeControlSchema,
  type TimeControl,
  type ClockSnapshot,
} from '@xiangqi-forge/core/time-control';
import { useGameClock } from '../time-control/useGameClock';
import { useI18n } from '../i18n';
import { outcomeAfterMove, recordMove, timeoutResult } from '@xiangqi-forge/core/game-mode';
import {
  isUntimedSimulation,
  opponentDifficultyInMode,
  type SimulationSetup,
  type SoloMatchSnapshot,
} from '@xiangqi-forge/core/game-mode';
import { engineService } from '../engine/engine-service';
import { opponentResourcesFrom } from '../engine/opponent-engine';
import { useModeSwitch } from './useModeSwitch';
import { useMatchSetup } from './useMatchSetup';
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

/** Current game state and actions required by the mode controller. */
export interface UseGameModeControllerOptions {
  readonly currentGame: XiangqiGame;
  readonly currentPly: number;
  readonly totalPlies: number;
  readonly currentTurn: PieceColor;
  readonly parsedPgn: ParsedPgn;
  readonly setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  readonly setCurrentPly: Dispatch<SetStateAction<number>>;
  readonly selectedSquare: Position | null;
  readonly setSelectedSquare: (pos: Position | null) => void;
  readonly setIsPlaying: Dispatch<SetStateAction<boolean>>;
  readonly currentEvaluation?: EngineEvaluation | null | undefined;
  /**
   * Source of the bot opponent's judgement of the game, for its draw
   * decisions: the engine's latest reliable evaluation of the position at `ply`
   * or of the closest earlier one. Must not depend on what is displayed.
   * Takes precedence over `currentEvaluation`.
   */
  readonly getEvaluationUpTo?: ((ply: number) => EngineEvaluation | null) | undefined;
  readonly onBoardFlipChange?: ((flipped: boolean) => void) | undefined;
  readonly onResetAuxiliaryState?: (() => void) | undefined;
  readonly onGoHome?: (() => void) | undefined;
  readonly initialGameMode?: GameMode | undefined;
  readonly initialHumanColor?: PieceColor | undefined;
  /** Bot picked when the controller is created; `medium` by default. */
  readonly initialBotDifficulty?: BotPresetDifficulty | undefined;
  readonly initialCustomSettings?: BotCustomSettings | undefined;
}

/** Mode-switching and game-interruption actions exposed by the controller hook. */
export interface GameModeController {
  readonly timeControl: TimeControl;
  readonly setTimeControl: (control: TimeControl) => void;
  readonly clock: ClockSnapshot;
  readonly resumeSoloGame: (snapshot: SoloMatchSnapshot) => boolean;
  readonly resumePly: number;
  readonly captureSoloMatch: () => SoloMatchSnapshot | null;
  readonly gameMode: GameMode;
  readonly setGameMode: Dispatch<SetStateAction<GameMode>>;
  readonly isSoloGame: boolean;
  readonly playerSideChoice: PlayerSideChoice;
  readonly setPlayerSideChoice: (side: PlayerSideChoice) => void;
  readonly actualHumanColor: PieceColor;
  readonly setActualHumanColor: (color: PieceColor) => void;
  /** Difficulty of the opponent in the mode on screen: `custom` in the laboratory, the picked bot elsewhere. */
  readonly botDifficulty: BotDifficulty;
  /** Picks one of the built-in bots. The custom bot cannot be picked: it is the laboratory's. */
  readonly setBotDifficulty: (diff: BotPresetDifficulty) => void;
  readonly customBotSettings: BotCustomSettings;
  readonly setCustomBotSettings: (settings: BotCustomSettings) => void;
  /**
   * Presentation pace of the next solo game, in milliseconds; `null` keeps the
   * persona's own delay. It paces a found move, never the search itself.
   */
  readonly soloResponsePaceMs: number | null;
  readonly setSoloResponsePaceMs: (ms: number | null) => void;
  readonly currentDiffConfig: ReturnType<typeof getDifficultyConfig>;
  readonly currentBotPersona: BotPersona;
  readonly currentBotName: string;
  readonly isCustomDifficultyModalOpen: boolean;
  readonly setIsCustomDifficultyModalOpen: (open: boolean) => void;
  readonly isGameOverModalOpen: boolean;
  readonly setIsGameOverModalOpen: (open: boolean) => void;
  readonly gameResult: GameResult | null;
  readonly setGameResult: (result: GameResult | null) => void;
  readonly isBotThinking: boolean;
  readonly isBotVsBotPaused: boolean;
  readonly toggleBotVsBotPause: () => void;
  readonly drawOfferNotification: string | null;
  readonly setDrawOfferNotification: (notification: string | null) => void;
  readonly clearGameOverModalTimer: () => void;
  readonly handleGameOver: (result: GameResult, delayMs?: number) => void;
  readonly triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
  readonly matchStatus: MatchStatus;
  readonly isSoloGameStarted: boolean;
  readonly isHumanVsHumanLocalGameStarted: boolean;
  readonly setupSoloLobby: (target?: SoloMode) => void;
  readonly setupHumanVsHumanLocalLobby: () => void;
  readonly startSoloGame: (side?: PlayerSideChoice, diff?: BotPresetDifficulty) => void;
  readonly startHumanVsHumanLocalGame: () => void;
  readonly startBotVsBotGame: (draft?: SimulationSetup) => void;
  readonly selectMode: (newMode: GameMode, force?: boolean) => void;
  readonly requestGoHome: (force?: boolean) => void;
  readonly requestReconfigure: (force?: boolean) => void;
  readonly pendingModeChange: NavigationTarget | null;
  readonly confirmPendingModeChange: () => void;
  readonly cancelPendingModeChange: () => void;
  readonly isGameInProgress: boolean;
  readonly executeMove: (from: Position, to: Position, moveRes: Move) => void;
  readonly handleSquareClick: (pos: Position) => void;
  readonly handlePieceDrop: (from: Position, to: Position) => void;
  readonly handleUndo: () => void;
  readonly handleRestart: () => void;
  /**
   * True when resigning is offered: a running match, on the player's turn, and
   * at least one move played in a solo game (a resignation before any move is
   * just a start-over).
   */
  readonly canResign: boolean;
  /** True while the resignation confirmation is open. */
  readonly pendingResign: boolean;
  /** Opens the resignation confirmation, if resigning is offered. */
  readonly requestResign: () => void;
  /** Performs the resignation the user confirmed. */
  readonly confirmResign: () => void;
  /** Drops the resignation confirmation without touching the game. */
  readonly cancelResign: () => void;
  readonly handleResign: () => void;
  readonly handleOfferDraw: () => void;
  readonly canClaim60MovesDraw: boolean;
  readonly handleClaim60MovesDraw: () => void;
  readonly resetModeState: () => void;
}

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
    currentEvaluation,
    getEvaluationUpTo,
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
  // Pause flag for autonomous Bot vs Bot matches so the user can freeze & inspect live play.
  // Kept in a ref as well: a pause decided in one tick must already stop the
  // search or presentation wait that the same tick would otherwise resume.
  const [isBotVsBotPaused, setIsBotVsBotPaused] = useState(false);
  const isBotVsBotPausedRef = useRef(false);
  const setSimulationPaused = useCallback((paused: boolean) => {
    isBotVsBotPausedRef.current = paused;
    setIsBotVsBotPaused(paused);
  }, []);

  const pausedSimulationClock = useRef<{
    saved: NonNullable<ReturnType<typeof matchClock.capture>>;
    turn: PieceColor;
    ply: number;
  } | null>(null);
  const resetSimulationPause = useCallback(() => {
    pausedSimulationClock.current = null;
    setSimulationPaused(false);
  }, [setSimulationPaused]);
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
    currentEvaluation,
    getEvaluationUpTo,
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

  /** Capture the live head, even when the player is browsing an earlier move. */
  const captureSoloMatch = (): SoloMatchSnapshot | null => {
    if (
      modeRef.current !== 'humanVsBot' ||
      matchStatusRef.current !== 'playing' ||
      gameResultRef.current
    ) {
      return null;
    }
    const clock = matchClock.capture();
    if (!clock || parsedPgn.initialFen !== INITIAL_XIANGQI_FEN) return null;
    const head = parsedPgn.mainLine.at(-1);
    const {
      nodes,
      depth,
      movetimeMs,
      minMoveDelayMs,
      multiPv,
      skillLevel,
      drawAcceptanceThresholdCp,
    } = getDifficultyConfig(pickedDifficulty, customBotSettings);
    return {
      version: 1,
      humanColor: humanColorRef.current,
      turn: head?.turn === 'red' ? 'black' : 'red',
      moves: parsedPgn.mainLine.map(({ move: { from, to } }) => ({ from, to })),
      fen: head?.move.fenAfter ?? parsedPgn.initialFen,
      opponent: {
        persona: pickedDifficulty,
        nodes,
        depth,
        movetimeMs,
        minMoveDelayMs,
        multiPv,
        skillLevel,
        drawAcceptanceThresholdCp,
        ...soloOpponentRef.current,
        // Record the build this match actually plays with, so a resumed game
        // does not silently switch engine because settings changed meanwhile.
        engine:
          soloOpponentRef.current?.engine ??
          soloResourcesRef.current?.engine ??
          opponentResourcesFrom(engineService.getSettings()).engine,
      },
      clock,
    };
  };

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

  /**
   * Core move execution logic shared by click-to-move and drag-and-drop
   */
  const executeMove = useCallback(
    (from: Position, to: Position, moveRes: Move) => {
      if (isLiveGame(gameMode)) {
        if (gameMode === 'humanVsHumanLocal' && matchStatusRef.current === 'setup') {
          setMatchStatus('playing');
          matchStatusRef.current = 'playing';
          startClock(timeControlRef.current);
        }
        if (
          gameResultRef.current ||
          currentPly !== parsedPgn.mainLine.length ||
          !completeClockMove(currentTurn)
        )
          return;
      }
      const nextGame = currentGame.clone();
      nextGame.makeMove(from, to);

      const plyAfter = currentPly + 1;
      latestPlyRef.current = plyAfter;
      // Playing from an earlier position replaces the moves that followed it.
      const { mainLine: newMainLine } = recordMove(parsedPgn.mainLine.slice(0, currentPly), {
        move: moveRes,
        uci: moveRes.uci,
        turn: currentTurn,
        author: 'human',
      });
      setParsedPgn({
        ...parsedPgn,
        mainLine: newMainLine,
      });
      setCurrentPly(plyAfter);
      setSelectedSquare(null);

      // A move that ends the game is only a game result where a game is being played.
      const outcome = outcomeAfterMove(nextGame, {
        mode: gameMode,
        mover: currentTurn,
        author: 'human',
        humanColor: actualHumanColor,
        totalPlies: plyAfter,
      });
      if (outcome) {
        if (isLiveGame(gameMode)) handleGameOver(outcome);
        return;
      }

      // Against the bot, its answer is asked for at once.
      if (isSoloMode(gameMode)) {
        void triggerBotMove(nextGame, newMainLine);
      }
    },
    [
      currentGame,
      currentPly,
      currentTurn,
      parsedPgn,
      completeClockMove,
      startClock,
      gameMode,
      gameResultRef,
      actualHumanColor,
      handleGameOver,
      triggerBotMove,
      setParsedPgn,
      setCurrentPly,
      setSelectedSquare,
    ],
  );

  /**
   * Board click handling: interactive moves or square inspection
   */
  const handleSquareClick = useCallback(
    (pos: Position) => {
      // In the lobby of a solo game, before it starts, no moves are allowed
      if (isSoloMode(gameMode) && matchStatusRef.current === 'setup') {
        return;
      }

      // In Live modes (human-vs-bot, local human-vs-human, bot-vs-bot), control move permissions
      if (isLiveGame(gameMode)) {
        if (
          isBotThinking ||
          gameResultRef.current !== null ||
          currentPly !== parsedPgn.mainLine.length ||
          !checkClock()
        ) {
          return;
        }
        if (!isHumanTurnInMode(gameMode, currentTurn, actualHumanColor)) {
          return;
        }
      }

      const piece = currentGame.getBoard()[pos.row]?.[pos.col];

      if (!selectedSquare) {
        if (piece && piece.color === currentTurn) {
          setSelectedSquare(pos);
        }
        return;
      }

      // Try making a move from selectedSquare to pos
      const moveRes = currentGame.clone().makeMove(selectedSquare, pos);
      if (moveRes) {
        const fromPiece = currentGame.getBoard()[selectedSquare.row]?.[selectedSquare.col];
        if (fromPiece) {
          executeMove(selectedSquare, pos, moveRes);
          return;
        }
      }

      // If clicked on another piece of own color, switch selection
      if (piece && piece.color === currentTurn) {
        setSelectedSquare(pos);
      } else {
        setSelectedSquare(null);
      }
    },
    [
      gameMode,
      isBotThinking,
      gameResultRef,
      currentPly,
      parsedPgn.mainLine.length,
      checkClock,
      currentTurn,
      actualHumanColor,
      currentGame,
      selectedSquare,
      executeMove,
      setSelectedSquare,
    ],
  );

  /**
   * Board drag-and-drop piece drop handling with magnetic snapping support
   */
  const handlePieceDrop = useCallback(
    (from: Position, to: Position) => {
      // If dropped on same square, delegate to click on that square
      if (from.col === to.col && from.row === to.row) {
        handleSquareClick(from);
        return;
      }

      // In the lobby of a solo game, before it starts, no moves are allowed
      if (isSoloMode(gameMode) && matchStatusRef.current === 'setup') {
        return;
      }

      if (isLiveGame(gameMode)) {
        if (
          isBotThinking ||
          gameResultRef.current !== null ||
          currentPly !== parsedPgn.mainLine.length ||
          !checkClock()
        ) {
          return;
        }
        if (!isHumanTurnInMode(gameMode, currentTurn, actualHumanColor)) {
          return;
        }
      }

      const piece = currentGame.getBoard()[from.row]?.[from.col];
      if (!piece || piece.color !== currentTurn) {
        return;
      }

      const moveRes = currentGame.clone().makeMove(from, to);
      if (moveRes) {
        executeMove(from, to, moveRes);
      } else {
        setSelectedSquare(from);
      }
    },
    [
      gameMode,
      isBotThinking,
      gameResultRef,
      currentPly,
      parsedPgn.mainLine.length,
      checkClock,
      currentTurn,
      actualHumanColor,
      currentGame,
      executeMove,
      handleSquareClick,
      setSelectedSquare,
    ],
  );

  // Resignation is irreversible and reachable from three surfaces (desktop
  // panel, mobile action bar, local panel): the rule lives here, once, and the
  // confirmation keeps the clock running — a question must not buy thinking time.
  const [pendingResign, setPendingResign] = useState<boolean>(false);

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
      currentEvaluation,
      getEvaluationUpTo,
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

  /** Resigning is offered on the player's turn of a started match. */
  const canResign =
    matchStatus === 'playing' &&
    !isBotThinking &&
    (gameMode === 'humanVsHumanLocal' || (isSoloMode(gameMode) && totalPlies > 0));

  const requestResign = useCallback(() => {
    if (!canResign) return;
    setPendingResign(true);
  }, [canResign]);

  const cancelResign = useCallback(() => setPendingResign(false), []);

  const confirmResign = useCallback(() => {
    setPendingResign(false);
    handleResign();
  }, [handleResign]);

  // A match that ends (timeout, capture, mode change) cannot still be resigned.
  useEffect(() => {
    if (pendingResign && !canResign) setPendingResign(false);
  }, [pendingResign, canResign]);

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
