/**
 * Coordinates mode transitions, match interruptions, and game-session resets.
 *
 * @remarks
 * This hook is the stateful boundary between mode-specific UI and the game
 * session; it does not implement the rules engine. It owns the state, the clock
 * and the requests to the opponent's engine. What a move or a player's action
 * means for the game is decided by pure functions it calls: `game-flow.ts`
 * (recording a move, endings and results), `game-records.ts` (the record of a
 * new game) and `computer-move.ts` (a playable move from the engine's answer).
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
  type HumanVsComputerMode,
  type MatchStatus,
  isLiveGame,
  isHumanTurnInMode,
  isHumanVsComputerMode,
} from './index';
import {
  type AiDifficultyLevel,
  type AiPresetLevel,
  type PlayerSideChoice,
  type AiCustomSettings,
  type BotPersona,
  DEFAULT_AI_CUSTOM_SETTINGS,
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  getDifficultyConfig,
  getBotPersona,
  type AiGameResult,
  GAME_OVER_MODAL_DELAY_MS,
} from '../play-vs-ai';
import { audioService } from '../audio';
import { DEFAULT_TIME_CONTROL, TimeControlSchema, type TimeControl, type ClockSnapshot } from '../time-control/clock';
import { useGameClock } from '../time-control/useGameClock';
import { useI18n } from '../i18n';
import {
  agreedDrawResult,
  claimedDrawResult,
  computerDrawStance,
  outcomeAfterMove,
  recordMove,
  resignationResult,
  timeoutResult,
} from './game-flow';
import {
  computerGameRecord,
  computerVsComputerGameRecord,
  twoPlayerGameRecord,
  type RecordedBot,
} from './game-records';
import { computerMoveHoldMs, resolveComputerMove } from './computer-move';
import { opponentLevelInMode } from './opponent-choice';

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
   * Source of the computer opponent's judgement of the game, for its draw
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
  readonly initialAiDifficulty?: AiPresetLevel | undefined;
  readonly initialCustomSettings?: AiCustomSettings | undefined;
}

/** Mode-switching and game-interruption actions exposed by the controller hook. */
export interface GameModeController {
  readonly timeControl: TimeControl;
  readonly setTimeControl: (control: TimeControl) => void;
  readonly clock: ClockSnapshot;
  readonly gameMode: GameMode;
  readonly setGameMode: Dispatch<SetStateAction<GameMode>>;
  readonly isPlayVsAiMode: boolean;
  readonly playerSideChoice: PlayerSideChoice;
  readonly setPlayerSideChoice: (side: PlayerSideChoice) => void;
  readonly actualHumanColor: PieceColor;
  readonly setActualHumanColor: (color: PieceColor) => void;
  /** Level of the opponent in the mode on screen: `custom` in the laboratory, the picked bot elsewhere. */
  readonly aiDifficulty: AiDifficultyLevel;
  /** Picks one of the built-in bots. The custom bot cannot be picked: it is the laboratory's. */
  readonly setAiDifficulty: (diff: AiPresetLevel) => void;
  readonly customAiSettings: AiCustomSettings;
  readonly setCustomAiSettings: (settings: AiCustomSettings) => void;
  readonly currentDiffConfig: ReturnType<typeof getDifficultyConfig>;
  readonly currentBotPersona: BotPersona;
  readonly currentBotName: string;
  readonly isCustomDifficultyModalOpen: boolean;
  readonly setIsCustomDifficultyModalOpen: (open: boolean) => void;
  readonly isGameOverModalOpen: boolean;
  readonly setIsGameOverModalOpen: (open: boolean) => void;
  readonly aiGameResult: AiGameResult | null;
  readonly setAiGameResult: (result: AiGameResult | null) => void;
  readonly isAiThinking: boolean;
  readonly drawOfferNotification: string | null;
  readonly setDrawOfferNotification: (notification: string | null) => void;
  readonly clearGameOverModalTimer: () => void;
  readonly handleGameOver: (result: AiGameResult, delayMs?: number) => void;
  readonly triggerAiMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
  readonly matchStatus: MatchStatus;
  readonly isAiGameStarted: boolean;
  readonly isPvpGameStarted: boolean;
  readonly setupAiLobby: (target?: HumanVsComputerMode) => void;
  readonly setupPvpLobby: () => void;
  readonly startAiGame: (side?: PlayerSideChoice, diff?: AiPresetLevel) => void;
  readonly startPvpGame: () => void;
  readonly startAiVsAiGame: () => void;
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
 * Controller hook encapsulating Game Modes ('analysis' | 'pve' | 'pvp' | 'ai_vs_ai' | 'lab'),
 * Fairy-Stockfish AI turns, move execution, permission enforcement, undo, resign, and draw negotiation.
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
  // Mode of the last game against the computer: the one a new such game opens in
  // when it is asked for from a mode where nobody plays the computer.
  const computerGameModeRef = useRef<HumanVsComputerMode>(
    isHumanVsComputerMode(gameMode) ? gameMode : 'pve'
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
  const aiRequestIdRef = useRef(0);
  const aiInFlightRef = useRef<number | null>(null);
  const [timeControl, setTimeControlState] = useState<TimeControl>({ ...DEFAULT_TIME_CONTROL });
  const timeControlRef = useRef(timeControl);
  const setTimeControl = useCallback((control: TimeControl) => {
    const validated = TimeControlSchema.parse(control);
    timeControlRef.current = validated;
    setTimeControlState(validated);
  }, []);
  const matchClock = useGameClock((color) => {
    if (aiGameResultRef.current || !isLiveGame(modeRef.current)) return;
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

  const cancelPendingAi = useCallback(() => {
    aiRequestIdRef.current++;
    aiInFlightRef.current = null;
    opponentEngine.cancel();
  }, []);

  const [playerSideChoice, setPlayerSideChoice] = useState<PlayerSideChoice>(
    options.initialHumanColor === 'black' ? 'black' : 'red'
  );
  const [actualHumanColor, setActualHumanColor] = useState<PieceColor>(options.initialHumanColor ?? 'red');
  // Level last picked among the bots; the laboratory plays the custom bot whatever it is.
  const [pickedLevel, setAiDifficulty] = useState<AiPresetLevel>(options.initialAiDifficulty ?? 'medium');
  const aiDifficulty = opponentLevelInMode(gameMode, pickedLevel);
  const [customAiSettings, setCustomAiSettings] = useState<AiCustomSettings>(
    () => options.initialCustomSettings ?? { ...DEFAULT_AI_CUSTOM_SETTINGS }
  );

  const [isCustomDifficultyModalOpen, setIsCustomDifficultyModalOpen] = useState<boolean>(false);
  const [isGameOverModalOpen, setIsGameOverModalOpen] = useState<boolean>(false);
  const [aiGameResult, setAiGameResultState] = useState<AiGameResult | null>(null);
  const aiGameResultRef = useRef<AiGameResult | null>(null);

  const setAiGameResult = useCallback((result: AiGameResult | null) => {
    aiGameResultRef.current = result;
    setAiGameResultState(result);
  }, []);

  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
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
    return getDifficultyConfig(aiDifficulty, customAiSettings, language);
  }, [aiDifficulty, customAiSettings, language]);

  const currentBotPersona = useMemo(() => {
    return getBotPersona(aiDifficulty, customAiSettings);
  }, [aiDifficulty, customAiSettings]);

  const currentBotName = useMemo(() => {
    return t(`playVsAi.bots.${aiDifficulty}.name`, currentBotPersona.name);
  }, [t, aiDifficulty, currentBotPersona.name]);

  /**
   * Finalizes match outcome and schedules Game Over popup after delay.
   */
  const handleGameOver = useCallback(
    (result: AiGameResult, delayMs: number = GAME_OVER_MODAL_DELAY_MS) => {
      if (aiGameResultRef.current) return;
      setMatchStatus('ended');
      matchStatusRef.current = 'ended';
      stopClock();
      cancelPendingAi();
      setIsAiThinking(false);
      setSelectedSquare(null);
      setIsPlaying(false);
      clearGameOverModalTimer();
      setAiGameResult(result);
      setParsedPgn((prev) => ({
        ...prev,
        headers: { ...prev.headers, Result: result.resultScore, Termination: result.details },
        metadata: {
          ...prev.metadata,
          result: result.resultScore,
        },
      }));

      // Auditory cue for game conclusion (victory / defeat)
      if (result.winner === 'human') {
        setTimeout(() => audioService.play('victory'), 250);
      } else if (result.winner === 'ai') {
        setTimeout(() => audioService.play('defeat'), 250);
      } else if (result.reason === 'checkmate') {
        // PvP match checkmate finish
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
    [clearGameOverModalTimer, setParsedPgn, stopClock, cancelPendingAi, setSelectedSquare, setIsPlaying, setAiGameResult]
  );

  /**
   * Has the computer play in `gameInstance`: it first claims the draw the
   * 60-move rule allows unless it is clearly ahead, otherwise asks the
   * opponent's engine for a move, plays it and checks whether it ended the game.
   */
  const triggerAiMove = useCallback(
    async (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => {
      if (aiGameResultRef.current || aiInFlightRef.current !== null || !checkClock()) return;

      // The mode may have changed in the same tick as this call (a game that starts).
      const level = opponentLevelInMode(modeRef.current, pickedLevel);
      const persona = getBotPersona(level, customAiSettings);
      const botName = t(`playVsAi.bots.${level}.name`, persona.name);

      // Check if 60-moves rule (自然限着) can be claimed by the bot
      if (gameInstance.canClaim60MovesDraw()) {
        const thresholdCp = persona.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;
        const evalObj = getEvaluationUpTo ? getEvaluationUpTo(mainLine.length) : (currentEvaluation ?? null);
        const aiColor: PieceColor = actualHumanColor === 'red' ? 'black' : 'red';

        if (computerDrawStance(evalObj, aiColor, thresholdCp).accepts) {
          gameInstance.claim60MovesDraw();
          handleGameOver(
            claimedDrawResult(isHumanVsComputerMode(modeRef.current) ? botName : null, { totalPlies: mainLine.length })
          );
          return;
        }
      }

      const requestId = ++aiRequestIdRef.current;
      aiInFlightRef.current = requestId;
      const isCurrentRequest = () => requestId === aiRequestIdRef.current && !aiGameResultRef.current;
      setIsAiThinking(true);
      try {
        const diffConfig = getDifficultyConfig(level, customAiSettings);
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
        const holdMs = computerMoveHoldMs({
          minMoveDelayMs: diffConfig.minMoveDelayMs,
          allowedThinkingMs,
          elapsedMs: Date.now() - askedAtMs,
        });
        if (holdMs > 0) {
          await new Promise<void>((resolve) => { setTimeout(resolve, holdMs); });
          if (!isCurrentRequest() || !checkClock()) return;
        }

        // An empty or illegal answer is replaced, so that the game goes on.
        const chosen = resolveComputerMove(gameInstance, res.uci);
        if (chosen?.source !== 'engine') {
          console.warn(`[AI Move] Engine move invalid or empty (${res.uci}), replaced by a fallback move`);
          opponentEngine.reportInvalidMove(res.uci, gameInstance.getFen());
        }
        if (!chosen) {
          setIsAiThinking(false);
          return;
        }

        if (!completeClockMove(mover)) return;
        const { mainLine: newMainLine } = recordMove(mainLine, {
          move: chosen.move,
          uci: chosen.uci,
          turn: mover,
          author: 'computer',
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
          author: 'computer',
          humanColor: actualHumanColor,
          botName,
          totalPlies: plyAfter,
        });
        if (outcome) handleGameOver(outcome);
      } catch (err) {
        console.error('Error during AI move request:', err);
      } finally {
        if (requestId === aiRequestIdRef.current) {
          aiInFlightRef.current = null;
          setIsAiThinking(false);
        }
      }
    },
    [
      pickedLevel,
      customAiSettings,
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
   * The computer opponent of a difficulty, as a game record names it.
   */
  const recordedBot = useCallback(
    (difficulty: AiDifficultyLevel): RecordedBot => {
      const persona = getBotPersona(difficulty, customAiSettings);
      return {
        name: t(`playVsAi.bots.${difficulty}.name`, persona.name),
        title: t(`playVsAi.bots.${difficulty}.title`, persona.title),
        elo: getDifficultyConfig(difficulty, customAiSettings).elo,
      };
    },
    [customAiSettings, t]
  );

  /**
   * Leaves whatever game was on screen and opens a new one in `mode`: pending
   * computer move cancelled, end-of-game state cleared, clock started when the
   * game starts at once (`playing`) and stopped while it is being set up.
   */
  const beginSession = useCallback(
    (mode: Exclude<GameMode, 'analysis'>, status: 'setup' | 'playing') => {
      cancelPendingAi();
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setIsAiThinking(false);
      setSelectedSquare(null);
      setAiGameResult(null);
      setDrawOfferNotification(null);
      setIsPlaying(false);
      setGameMode(mode);
      modeRef.current = mode;
      if (isHumanVsComputerMode(mode)) computerGameModeRef.current = mode;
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
      cancelPendingAi,
      clearGameOverModalTimer,
      setSelectedSquare,
      setAiGameResult,
      setDrawOfferNotification,
      setIsPlaying,
      startClock,
      stopClock,
      onResetAuxiliaryState,
    ]
  );

  /** The mode a game against the computer opens in when none is named. */
  const computerGameModeNow = useCallback(
    (): HumanVsComputerMode =>
      isHumanVsComputerMode(modeRef.current) ? modeRef.current : computerGameModeRef.current,
    []
  );

  /**
   * Starts a game of one human against the computer: in the mode on screen
   * when a human plays the computer there, otherwise in the mode of the last
   * such game (`pve` when there was none).
   */
  const startAiGame = useCallback(
    (side: PlayerSideChoice = playerSideChoice, diff: AiPresetLevel = pickedLevel) => {
      const mode = computerGameModeNow();
      beginSession(mode, 'playing');

      const chosenColor: PieceColor = side === 'random' ? (Math.random() < 0.5 ? 'red' : 'black') : side;
      setActualHumanColor(chosenColor);
      humanColorRef.current = chosenColor;

      // Perspective flip: if human is Black, flip board so player is at the bottom
      onBoardFlipChange?.(chosenColor === 'black');

      setParsedPgn(
        computerGameRecord(
          { bot: recordedBot(opponentLevelInMode(mode, diff)), humanColor: chosenColor, stage: 'started' },
          { timeControl: timeControlRef.current }
        )
      );
      setCurrentPly(0);

      // If human chose Black, Fairy-Stockfish (Red) moves first!
      if (chosenColor === 'black') {
        void triggerAiMove(new XiangqiGame(INITIAL_XIANGQI_FEN), []);
      }
    },
    [
      playerSideChoice,
      pickedLevel,
      beginSession,
      recordedBot,
      triggerAiMove,
      onBoardFlipChange,
      setParsedPgn,
      setCurrentPly,
    ]
  );

  /**
   * Prepares the lobby of a game against the computer without starting the
   * clock or playing a move. Without `target`, the mode is chosen as
   * `startAiGame` chooses it.
   */
  const setupAiLobby = useCallback((target?: HumanVsComputerMode) => {
    const mode = target ?? computerGameModeNow();
    beginSession(mode, 'setup');

    const chosenColor: PieceColor = playerSideChoice === 'black' ? 'black' : 'red';
    setActualHumanColor(chosenColor);
    humanColorRef.current = chosenColor;
    onBoardFlipChange?.(chosenColor === 'black');

    setParsedPgn(
      computerGameRecord(
        { bot: recordedBot(opponentLevelInMode(mode, pickedLevel)), humanColor: chosenColor, stage: 'lobby' },
        { timeControl: timeControlRef.current }
      )
    );
    setCurrentPly(0);
  }, [
    beginSession,
    recordedBot,
    pickedLevel,
    playerSideChoice,
    onBoardFlipChange,
    setParsedPgn,
    setCurrentPly,
  ]);

  /**
   * Prepares the Local 2-Player (PvP) match lobby without starting the clock.
   */
  const setupPvpLobby = useCallback(() => {
    beginSession('pvp', 'setup');
    onBoardFlipChange?.(false);
    setParsedPgn(twoPlayerGameRecord({ timeControl: timeControlRef.current }));
    setCurrentPly(0);
  }, [beginSession, onBoardFlipChange, setParsedPgn, setCurrentPly]);

  /**
   * Start a new Local 2-Player (PvP) match
   */
  const startPvpGame = useCallback(() => {
    beginSession('pvp', 'playing');
    onBoardFlipChange?.(false);
    setParsedPgn(twoPlayerGameRecord({ timeControl: timeControlRef.current }));
    setCurrentPly(0);
  }, [beginSession, onBoardFlipChange, setParsedPgn, setCurrentPly]);

  /**
   * Start an autonomous AI vs AI simulation match
   */
  const startAiVsAiGame = useCallback(() => {
    beginSession('ai_vs_ai', 'playing');
    onBoardFlipChange?.(false);
    setParsedPgn(
      computerVsComputerGameRecord(recordedBot(pickedLevel), { timeControl: timeControlRef.current })
    );
    setCurrentPly(0);

    // Start autonomous play from Red AI
    void triggerAiMove(new XiangqiGame(INITIAL_XIANGQI_FEN), []);
  }, [
    pickedLevel,
    beginSession,
    recordedBot,
    triggerAiMove,
    onBoardFlipChange,
    setParsedPgn,
    setCurrentPly,
  ]);

  /**
   * Evaluates if a live game is currently ongoing (PvE, PvP, AI vs AI)
   * and not yet terminated by checkmate, stalemate, or agreement/resignation.
   */
  const checkIsGameInProgress = useCallback(() => {
    const currentMode = modeRef.current;
    if (!isLiveGame(currentMode)) {
      return false;
    }
    return (
      matchStatusRef.current === 'playing' &&
      aiGameResultRef.current === null &&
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
      if (isHumanVsComputerMode(newMode)) {
        setupAiLobby(newMode);
      } else if (newMode === 'pvp') {
        setupPvpLobby();
      } else if (newMode === 'ai_vs_ai') {
        startAiVsAiGame();
      } else {
        // Mode analysis: cleanly stop background tasks and reset match state
        cancelPendingAi();
        clearGameOverModalTimer();
        setIsAiThinking(false);
        setGameMode('analysis');
        modeRef.current = 'analysis';
        setMatchStatus('idle');
        matchStatusRef.current = 'idle';
        stopClock();
        setAiGameResult(null);
        setIsGameOverModalOpen(false);
        setDrawOfferNotification(null);
      }
    },
    [
      setupAiLobby,
      setupPvpLobby,
      startAiVsAiGame,
      cancelPendingAi,
      stopClock,
      clearGameOverModalTimer,
      setPendingModeChange,
      setAiGameResult,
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
        if (gameMode === 'pvp' && matchStatusRef.current === 'setup') {
          setMatchStatus('playing');
          matchStatusRef.current = 'playing';
          startClock(timeControlRef.current);
        }
        if (aiGameResultRef.current || currentPly !== parsedPgn.mainLine.length ||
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
        botName: currentBotName,
        totalPlies: plyAfter,
      });
      if (outcome) {
        if (isLiveGame(gameMode)) handleGameOver(outcome);
        return;
      }

      // Against the computer, its answer is asked for at once.
      if (isHumanVsComputerMode(gameMode)) {
        void triggerAiMove(nextGame, newMainLine);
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
      triggerAiMove,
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
      // In PvE setup lobby before match start, no moves are allowed
      if (isHumanVsComputerMode(gameMode) && matchStatusRef.current === 'setup') {
        return;
      }

      // In Live modes (PvE, PvP, AI vs AI), control move permissions
      if (isLiveGame(gameMode)) {
        if (isAiThinking || aiGameResultRef.current !== null || currentPly !== parsedPgn.mainLine.length || !checkClock()) {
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
      isAiThinking,
      aiGameResult,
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

      // In PvE setup lobby before match start, no moves are allowed
      if (isHumanVsComputerMode(gameMode) && matchStatusRef.current === 'setup') {
        return;
      }

      if (isLiveGame(gameMode)) {
        if (isAiThinking || aiGameResultRef.current !== null || currentPly !== parsedPgn.mainLine.length || !checkClock()) {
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
      isAiThinking,
      aiGameResult,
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
    if (gameMode === 'ai_vs_ai') return;
    if (isLiveGame(gameMode)) {
      if (aiGameResultRef.current || !checkClock() || currentPly === 0 || currentPly !== parsedPgn.mainLine.length) return;
      const targetPly = isHumanVsComputerMode(gameMode) && !isAiThinking
        ? Math.max(0, currentPly - 2) : currentPly - 1;
      if (!undoClockToPly(targetPly)) return;
      latestPlyRef.current = targetPly;
    }
    if (isHumanVsComputerMode(gameMode)) {
      if (isAiThinking) {
        cancelPendingAi();
        setIsAiThinking(false);
        // Undo the human move that triggered the AI search
        if (parsedPgn.mainLine.length > 0) {
          const newMainLine = parsedPgn.mainLine.slice(0, -1);
          setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
          setCurrentPly((p) => Math.max(0, p - 1));
          setSelectedSquare(null);
        }
        return;
      }

      // It is human's turn: undo both AI's last move and human's last move (2 plies)
      if (currentPly >= 2) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 2);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(currentPly - 2);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setAiGameResult(null);
        setIsGameOverModalOpen(false);
      } else if (currentPly === 1) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 1);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(0);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setAiGameResult(null);
        setIsGameOverModalOpen(false);
      }
    } else if (gameMode === 'pvp') {
      // PvP: undo single move
      if (currentPly >= 1) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 1);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(currentPly - 1);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setAiGameResult(null);
        setIsGameOverModalOpen(false);
      }
    } else {
      setCurrentPly((p) => Math.max(0, p - 1));
      setSelectedSquare(null);
    }
  }, [
    gameMode,
    isAiThinking,
    currentPly,
    parsedPgn.mainLine,
    checkClock,
    undoClockToPly,
    cancelPendingAi,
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
    if (isHumanVsComputerMode(gameMode)) {
      if (matchStatusRef.current === 'setup') {
        setupAiLobby();
      } else {
        startAiGame(playerSideChoice, pickedLevel);
      }
    } else if (gameMode === 'pvp') {
      if (matchStatusRef.current === 'setup') {
        setupPvpLobby();
      } else {
        startPvpGame();
      }
    } else if (gameMode === 'ai_vs_ai') {
      startAiVsAiGame();
    } else {
      setCurrentPly(0);
      setSelectedSquare(null);
    }
  }, [
    gameMode,
    startAiGame,
    setupAiLobby,
    startPvpGame,
    setupPvpLobby,
    startAiVsAiGame,
    playerSideChoice,
    pickedLevel,
    clearGameOverModalTimer,
    setCurrentPly,
    setSelectedSquare,
  ]);

  /**
   * Resign Match ("Abandonner")
   */
  const handleResign = useCallback(() => {
    if (!isLiveGame(gameMode) || isAiThinking || aiGameResultRef.current || !checkClock()) return;
    handleGameOver(
      resignationResult(
        { mode: gameMode, humanColor: actualHumanColor, turn: currentTurn },
        { totalPlies: currentPly }
      )
    );
  }, [gameMode, isAiThinking, actualHumanColor, currentTurn, currentPly, handleGameOver, checkClock]);

  /**
   * Offer Draw ("Proposer Nulle")
   */
  const handleOfferDraw = useCallback(() => {
    if (!isLiveGame(gameMode) || isAiThinking || aiGameResultRef.current || !checkClock()) return;

    if (currentPly < 10) {
      setDrawOfferNotification(
        t('ui.playVsAi.drawOfferTooEarly').replace('{moves}', '10')
      );
      setTimeout(() => setDrawOfferNotification(null), 4000);
      return;
    }

    if (gameMode === 'pvp') {
      // In PvP, mutual agreement
      handleGameOver(agreedDrawResult(null, { totalPlies: currentPly }));
      return;
    }

    const persona = getBotPersona(aiDifficulty, customAiSettings);
    const botName = t(`playVsAi.bots.${aiDifficulty}.name`, persona.name);
    const thresholdCp = persona.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;

    // Judged on the last position of the game, whichever move is being looked at.
    const evalObj = getEvaluationUpTo ? getEvaluationUpTo(latestPlyRef.current) : (currentEvaluation ?? null);

    // The bot accepts if it is losing or if its advantage is below or equal to its threshold.
    // It only refuses if its advantage strictly exceeds the configured threshold.
    const aiColor: PieceColor = actualHumanColor === 'red' ? 'black' : 'red';
    const stance = computerDrawStance(evalObj, aiColor, thresholdCp);

    if (stance.accepts) {
      handleGameOver(agreedDrawResult(botName, { totalPlies: currentPly }));
    } else {
      const advantageText = formatDecimal(stance.scorePawns, { minDecimals: 2, maxDecimals: 2 });
      setDrawOfferNotification(
        t('ui.playVsAi.drawRefused')
          .replace('{bot}', botName)
          .replace('{advantage}', advantageText)
      );
      setTimeout(() => setDrawOfferNotification(null), 4500);
    }
  }, [
    gameMode,
    isAiThinking,
    currentPly,
    currentEvaluation,
    getEvaluationUpTo,
    handleGameOver,
    checkClock,
    formatDecimal,
    t,
    aiDifficulty,
    customAiSettings,
    actualHumanColor,
  ]);

  /**
   * Claim 60-moves rule draw (自然限着)
   */
  const handleClaim60MovesDraw = useCallback(() => {
    if (!isLiveGame(gameMode) || isAiThinking || aiGameResultRef.current || !checkClock()) return;
    if (!currentGame.canClaim60MovesDraw()) return;

    currentGame.claim60MovesDraw();
    handleGameOver(claimedDrawResult(null, { totalPlies: currentPly }));
  }, [gameMode, isAiThinking, checkClock, currentGame, currentPly, handleGameOver]);

  /**
   * Resets mode-specific state when switching to analysis or loading external games.
   */
  const resetModeState = useCallback(() => {
    cancelPendingAi();
    clearGameOverModalTimer();
    setIsAiThinking(false);
    setAiGameResult(null);
    setIsGameOverModalOpen(false);
    setDrawOfferNotification(null);
    setPendingModeChange(null);
    setGameMode('analysis');
    modeRef.current = 'analysis';
    setMatchStatus('idle');
    matchStatusRef.current = 'idle';
    stopClock();
  }, [clearGameOverModalTimer, setAiGameResult, setPendingModeChange, cancelPendingAi, stopClock]);

  // Continue the autonomous match after each committed move, not after display ticks.
  useEffect(() => {
    if (gameMode === 'ai_vs_ai' && !isAiThinking && !aiGameResultRef.current &&
        currentPly === parsedPgn.mainLine.length) {
      void triggerAiMove(currentGame, parsedPgn.mainLine);
    }
  }, [gameMode, isAiThinking, currentPly, currentGame, parsedPgn.mainLine, triggerAiMove]);

  useEffect(() => () => { cancelPendingAi(); }, [cancelPendingAi]);

  return {
    timeControl,
    setTimeControl,
    clock: matchClock.snapshot,
    get gameMode(): GameMode {
      return modeRef.current ?? gameMode;
    },
    setGameMode,
    get isPlayVsAiMode(): boolean {
      return isHumanVsComputerMode(modeRef.current ?? gameMode);
    },
    get matchStatus(): MatchStatus {
      return matchStatusRef.current ?? matchStatus;
    },
    get isAiGameStarted(): boolean {
      return isHumanVsComputerMode(modeRef.current ?? gameMode) && (matchStatusRef.current === 'playing' || matchStatusRef.current === 'ended');
    },
    get isPvpGameStarted(): boolean {
      return (modeRef.current ?? gameMode) === 'pvp' && (matchStatusRef.current === 'playing' || matchStatusRef.current === 'ended');
    },
    setupAiLobby,
    setupPvpLobby,
    playerSideChoice,
    setPlayerSideChoice,
    actualHumanColor,
    setActualHumanColor,
    get aiDifficulty(): AiDifficultyLevel {
      return opponentLevelInMode(modeRef.current ?? gameMode, pickedLevel);
    },
    setAiDifficulty,
    customAiSettings,
    setCustomAiSettings,
    currentDiffConfig,
    currentBotPersona,
    currentBotName,
    isCustomDifficultyModalOpen,
    setIsCustomDifficultyModalOpen,
    isGameOverModalOpen,
    setIsGameOverModalOpen,
    get aiGameResult(): AiGameResult | null {
      return aiGameResultRef.current;
    },
    setAiGameResult,
    isAiThinking,
    get drawOfferNotification(): string | null {
      return drawOfferNotificationRef.current ?? drawOfferNotification;
    },
    setDrawOfferNotification,
    clearGameOverModalTimer,
    handleGameOver,
    triggerAiMove,
    startAiGame,
    startPvpGame,
    startAiVsAiGame,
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
