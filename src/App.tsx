import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { XiangqiGame } from './modules/xiangqi-core/game';
import { parsePgn } from './modules/pgn-parser/parser';
import { ParsedPgn, PgnMoveNode } from './modules/pgn-parser/types';
import { engineService } from './modules/engine/engine-service';
import { EngineEvaluation, EngineStatus } from './modules/engine/types';
import { XiangqiBoard } from './modules/board-ui/XiangqiBoard';
import { EvaluationBar } from './modules/board-ui/EvaluationBar';
import { EvaluationGraph } from './modules/board-ui/EvaluationGraph';
import { MoveHistoryTable } from './modules/board-ui/MoveHistoryTable';
import { GameControls } from './modules/board-ui/GameControls';
import { GameHeader } from './modules/board-ui/GameHeader';
import { PgnImportModal } from './modules/board-ui/PgnImportModal';
import { EngineSettingsModal } from './modules/board-ui/EngineSettingsModal';
import { EngineSettings } from './modules/engine/settings';
import { SAMPLE_GAMES } from './modules/board-ui/sample-games';
import { Position } from './modules/xiangqi-core/types';
import { Upload, Swords, Sliders, BookOpen } from 'lucide-react';
import { LanguageProvider, useI18n } from './modules/i18n';
import { LanguageSelector } from './modules/board-ui/LanguageSelector';
import { ThemeProvider } from './modules/theme';
import { ThemeSelector } from './modules/board-ui/ThemeSelector';
import { DarkModeToggle } from './modules/board-ui/DarkModeToggle';
import {
  BoardPieceThemeProvider,
  useBoardPieceTheme,
} from './modules/board-ui/board-theme-context';
import { ErrorBoundary } from './modules/board-ui/ErrorBoundary';

