import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { XiangqiGame } from './modules/xiangqi-core/game';
import { parsePgn } from './modules/pgn-parser/parser';
import { ParsedPgn, PgnMoveNode } from './modules/pgn-parser/types';
import { engineService } from './modules/engine/engine-service';
import { EngineEvaluation, EngineStatus } from './modules/engine/types';
import { runFallbackSearch, evaluateXiangqiStatic } from './modules/engine/fallback-evaluator';
import { parseBestmoveLine } from './modules/engine/parser';
import { XiangqiBoard } from './modules/board-ui/XiangqiBoard';
import { EvaluationBar } from './modules/board-ui/EvaluationBar';
import { EvaluationGraph } from './modules/board-ui/EvaluationGraph';
import { MoveHistoryTable } from './modules/board-ui/MoveHistoryTable';
import { PlaybackControls, BoardToolbar } from './modules/board-ui/GameControls';
import { GameHeader } from './modules/board-ui/GameHeader';
import { GameContextBar } from './modules/board-ui/GameContextBar';
import { PgnImportModal } from './modules/board-ui/PgnImportModal';
import { EngineSettingsModal } from './modules/board-ui/EngineSettingsModal';
import { EngineSettings } from './modules/engine/settings';
import { SAMPLE_GAMES } from './modules/board-ui/sample-games';
import { Position, PieceColor, Move } from './modules/xiangqi-core/types';
import { INITIAL_XIANGQI_FEN } from './modules/xiangqi-core/constants';
import { Swords, Sparkles, Menu } from 'lucide-react';
import { Sidebar } from './modules/board-ui/Sidebar';
import { LanguageProvider, useI18n } from './modules/i18n';
import { ThemeProvider } from './modules/theme';
import { ThemeSelector } from './modules/board-ui/ThemeSelector';
import { DarkModeToggle } from './modules/board-ui/DarkModeToggle';
import {
  BoardPieceThemeProvider,
  useBoardPieceTheme,
} from './modules/board-ui/board-theme-context';
import { ErrorBoundary } from './modules/board-ui/ErrorBoundary';
import {
  PlayVsAiPanel,
  GameOverModal,
  CustomDifficultyModal,
  AiDifficultyLevel,
  PlayerSideChoice,
  AiCustomSettings,
  DEFAULT_AI_CUSTOM_SETTINGS,
  getDifficultyConfig,
  AiGameResult,
  exportXiangqiPgn,
  downloadPgnFile,
  GAME_OVER_MODAL_DELAY_MS,
} from './modules/play-vs-ai';
import {
  GameMode,
  isLiveGame,
  isHumanTurnInMode,
  GAME_MODES,
} from './modules/game-mode';
import {
  GameReviewData,
  generateGameReview,
  GameReviewModal,
  GameReviewBanner,
  MoveClassification,
} from './modules/game-review';

