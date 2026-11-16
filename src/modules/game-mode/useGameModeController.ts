/**
 * Coordinates mode transitions, match interruptions, and game-session resets.
 *
 * @remarks
 * This hook is the stateful boundary between mode-specific UI and the game
 * session; it does not implement the rules engine. It owns the state, the clock
 * and the requests to the opponent's engine. What a move or a player's action
 * means for the game is decided by pure functions it calls: `game-flow.ts`
 * (recording a move, endings and results), `game-records.ts` (the record of a
 * new game) and `bot-move.ts` (a playable move from the engine's answer).
 *
 * @packageDocumentation
 */
import { useState, useCallback, useMemo, useRef, useEffect, type Dispatch, type SetStateAction } from 'react';
import { XiangqiGame } from '../xiangqi-core/game';
import type { Position, PieceColor, Move } from '../xiangqi-core/types';
import { INITIAL_XIANGQI_FEN } from '../xiangqi-core/constants';
import type { ParsedPgn, PgnMoveNode } from '../pgn-parser/types';
import { engineService } from '../engine/engine-service';
import { opponentEngine, opponentResourcesFrom } from '../engine/opponent-engine';
import type { EngineEvaluation } from '../engine/types';
import {
  type GameMode,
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
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  getDifficultyConfig,
  getBotPersona,
  type GameResult,
  GAME_OVER_MODAL_DELAY_MS,
} from '../solo-game';
import { audioService } from '../audio';
import { DEFAULT_TIME_CONTROL, TimeControlSchema, type TimeControl, type ClockSnapshot } from '../time-control/clock';
import { useGameClock } from '../time-control/useGameClock';
import { useI18n } from '../i18n';
import {
  agreedDrawResult,
  claimedDrawResult,
  botDrawStance,
  outcomeAfterMove,
  recordMove,
  resignationResult,
  timeoutResult,
} from './game-flow';
import {
  soloGameRecord,
  botVsBotGameRecord,
  twoPlayerGameRecord,
  type RecordedBot,
  type RecordLabels,
} from './game-records';
import { botMoveHoldMs, resolveBotMove } from './bot-move';
import { opponentDifficultyInMode } from './opponent-choice';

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
  readonly startBotVsBotGame: () => void;
  readonly selectMode: (newMode: GameMode, force?: boolean) => void;
  readonly pendingModeChange: GameMode | null;
  readonly confirmPendingModeChange: () => void;
  readonly cancelPendingModeChange: () => void;
  readonly isGameInProgress: boolean;
  readonly executeMove: (from: Position, to: Position, moveRes: Move) => void;
  readonly handleSquareClick: (pos: Position) => void;
  readonly handlePieceDrop: (from: Position, to: Position) => void;
  readonly handleUndo: () => void;
  readonly handleRestart: () => void;
  readonly handleResign: () => void;
  readonly handleOfferDraw: () => void;
  readonly canClaim60MovesDraw: boolean;
  readonly handleClaim60MovesDraw: () => void;
  readonly resetModeState: () => void;
}

/**
 * Controller hook encapsulating Game Modes ('analysis' | 'humanVsBot' | 'humanVsHumanLocal' | 'botVsBot' | 'lab'),
 * Fairy-Stockfish bot turns, move execution, permission enforcement, undo, resign, and draw negotiation.
 */
/**
 * Coordinates mode changes with active games, confirmations, and game resets.
 *
 * @param options Current game state and callbacks for mode transitions.
 * @returns Mode-controller state and actions for the application shell.
 */
