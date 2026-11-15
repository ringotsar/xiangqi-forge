/**
 * Coordinates mode transitions, match interruptions, and game-session resets.
 *
 * @remarks
 * This hook is the stateful boundary between mode-specific UI and the game
 * session; it does not implement the rules engine.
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
import { runFallbackSearch, evaluateXiangqiStatic } from '../engine/fallback-evaluator';
import { parseBestmoveLine } from '../engine/parser';
import {
  type GameMode,
  type MatchStatus,
  isLiveGame,
  isHumanTurnInMode,
} from './index';
import {
  type AiDifficultyLevel,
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
import { GameTermination, GameTerminationReason } from '../xiangqi-core/termination';
import { DEFAULT_TIME_CONTROL, TimeControlSchema, toPgnTimeControl, type TimeControl, type ClockSnapshot } from '../time-control/clock';
import { useGameClock } from '../time-control/useGameClock';
import { useI18n } from '../i18n';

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
  readonly initialAiDifficulty?: AiDifficultyLevel | undefined;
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
  readonly aiDifficulty: AiDifficultyLevel;
  readonly setAiDifficulty: (diff: AiDifficultyLevel) => void;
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
  readonly setupAiLobby: () => void;
  readonly setupPvpLobby: () => void;
  readonly startAiGame: (side?: PlayerSideChoice, diff?: AiDifficultyLevel) => void;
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
 * Controller hook encapsulating Game Modes ('analysis' | 'pve' | 'pvp' | 'ai_vs_ai'),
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
    const termination = GameTermination.timeout(color);
    const winner = modeRef.current === 'pve'
      ? (color === humanColorRef.current ? 'ai' : 'human')
      : (termination.winner ?? 'draw');
    handleGameOver({
      winner,
      reason: 'timeout',
      resultScore: termination.score as '1-0' | '0-1',
      details: termination.description,
      totalPlies: latestPlyRef.current,
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
    }, 0);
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
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficultyLevel>(options.initialAiDifficulty ?? 'medium');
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
   * Triggers Fairy-Stockfish to search and play a move.
   */
  const triggerAiMove = useCallback(
    async (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => {
      if (aiGameResultRef.current || aiInFlightRef.current !== null || !checkClock()) return;

      // Check if 60-moves rule (自然限着) can be claimed by the bot
      if (gameInstance.canClaim60MovesDraw()) {
        const persona = getBotPersona(aiDifficulty, customAiSettings);
        const botName = t(`playVsAi.bots.${aiDifficulty}.name`, persona.name);
        const thresholdCp = persona.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;

        const evalObj = getEvaluationUpTo ? getEvaluationUpTo(mainLine.length) : (currentEvaluation ?? null);
        const scoreRed = evalObj?.score?.scoreRed ?? 0;
        const aiColor: PieceColor = actualHumanColor === 'red' ? 'black' : 'red';
        const aiScorePawns = aiColor === 'red' ? scoreRed : -scoreRed;
        const aiScoreCp = Math.round(aiScorePawns * 100);

        if (aiScoreCp <= thresholdCp) {
          gameInstance.claim60MovesDraw();
          const gameOverRes: AiGameResult = {
            winner: 'draw',
            reason: 'rule_60_moves',
            resultScore: '1/2-1/2',
            details: modeRef.current === 'pve'
              ? `Partie nulle revendiquée par ${botName} (règle des 60 coups / 自然限着)`
              : 'Partie nulle revendiquée par la règle des 60 coups (自然限着)',
            totalPlies: mainLine.length,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
          return;
        }
      }

      const requestId = ++aiRequestIdRef.current;
      aiInFlightRef.current = requestId;
      const isCurrentRequest = () => requestId === aiRequestIdRef.current && !aiGameResultRef.current;
      setIsAiThinking(true);
      try {
        const diffConfig = getDifficultyConfig(aiDifficulty, customAiSettings);
        const res = await opponentEngine.requestMove({
          fen: gameInstance.getFen(),
          level: diffConfig.skillLevel,
          depth: diffConfig.depth,
          // Keep a safety margin for delivering the move before the flag falls.
          movetimeMs: Math.max(1, Math.min(diffConfig.movetimeMs,
            Math.floor(getRemainingMs(gameInstance.getTurn()) * 0.8))),
          ...opponentResourcesFrom(engineService.getSettings()),
        });
        if (!isCurrentRequest() || !checkClock()) return;

        let uciToPlay = res.uci;
        let moveRes = uciToPlay && uciToPlay !== '(none)'
          ? gameInstance.clone().makeUciMove(uciToPlay)
          : null;

        // Fallback 1: if engine move is invalid or (none), run fallback search
        if (!moveRes) {
          console.warn(`[AI Move] Engine move invalid or empty (${uciToPlay}), running fallback search`);
          opponentEngine.reportInvalidMove(uciToPlay, gameInstance.getFen());
          await new Promise<void>((resolveFallback) => {
            runFallbackSearch(
              gameInstance.getFen(),
              () => {},
              (bestLine) => {
                const parsed = parseBestmoveLine(bestLine);
                if (parsed?.bestMove) {
                  uciToPlay = parsed.bestMove;
                  moveRes = gameInstance.clone().makeUciMove(uciToPlay);
                }
                resolveFallback();
              }
            );
          });
        }

        if (!isCurrentRequest() || !checkClock()) return;

        // Fallback 2: if fallback search gave no move, pick best legal move statically
        if (!moveRes) {
          const legalMoves = gameInstance.getLegalMoves();
          if (legalMoves.length === 0) {
            setIsAiThinking(false);
            return;
          }
          let bestVal = -Infinity;
          let chosen = legalMoves[0];
          for (const m of legalMoves) {
            const clone = gameInstance.clone();
            const executed = clone.makeMove(m.from, m.to);
            if (executed) {
              const val = evaluateXiangqiStatic(clone);
              const score = gameInstance.getTurn() === 'black' ? -val : val;
              if (score > bestVal) {
                bestVal = score;
                chosen = m;
              }
            }
          }
          if (chosen) {
            moveRes = gameInstance.clone().makeMove(chosen.from, chosen.to);
            uciToPlay = moveRes?.uci ?? '';
          }
        }

        if (!moveRes) {
          setIsAiThinking(false);
          return;
        }

        if (!isCurrentRequest() || !completeClockMove(gameInstance.getTurn())) return;
        const plyAfter = mainLine.length + 1;
        latestPlyRef.current = plyAfter;
        const lastNode = mainLine[mainLine.length - 1];
        const newNode: PgnMoveNode = {
          id: `ai_${Date.now()}_${plyAfter}`,
          ply: plyAfter,
          moveNumber: Math.floor((plyAfter - 1) / 2) + 1,
          turn: gameInstance.getTurn(),
          rawMove: uciToPlay,
          move: moveRes,
          nags: [],
          parentId: mainLine.length > 0 ? (lastNode?.id ?? null) : null,
          children: [],
        };

        const newMainLine = [...mainLine, newNode];
        setParsedPgn((prev) => ({
          ...prev,
          mainLine: newMainLine,
        }));
        setCurrentPly(plyAfter);

        // Check for checkmate or stalemate
        const nextGame = gameInstance.clone();
        nextGame.makeMove(moveRes.from, moveRes.to);
        const botPersona = getBotPersona(aiDifficulty, customAiSettings);
        const botName = t(`playVsAi.bots.${aiDifficulty}.name`, botPersona.name);
        if (nextGame.isCheckmate()) {
          const resultScore: '1-0' | '0-1' = gameInstance.getTurn() === 'red' ? '1-0' : '0-1';
          const gameOverRes: AiGameResult = {
            winner: modeRef.current === 'pve' ? 'ai' : gameInstance.getTurn(),
            reason: 'checkmate',
            resultScore,
            details: modeRef.current === 'pve'
              ? `Échec et mat infligé par ${botName}`
              : 'Échec et mat',
            totalPlies: plyAfter,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
        } else if (nextGame.isStalemate()) {
          const resultScore: '1-0' | '0-1' = gameInstance.getTurn() === 'red' ? '1-0' : '0-1';
          const gameOverRes: AiGameResult = {
            winner: modeRef.current === 'pve' ? 'ai' : gameInstance.getTurn(),
            reason: 'stalemate',
            resultScore,
            details: modeRef.current === 'pve'
              ? `Pat / Blocage (困毙) infligé par ${botName} : défaite du joueur bloqué`
              : 'Pat / Blocage (困毙) : défaite du joueur bloqué',
            totalPlies: plyAfter,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
        } else {
          const term = nextGame.getTermination();
          if (term && term.reason === GameTerminationReason.RULE_60_MOVES) {
            const gameOverRes: AiGameResult = {
              winner: 'draw',
              reason: 'rule_60_moves',
              resultScore: '1/2-1/2',
              details: 'Partie nulle automatique (limite obligatoire des 80 coups sans prise)',
              totalPlies: plyAfter,
              date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
            };
            handleGameOver(gameOverRes);
          }
        }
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
      aiDifficulty,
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
   * Start a new match vs Fairy-Stockfish (PvE)
   */
  const startAiGame = useCallback(
    (side: PlayerSideChoice = playerSideChoice, diff: AiDifficultyLevel = aiDifficulty) => {
      cancelPendingAi();
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setIsAiThinking(false);
      setSelectedSquare(null);
      setAiGameResult(null);
      setDrawOfferNotification(null);
      setIsPlaying(false);
      setGameMode('pve');
      modeRef.current = 'pve';
      latestPlyRef.current = 0;
      setMatchStatus('playing');
      matchStatusRef.current = 'playing';
      startClock(timeControlRef.current);

      onResetAuxiliaryState?.();

      let chosenColor: PieceColor = 'red';
      if (side === 'random') {
        chosenColor = Math.random() < 0.5 ? 'red' : 'black';
      } else {
        chosenColor = side;
      }
      setActualHumanColor(chosenColor);
      humanColorRef.current = chosenColor;

      // Perspective flip: if human is Black, flip board so player is at the bottom
      onBoardFlipChange?.(chosenColor === 'black');

      const freshGame = new XiangqiGame(INITIAL_XIANGQI_FEN);
      const diffCfg = getDifficultyConfig(diff, customAiSettings);
      const persona = getBotPersona(diff, customAiSettings);
      const botName = t(`playVsAi.bots.${diff}.name`, persona.name);
      const botTitle = t(`playVsAi.bots.${diff}.title`, persona.title);

      const isRedBot = chosenColor === 'black';
      const isBlackBot = chosenColor === 'red';
      const redPlayerName = isRedBot ? botName : 'Joueur Humain';
      const blackPlayerName = isBlackBot ? botName : 'Joueur Humain';
      const redElo = isRedBot ? String(diffCfg.elo) : undefined;
      const blackElo = isBlackBot ? String(diffCfg.elo) : undefined;

      const newParsedPgn: ParsedPgn = {
        headers: {
          Event: `Partie vs ${botName}`,
          Site: 'Xiangqi Forge',
          Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          Round: '?',
          Red: redPlayerName,
          Black: blackPlayerName,
          Result: '*',
          RedType: isRedBot ? 'program' : 'human',
          BlackType: isBlackBot ? 'program' : 'human',
          ...(isRedBot && redElo !== undefined
            ? { RedEngine: 'Fairy-Stockfish 14', RedTitle: botTitle, RedElo: redElo }
            : isRedBot
            ? { RedEngine: 'Fairy-Stockfish 14', RedTitle: botTitle }
            : {}),
          ...(isBlackBot && blackElo !== undefined
            ? { BlackEngine: 'Fairy-Stockfish 14', BlackTitle: botTitle, BlackElo: blackElo }
            : isBlackBot
            ? { BlackEngine: 'Fairy-Stockfish 14', BlackTitle: botTitle }
            : {}),
          TimeControl: toPgnTimeControl(timeControlRef.current),
        },
        metadata: {
          event: `Partie vs ${botName}`,
          site: 'Xiangqi Forge',
          date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          round: '?',
          red: redPlayerName,
          black: blackPlayerName,
          result: '*',
          variant: 'xiangqi',
          redType: isRedBot ? 'program' : 'human',
          whiteType: isRedBot ? 'program' : 'human',
          blackType: isBlackBot ? 'program' : 'human',
          ...(redElo ? { redElo } : {}),
          ...(blackElo ? { blackElo } : {}),
          ...(isRedBot ? { redEngine: 'Fairy-Stockfish 14', whiteEngine: 'Fairy-Stockfish 14', redTitle: botTitle, whiteTitle: botTitle } : {}),
          ...(isBlackBot ? { blackEngine: 'Fairy-Stockfish 14', blackTitle: botTitle } : {}),
        },
        rootMoves: [],
        allNodes: new Map(),
        mainLine: [],
        initialFen: INITIAL_XIANGQI_FEN,
        errors: [],
        warnings: [],
      };

      setParsedPgn(newParsedPgn);
      setCurrentPly(0);

      // If human chose Black, Fairy-Stockfish (Red) moves first!
      if (chosenColor === 'black') {
        void triggerAiMove(freshGame, []);
      }
    },
    [
      playerSideChoice,
      aiDifficulty,
      customAiSettings,
      startClock,
      cancelPendingAi,
      triggerAiMove,
      clearGameOverModalTimer,
      setSelectedSquare,
      setIsPlaying,
      onResetAuxiliaryState,
      onBoardFlipChange,
      setParsedPgn,
      setCurrentPly,
    ]
  );

  /**
   * Prepares the PvE match lobby without immediately launching the game clock or moves.
   */
  const setupAiLobby = useCallback(() => {
    cancelPendingAi();
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    setIsAiThinking(false);
    setSelectedSquare(null);
    setAiGameResult(null);
    setDrawOfferNotification(null);
    setIsPlaying(false);
    setGameMode('pve');
    modeRef.current = 'pve';
    latestPlyRef.current = 0;
    setMatchStatus('setup');
    matchStatusRef.current = 'setup';
    stopClock();

    onResetAuxiliaryState?.();

    const diffCfg = getDifficultyConfig(aiDifficulty, customAiSettings);
    const persona = getBotPersona(aiDifficulty, customAiSettings);
    const botName = t(`playVsAi.bots.${aiDifficulty}.name`, persona.name);
    const botTitle = t(`playVsAi.bots.${aiDifficulty}.title`, persona.title);

    const chosenColor: PieceColor = playerSideChoice === 'black' ? 'black' : 'red';
    setActualHumanColor(chosenColor);
    humanColorRef.current = chosenColor;
    onBoardFlipChange?.(playerSideChoice === 'black');

    const isRedBot = playerSideChoice === 'black';
    const isBlackBot = playerSideChoice !== 'black';
    const redPlayerName = isRedBot ? botName : 'Joueur Humain';
    const blackPlayerName = isBlackBot ? botName : 'Joueur Humain';
    const redElo = isRedBot ? String(diffCfg.elo) : undefined;
    const blackElo = isBlackBot ? String(diffCfg.elo) : undefined;

    const newParsedPgn: ParsedPgn = {
      headers: {
        Event: `Partie vs ${botName}`,
        Site: 'Xiangqi Forge Web',
        Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        Round: '?',
        Red: redPlayerName,
        Black: blackPlayerName,
        RedType: isRedBot ? 'program' : 'human',
        BlackType: isBlackBot ? 'program' : 'human',
        ...(isRedBot && redElo !== undefined
          ? { RedEngine: 'Fairy-Stockfish 14', RedTitle: botTitle, RedElo: redElo }
          : isRedBot
          ? { RedEngine: 'Fairy-Stockfish 14', RedTitle: botTitle }
          : {}),
        ...(isBlackBot && blackElo !== undefined
          ? { BlackEngine: 'Fairy-Stockfish 14', BlackTitle: botTitle, BlackElo: blackElo }
          : isBlackBot
          ? { BlackEngine: 'Fairy-Stockfish 14', BlackTitle: botTitle }
          : {}),
        FEN: INITIAL_XIANGQI_FEN,
        TimeControl: toPgnTimeControl(timeControlRef.current),
      },
      metadata: {
        event: `Partie vs ${botName}`,
        site: 'Xiangqi Forge Web',
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        round: '?',
        red: redPlayerName,
        black: blackPlayerName,
        result: '*',
        variant: 'xiangqi',
        redType: isRedBot ? 'program' : 'human',
        whiteType: isRedBot ? 'program' : 'human',
        blackType: isBlackBot ? 'program' : 'human',
        ...(redElo ? { redElo } : {}),
        ...(blackElo ? { blackElo } : {}),
        ...(isRedBot ? { redEngine: 'Fairy-Stockfish 14', whiteEngine: 'Fairy-Stockfish 14', redTitle: botTitle, whiteTitle: botTitle } : {}),
        ...(isBlackBot ? { blackEngine: 'Fairy-Stockfish 14', blackTitle: botTitle } : {}),
        fen: INITIAL_XIANGQI_FEN,
      },
      rootMoves: [],
      allNodes: new Map(),
      mainLine: [],
      initialFen: INITIAL_XIANGQI_FEN,
      errors: [],
      warnings: [],
    };

    setParsedPgn(newParsedPgn);
    setCurrentPly(0);
  }, [
    cancelPendingAi,
    clearGameOverModalTimer,
    aiDifficulty,
    customAiSettings,
    playerSideChoice,
    onResetAuxiliaryState,
    onBoardFlipChange,
    setParsedPgn,
    setCurrentPly,
    setSelectedSquare,
    setIsPlaying,
    stopClock,
  ]);

  /**
   * Prepares the Local 2-Player (PvP) match lobby without starting the clock.
   */
  const setupPvpLobby = useCallback(() => {
    cancelPendingAi();
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    setIsAiThinking(false);
    setSelectedSquare(null);
    setAiGameResult(null);
    setDrawOfferNotification(null);
    setIsPlaying(false);
    onBoardFlipChange?.(false);
    setGameMode('pvp');
    modeRef.current = 'pvp';
    latestPlyRef.current = 0;
    setMatchStatus('setup');
    matchStatusRef.current = 'setup';
    stopClock();

    onResetAuxiliaryState?.();

    const newParsedPgn: ParsedPgn = {
      headers: {
        Event: 'Partie Locale (PvP)',
        Site: 'Xiangqi Forge',
        Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        Round: '1',
        Red: 'Joueur 1 (Rouge)',
        Black: 'Joueur 2 (Noir)',
        Result: '*',
        RedType: 'human',
        BlackType: 'human',
        TimeControl: toPgnTimeControl(timeControlRef.current),
      },
      metadata: {
        event: 'Partie Locale (PvP)',
        site: 'Xiangqi Forge',
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        round: '1',
        red: 'Joueur 1 (Rouge)',
        black: 'Joueur 2 (Noir)',
        result: '*',
        variant: 'xiangqi',
        redType: 'human',
        whiteType: 'human',
        blackType: 'human',
      },
      rootMoves: [],
      allNodes: new Map(),
      mainLine: [],
      initialFen: INITIAL_XIANGQI_FEN,
      errors: [],
      warnings: [],
    };

    setParsedPgn(newParsedPgn);
    setCurrentPly(0);
  }, [
    stopClock,
    cancelPendingAi,
    clearGameOverModalTimer,
    setSelectedSquare,
    setIsPlaying,
    onBoardFlipChange,
    onResetAuxiliaryState,
    setParsedPgn,
    setCurrentPly,
  ]);

  /**
   * Start a new Local 2-Player (PvP) match
   */
  const startPvpGame = useCallback(() => {
    cancelPendingAi();
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    setIsAiThinking(false);
    setSelectedSquare(null);
    setAiGameResult(null);
    setDrawOfferNotification(null);
    setIsPlaying(false);
    onBoardFlipChange?.(false);
    setGameMode('pvp');
    modeRef.current = 'pvp';
    latestPlyRef.current = 0;
    setMatchStatus('playing');
    matchStatusRef.current = 'playing';
    startClock(timeControlRef.current);

    onResetAuxiliaryState?.();

    const newParsedPgn: ParsedPgn = {
      headers: {
        Event: 'Partie Locale (PvP)',
        Site: 'Xiangqi Forge',
        Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        Round: '1',
        Red: 'Joueur 1 (Rouge)',
        Black: 'Joueur 2 (Noir)',
        Result: '*',
        RedType: 'human',
        BlackType: 'human',
        TimeControl: toPgnTimeControl(timeControlRef.current),
      },
      metadata: {
        event: 'Partie Locale (PvP)',
        site: 'Xiangqi Forge',
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        round: '1',
        red: 'Joueur 1 (Rouge)',
        black: 'Joueur 2 (Noir)',
        result: '*',
        variant: 'xiangqi',
        redType: 'human',
        whiteType: 'human',
        blackType: 'human',
      },
      rootMoves: [],
      allNodes: new Map(),
      mainLine: [],
      initialFen: INITIAL_XIANGQI_FEN,
      errors: [],
      warnings: [],
    };

    setParsedPgn(newParsedPgn);
    setCurrentPly(0);
  }, [
    startClock,
    cancelPendingAi,
    clearGameOverModalTimer,
    setSelectedSquare,
    setIsPlaying,
    onBoardFlipChange,
    onResetAuxiliaryState,
    setParsedPgn,
    setCurrentPly,
  ]);

  /**
   * Start an autonomous AI vs AI simulation match
   */
  const startAiVsAiGame = useCallback(() => {
    cancelPendingAi();
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    setIsAiThinking(false);
    setSelectedSquare(null);
    setAiGameResult(null);
    setDrawOfferNotification(null);
    setIsPlaying(false);
    onBoardFlipChange?.(false);
    setGameMode('ai_vs_ai');
    modeRef.current = 'ai_vs_ai';
    latestPlyRef.current = 0;
    setMatchStatus('playing');
    matchStatusRef.current = 'playing';
    startClock(timeControlRef.current);

    onResetAuxiliaryState?.();

    const diffCfg = getDifficultyConfig(aiDifficulty, customAiSettings);
    const persona = getBotPersona(aiDifficulty, customAiSettings);
    const botName = t(`playVsAi.bots.${aiDifficulty}.name`, persona.name);
    const botTitle = t(`playVsAi.bots.${aiDifficulty}.title`, persona.title);
    const newParsedPgn: ParsedPgn = {
      headers: {
        Event: 'Simulation IA vs IA',
        Site: 'Xiangqi Forge',
        Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        Round: '1',
        Red: `${botName} (Rouge)`,
        Black: `${botName} (Noir)`,
        Result: '*',
        WhiteType: 'program',
        RedType: 'program',
        BlackType: 'program',
        RedEngine: 'Fairy-Stockfish 14',
        BlackEngine: 'Fairy-Stockfish 14',
        RedTitle: botTitle,
        BlackTitle: botTitle,
        RedElo: String(diffCfg.elo),
        BlackElo: String(diffCfg.elo),
        TimeControl: toPgnTimeControl(timeControlRef.current),
      },
      metadata: {
        event: 'Simulation IA vs IA',
        site: 'Xiangqi Forge',
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        round: '1',
        red: `${botName} (Rouge)`,
        black: `${botName} (Noir)`,
        result: '*',
        variant: 'xiangqi',
        redType: 'program',
        whiteType: 'program',
        blackType: 'program',
        redEngine: 'Fairy-Stockfish 14',
        whiteEngine: 'Fairy-Stockfish 14',
        blackEngine: 'Fairy-Stockfish 14',
        redTitle: botTitle,
        whiteTitle: botTitle,
        blackTitle: botTitle,
        redElo: String(diffCfg.elo),
        blackElo: String(diffCfg.elo),
      },
      rootMoves: [],
      allNodes: new Map(),
      mainLine: [],
      initialFen: INITIAL_XIANGQI_FEN,
      errors: [],
      warnings: [],
    };

    const freshGame = new XiangqiGame(INITIAL_XIANGQI_FEN);
    setParsedPgn(newParsedPgn);
    setCurrentPly(0);

    // Start autonomous play from Red AI
    void triggerAiMove(freshGame, []);
  }, [
    aiDifficulty,
    customAiSettings,
    startClock,
    cancelPendingAi,
    triggerAiMove,
    clearGameOverModalTimer,
    setSelectedSquare,
    setIsPlaying,
    onBoardFlipChange,
    onResetAuxiliaryState,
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
      if (newMode === 'pve') {
        setupAiLobby();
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
      const uciMove = moveRes.uci;
      const nextGame = currentGame.clone();
      nextGame.makeMove(from, to);

      const plyAfter = currentPly + 1;
      latestPlyRef.current = plyAfter;
      const lastNode = currentPly > 0 ? parsedPgn.mainLine[currentPly - 1] : undefined;
      const newNode: PgnMoveNode = {
        id: `custom_${Date.now()}_${plyAfter}`,
        ply: plyAfter,
        moveNumber: Math.floor(currentPly / 2) + 1,
        turn: currentTurn,
        rawMove: uciMove,
        move: moveRes,
        nags: [],
        parentId: lastNode ? lastNode.id : null,
        children: [],
      };

      const newMainLine = [...parsedPgn.mainLine.slice(0, currentPly), newNode];
      setParsedPgn({
        ...parsedPgn,
        mainLine: newMainLine,
      });
      setCurrentPly(plyAfter);
      setSelectedSquare(null);

      // Check for checkmate or stalemate
      if (nextGame.isCheckmate()) {
        if (isLiveGame(gameMode)) {
          let resultScore: '1-0' | '0-1';
          let winnerDesc: string;
          if (gameMode === 'pve') {
            resultScore = actualHumanColor === 'red' ? '1-0' : '0-1';
            winnerDesc = 'Échec et mat infligé par le Joueur Humain';
          } else {
            resultScore = currentTurn === 'red' ? '1-0' : '0-1';
            winnerDesc = `Échec et mat ! Victoire des ${currentTurn === 'red' ? 'Rouges' : 'Noirs'}`;
          }
          const gameOverRes: AiGameResult = {
            winner: gameMode === 'pve' ? 'human' : currentTurn,
            reason: 'checkmate',
            resultScore,
            details: winnerDesc,
            totalPlies: plyAfter,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
        }
        return;
      } else if (nextGame.isStalemate()) {
        if (isLiveGame(gameMode)) {
          let resultScore: '1-0' | '0-1';
          let winnerDesc: string;
          if (gameMode === 'pve') {
            resultScore = actualHumanColor === 'red' ? '1-0' : '0-1';
            winnerDesc = 'Pat / Blocage (困毙) infligé par le Joueur Humain';
          } else {
            resultScore = currentTurn === 'red' ? '1-0' : '0-1';
            winnerDesc = `Pat / Blocage (困毙) ! Victoire des ${currentTurn === 'red' ? 'Rouges' : 'Noirs'}`;
          }
          const gameOverRes: AiGameResult = {
            winner: gameMode === 'pve' ? 'human' : currentTurn,
            reason: 'stalemate',
            resultScore,
            details: winnerDesc,
            totalPlies: plyAfter,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
        }
        return;
      } else {
        const term = nextGame.getTermination();
        if (term && term.reason === GameTerminationReason.RULE_60_MOVES) {
          if (isLiveGame(gameMode)) {
            const gameOverRes: AiGameResult = {
              winner: 'draw',
              reason: 'rule_60_moves',
              resultScore: '1/2-1/2',
              details: 'Partie nulle automatique (limite obligatoire des 80 coups sans prise)',
              totalPlies: plyAfter,
              date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
            };
            handleGameOver(gameOverRes);
          }
          return;
        }
      }

      // If in Play vs AI mode, trigger the computer's response!
      if (gameMode === 'pve') {
        void triggerAiMove(nextGame, newMainLine);
      }
    },
    [
      currentGame,
      currentPly,
      currentTurn,
      parsedPgn,
      completeClockMove,
      gameMode,
      actualHumanColor,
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
      if (gameMode === 'pve' && matchStatusRef.current === 'setup') {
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
      if (gameMode === 'pve' && matchStatusRef.current === 'setup') {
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
      const targetPly = gameMode === 'pve' && !isAiThinking
        ? Math.max(0, currentPly - 2) : currentPly - 1;
      if (!undoClockToPly(targetPly)) return;
      latestPlyRef.current = targetPly;
    }
    if (gameMode === 'pve') {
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
    if (gameMode === 'pve') {
      if (matchStatusRef.current === 'setup') {
        setupAiLobby();
      } else {
        startAiGame(playerSideChoice, aiDifficulty);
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
    aiDifficulty,
    clearGameOverModalTimer,
    setCurrentPly,
    setSelectedSquare,
  ]);

  /**
   * Resign Match ("Abandonner")
   */
  const handleResign = useCallback(() => {
    if (!isLiveGame(gameMode) || isAiThinking || aiGameResultRef.current || !checkClock()) return;
    let resultScore: '1-0' | '0-1';
    let details: string;
    if (gameMode === 'pve') {
      resultScore = actualHumanColor === 'red' ? '0-1' : '1-0';
      details = 'Abandon du Joueur Humain';
    } else {
      resultScore = currentTurn === 'red' ? '0-1' : '1-0';
      details = `Abandon des ${currentTurn === 'red' ? 'Rouges' : 'Noirs'}`;
    }
    const res: AiGameResult = {
      winner: gameMode === 'pve' ? 'ai' : (currentTurn === 'red' ? 'black' : 'red'),
      reason: 'resignation',
      resultScore,
      details,
      totalPlies: currentPly,
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
    };
    handleGameOver(res);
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
      const res: AiGameResult = {
        winner: 'draw',
        reason: 'draw_agreement',
        resultScore: '1/2-1/2',
        details: 'Accord mutuel de nulle entre les joueurs',
        totalPlies: currentPly,
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      };
      handleGameOver(res);
      return;
    }

    const persona = getBotPersona(aiDifficulty, customAiSettings);
    const botName = t(`playVsAi.bots.${aiDifficulty}.name`, persona.name);
    const thresholdCp = persona.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;

    // Judged on the last position of the game, whichever move is being looked at.
    const evalObj = getEvaluationUpTo ? getEvaluationUpTo(latestPlyRef.current) : (currentEvaluation ?? null);
    const scoreRed = evalObj?.score?.scoreRed ?? 0;

    // Determine evaluation from the bot's perspective (scoreRed is expressed in pawns)
    const aiColor: PieceColor = actualHumanColor === 'red' ? 'black' : 'red';
    const aiScorePawns = aiColor === 'red' ? scoreRed : -scoreRed;
    const aiScoreCp = Math.round(aiScorePawns * 100);

    // The bot accepts if it is losing (aiScoreCp <= 0) or if its advantage is below or equal to its threshold.
    // It only refuses if its advantage strictly exceeds the configured threshold.
    const botRefuses = aiScoreCp > thresholdCp;

    if (!botRefuses) {
      const res: AiGameResult = {
        winner: 'draw',
        reason: 'draw_agreement',
        resultScore: '1/2-1/2',
        details: `Accord mutuel de nulle avec ${botName}`,
        totalPlies: currentPly,
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      };
      handleGameOver(res);
    } else {
      const advantageText = formatDecimal(aiScorePawns, { minDecimals: 2, maxDecimals: 2 });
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
    const res: AiGameResult = {
      winner: 'draw',
      reason: 'rule_60_moves',
      resultScore: '1/2-1/2',
      details: 'Partie nulle revendiquée par la règle des 60 coups (自然限着)',
      totalPlies: currentPly,
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
    };
    handleGameOver(res);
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
      return (modeRef.current ?? gameMode) === 'pve';
    },
    get matchStatus(): MatchStatus {
      return matchStatusRef.current ?? matchStatus;
    },
    get isAiGameStarted(): boolean {
      return (modeRef.current ?? gameMode) === 'pve' && (matchStatusRef.current === 'playing' || matchStatusRef.current === 'ended');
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
    aiDifficulty,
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