const XiangqiForgeAppContent: React.FC = () => {
  const { t } = useI18n();
  const {
    currentBoardTheme,
    currentPieceTheme,
    styleMode,
    showCoordinates,
    openPopover,
  } = useBoardPieceTheme();

  // PGN & Game State
  const [parsedPgn, setParsedPgn] = useState<ParsedPgn>(() =>
    parsePgn(SAMPLE_GAMES[0]!.pgn)
  );
  const [currentPly, setCurrentPly] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1200);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [modalInitialTab, setModalInitialTab] = useState<'database' | 'import'>('database');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);

  // Game Mode State: 'analysis' | 'pve' | 'pvp' | 'ai_vs_ai'
  const [gameMode, setGameMode] = useState<GameMode>('analysis');

  // Derived convenience flag for clean readability
  const isPlayVsAiMode = gameMode === 'pve';

  const [playerSideChoice, setPlayerSideChoice] = useState<PlayerSideChoice>('red');
  const [actualHumanColor, setActualHumanColor] = useState<PieceColor>('red');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficultyLevel>('medium');
  const [customAiSettings, setCustomAiSettings] = useState<AiCustomSettings>(
    () => ({ ...DEFAULT_AI_CUSTOM_SETTINGS })
  );
  const [isCustomDifficultyModalOpen, setIsCustomDifficultyModalOpen] = useState<boolean>(false);
  const [isGameOverModalOpen, setIsGameOverModalOpen] = useState<boolean>(false);
  const [aiGameResult, setAiGameResult] = useState<AiGameResult | null>(null);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [drawOfferNotification, setDrawOfferNotification] = useState<string | null>(null);

  // Sidebar Layout State (collapsible and mobile-responsive)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('xiangqi_sidebar_collapsed');
      return saved !== null ? saved === 'true' : false;
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const toggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('xiangqi_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  }, []);

  // Game Review & Analysis State
  const [gameReviewData, setGameReviewData] = useState<GameReviewData | null>(null);
  const [isGameReviewModalOpen, setIsGameReviewModalOpen] = useState<boolean>(false);
  const [isGameReviewBannerVisible, setIsGameReviewBannerVisible] = useState<boolean>(false);

  // Engine state
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('uninitialized');
  const [currentEvaluation, setCurrentEvaluation] = useState<EngineEvaluation | null>(null);
  const [evalCache, setEvalCache] = useState<Record<number, EngineEvaluation>>({});
  const [engineSettings, setEngineSettings] = useState<EngineSettings>(() =>
    engineService.getSettings()
  );

  // Initialize engine on app launch
  useEffect(() => {
    engineService.init();

    const unsubStatus = engineService.onStatusChange((status) => {
      setEngineStatus(status);
    });

    const unsubEval = engineService.onEvaluation((evaluation) => {
      setCurrentEvaluation(evaluation);
      setEvalCache((prev) => ({
        ...prev,
        [currentPly]: evaluation,
      }));
    });

    const unsubSettings = engineService.onSettingsChange((settings) => {
      setEngineSettings(settings);
    });

    return () => {
      unsubStatus();
      unsubEval();
      unsubSettings();
    };
  }, [currentPly]);

  // Compute the current XiangqiGame instance at currentPly
  const currentGame = useMemo(() => {
    const game = new XiangqiGame(parsedPgn.initialFen);
    for (let i = 0; i < currentPly && i < parsedPgn.mainLine.length; i++) {
      const node = parsedPgn.mainLine[i];
      if (node) {
        game.makeMove(node.move.from, node.move.to);
      }
    }
    return game;
  }, [parsedPgn, currentPly]);

  const totalPlies = parsedPgn.mainLine.length;
  const currentTurn = currentGame.getTurn();
  const isInCheck = currentGame.isCheck();

  // Legal move destination squares for current selected piece
  const legalDestinations = useMemo(() => {
    if (!selectedSquare) return [];
    return currentGame
      .getLegalMoves()
      .filter((m) => m.from.row === selectedSquare.row && m.from.col === selectedSquare.col)
      .map((m) => m.to);
  }, [currentGame, selectedSquare]);

  // Track previous ply to distinguish single move steps from multi-ply jumps
  const prevPlyRef = useRef<number>(currentPly);
  const isJump = Math.abs(currentPly - prevPlyRef.current) > 1;

  useEffect(() => {
    prevPlyRef.current = currentPly;
  }, [currentPly]);

  // Last move played
  const lastMove = useMemo(() => {
    if (currentPly === 0 || parsedPgn.mainLine.length === 0) return null;
    const node = parsedPgn.mainLine[currentPly - 1];
    return node
      ? {
          from: node.move.from,
          to: node.move.to,
          piece: node.move.piece,
          captured: node.move.captured,
        }
      : null;
  }, [currentPly, parsedPgn.mainLine]);

  // Trigger engine evaluation whenever position changes
  useEffect(() => {
    // In live games with AI, do not trigger background evaluation while AI is thinking
    // or when it is AI's turn
    if (gameMode === 'pve' && (isAiThinking || currentTurn !== actualHumanColor)) {
      return;
    }
    if (gameMode === 'ai_vs_ai' && isAiThinking) {
      return;
    }
    const fen = currentGame.getFen();
    engineService.evaluate(fen);
  }, [currentGame, gameMode, isAiThinking, currentTurn, actualHumanColor]);

  // Auto playback loop
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setCurrentPly((prev) => {
        if (prev >= totalPlies) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, playbackSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, totalPlies, playbackSpeed]);

  // Current AI difficulty configuration
  const currentDiffConfig = useMemo(() => {
    return getDifficultyConfig(aiDifficulty, customAiSettings);
  }, [aiDifficulty, customAiSettings]);

  // Navigation handlers
  const handleSelectPly = useCallback((ply: number) => {
    setIsPlaying(false);
    setSelectedSquare(null);
    setCurrentPly(Math.max(0, Math.min(totalPlies, ply)));
  }, [totalPlies]);

  const handleAnnotateMove = useCallback((ply: number, glyph: string | null) => {
    setParsedPgn((prev) => {
      const newMainLine = prev.mainLine.map((node) => {
        if (node.ply !== ply) return node;
        const currentNags = [...(node.nags || [])];
        let updatedNags: string[];
        if (glyph === null) {
          updatedNags = currentNags.filter((n) => !['!', '?!', '?', '??', '!!', '!?'].includes(n));
        } else {
          const otherNags = currentNags.filter((n) => !['!', '?!', '?', '??', '!!', '!?'].includes(n));
          if (currentNags.includes(glyph)) {
            updatedNags = otherNags;
          } else {
            updatedNags = [...otherNags, glyph];
          }
        }
        return {
          ...node,
          nags: updatedNags,
        };
      });
      return {
        ...prev,
        mainLine: newMainLine,
      };
    });
  }, []);

  const handleFirst = useCallback(() => handleSelectPly(0), [handleSelectPly]);
  const handlePrev = useCallback(() => handleSelectPly(currentPly - 1), [handleSelectPly, currentPly]);
  const handleNext = useCallback(() => handleSelectPly(currentPly + 1), [handleSelectPly, currentPly]);
  const handleLast = useCallback(() => handleSelectPly(totalPlies), [handleSelectPly, totalPlies]);
  const handleTogglePlay = useCallback(() => setIsPlaying((p) => !p), []);
  const handleFlip = useCallback(() => setIsFlipped((f) => !f), []);

  // Timer de délai avant affichage de la popin de fin de partie (victoire/défaite)
  const gameOverModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearGameOverModalTimer = useCallback(() => {
    if (gameOverModalTimerRef.current) {
      clearTimeout(gameOverModalTimerRef.current);
      gameOverModalTimerRef.current = null;
    }
  }, []);

  // Nettoyage du timer à la destruction du composant
  useEffect(() => {
    return () => {
      clearGameOverModalTimer();
    };
  }, [clearGameOverModalTimer]);

  /**
   * Finalise la fin de match (résultat, métadonnées PGN) et planifie l'affichage
   * de la popin de victoire/défaite après un délai configurable (par défaut 3 secondes = GAME_OVER_MODAL_DELAY_MS).
   */
  const handleGameOver = useCallback(
    (result: AiGameResult, delayMs: number = GAME_OVER_MODAL_DELAY_MS) => {
      clearGameOverModalTimer();
      setAiGameResult(result);
      setParsedPgn((prev) => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          result: result.resultScore,
        },
      }));

      if (delayMs <= 0) {
        setIsGameOverModalOpen(true);
      } else {
        gameOverModalTimerRef.current = setTimeout(() => {
          setIsGameOverModalOpen(true);
        }, delayMs);
      }
    },
    [clearGameOverModalTimer]
  );

  /**
   * Triggers Fairy-Stockfish to search and play a move
   */
  const triggerAiMove = useCallback(
    async (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => {
      setIsAiThinking(true);
      try {
        const diffConfig = getDifficultyConfig(aiDifficulty, customAiSettings);
        const res = await engineService.requestAiMove(gameInstance.getFen(), {
          skillLevel: diffConfig.skillLevel,
          depth: diffConfig.depth,
          movetimeMs: diffConfig.movetimeMs,
        });

        let uciToPlay = res.uci;
        let moveRes = uciToPlay && uciToPlay !== '(none)'
          ? gameInstance.clone().makeUciMove(uciToPlay)
          : null;

        // Fallback 1: if engine move is invalid or (none), run fallback search
        if (!moveRes) {
          console.warn(`[AI Move] Engine move invalid or empty (${uciToPlay}), running fallback search`);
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

        const plyAfter = mainLine.length + 1;
        const newNode: PgnMoveNode = {
          id: `ai_${Date.now()}_${plyAfter}`,
          ply: plyAfter,
          moveNumber: Math.floor((plyAfter - 1) / 2) + 1,
          turn: gameInstance.getTurn(),
          rawMove: uciToPlay,
          move: moveRes,
          nags: [],
          parentId: mainLine.length > 0 ? (mainLine[mainLine.length - 1]?.id ?? null) : null,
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
        if (nextGame.isCheckmate()) {
          const resultScore: '1-0' | '0-1' = actualHumanColor === 'red' ? '0-1' : '1-0';
          const gameOverRes: AiGameResult = {
            winner: 'ai',
            reason: 'checkmate',
            resultScore,
            details: 'Échec et mat infligé par Fairy-Stockfish',
            totalPlies: plyAfter,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
        } else if (nextGame.isStalemate()) {
          const gameOverRes: AiGameResult = {
            winner: 'draw',
            reason: 'stalemate',
            resultScore: '1/2-1/2',
            details: 'Pat (stalemate)',
            totalPlies: plyAfter,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
        }
      } catch (err) {
        console.error('Error during AI move request:', err);
      } finally {
        setIsAiThinking(false);
      }
    },
    [aiDifficulty, customAiSettings, actualHumanColor, handleGameOver]
  );

  /**
   * Start a new match vs Fairy-Stockfish (PvE)
   */
  const handleStartAiGame = useCallback(
    (side: PlayerSideChoice, diff: AiDifficultyLevel) => {
      engineService.cancelAiMove();
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setIsAiThinking(false);
      setSelectedSquare(null);
      setAiGameResult(null);
      setDrawOfferNotification(null);
      setGameReviewData(null);
      setIsGameReviewModalOpen(false);
      setIsGameReviewBannerVisible(false);
      setIsPlaying(false);
      setGameMode('pve');

      let chosenColor: PieceColor = 'red';
      if (side === 'random') {
        chosenColor = Math.random() < 0.5 ? 'red' : 'black';
      } else {
        chosenColor = side;
      }
      setActualHumanColor(chosenColor);

      // Perspective flip: if human is Black, flip board so player is at the bottom
      setIsFlipped(chosenColor === 'black');

      const freshGame = new XiangqiGame(INITIAL_XIANGQI_FEN);
      const diffCfg = getDifficultyConfig(diff, customAiSettings);

      const redPlayerName = chosenColor === 'red' ? 'Joueur Humain' : 'Fairy-Stockfish 14 (Robot)';
      const blackPlayerName = chosenColor === 'black' ? 'Joueur Humain' : 'Fairy-Stockfish 14 (Robot)';
      const redElo = chosenColor === 'red' ? undefined : String(diffCfg.elo);
      const blackElo = chosenColor === 'black' ? undefined : String(diffCfg.elo);

      const newParsedPgn: ParsedPgn = {
        headers: {
          Event: 'Partie vs Fairy-Stockfish',
          Site: 'Xiangqi Forge',
          Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          Round: '1',
          Red: redPlayerName,
          Black: blackPlayerName,
          Result: '*',
        },
        metadata: {
          event: 'Partie vs Fairy-Stockfish',
          site: 'Xiangqi Forge',
          date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          round: '1',
          red: redPlayerName,
          black: blackPlayerName,
          result: '*',
          variant: 'xiangqi',
          redElo,
          blackElo,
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
      setEvalCache({});

      // If human chose Black, Fairy-Stockfish (Red) moves first!
      if (chosenColor === 'black') {
        triggerAiMove(freshGame, []);
      }
    },
    [customAiSettings, triggerAiMove, clearGameOverModalTimer]
  );

  /**
   * Start a new Local 2-Player (PvP) match
   */
  const handleStartPvpGame = useCallback(() => {
    engineService.cancelAiMove();
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    setIsAiThinking(false);
    setSelectedSquare(null);
    setAiGameResult(null);
    setDrawOfferNotification(null);
    setGameReviewData(null);
    setIsGameReviewModalOpen(false);
    setIsGameReviewBannerVisible(false);
    setIsPlaying(false);
    setIsFlipped(false);
    setGameMode('pvp');

    const newParsedPgn: ParsedPgn = {
      headers: {
        Event: 'Partie Locale (PvP)',
        Site: 'Xiangqi Forge',
        Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        Round: '1',
        Red: 'Joueur 1 (Rouge)',
        Black: 'Joueur 2 (Noir)',
        Result: '*',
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
    setEvalCache({});
  }, [clearGameOverModalTimer]);

  /**
   * Start an autonomous AI vs AI simulation match
   */
  const handleStartAiVsAiGame = useCallback(() => {
    engineService.cancelAiMove();
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    setIsAiThinking(false);
    setSelectedSquare(null);
    setAiGameResult(null);
    setDrawOfferNotification(null);
    setGameReviewData(null);
    setIsGameReviewModalOpen(false);
    setIsGameReviewBannerVisible(false);
    setIsPlaying(false);
    setIsFlipped(false);
    setGameMode('ai_vs_ai');

    const diffCfg = getDifficultyConfig(aiDifficulty, customAiSettings);
    const newParsedPgn: ParsedPgn = {
      headers: {
        Event: 'Simulation IA vs IA',
        Site: 'Xiangqi Forge',
        Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        Round: '1',
        Red: 'Fairy-Stockfish 14 (Rouge)',
        Black: 'Fairy-Stockfish 14 (Noir)',
        Result: '*',
      },
      metadata: {
        event: 'Simulation IA vs IA',
        site: 'Xiangqi Forge',
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        round: '1',
        red: 'Fairy-Stockfish 14 (Rouge)',
        black: 'Fairy-Stockfish 14 (Noir)',
        result: '*',
        variant: 'xiangqi',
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
    setEvalCache({});

    // Start autonomous play from Red AI
    triggerAiMove(freshGame, []);
  }, [aiDifficulty, customAiSettings, triggerAiMove, clearGameOverModalTimer]);

  /**
   * Handle game mode selection (future-proof mode switcher)
   */
  const handleSelectMode = useCallback(
    (newMode: GameMode) => {
      if (newMode === gameMode) return;
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      if (newMode === 'pve') {
        handleStartAiGame(playerSideChoice, aiDifficulty);
      } else if (newMode === 'pvp') {
        handleStartPvpGame();
      } else if (newMode === 'ai_vs_ai') {
        handleStartAiVsAiGame();
      } else {
        // Mode analyse: cleanly stop background tasks and reset match state
        engineService.cancelAiMove();
        clearGameOverModalTimer();
        setIsAiThinking(false);
        setGameMode('analysis');
        setAiGameResult(null);
        setIsGameOverModalOpen(false);
        setDrawOfferNotification(null);
      }
    },
    [gameMode, playerSideChoice, aiDifficulty, handleStartAiGame, handleStartPvpGame, handleStartAiVsAiGame, clearGameOverModalTimer]
  );

  // Core move execution logic shared by click-to-move and drag-and-drop
  const executeMove = useCallback(
    (from: Position, to: Position, moveRes: Move) => {
      const uciMove = moveRes.uci;
      const nextGame = currentGame.clone();
      nextGame.makeMove(from, to);

      const plyAfter = currentPly + 1;
      const newNode: PgnMoveNode = {
        id: `custom_${Date.now()}_${plyAfter}`,
        ply: plyAfter,
        moveNumber: Math.floor(currentPly / 2) + 1,
        turn: currentTurn,
        rawMove: uciMove,
        move: moveRes,
        nags: [],
        parentId: currentPly > 0 ? (parsedPgn.mainLine[currentPly - 1]?.id ?? null) : null,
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
            winner: gameMode === 'pve' ? 'human' : 'draw',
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
          const gameOverRes: AiGameResult = {
            winner: 'draw',
            reason: 'stalemate',
            resultScore: '1/2-1/2',
            details: 'Pat (stalemate)',
            totalPlies: plyAfter,
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          };
          handleGameOver(gameOverRes);
        }
        return;
      }

      // If in Play vs AI mode, trigger the computer's response!
      if (gameMode === 'pve') {
        triggerAiMove(nextGame, newMainLine);
      }
    },
    [currentGame, currentPly, currentTurn, parsedPgn, gameMode, actualHumanColor, handleGameOver, triggerAiMove]
  );

  // Board click handling: interactive moves or square inspection
  const handleSquareClick = useCallback(
    (pos: Position) => {
      // In Live modes (PvE, PvP, AI vs AI), control move permissions
      if (isLiveGame(gameMode)) {
        if (isAiThinking || aiGameResult !== null) {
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
    [gameMode, isAiThinking, aiGameResult, currentTurn, actualHumanColor, currentGame, selectedSquare, executeMove]
  );

  // Board drag-and-drop piece drop handling with magnetic snapping support
  const handlePieceDrop = useCallback(
    (from: Position, to: Position) => {
      // If dropped on same square, it's a click on that square
      if (from.col === to.col && from.row === to.row) {
        handleSquareClick(from);
        return;
      }

      if (isLiveGame(gameMode)) {
        if (isAiThinking || aiGameResult !== null) {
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
    [gameMode, isAiThinking, aiGameResult, currentTurn, actualHumanColor, currentGame, executeMove, handleSquareClick]
  );

  /**
   * Undo Move ("Reprendre un coup")
   */
  const handleUndo = useCallback(() => {
    if (gameMode === 'pve') {
      if (isAiThinking) {
        engineService.cancelAiMove();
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
      handleSelectPly(currentPly - 1);
    }
  }, [gameMode, isAiThinking, currentPly, parsedPgn.mainLine, handleSelectPly, clearGameOverModalTimer]);

  /**
   * Restart Match ("Recommencer")
   */
  const handleRestart = useCallback(() => {
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    if (gameMode === 'pve') {
      handleStartAiGame(playerSideChoice, aiDifficulty);
    } else if (gameMode === 'pvp') {
      handleStartPvpGame();
    } else if (gameMode === 'ai_vs_ai') {
      handleStartAiVsAiGame();
    } else {
      handleSelectPly(0);
    }
  }, [gameMode, handleStartAiGame, handleStartPvpGame, handleStartAiVsAiGame, playerSideChoice, aiDifficulty, handleSelectPly, clearGameOverModalTimer]);

  /**
   * Resign Match ("Abandonner")
   */
  const handleResign = useCallback(() => {
    if (!isLiveGame(gameMode) || isAiThinking) return;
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
      winner: gameMode === 'pve' ? 'ai' : 'draw',
      reason: 'resignation',
      resultScore,
      details,
      totalPlies: currentPly,
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
    };
    handleGameOver(res);
  }, [gameMode, isAiThinking, actualHumanColor, currentTurn, currentPly, handleGameOver]);

  /**
   * Offer Draw ("Proposer Nulle")
   */
  const handleOfferDraw = useCallback(() => {
    if (!isLiveGame(gameMode) || isAiThinking) return;

    if (currentPly < 10) {
      setDrawOfferNotification(
        "Il est trop tôt pour convenir d'une nulle (minimum 10 demi-coups)."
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

    const scoreRed = currentEvaluation?.score?.scoreRed ?? 0;
    // If position is balanced within +/- 120 cp, accept draw
    const isBalanced = Math.abs(scoreRed) <= 120;

    if (isBalanced) {
      const res: AiGameResult = {
        winner: 'draw',
        reason: 'draw_agreement',
        resultScore: '1/2-1/2',
        details: 'Accord mutuel de nulle',
        totalPlies: currentPly,
        date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      };
      handleGameOver(res);
    } else {
      const advantageText = (scoreRed / 100).toFixed(2);
      setDrawOfferNotification(
        `Fairy-Stockfish refuse la nulle : le moteur estime avoir l'avantage (${advantageText}) et préfère continuer la partie.`
      );
      setTimeout(() => setDrawOfferNotification(null), 4500);
    }
  }, [gameMode, isAiThinking, currentPly, currentEvaluation]);

  /**
   * Download PGN File directly
   */
  const handleDownloadPgn = useCallback(() => {
    const pgnMoves = parsedPgn.mainLine.slice(0, currentPly).map((n) => n.move);
    const resultStr = aiGameResult
      ? aiGameResult.resultScore
      : (parsedPgn.metadata.result as '1-0' | '0-1' | '1/2-1/2' | '*');
    const termination = aiGameResult ? aiGameResult.details : undefined;

    const eventName =
      gameMode === 'pve'
        ? 'Partie vs Fairy-Stockfish'
        : gameMode === 'pvp'
        ? 'Partie Locale (PvP)'
        : gameMode === 'ai_vs_ai'
        ? 'Simulation IA vs IA'
        : parsedPgn.metadata.event;

    const pgnString = exportXiangqiPgn({
      event: eventName,
      site: 'Xiangqi Forge',
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      round: '1',
      redPlayer: parsedPgn.metadata.red,
      blackPlayer: parsedPgn.metadata.black,
      redElo: parsedPgn.metadata.redElo,
      blackElo: parsedPgn.metadata.blackElo,
      result: resultStr,
      termination,
      initialFen: parsedPgn.initialFen,
      moves: pgnMoves,
      annotatedNodes: parsedPgn.mainLine.slice(0, currentPly),
      notationType: 'wxf',
    });

    const filename = `partie_xiangqi_${gameMode}_${new Date().toISOString().slice(0, 10)}.pgn`;
    downloadPgnFile(filename, pgnString);
  }, [parsedPgn, currentPly, gameMode, aiGameResult]);

  // Full PGN text formatted for the GameOverModal
  const currentPgnText = useMemo(() => {
    const pgnMoves = parsedPgn.mainLine.slice(0, currentPly).map((n) => n.move);
    const resultStr = aiGameResult
      ? aiGameResult.resultScore
      : (parsedPgn.metadata.result as '1-0' | '0-1' | '1/2-1/2' | '*');
    const termination = aiGameResult ? aiGameResult.details : undefined;

    const eventName =
      gameMode === 'pve'
        ? 'Partie vs Fairy-Stockfish'
        : gameMode === 'pvp'
        ? 'Partie Locale (PvP)'
        : gameMode === 'ai_vs_ai'
        ? 'Simulation IA vs IA'
        : parsedPgn.metadata.event;

    return exportXiangqiPgn({
      event: eventName,
      site: 'Xiangqi Forge',
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      round: '1',
      redPlayer: parsedPgn.metadata.red,
      blackPlayer: parsedPgn.metadata.black,
      redElo: parsedPgn.metadata.redElo,
      blackElo: parsedPgn.metadata.blackElo,
      result: resultStr,
      termination,
      initialFen: parsedPgn.initialFen,
      moves: pgnMoves,
      annotatedNodes: parsedPgn.mainLine.slice(0, currentPly),
      notationType: 'wxf',
    });
  }, [parsedPgn, currentPly, gameMode, aiGameResult]);

  /**
   * Launch Game Review & transition seamlessly to Analysis mode
   */
  const handleStartGameReview = useCallback(() => {
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);

    if (parsedPgn.mainLine.length === 0) {
      setGameMode('analysis');
      return;
    }

    // 1. Generate full accuracy and move classification analysis
    const review = generateGameReview(
      parsedPgn.mainLine,
      evalCache,
      parsedPgn.initialFen
    );

    // 2. Map classifications to standard Xiangqi/Chess NAG symbols for move table
    const nagMap: Record<MoveClassification, string | null> = {
      brilliant: '!!',
      best: '!',
      excellent: null,
      good: null,
      inaccuracy: '?!',
      mistake: '?',
      blunder: '??',
    };

    const annotatedMainLine = parsedPgn.mainLine.map((node, idx) => {
      const reviewed = review.reviewedMoves[idx];
      if (!reviewed) return node;

      const nags = [...(node.nags || [])];
      const nag = nagMap[reviewed.classification];
      if (nag && !nags.includes(nag)) {
        nags.push(nag);
      }

      return {
        ...node,
        nags,
        comment: reviewed.explanation ?? node.comment,
      };
    });

    setParsedPgn((prev) => ({
      ...prev,
      mainLine: annotatedMainLine,
    }));

    setGameReviewData(review);
    setGameMode('analysis');
    setCurrentPly(0);
    setIsGameReviewModalOpen(true);
    setIsGameReviewBannerVisible(true);
  }, [parsedPgn, evalCache, clearGameOverModalTimer]);

  // PGN loader
  const handleLoadPgn = (pgnString: string) => {
    try {
      const parsed = parsePgn(pgnString);
      if (parsed.errors.length > 0 && parsed.mainLine.length === 0) {
        return { success: false, errors: parsed.errors };
      }
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setParsedPgn(parsed);
      setCurrentPly(0);
      setEvalCache({});
      setSelectedSquare(null);
      setIsPlaying(false);
      setGameMode('analysis');
      setAiGameResult(null);
      setDrawOfferNotification(null);
      setGameReviewData(null);
      setIsGameReviewModalOpen(false);
      setIsGameReviewBannerVisible(false);
      return { success: true, errors: [] };
    } catch (err) {
      return { success: false, errors: [(err as Error).message] };
    }
  };

  // Evaluation history array for the graph
  const evalHistory = useMemo(() => {
    const history: (number | null)[] = [];
    for (let p = 0; p <= totalPlies; p++) {
      const cached = evalCache[p];
      if (cached && cached.score) {
        history.push(cached.score.scoreRed);
      } else {
        history.push(null);
      }
    }
    return history;
  }, [totalPlies, evalCache]);

  // Player details for the board peripheral compartments
  const isPve = gameMode === 'pve';
  const isPvp = gameMode === 'pvp';
  const isAiVsAi = gameMode === 'ai_vs_ai';
  const aiColor = actualHumanColor === 'red' ? 'black' : 'red';
  const aiName = 'Fairy-Stockfish 14 (Robot)';
  const aiElo = currentDiffConfig.elo;

  const isRedAi = (isPve && aiColor === 'red') || isAiVsAi;
  const isBlackAi = (isPve && aiColor === 'black') || isAiVsAi;

  const redDisplayName = isPve
    ? (aiColor === 'red' ? aiName : 'Joueur Humain')
    : isPvp
    ? (parsedPgn.metadata.red && parsedPgn.metadata.red !== '?' ? parsedPgn.metadata.red : 'Joueur 1 (Rouge)')
    : isAiVsAi
    ? `${aiName} (Rouge)`
    : parsedPgn.metadata.red || 'Camp Rouge';

  const blackDisplayName = isPve
    ? (aiColor === 'black' ? aiName : 'Joueur Humain')
    : isPvp
    ? (parsedPgn.metadata.black && parsedPgn.metadata.black !== '?' ? parsedPgn.metadata.black : 'Joueur 2 (Noir)')
    : isAiVsAi
    ? `${aiName} (Noir)`
    : parsedPgn.metadata.black || 'Camp Noir';

  const redPlayer = useMemo(() => ({
    name: redDisplayName,
    elo: isPve && aiColor === 'red' ? aiElo : parsedPgn.metadata.redElo,
    isAi: isRedAi,
    isThinking: isRedAi && isAiThinking,
  }), [redDisplayName, isPve, aiColor, aiElo, parsedPgn.metadata.redElo, isRedAi, isAiThinking]);

  const blackPlayer = useMemo(() => ({
    name: blackDisplayName,
    elo: isPve && aiColor === 'black' ? aiElo : parsedPgn.metadata.blackElo,
    isAi: isBlackAi,
    isThinking: isBlackAi && isAiThinking,
  }), [blackDisplayName, isPve, aiColor, aiElo, parsedPgn.metadata.blackElo, isBlackAi, isAiThinking]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row font-sans selection:bg-red-800 selection:text-white transition-colors duration-150">
      {/* Mobile Top Navbar (visible on screens < lg) */}
      <header className="lg:hidden h-14 bg-white/95 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3.5 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
            title="Ouvrir le menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center font-bold text-white shadow-sm">
              <Swords className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight">Xiangqi Forge</span>
              <span className="text-[9px] font-chinese text-red-600 dark:text-red-400 leading-tight">象棋分析器</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            {GAME_MODES[gameMode].badgeLabel}
          </span>
          <DarkModeToggle />
        </div>
      </header>

      {/* Main Left Sidebar */}
      <Sidebar
        currentMode={gameMode}
        onSelectMode={handleSelectMode}
        onOpenDatabase={() => {
          setModalInitialTab('database');
          setIsImportModalOpen(true);
        }}
        onOpenImport={() => {
          setModalInitialTab('import');
          setIsImportModalOpen(true);
        }}
        onOpenEngineSettings={() => setIsSettingsModalOpen(true)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Context Bar, Board & Evaluation Gauge (Cols 1..7) */}
        <section className="lg:col-span-7 flex flex-col gap-3">
          {/* Game Context Header (Event, Site, Round, Date, Result) moved to top */}
          <GameContextBar metadata={parsedPgn.metadata} />

          {/* Game Review Banner when active in Analysis mode */}
          {gameMode === 'analysis' && isGameReviewBannerVisible && gameReviewData && (
            <GameReviewBanner
              review={gameReviewData}
              currentPly={currentPly}
              totalPlies={totalPlies}
              onSelectPly={handleSelectPly}
              onOpenFullSummary={() => setIsGameReviewModalOpen(true)}
              onDismiss={() => setIsGameReviewBannerVisible(false)}
              redName={parsedPgn.metadata.red || 'Rouge'}
              blackName={parsedPgn.metadata.black || 'Noir'}
            />
          )}

          <div className="flex items-center justify-center gap-2 sm:gap-3 bg-white dark:bg-slate-900/50 p-2 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-xl transition-colors">
            {/* Dynamic Vertical Eval Bar */}
            <div className="h-[420px] sm:h-[520px]">
              <EvaluationBar
                evaluation={currentEvaluation}
                isFlipped={isFlipped}
              />
            </div>

            {/* Responsive Vector Xiangqi Board */}
            <div className="flex-1 max-w-[584px]">
              <XiangqiBoard
                board={currentGame.getBoard()}
                isFlipped={isFlipped}
                redPlayer={redPlayer}
                blackPlayer={blackPlayer}
                styleMode={styleMode}
                boardTheme={currentBoardTheme}
                pieceTheme={currentPieceTheme}
                showCoordinates={showCoordinates}
                lastMove={lastMove}
                pvMove={currentEvaluation?.pvMoves?.[0] ?? null}
                isInCheck={isInCheck}
                activeTurn={currentTurn}
                selectedPos={selectedSquare}
                legalDestinations={legalDestinations}
                animated={!isJump}
                onSquareClick={handleSquareClick}
                onPieceDrop={handlePieceDrop}
              />
            </div>
          </div>
        </section>

        {/* Right Column: Metadata, Move List, Engine Stats & Graph (Cols 8..12) */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          {/* Board Tools Toolbar (Speed, Flip Board, Coordinates, Theme, Live Undo/Restart - Top Right) */}
          <BoardToolbar
            isFlipped={isFlipped}
            onFlip={handleFlip}
            playbackSpeed={playbackSpeed}
            onSpeedChange={setPlaybackSpeed}
            onOpenThemeSelector={openPopover}
            styleMode={styleMode}
            onUndo={handleUndo}
            onRestart={handleRestart}
            canUndo={currentPly > 0 && !isAiThinking}
            gameMode={gameMode}
            isVsAiMode={isPlayVsAiMode}
          />

          {/* Game Metadata & Live Engine Indicator Header (Engine stats & PV) */}
          <GameHeader
            metadata={parsedPgn.metadata}
            evaluation={currentEvaluation}
            engineStatus={engineStatus}
            currentTurn={currentTurn}
            settings={engineSettings}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            showContext={false}
            showPlayers={false}
            gameMode={gameMode}
            isVsAiMode={isPlayVsAiMode}
            aiColor={actualHumanColor === 'red' ? 'black' : 'red'}
            aiName="Fairy-Stockfish 14 (Robot)"
            aiElo={currentDiffConfig.elo}
            isAiThinking={isAiThinking}
            aiDifficultyName={currentDiffConfig.name}
            aiSkillLevel={currentDiffConfig.skillLevel}
            aiMovetimeSeconds={Math.round(currentDiffConfig.movetimeMs / 1000)}
          />

          {/* Dedicated Play vs AI Configuration & Game Controls Panel */}
          {isPlayVsAiMode && (
            <PlayVsAiPanel
              playerSide={playerSideChoice}
              onSideChange={(side) => {
                setPlayerSideChoice(side);
                handleStartAiGame(side, aiDifficulty);
              }}
              difficulty={aiDifficulty}
              onDifficultyChange={(diff) => {
                setAiDifficulty(diff);
              }}
              customSettings={customAiSettings}
              onOpenCustomSettings={() => setIsCustomDifficultyModalOpen(true)}
              onResign={handleResign}
              onOfferDraw={handleOfferDraw}
              onStartNewGame={() => handleStartAiGame(playerSideChoice, aiDifficulty)}
              onDownloadPgn={handleDownloadPgn}
              isAiThinking={isAiThinking}
              gameInProgress={parsedPgn.mainLine.length > 0 && !aiGameResult}
              drawNotification={drawOfferNotification}
              hasEndedGame={aiGameResult !== null}
              onStartGameReview={handleStartGameReview}
            />
          )}

          {/* Chronological Evaluation Graph */}
          <EvaluationGraph
            evaluations={evalHistory}
            currentPly={currentPly}
            totalPlies={totalPlies}
            onSelectPly={handleSelectPly}
          />

          {/* Interactive Move List Table */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between px-1 text-xs text-slate-600 dark:text-slate-400 font-semibold">
              <div className="flex items-center gap-2">
                <span>{t('moveHistory.title', 'Tableau des coups')}</span>
                {totalPlies > 0 && (
                  <button
                    onClick={handleStartGameReview}
                    data-testid="btn-start-game-review-table"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-[11px] font-bold text-blue-600 dark:text-blue-400 shadow-2xs transition-all active:scale-95"
                    title="Lancer l'analyse automatique de tous les coups et calculer les glyphes (!!, !, ?!, ?, ??)"
                  >
                    <Sparkles className="w-3 h-3 text-blue-500" />
                    <span>Revue de partie</span>
                  </button>
                )}
              </div>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {totalPlies} {t('moveHistory.halfMoves', 'demi-coups')}
              </span>
            </div>

            {/* Move Playback Navigation Controls (First, Prev, Play/Pause, Next, Last) */}
            <PlaybackControls
              currentPly={currentPly}
              totalPlies={totalPlies}
              isPlaying={isPlaying}
              onFirst={handleFirst}
              onPrev={handlePrev}
              onTogglePlay={handleTogglePlay}
              onNext={handleNext}
              onLast={handleLast}
            />

            <MoveHistoryTable
              mainLine={parsedPgn.mainLine}
              currentPly={currentPly}
              styleMode={styleMode}
              onSelectPly={handleSelectPly}
              onAnnotateMove={handleAnnotateMove}
            />
          </div>
        </section>
      </main>
    </div>

      {/* Game Over Modal with direct PGN download */}
      {aiGameResult && (
        <GameOverModal
          isOpen={isGameOverModalOpen}
          onClose={() => {
            clearGameOverModalTimer();
            setIsGameOverModalOpen(false);
          }}
          result={aiGameResult}
          pgnText={currentPgnText}
          onRestart={() => {
            clearGameOverModalTimer();
            setIsGameOverModalOpen(false);
            if (gameMode === 'pve') {
              handleStartAiGame(playerSideChoice, aiDifficulty);
            } else if (gameMode === 'pvp') {
              handleStartPvpGame();
            } else if (gameMode === 'ai_vs_ai') {
              handleStartAiVsAiGame();
            }
          }}
          onAnalyze={() => {
            clearGameOverModalTimer();
            setIsGameOverModalOpen(false);
            setGameMode('analysis');
          }}
          onStartGameReview={handleStartGameReview}
        />
      )}

      {/* Game Review Summary Modal */}
      {gameReviewData && (
        <GameReviewModal
          isOpen={isGameReviewModalOpen}
          onClose={() => setIsGameReviewModalOpen(false)}
          review={gameReviewData}
          redName={parsedPgn.metadata.red || 'Rouge'}
          blackName={parsedPgn.metadata.black || 'Noir'}
          onSelectPly={(ply) => {
            handleSelectPly(ply);
            setIsGameReviewModalOpen(false);
          }}
          onEnterFreeAnalysis={() => {
            setIsGameReviewModalOpen(false);
            setIsGameReviewBannerVisible(true);
          }}
          onRestart={() => {
            setIsGameReviewModalOpen(false);
            handleStartAiGame(playerSideChoice, aiDifficulty);
          }}
          onDownloadPgn={handleDownloadPgn}
        />
      )}

      {/* Custom Difficulty Modal */}
      <CustomDifficultyModal
        isOpen={isCustomDifficultyModalOpen}
        onClose={() => setIsCustomDifficultyModalOpen(false)}
        currentSettings={customAiSettings}
        onSave={(newSettings) => {
          setCustomAiSettings(newSettings);
        }}
      />

      {/* PGN Import Modal */}
      <PgnImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onLoadPgn={handleLoadPgn}
        initialTab={modalInitialTab}
      />

      {/* Engine Settings Modal */}
      <EngineSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        currentSettings={engineSettings}
        onSave={(newSettings) => {
          engineService.updateSettings(newSettings);
        }}
        onReset={() => {
          engineService.resetToDefaults();
        }}
      />

      {/* Board & Piece Theme Selector Modal (opened from board controls) */}
      <ThemeSelector showTrigger={false} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <BoardPieceThemeProvider>
            <XiangqiForgeAppContent />
          </BoardPieceThemeProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