export function useGameModeController(options: UseGameModeControllerOptions): GameModeController {
  const {
    currentGame,
    currentPly,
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
  // Mode of the last game against the bot: the one a new such game opens in
  // when it is asked for from a mode where nobody plays the bot.
  const soloModeRef = useRef<SoloMode>(
    isSoloMode(gameMode) ? gameMode : 'humanVsBot'
  );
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
  const humanColorRef = useRef<PieceColor>('red');
  const latestPlyRef = useRef(currentPly);
  latestPlyRef.current = parsedPgn.mainLine.length;
  const botRequestIdRef = useRef(0);
  const botInFlightRef = useRef<number | null>(null);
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
        { totalPlies: latestPlyRef.current }
      ),
      0
    );
  });
  const { start: startClock, stop: stopClock, refresh: checkClock, completeMove: completeClockMove,
    undoToPly: undoClockToPly, getRemainingMs } = matchClock;

  const cancelPendingBot = useCallback(() => {
    botRequestIdRef.current++;
    botInFlightRef.current = null;
    opponentEngine.cancel();
  }, []);

  const [playerSideChoice, setPlayerSideChoice] = useState<PlayerSideChoice>(
    options.initialHumanColor === 'black' ? 'black' : 'red'
  );
  const [actualHumanColor, setActualHumanColor] = useState<PieceColor>(options.initialHumanColor ?? 'red');
  // Difficulty last picked among the bots; the laboratory plays the custom bot whatever it is.
  const [pickedDifficulty, setBotDifficulty] = useState<BotPresetDifficulty>(options.initialBotDifficulty ?? 'medium');
  const botDifficulty = opponentDifficultyInMode(gameMode, pickedDifficulty);
  const [customBotSettings, setCustomBotSettings] = useState<BotCustomSettings>(
    () => options.initialCustomSettings ?? { ...DEFAULT_BOT_CUSTOM_SETTINGS }
  );

  const [isCustomDifficultyModalOpen, setIsCustomDifficultyModalOpen] = useState<boolean>(false);
  const [isGameOverModalOpen, setIsGameOverModalOpen] = useState<boolean>(false);
  const [gameResult, setGameResultState] = useState<GameResult | null>(null);
  const gameResultRef = useRef<GameResult | null>(null);

  const setGameResult = useCallback((result: GameResult | null) => {
    gameResultRef.current = result;
    setGameResultState(result);
  }, []);

  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);
  const [drawOfferNotification, setDrawOfferNotificationState] = useState<string | null>(null);
  const drawOfferNotificationRef = useRef<string | null>(null);

  const setDrawOfferNotification = useCallback((notification: string | null) => {
    drawOfferNotificationRef.current = notification;
    setDrawOfferNotificationState(notification);
  }, []);
  const [pendingModeChange, setPendingModeChangeState] = useState<GameMode | null>(null);
  const pendingModeChangeRef = useRef<GameMode | null>(null);

  const setPendingModeChange = useCallback((mode: GameMode | null) => {
    pendingModeChangeRef.current = mode;
    setPendingModeChangeState(mode);
  }, []);

  // Timer ref for configurable delay before displaying Game Over modal (default: 3 seconds)
  const gameOverModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearGameOverModalTimer = useCallback(() => {
    if (gameOverModalTimerRef.current) {
      clearTimeout(gameOverModalTimerRef.current);
      gameOverModalTimerRef.current = null;
    }
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      clearGameOverModalTimer();
    };
  }, [clearGameOverModalTimer]);

  const currentDiffConfig = useMemo(() => {
    return getDifficultyConfig(botDifficulty, customBotSettings, language);
  }, [botDifficulty, customBotSettings, language]);

  const currentBotPersona = useMemo(() => {
    return getBotPersona(botDifficulty, customBotSettings);
  }, [botDifficulty, customBotSettings]);

  const currentBotName = useMemo(() => {
    return t(`soloGame.bots.${botDifficulty}.name`);
  }, [t, botDifficulty, currentBotPersona.name]);

  /**
   * Finalizes match outcome and schedules Game Over popup after delay.
   */
  const handleGameOver = useCallback(
    (result: GameResult, delayMs: number = GAME_OVER_MODAL_DELAY_MS) => {
      if (gameResultRef.current) return;
      setMatchStatus('ended');
      matchStatusRef.current = 'ended';
      stopClock();
      cancelPendingBot();
      setIsBotThinking(false);
      setSelectedSquare(null);
      setIsPlaying(false);
      clearGameOverModalTimer();
      setGameResult(result);
      setParsedPgn((prev) => ({
        ...prev,
        headers: { ...prev.headers, Result: result.resultScore, Termination: result.terminationCode },
        metadata: {
          ...prev.metadata,
          result: result.resultScore,
        },
      }));

      // Auditory cue for game conclusion (victory / defeat)
      if (result.winner === 'human') {
        setTimeout(() => audioService.play('victory'), 250);
      } else if (result.winner === 'bot') {
        setTimeout(() => audioService.play('defeat'), 250);
      } else if (result.reason === 'checkmate') {
        // local human-vs-human match checkmate finish
        setTimeout(() => audioService.play('victory'), 250);
      }

      if (delayMs <= 0) {
        setIsGameOverModalOpen(true);
      } else {
        gameOverModalTimerRef.current = setTimeout(() => {
          setIsGameOverModalOpen(true);
        }, delayMs);
      }
    },
    [clearGameOverModalTimer, setParsedPgn, stopClock, cancelPendingBot, setSelectedSquare, setIsPlaying, setGameResult]
  );

  /**
   * Has the bot play in `gameInstance`: it first claims the draw the
   * 60-move rule allows unless it is clearly ahead, otherwise asks the
   * opponent's engine for a move, plays it and checks whether it ended the game.
   */
  const triggerBotMove = useCallback(
    async (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => {
      if (gameResultRef.current || botInFlightRef.current !== null || !checkClock()) return;

      // The mode may have changed in the same tick as this call (a game that starts).
      const difficulty = opponentDifficultyInMode(modeRef.current, pickedDifficulty);
      const persona = getBotPersona(difficulty, customBotSettings);
      const botName = t(`soloGame.bots.${difficulty}.name`);

      // Check if 60-moves rule (自然限着) can be claimed by the bot
      if (gameInstance.canClaim60MovesDraw()) {
        const thresholdCp = persona.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;
        const evalObj = getEvaluationUpTo ? getEvaluationUpTo(mainLine.length) : (currentEvaluation ?? null);
        const botColor: PieceColor = actualHumanColor === 'red' ? 'black' : 'red';

        if (botDrawStance(evalObj, botColor, thresholdCp).accepts) {
          gameInstance.claim60MovesDraw();
          handleGameOver(
            claimedDrawResult(isSoloMode(modeRef.current) ? botName : null, { totalPlies: mainLine.length })
          );
          return;
        }
      }

      const requestId = ++botRequestIdRef.current;
      botInFlightRef.current = requestId;
      const isCurrentRequest = () => requestId === botRequestIdRef.current && !gameResultRef.current;
      setIsBotThinking(true);
      try {
        const diffConfig = getDifficultyConfig(difficulty, customBotSettings);
        const mover = gameInstance.getTurn();
        // Keep a safety margin for delivering the move before the flag falls.
        const allowedThinkingMs = Math.max(1, Math.min(diffConfig.movetimeMs,
          Math.floor(getRemainingMs(mover) * 0.8)));
        const askedAtMs = Date.now();
        const res = await opponentEngine.requestMove({
          fen: gameInstance.getFen(),
          nodes: diffConfig.nodes,
          depth: diffConfig.depth,
          multiPv: diffConfig.multiPv,
          level: diffConfig.skillLevel,
          movetimeMs: allowedThinkingMs,
          ...opponentResourcesFrom(engineService.getSettings()),
        });
        if (!isCurrentRequest() || !checkClock()) return;

        // A move found sooner than the bot's pace is held back; the game may be
        // cancelled or lost on time meanwhile.
        const holdMs = botMoveHoldMs({
          minMoveDelayMs: diffConfig.minMoveDelayMs,
          allowedThinkingMs,
          elapsedMs: Date.now() - askedAtMs,
        });
        if (holdMs > 0) {
          await new Promise<void>((resolve) => { setTimeout(resolve, holdMs); });
          if (!isCurrentRequest() || !checkClock()) return;
        }

        // An empty or illegal answer is replaced, so that the game goes on.
        const chosen = resolveBotMove(gameInstance, res.uci);
        if (chosen?.source !== 'engine') {
          console.warn(`[Bot move] Engine move invalid or empty (${res.uci}), replaced by a fallback move`);
          opponentEngine.reportInvalidMove(res.uci, gameInstance.getFen());
        }
        if (!chosen) {
          setIsBotThinking(false);
          return;
        }

        if (!completeClockMove(mover)) return;
        const { mainLine: newMainLine } = recordMove(mainLine, {
          move: chosen.move,
          uci: chosen.uci,
          turn: mover,
          author: 'bot',
        });
        const plyAfter = newMainLine.length;
        latestPlyRef.current = plyAfter;
        setParsedPgn((prev) => ({
          ...prev,
          mainLine: newMainLine,
        }));
        setCurrentPly(plyAfter);

        const nextGame = gameInstance.clone();
        nextGame.makeMove(chosen.move.from, chosen.move.to);
        const outcome = outcomeAfterMove(nextGame, {
          mode: modeRef.current,
          mover,
          author: 'bot',
          humanColor: actualHumanColor,
          totalPlies: plyAfter,
        });
        if (outcome) handleGameOver(outcome);
      } catch (err) {
        console.error('Error during bot move request:', err);
      } finally {
        if (requestId === botRequestIdRef.current) {
          botInFlightRef.current = null;
          setIsBotThinking(false);
        }
      }
    },
    [
      pickedDifficulty,
      customBotSettings,
      handleGameOver,
      setParsedPgn,
      setCurrentPly,
      checkClock,
      completeClockMove,
      getRemainingMs,
      getEvaluationUpTo,
      currentEvaluation,
      actualHumanColor,
      t,
    ]
  );

  /**
   * The bot opponent of a difficulty, as a game record names it.
   */
  const recordedBot = useCallback(
    (difficulty: BotDifficulty): RecordedBot => {
      return {
        name: t(`soloGame.bots.${difficulty}.name`),
        title: t(`soloGame.bots.${difficulty}.title`),
        elo: getDifficultyConfig(difficulty, customBotSettings).elo,
      };
    },
    [customBotSettings, t]
  );

  /**
   * Localized strings to embed in a game record, for the pure builders in
   * `game-records.ts` (which take no language themselves).
   */
  const recordLabels = useCallback((): RecordLabels => ({
    humanName: t('playerRow.human'),
    localRedName: t('playerRow.localRed'),
    localBlackName: t('playerRow.localBlack'),
    eventVsBot: t('gameRecord.eventVsBot'),
    eventLocal: t('gameRecord.eventLocal'),
    eventSimulation: t('gameRecord.eventSimulation'),
    sideRed: t('moveHistory.red'),
    sideBlack: t('moveHistory.black'),
  }), [t]);

  /**
   * Leaves whatever game was on screen and opens a new one in `mode`: pending
   * bot move cancelled, end-of-game state cleared, clock started when the
   * game starts at once (`playing`) and stopped while it is being set up.
   */
  const beginSession = useCallback(
    (mode: Exclude<GameMode, 'analysis'>, status: 'setup' | 'playing') => {
      cancelPendingBot();
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setIsBotThinking(false);
      setSelectedSquare(null);
      setGameResult(null);
      setDrawOfferNotification(null);
      setIsPlaying(false);
      setGameMode(mode);
      modeRef.current = mode;
      if (isSoloMode(mode)) soloModeRef.current = mode;
      latestPlyRef.current = 0;
      setMatchStatus(status);
      matchStatusRef.current = status;
      if (status === 'playing') {
        startClock(timeControlRef.current);
      } else {
        stopClock();
      }

      onResetAuxiliaryState?.();
    },
    [
      cancelPendingBot,
      clearGameOverModalTimer,
      setSelectedSquare,
      setGameResult,
      setDrawOfferNotification,
      setIsPlaying,
      startClock,
      stopClock,
      onResetAuxiliaryState,
    ]
  );

  /** The mode a game against the bot opens in when none is named. */
  const soloModeNow = useCallback(
    (): SoloMode =>
      isSoloMode(modeRef.current) ? modeRef.current : soloModeRef.current,
    []
  );

  /**
   * Starts a game of one human against the bot: in the mode on screen
   * when a human plays the bot there, otherwise in the mode of the last
   * such game (`humanVsBot` when there was none).
   */
  const startSoloGame = useCallback(
    (side: PlayerSideChoice = playerSideChoice, diff: BotPresetDifficulty = pickedDifficulty) => {
      const mode = soloModeNow();
      beginSession(mode, 'playing');

      const safeSide: PlayerSideChoice =
        side === 'red' || side === 'black' || side === 'random' ? side : playerSideChoice;
      const safeDiff: BotPresetDifficulty =
        diff === 'easy' || diff === 'medium' || diff === 'hard' || diff === 'expert'
          ? diff
          : pickedDifficulty;

      const chosenColor: PieceColor = safeSide === 'random' ? (Math.random() < 0.5 ? 'red' : 'black') : safeSide;
      setActualHumanColor(chosenColor);
      humanColorRef.current = chosenColor;

      // Perspective flip: if human is Black, flip board so player is at the bottom
      onBoardFlipChange?.(chosenColor === 'black');

      setParsedPgn(
        soloGameRecord(
          { bot: recordedBot(opponentDifficultyInMode(mode, safeDiff)), humanColor: chosenColor, stage: 'started' },
          { timeControl: timeControlRef.current, labels: recordLabels() }
        )
      );
      setCurrentPly(0);

      // If human chose Black, Fairy-Stockfish (Red) moves first!
      if (chosenColor === 'black') {
        void triggerBotMove(new XiangqiGame(INITIAL_XIANGQI_FEN), []);
      }
    },
    [
      playerSideChoice,
      pickedDifficulty,
      soloModeNow,
      beginSession,
      recordedBot,
      recordLabels,
      triggerBotMove,
      onBoardFlipChange,
      setParsedPgn,
      setCurrentPly,
    ]
  );

  /**
   * Prepares the lobby of a game against the bot without starting the
   * clock or playing a move. Without `target`, the mode is chosen as
   * `startSoloGame` chooses it.
   */
  const setupSoloLobby = useCallback((target?: SoloMode) => {
    // Defensively ensure target is a valid solo mode, ignoring unexpected event objects passed from event listeners
    const mode = target !== undefined && isSoloMode(target) ? target : soloModeNow();
    beginSession(mode, 'setup');

    const chosenColor: PieceColor = playerSideChoice === 'black' ? 'black' : 'red';
    setActualHumanColor(chosenColor);
    humanColorRef.current = chosenColor;
    onBoardFlipChange?.(chosenColor === 'black');

    setParsedPgn(
      soloGameRecord(
        { bot: recordedBot(opponentDifficultyInMode(mode, pickedDifficulty)), humanColor: chosenColor, stage: 'lobby' },
        { timeControl: timeControlRef.current, labels: recordLabels() }
      )
    );
    setCurrentPly(0);
  }, [
    soloModeNow,
    beginSession,
    recordedBot,
    recordLabels,
    pickedDifficulty,
    playerSideChoice,
    onBoardFlipChange,
    setParsedPgn,
    setCurrentPly,
  ]);

  /**
   * Prepares the local human-vs-human match lobby without starting the clock.
   */
  const setupHumanVsHumanLocalLobby = useCallback(() => {
    beginSession('humanVsHumanLocal', 'setup');
    onBoardFlipChange?.(false);
    setParsedPgn(twoPlayerGameRecord({ timeControl: timeControlRef.current, labels: recordLabels() }));
    setCurrentPly(0);
  }, [beginSession, onBoardFlipChange, recordLabels, setParsedPgn, setCurrentPly]);

  /**
   * Start a new local human-vs-human match
   */
  const startHumanVsHumanLocalGame = useCallback(() => {
    beginSession('humanVsHumanLocal', 'playing');
    onBoardFlipChange?.(false);
    setParsedPgn(twoPlayerGameRecord({ timeControl: timeControlRef.current, labels: recordLabels() }));
    setCurrentPly(0);
  }, [beginSession, onBoardFlipChange, recordLabels, setParsedPgn, setCurrentPly]);

  /**
   * Start an autonomous bot-vs-bot simulation match
   */
  const startBotVsBotGame = useCallback(() => {
    beginSession('botVsBot', 'playing');
    onBoardFlipChange?.(false);
    setParsedPgn(
      botVsBotGameRecord(recordedBot(pickedDifficulty), { timeControl: timeControlRef.current, labels: recordLabels() })
    );
    setCurrentPly(0);

    // Start autonomous play from Red bot
    void triggerBotMove(new XiangqiGame(INITIAL_XIANGQI_FEN), []);
  }, [
    pickedDifficulty,
    beginSession,
    recordedBot,
    recordLabels,
    triggerBotMove,
    onBoardFlipChange,
    setParsedPgn,
    setCurrentPly,
  ]);

  /**
   * Evaluates if a live game is currently ongoing (human-vs-bot, local human-vs-human, bot-vs-bot)
   * and not yet terminated by checkmate, stalemate, or agreement/resignation.
   */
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
  }, [currentGame]);

  /**
   * Low-level executor for game mode transitions.
   */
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
        // Mode analysis: cleanly stop background tasks and reset match state
        cancelPendingBot();
        clearGameOverModalTimer();
        setIsBotThinking(false);
        setGameMode('analysis');
        modeRef.current = 'analysis';
        setMatchStatus('idle');
        matchStatusRef.current = 'idle';
        stopClock();
        setGameResult(null);
        setIsGameOverModalOpen(false);
        setDrawOfferNotification(null);
      }
    },
    [
      setupSoloLobby,
      setupHumanVsHumanLocalLobby,
      startBotVsBotGame,
      cancelPendingBot,
      stopClock,
      clearGameOverModalTimer,
      setPendingModeChange,
      setGameResult,
    ]
  );

  /**
   * Handle game mode selection.
   * If a live game is in progress and force is false, requests user confirmation
   * by setting pendingModeChange instead of switching immediately.
   */
  const selectMode = useCallback(
    (newMode: GameMode, force: boolean = false) => {
      if (newMode === gameMode) return;
      if (!force && checkIsGameInProgress()) {
        setPendingModeChange(newMode);
        return;
      }
      applyModeChange(newMode);
    },
    [gameMode, checkIsGameInProgress, applyModeChange, setPendingModeChange]
  );

  /**
   * Confirms the pending game mode change and executes the transition.
   */
  const confirmPendingModeChange = useCallback(() => {
    const target = pendingModeChangeRef.current;
    if (target) {
      applyModeChange(target);
    }
  }, [applyModeChange]);

  /**
   * Cancels the pending game mode change, keeping the current match active.
   */
  const cancelPendingModeChange = useCallback(() => {
    setPendingModeChange(null);
  }, [setPendingModeChange]);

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
        if (gameResultRef.current || currentPly !== parsedPgn.mainLine.length ||
            !completeClockMove(currentTurn)) return;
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
      actualHumanColor,
      currentBotName,
      handleGameOver,
      triggerBotMove,
      setParsedPgn,
      setCurrentPly,
      setSelectedSquare,
    ]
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
        if (isBotThinking || gameResultRef.current !== null || currentPly !== parsedPgn.mainLine.length || !checkClock()) {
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
      gameResult,
      currentPly,
      parsedPgn.mainLine.length,
      checkClock,
      currentTurn,
      actualHumanColor,
      currentGame,
      selectedSquare,
      executeMove,
      setSelectedSquare,
    ]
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
        if (isBotThinking || gameResultRef.current !== null || currentPly !== parsedPgn.mainLine.length || !checkClock()) {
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
      gameResult,
      currentPly,
      parsedPgn.mainLine.length,
      checkClock,
      currentTurn,
      actualHumanColor,
      currentGame,
      executeMove,
      handleSquareClick,
      setSelectedSquare,
    ]
  );

  /**
   * Undo Move ("Reprendre un coup")
   */
  const handleUndo = useCallback(() => {
    if (gameMode === 'botVsBot') return;
    if (isLiveGame(gameMode)) {
      if (gameResultRef.current || !checkClock() || currentPly === 0 || currentPly !== parsedPgn.mainLine.length) return;
      const targetPly = isSoloMode(gameMode) && !isBotThinking
        ? Math.max(0, currentPly - 2) : currentPly - 1;
      if (!undoClockToPly(targetPly)) return;
      latestPlyRef.current = targetPly;
    }
    if (isSoloMode(gameMode)) {
      if (isBotThinking) {
        cancelPendingBot();
        setIsBotThinking(false);
        // Undo the human move that triggered the bot search
        if (parsedPgn.mainLine.length > 0) {
          const newMainLine = parsedPgn.mainLine.slice(0, -1);
          setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
          setCurrentPly((p) => Math.max(0, p - 1));
          setSelectedSquare(null);
        }
        return;
      }

      // It is human's turn: undo both bot's last move and human's last move (2 plies)
      if (currentPly >= 2) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 2);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(currentPly - 2);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setGameResult(null);
        setIsGameOverModalOpen(false);
      } else if (currentPly === 1) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 1);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(0);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setGameResult(null);
        setIsGameOverModalOpen(false);
      }
    } else if (gameMode === 'humanVsHumanLocal') {
      // local human-vs-human: undo single move
      if (currentPly >= 1) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 1);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(currentPly - 1);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setGameResult(null);
        setIsGameOverModalOpen(false);
      }
    } else {
      setCurrentPly((p) => Math.max(0, p - 1));
      setSelectedSquare(null);
    }
  }, [
    gameMode,
    isBotThinking,
    currentPly,
    parsedPgn.mainLine,
    checkClock,
    undoClockToPly,
    cancelPendingBot,
    clearGameOverModalTimer,
    setParsedPgn,
    setCurrentPly,
    setSelectedSquare,
  ]);

  /**
   * Restart Match ("Recommencer")
   */
  const handleRestart = useCallback(() => {
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    if (isSoloMode(gameMode)) {
      if (matchStatusRef.current === 'setup') {
        setupSoloLobby();
      } else {
        startSoloGame(playerSideChoice, pickedDifficulty);
      }
    } else if (gameMode === 'humanVsHumanLocal') {
      if (matchStatusRef.current === 'setup') {
        setupHumanVsHumanLocalLobby();
      } else {
        startHumanVsHumanLocalGame();
      }
    } else if (gameMode === 'botVsBot') {
      startBotVsBotGame();
    } else {
      setCurrentPly(0);
      setSelectedSquare(null);
    }
  }, [
    gameMode,
    startSoloGame,
    setupSoloLobby,
    startHumanVsHumanLocalGame,
    setupHumanVsHumanLocalLobby,
    startBotVsBotGame,
    playerSideChoice,
    pickedDifficulty,
    clearGameOverModalTimer,
    setCurrentPly,
    setSelectedSquare,
  ]);

  /**
   * Resign Match ("Abandonner")
   */
  const handleResign = useCallback(() => {
    if (!isLiveGame(gameMode) || isBotThinking || gameResultRef.current || !checkClock()) return;
    handleGameOver(
      resignationResult(
        { mode: gameMode, humanColor: actualHumanColor, turn: currentTurn },
        { totalPlies: currentPly }
      )
    );
  }, [gameMode, isBotThinking, actualHumanColor, currentTurn, currentPly, handleGameOver, checkClock]);

  /**
   * Offer Draw ("Proposer Nulle")
   */
  const handleOfferDraw = useCallback(() => {
    if (!isLiveGame(gameMode) || isBotThinking || gameResultRef.current || !checkClock()) return;

    if (currentPly < 10) {
      setDrawOfferNotification(
        t('ui.soloGame.drawOfferTooEarly').replace('{moves}', '10')
      );
      setTimeout(() => setDrawOfferNotification(null), 4000);
      return;
    }

    if (gameMode === 'humanVsHumanLocal') {
      // In local human-vs-human, mutual agreement
      handleGameOver(agreedDrawResult(null, { totalPlies: currentPly }));
      return;
    }

    const persona = getBotPersona(botDifficulty, customBotSettings);
    const botName = t(`soloGame.bots.${botDifficulty}.name`);
    const thresholdCp = persona.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;

    // Judged on the last position of the game, whichever move is being looked at.
    const evalObj = getEvaluationUpTo ? getEvaluationUpTo(latestPlyRef.current) : (currentEvaluation ?? null);

    // The bot accepts if it is losing or if its advantage is below or equal to its threshold.
    // It only refuses if its advantage strictly exceeds the configured threshold.
    const botColor: PieceColor = actualHumanColor === 'red' ? 'black' : 'red';
    const stance = botDrawStance(evalObj, botColor, thresholdCp);

    if (stance.accepts) {
      handleGameOver(agreedDrawResult(botName, { totalPlies: currentPly }));
    } else {
      const advantageText = formatDecimal(stance.scorePawns, { minDecimals: 2, maxDecimals: 2 });
      setDrawOfferNotification(
        t('ui.soloGame.drawRefused')
          .replace('{bot}', botName)
          .replace('{advantage}', advantageText)
      );
      setTimeout(() => setDrawOfferNotification(null), 4500);
    }
  }, [
    gameMode,
    isBotThinking,
    currentPly,
    currentEvaluation,
    getEvaluationUpTo,
    handleGameOver,
    checkClock,
    formatDecimal,
    t,
    botDifficulty,
    customBotSettings,
    actualHumanColor,
  ]);

  /**
   * Claim 60-moves rule draw (自然限着)
   */
  const handleClaim60MovesDraw = useCallback(() => {
    if (!isLiveGame(gameMode) || isBotThinking || gameResultRef.current || !checkClock()) return;
    if (!currentGame.canClaim60MovesDraw()) return;

    currentGame.claim60MovesDraw();
    handleGameOver(claimedDrawResult(null, { totalPlies: currentPly }));
  }, [gameMode, isBotThinking, checkClock, currentGame, currentPly, handleGameOver]);

  /**
   * Resets mode-specific state when switching to analysis or loading external games.
   */
  const resetModeState = useCallback(() => {
    cancelPendingBot();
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
  }, [clearGameOverModalTimer, setGameResult, setPendingModeChange, cancelPendingBot, stopClock]);

  // Continue the autonomous match after each committed move, not after display ticks.
  useEffect(() => {
    if (gameMode === 'botVsBot' && !isBotThinking && !gameResultRef.current &&
        currentPly === parsedPgn.mainLine.length) {
      void triggerBotMove(currentGame, parsedPgn.mainLine);
    }
  }, [gameMode, isBotThinking, currentPly, currentGame, parsedPgn.mainLine, triggerBotMove]);

  useEffect(() => () => { cancelPendingBot(); }, [cancelPendingBot]);

  return {
    timeControl,
    setTimeControl,
    clock: matchClock.snapshot,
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
      return isSoloMode(modeRef.current ?? gameMode) && (matchStatusRef.current === 'playing' || matchStatusRef.current === 'ended');
    },
    get isHumanVsHumanLocalGameStarted(): boolean {
      return (modeRef.current ?? gameMode) === 'humanVsHumanLocal' && (matchStatusRef.current === 'playing' || matchStatusRef.current === 'ended');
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
    get pendingModeChange(): GameMode | null {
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
    handleResign,
    handleOfferDraw,
    get canClaim60MovesDraw(): boolean {
      return currentGame.canClaim60MovesDraw();
    },
    handleClaim60MovesDraw,
    resetModeState,
  };
}