const XiangqiForgeAppContent: React.FC = () => {
  const { t } = useI18n();
  const {
    currentBoardTheme,
    currentPieceTheme,
    styleMode,
    openPopover,
  } = useBoardPieceTheme();

  // PGN & Game State
  const [parsedPgn, setParsedPgn] = useState<ParsedPgn>(() =>
    parsePgn(SAMPLE_GAMES[0]!.pgn)
  );
  const [currentPly, setCurrentPly] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [modalInitialTab, setModalInitialTab] = useState<'database' | 'import'>('database');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);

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

  // Track previous ply to distinguish single move steps from multi-ply jumps
  const prevPlyRef = useRef<number>(currentPly);

  // Disable animation only on large multi-ply jumps (> 1) or game resets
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
    const fen = currentGame.getFen();
    engineService.evaluate(fen);
  }, [currentGame]);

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
    }, 1200);

    return () => clearInterval(interval);
  }, [isPlaying, totalPlies]);

  // Navigation handlers
  const handleSelectPly = useCallback((ply: number) => {
    setIsPlaying(false);
    setSelectedSquare(null);
    setCurrentPly(Math.max(0, Math.min(totalPlies, ply)));
  }, [totalPlies]);

  const handleFirst = useCallback(() => handleSelectPly(0), [handleSelectPly]);
  const handlePrev = useCallback(() => handleSelectPly(currentPly - 1), [handleSelectPly, currentPly]);
  const handleNext = useCallback(() => handleSelectPly(currentPly + 1), [handleSelectPly, currentPly]);
  const handleLast = useCallback(() => handleSelectPly(totalPlies), [handleSelectPly, totalPlies]);
  const handleTogglePlay = useCallback(() => setIsPlaying((p) => !p), []);
  const handleFlip = useCallback(() => setIsFlipped((f) => !f), []);

  // Board click handling: interactive moves or square inspection
  const handleSquareClick = (pos: Position) => {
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
      // Create a temporary PGN text or append move to mainLine
      const fromPiece = currentGame.getBoard()[selectedSquare.row]?.[selectedSquare.col];
      if (fromPiece) {
        const uciMove = moveRes.uci;
        const newGame = currentGame.clone();
        newGame.makeMove(selectedSquare, pos);

        // Build new node
        const newNode: PgnMoveNode = {
          id: `custom_${Date.now()}`,
          ply: currentPly + 1,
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
        setCurrentPly(currentPly + 1);
        setSelectedSquare(null);
        return;
      }
    }

    // If clicked on another piece of own color, switch selection
    if (piece && piece.color === currentTurn) {
      setSelectedSquare(pos);
    } else {
      setSelectedSquare(null);
    }
  };

  // PGN loader
  const handleLoadPgn = (pgnString: string) => {
    try {
      const parsed = parsePgn(pgnString);
      if (parsed.errors.length > 0 && parsed.mainLine.length === 0) {
        return { success: false, errors: parsed.errors };
      }
      setParsedPgn(parsed);
      setCurrentPly(0);
      setEvalCache({});
      setSelectedSquare(null);
      setIsPlaying(false);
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans selection:bg-red-800 selection:text-white transition-colors duration-150">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-30 transition-colors">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center font-bold text-white shadow-md shadow-red-900/40">
              <Swords className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight flex items-center gap-2 text-slate-900 dark:text-white">
                <span>{t('header.title', 'Xiangqi Forge')}</span>
                <span className="text-xs font-chinese font-semibold text-red-600 dark:text-red-500 px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800/60">
                  {t('header.chineseSubtitle', '象棋分析器')}
                </span>
              </h1>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                {t('header.description', 'Analyseur de parties de Xiangqi & Moteur Fairy-Stockfish WASM')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-300 dark:border-slate-700 transition-colors shadow-sm"
              title="Paramètres de calcul et de performance du moteur Stockfish"
            >
              <Sliders className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
              <span>{t('header.engineSettings', 'Paramètres moteur')}</span>
            </button>

            <button
              onClick={() => {
                setModalInitialTab('database');
                setIsImportModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-amber-950 transition-colors"
              title="Explorer la bibliothèque de parties historiques et mémorables"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t('header.gamesDatabase', 'Bibliothèque')}</span>
            </button>

            <button
              onClick={() => {
                setModalInitialTab('import');
                setIsImportModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-red-950 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t('header.loadPgn', 'Charger PGN')}</span>
            </button>

            {/* Language Selector */}
            <LanguageSelector />

            {/* Board & Piece Theme Selector (Chinese, Western, Personalized) */}
            <ThemeSelector />

            {/* UI Dark/Light Theme Toggle */}
            <DarkModeToggle />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Board & Evaluation Gauge (Cols 1..7) */}
        <section className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-center gap-2 sm:gap-3 bg-white dark:bg-slate-900/50 p-2 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-xl transition-colors">
            {/* Dynamic Vertical Eval Bar */}
            <div className="h-[420px] sm:h-[520px]">
              <EvaluationBar
                evaluation={currentEvaluation}
                isFlipped={isFlipped}
              />
            </div>

            {/* Responsive Vector Xiangqi Board */}
            <div className="flex-1 max-w-[540px]">
              <XiangqiBoard
                board={currentGame.getBoard()}
                isFlipped={isFlipped}
                styleMode={styleMode}
                boardTheme={currentBoardTheme}
                pieceTheme={currentPieceTheme}
                lastMove={lastMove}
                pvMove={currentEvaluation?.pvMoves?.[0] ?? null}
                isInCheck={isInCheck}
                activeTurn={currentTurn}
                selectedPos={selectedSquare}
                animated={!isJump}
                onSquareClick={handleSquareClick}
              />
            </div>
          </div>

          {/* Navigation Controls Bar */}
          <GameControls
            currentPly={currentPly}
            totalPlies={totalPlies}
            isPlaying={isPlaying}
            isFlipped={isFlipped}
            styleMode={styleMode}
            onFirst={handleFirst}
            onPrev={handlePrev}
            onTogglePlay={handleTogglePlay}
            onNext={handleNext}
            onLast={handleLast}
            onFlip={handleFlip}
            onOpenThemeSelector={openPopover}
          />
        </section>

        {/* Right Column: Metadata, Move List, Engine Stats & Graph (Cols 8..12) */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          {/* Game Metadata & Live Engine Indicator Header */}
          <GameHeader
            metadata={parsedPgn.metadata}
            evaluation={currentEvaluation}
            engineStatus={engineStatus}
            currentTurn={currentTurn}
            settings={engineSettings}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
          />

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
              <span>{t('moveHistory.title', 'Tableau des coups')}</span>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {totalPlies} {t('moveHistory.halfMoves', 'demi-coups')}
              </span>
            </div>
            <MoveHistoryTable
              mainLine={parsedPgn.mainLine}
              currentPly={currentPly}
              styleMode={styleMode}
              onSelectPly={handleSelectPly}
            />
          </div>
        </section>
      </main>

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
