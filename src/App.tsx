/**
 * Composes the application shell and coordinates the active Xiangqi session.
 *
 * @remarks
 * This top-level component connects module hooks and UI surfaces; game rules,
 * engine protocols, and domain parsing remain within their respective modules.
 *
 * @packageDocumentation
 */
import React, { useState, useCallback, useMemo } from 'react';
import { useXiangqiGameSession } from './modules/xiangqi-core/useXiangqiGameSession';
import { useGameModeController } from './modules/game-mode/useGameModeController';
import { useEngineAnalysis } from './modules/engine/useEngineAnalysis';
import { useGameReviewSession } from './modules/game-review/useGameReviewSession';
import { XiangqiBoard } from './modules/board-ui/XiangqiBoard';
import { EvaluationBar } from './modules/board-ui/EvaluationBar';
import { EvaluationGraph } from './modules/board-ui/EvaluationGraph';
import { MoveHistoryTable } from './modules/board-ui/MoveHistoryTable';
import { PlaybackControls, BoardToolbar } from './modules/board-ui/GameControls';
import { GameHeader } from './modules/board-ui/GameHeader';
import { GameContextBar } from './modules/board-ui/GameContextBar';
import { PgnImportModal } from './modules/board-ui/PgnImportModal';
import { EngineSettingsModal } from './modules/board-ui/EngineSettingsModal';
import { LicenseModal } from './modules/board-ui/LicenseModal';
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
} from './modules/play-vs-ai';
import { usePgnExport } from './modules/pgn-export';
import {
  GAME_MODES,
  InterruptGameModal,
  PlayVsPlayerPanel,
  isHumanVsComputerMode,
  aidsShownInMode,
  withAidSwitched,
  LAB_AIDS_AT_START,
  LabAnalysisPanel,
  type AnalysisAidSwitches,
} from './modules/game-mode';
import { GameReviewModal, GameReviewBanner } from './modules/game-review';
import { Sparkles, Menu } from 'lucide-react';

const XiangqiForgeAppContent: React.FC = () => {
  const { t } = useI18n();
  const {
    currentBoardTheme,
    currentPieceTheme,
    styleMode,
    showCoordinates,
    openPopover,
  } = useBoardPieceTheme();

  // Board orientation and modal display states
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [modalInitialTab, setModalInitialTab] = useState<'database' | 'import'>('database');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState<boolean>(false);
  // The laboratory's switches, one per analysis aid; kept for the session, whatever the mode on screen
  const [labAids, setLabAids] = useState<AnalysisAidSwitches>(LAB_AIDS_AT_START);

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

  const handleFlip = useCallback(() => setIsFlipped((f) => !f), []);

  // 1. Core Xiangqi Game Session (PGN data, ply position, piece selection, navigation & playback)
  const gameSession = useXiangqiGameSession();

  // 2. Game Mode & Match Controller (analysis, PvE vs AI, PvP local, AI vs AI simulation)
  const gameModeController = useGameModeController({
    currentGame: gameSession.currentGame,
    currentPly: gameSession.currentPly,
    totalPlies: gameSession.totalPlies,
    currentTurn: gameSession.currentTurn,
    parsedPgn: gameSession.parsedPgn,
    setParsedPgn: gameSession.setParsedPgn,
    setCurrentPly: gameSession.setCurrentPly,
    selectedSquare: gameSession.selectedSquare,
    setSelectedSquare: gameSession.setSelectedSquare,
    setIsPlaying: gameSession.setIsPlaying,
    getEvaluationUpTo: (ply) => engineAnalysis.getReliableEvaluationUpTo(ply),
    onBoardFlipChange: setIsFlipped,
    onResetAuxiliaryState: () => {
      engineAnalysis.clearEvalCache();
      gameReviewSession.resetGameReview();
    },
  });

  // 3. Engine Analysis & Evaluation Session
  const engineAnalysis = useEngineAnalysis({
    currentGame: gameSession.currentGame,
    positionFens: gameSession.positionFens,
  });

  // 4. Automated Game Review Session
  const gameReviewSession = useGameReviewSession({
    parsedPgn: gameSession.parsedPgn,
    getEvaluations: engineAnalysis.getReliableEvaluations,
    setParsedPgn: gameSession.setParsedPgn,
    setCurrentPly: gameSession.setCurrentPly,
    onReviewStarted: () => {
      gameModeController.clearGameOverModalTimer();
      gameModeController.setIsGameOverModalOpen(false);
      gameModeController.resetModeState();
    },
  });

  // 5. Formatted PGN Export & Download Session
  const { currentPgnText, handleDownloadPgn } = usePgnExport({
    parsedPgn: gameSession.parsedPgn,
    currentPly: gameSession.currentPly,
    gameMode: gameModeController.gameMode,
    aiGameResult: gameModeController.aiGameResult,
  });

  // Handle loading new PGN from database or paste
  const handleLoadPgn = (pgnString: string) => {
    return gameSession.loadPgn(pgnString, () => {
      gameModeController.resetModeState();
      engineAnalysis.clearEvalCache();
      gameReviewSession.resetGameReview();
    });
  };

  // Player display details for the board peripheral compartments
  // One human against the computer: `pve` and the laboratory
  const isPve = isHumanVsComputerMode(gameModeController.gameMode);
  const isLab = gameModeController.gameMode === 'lab';
  const isPvp = gameModeController.gameMode === 'pvp';
  const isAiVsAi = gameModeController.gameMode === 'ai_vs_ai';
  // What the analysis engine thinks, on screen: none in a game played by a human,
  // the player's own switches in the laboratory
  const aids = aidsShownInMode(gameModeController.gameMode, labAids);
  const aiColor = gameModeController.actualHumanColor === 'red' ? 'black' : 'red';
  const aiName = gameModeController.currentBotName;
  const aiElo = gameModeController.currentDiffConfig.elo;

  const isRedAi = (isPve && aiColor === 'red') || isAiVsAi;
  const isBlackAi = (isPve && aiColor === 'black') || isAiVsAi;

  const redDisplayName = isPve
    ? (aiColor === 'red' ? aiName : 'Joueur Humain')
    : isPvp
    ? (gameSession.parsedPgn.metadata.red && gameSession.parsedPgn.metadata.red !== '?'
        ? gameSession.parsedPgn.metadata.red
        : 'Joueur 1 (Rouge)')
    : isAiVsAi
    ? `${aiName} (Rouge)`
    : gameSession.parsedPgn.metadata.red || 'Camp Rouge';

  const blackDisplayName = isPve
    ? (aiColor === 'black' ? aiName : 'Joueur Humain')
    : isPvp
    ? (gameSession.parsedPgn.metadata.black && gameSession.parsedPgn.metadata.black !== '?'
        ? gameSession.parsedPgn.metadata.black
        : 'Joueur 2 (Noir)')
    : isAiVsAi
    ? `${aiName} (Noir)`
    : gameSession.parsedPgn.metadata.black || 'Camp Noir';

  const botInfo = useMemo(() => {
    if (!isPve) return undefined;
    const persona = gameModeController.currentBotPersona;
    const diffCfg = gameModeController.currentDiffConfig;
    const title = t(`playVsAi.bots.${gameModeController.aiDifficulty}.title`, persona.title);
    const desc = t(
      `playVsAi.bots.${gameModeController.aiDifficulty}.description`,
      persona.description ?? diffCfg.description
    );
    const depthLabel = t('gameHeader.depth', 'Profondeur').replace(':', '').trim();
    const meta = `~${diffCfg.elo} Elo · ${depthLabel} ${diffCfg.depth}`;
    return {
      title,
      description: desc ? `${meta}\n${desc}` : meta,
    };
  }, [
    isPve,
    gameModeController.currentBotPersona,
    gameModeController.currentDiffConfig,
    gameModeController.aiDifficulty,
    t,
  ]);

  const redPlayer = useMemo(
    () => ({
      name: redDisplayName,
      avatar: isPve && aiColor === 'red' ? gameModeController.currentBotPersona.avatar : undefined,
      elo: isPve && aiColor === 'red' ? aiElo : gameSession.parsedPgn.metadata.redElo,
      subtitle: isPve && aiColor === 'red' ? botInfo?.title : undefined,
      description: isPve && aiColor === 'red' ? botInfo?.description : undefined,
      isAi: isRedAi,
      isThinking: isRedAi && gameModeController.isAiThinking,
    }),
    [
      redDisplayName,
      isPve,
      aiColor,
      gameModeController.currentBotPersona.avatar,
      aiElo,
      gameSession.parsedPgn.metadata.redElo,
      botInfo,
      isRedAi,
      gameModeController.isAiThinking,
    ]
  );

  const blackPlayer = useMemo(
    () => ({
      name: blackDisplayName,
      avatar: isPve && aiColor === 'black' ? gameModeController.currentBotPersona.avatar : undefined,
      elo: isPve && aiColor === 'black' ? aiElo : gameSession.parsedPgn.metadata.blackElo,
      subtitle: isPve && aiColor === 'black' ? botInfo?.title : undefined,
      description: isPve && aiColor === 'black' ? botInfo?.description : undefined,
      isAi: isBlackAi,
      isThinking: isBlackAi && gameModeController.isAiThinking,
    }),
    [
      blackDisplayName,
      isPve,
      aiColor,
      gameModeController.currentBotPersona.avatar,
      aiElo,
      gameSession.parsedPgn.metadata.blackElo,
      botInfo,
      isBlackAi,
      gameModeController.isAiThinking,
    ]
  );

  const showBoardClocks =
    gameModeController.matchStatus === 'playing' ||
    gameModeController.matchStatus === 'ended';

  const redClock = showBoardClocks
    ? {
        remainingMs: gameModeController.clock.remainingMs.red,
        active: gameModeController.clock.activeColor === 'red',
        flagged: gameModeController.clock.flaggedColor === 'red',
        low: gameModeController.clock.remainingMs.red <= 10000,
      }
    : undefined;

  const blackClock = showBoardClocks
    ? {
        remainingMs: gameModeController.clock.remainingMs.black,
        active: gameModeController.clock.activeColor === 'black',
        flagged: gameModeController.clock.flaggedColor === 'black',
        low: gameModeController.clock.remainingMs.black <= 10000,
      }
    : undefined;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row font-sans selection:bg-red-800 selection:text-white transition-colors duration-150">
      {/* Mobile Top Navbar (visible on screens < lg) */}
      <header className="lg:hidden h-14 bg-white/95 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3.5 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
            title={t('ui.common.openMenu')}
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <picture className="shrink-0 flex items-center justify-center">
              <source type="image/svg+xml" srcSet="/logo_circle.svg" />
              <img
                src="/logo_circle.png"
                alt="Xiangqi Forge Logo"
                className="w-7 h-7 object-contain shadow-sm rounded-full shrink-0"
              />
            </picture>
            <div className="flex flex-col">
              <span className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight">Xiangqi Forge</span>
              <span className="text-[9px] font-chinese text-red-600 dark:text-red-400 leading-tight">象棋分析器</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            {GAME_MODES[gameModeController.gameMode].badgeLabel}
          </span>
          <DarkModeToggle />
        </div>
      </header>

      {/* Main Left Sidebar */}
      <Sidebar
        currentMode={gameModeController.gameMode}
        onSelectMode={gameModeController.selectMode}
        onOpenDatabase={() => {
          setModalInitialTab('database');
          setIsImportModalOpen(true);
        }}
        onOpenImport={() => {
          setModalInitialTab('import');
          setIsImportModalOpen(true);
        }}
        onOpenEngineSettings={() => setIsSettingsModalOpen(true)}
        onOpenLicense={() => setIsLicenseModalOpen(true)}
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
            {/* Game Context Header (Event, Site, Round, Date, Result) - hidden against the computer */}
            {!isPve && (
              <GameContextBar metadata={gameSession.parsedPgn.metadata} />
            )}

            {/* Game Review Banner when active in Analysis mode */}
            {gameModeController.gameMode === 'analysis' &&
              gameReviewSession.isGameReviewBannerVisible &&
              gameReviewSession.gameReviewData && (
                <GameReviewBanner
                  review={gameReviewSession.gameReviewData}
                  currentPly={gameSession.currentPly}
                  totalPlies={gameSession.totalPlies}
                  onSelectPly={gameSession.goToPly}
                  onOpenFullSummary={() => gameReviewSession.setIsGameReviewModalOpen(true)}
                  onDismiss={() => gameReviewSession.setIsGameReviewBannerVisible(false)}
                  redName={gameSession.parsedPgn.metadata.red || 'Rouge'}
                  blackName={gameSession.parsedPgn.metadata.black || 'Noir'}
                />
              )}

            <div
              data-testid="board-area"
              data-fen={gameSession.currentGame.getFen()}
              data-ply={gameSession.currentPly}
              className="flex items-center justify-center gap-2 sm:gap-3 bg-white dark:bg-slate-900/50 p-2 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-xl transition-colors"
            >
              {/* Dynamic Vertical Eval Bar */}
              {aids.evaluationBar && (
                <div className="h-[420px] sm:h-[520px]">
                  <EvaluationBar
                    evaluation={engineAnalysis.displayedEvaluation}
                    isFlipped={isFlipped}
                  />
                </div>
              )}

              {/* Responsive Vector Xiangqi Board */}
              <div className="flex-1 max-w-[584px]">
                <XiangqiBoard
                  board={gameSession.currentGame.getBoard()}
                  isFlipped={isFlipped}
                  redPlayer={redPlayer}
                  blackPlayer={blackPlayer}
                  redClock={redClock}
                  blackClock={blackClock}
                  styleMode={styleMode}
                  boardTheme={currentBoardTheme}
                  pieceTheme={currentPieceTheme}
                  showCoordinates={showCoordinates}
                  lastMove={gameSession.lastMove}
                  pvMove={aids.bestMoveArrow ? engineAnalysis.positionEvaluation?.pvMoves?.[0] ?? null : null}
                  isInCheck={gameSession.isInCheck}
                  activeTurn={gameSession.currentTurn}
                  selectedPos={gameSession.selectedSquare}
                  legalDestinations={gameSession.legalDestinations}
                  animated={!gameSession.isJump}
                  onSquareClick={gameModeController.handleSquareClick}
                  onPieceDrop={gameModeController.handlePieceDrop}
                />
              </div>
            </div>
          </section>

          {/* Right Column: Metadata, Move List, Engine Stats & Graph (Cols 8..12) */}
          <section className="lg:col-span-5 flex flex-col gap-3">
            {/* Board Tools Toolbar (Speed, Flip Board, Coordinates, Theme, Live Undo/Restart) */}
            <BoardToolbar
              isFlipped={isFlipped}
              onFlip={handleFlip}
              playbackSpeed={gameSession.playbackSpeed}
              onSpeedChange={gameSession.setPlaybackSpeed}
              onOpenThemeSelector={openPopover}
              styleMode={styleMode}
              onUndo={gameModeController.handleUndo}
              onRestart={gameModeController.handleRestart}
              canUndo={gameSession.currentPly > 0 && gameSession.currentPly === gameSession.totalPlies && !gameModeController.isAiThinking && gameModeController.gameMode !== 'ai_vs_ai' && gameModeController.aiGameResult === null}
              gameMode={gameModeController.gameMode}
              isVsAiMode={gameModeController.isPlayVsAiMode}
            />

            {/* Dedicated Play vs AI Configuration & Game Controls Panel */}
            {gameModeController.isPlayVsAiMode && (
              <PlayVsAiPanel
                opponentChoice={isLab ? 'settings' : 'levels'}
                playerSide={gameModeController.playerSideChoice}
                onSideChange={(side) => {
                  gameModeController.setPlayerSideChoice(side);
                  if (side === 'black') {
                    setIsFlipped(true);
                  } else if (side === 'red') {
                    setIsFlipped(false);
                  }
                }}
                difficulty={gameModeController.aiDifficulty}
                onDifficultyChange={(diff) => {
                  gameModeController.setAiDifficulty(diff);
                }}
                customSettings={gameModeController.customAiSettings}
                onOpenCustomSettings={() => gameModeController.setIsCustomDifficultyModalOpen(true)}
                onResign={gameModeController.handleResign}
                onOfferDraw={gameModeController.handleOfferDraw}
                onStartNewGame={() =>
                  gameModeController.startAiGame(gameModeController.playerSideChoice)
                }
                onConfigureNewGame={gameModeController.setupAiLobby}
                onDownloadPgn={handleDownloadPgn}
                isAiThinking={gameModeController.isAiThinking}
                gameInProgress={
                  gameModeController.isAiGameStarted &&
                  gameSession.parsedPgn.mainLine.length > 0 &&
                  gameModeController.aiGameResult === null
                }
                drawNotification={gameModeController.drawOfferNotification}
                hasEndedGame={gameModeController.aiGameResult !== null}
                onStartGameReview={gameReviewSession.startGameReview}
                matchStatus={gameModeController.matchStatus}
                timeControl={gameModeController.timeControl}
                onTimeControlChange={gameModeController.setTimeControl}
                canClaim60MovesDraw={gameModeController.canClaim60MovesDraw}
                onClaim60MovesDraw={gameModeController.handleClaim60MovesDraw}
                isFallbackActive={engineAnalysis.isFallbackActive}
              />
            )}

            {/* Laboratory: the analysis engine and one switch per aid */}
            {isLab && (
              <LabAnalysisPanel
                engineMode={engineAnalysis.engineSettings.engineMode}
                onOpenAnalysisSettings={() => setIsSettingsModalOpen(true)}
                aids={labAids}
                onAidChange={(aid, on) => setLabAids((current) => withAidSwitched(current, aid, on))}
              />
            )}

            {/* Engine banner: what the analysis engine reports about the position on the board.
                It describes that engine only, never the opponent, so it is given no game mode. */}
            {aids.engineBanner && (
              <GameHeader
                metadata={gameSession.parsedPgn.metadata}
                evaluation={engineAnalysis.displayedEvaluation}
                engineStatus={engineAnalysis.engineStatus}
                currentTurn={gameSession.currentTurn}
                settings={engineAnalysis.engineSettings}
                onOpenSettings={() => setIsSettingsModalOpen(true)}
                showContext={false}
                showPlayers={false}
              />
            )}

            {/* Dedicated Play vs Player (PvP) Configuration & Game Controls Panel */}
            {gameModeController.gameMode === 'pvp' && (
              <PlayVsPlayerPanel
                matchStatus={gameModeController.matchStatus}
                timeControl={gameModeController.timeControl}
                onTimeControlChange={gameModeController.setTimeControl}
                onStartGame={gameModeController.startPvpGame}
                onResign={gameModeController.handleResign}
                onOfferDraw={gameModeController.handleOfferDraw}
                onDownloadPgn={handleDownloadPgn}
                currentTurn={gameSession.currentTurn}
                currentPly={gameSession.currentPly}
                drawNotification={gameModeController.drawOfferNotification}
                onConfigureNewGame={gameModeController.setupPvpLobby}
                canClaim60MovesDraw={gameModeController.canClaim60MovesDraw}
                onClaim60MovesDraw={gameModeController.handleClaim60MovesDraw}
              />
            )}

            {/* Chronological Evaluation Graph */}
            {aids.evaluationGraph && (
              <EvaluationGraph
                evaluations={engineAnalysis.evalHistory}
                currentPly={gameSession.currentPly}
                totalPlies={gameSession.totalPlies}
                onSelectPly={gameSession.goToPly}
              />
            )}

            {/* Interactive Move List Table */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between px-1 text-xs text-slate-600 dark:text-slate-400 font-semibold">
                <div className="flex items-center gap-2">
                  <span>{t('moveHistory.title', 'Tableau des coups')}</span>
                  {gameSession.totalPlies > 0 && (
                    <button
                      onClick={gameReviewSession.startGameReview}
                      data-testid="btn-start-game-review-table"
                      aria-label={t('ui.app.reviewTitle')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-[11px] font-bold text-blue-600 dark:text-blue-400 shadow-2xs transition-all active:scale-95"
                      title={t('ui.app.reviewTooltip')}
                    >
                      <Sparkles className="w-3 h-3 text-blue-500" />
                      <span>{t('ui.app.review')}</span>
                    </button>
                  )}
                </div>
                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  {gameSession.totalPlies} {t('moveHistory.halfMoves', 'demi-coups')}
                </span>
              </div>

              {/* Move Playback Navigation Controls (First, Prev, Play/Pause, Next, Last) */}
              <PlaybackControls
                currentPly={gameSession.currentPly}
                totalPlies={gameSession.totalPlies}
                isPlaying={gameSession.isPlaying}
                onFirst={gameSession.goToFirst}
                onPrev={gameSession.goToPrev}
                onTogglePlay={gameSession.togglePlay}
                onNext={gameSession.goToNext}
                onLast={gameSession.goToLast}
              />

              <MoveHistoryTable
                mainLine={gameSession.parsedPgn.mainLine}
                currentPly={gameSession.currentPly}
                styleMode={styleMode}
                onSelectPly={gameSession.goToPly}
                onAnnotateMove={gameSession.annotateMove}
              />
            </div>
          </section>
        </main>
      </div>

      {/* Game Over Modal with direct PGN download */}
      {gameModeController.aiGameResult && (
        <GameOverModal
          isOpen={gameModeController.isGameOverModalOpen}
          onClose={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
          }}
          result={gameModeController.aiGameResult}
          pgnText={currentPgnText}
          onRestart={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
            if (isPve) {
              gameModeController.startAiGame(gameModeController.playerSideChoice);
            } else if (gameModeController.gameMode === 'pvp') {
              gameModeController.startPvpGame();
            } else if (gameModeController.gameMode === 'ai_vs_ai') {
              gameModeController.startAiVsAiGame();
            }
          }}
          onAnalyze={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
            gameModeController.resetModeState();
          }}
          onStartGameReview={gameReviewSession.startGameReview}
        />
      )}

      {/* Game Review Summary Modal */}
      {gameReviewSession.gameReviewData && (
        <GameReviewModal
          isOpen={gameReviewSession.isGameReviewModalOpen}
          onClose={() => gameReviewSession.setIsGameReviewModalOpen(false)}
          review={gameReviewSession.gameReviewData}
          redName={gameSession.parsedPgn.metadata.red || 'Rouge'}
          blackName={gameSession.parsedPgn.metadata.black || 'Noir'}
          onSelectPly={(ply) => {
            gameSession.goToPly(ply);
            gameReviewSession.setIsGameReviewModalOpen(false);
          }}
          onEnterFreeAnalysis={() => {
            gameReviewSession.setIsGameReviewModalOpen(false);
            gameReviewSession.setIsGameReviewBannerVisible(true);
          }}
          onRestart={() => {
            gameReviewSession.setIsGameReviewModalOpen(false);
            gameModeController.startAiGame(gameModeController.playerSideChoice);
          }}
          onDownloadPgn={handleDownloadPgn}
        />
      )}

      {/* Custom Difficulty Modal */}
      <CustomDifficultyModal
        isOpen={gameModeController.isCustomDifficultyModalOpen}
        onClose={() => gameModeController.setIsCustomDifficultyModalOpen(false)}
        currentSettings={gameModeController.customAiSettings}
        onSave={(newSettings) => {
          gameModeController.setCustomAiSettings(newSettings);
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
        currentSettings={engineAnalysis.engineSettings}
        onSave={(newSettings) => {
          engineAnalysis.updateEngineSettings(newSettings);
        }}
        onReset={() => {
          engineAnalysis.resetEngineSettings();
        }}
      />

      {/* License & Source Code Modal */}
      <LicenseModal
        isOpen={isLicenseModalOpen}
        onClose={() => setIsLicenseModalOpen(false)}
      />

      {/* Interrupt Game Confirmation Modal when switching mode during live play */}
      <InterruptGameModal
        isOpen={gameModeController.pendingModeChange !== null}
        currentMode={gameModeController.gameMode}
        targetMode={gameModeController.pendingModeChange}
        onConfirm={gameModeController.confirmPendingModeChange}
        onCancel={gameModeController.cancelPendingModeChange}
      />

      {/* Board & Piece Theme Selector Modal (opened from board controls) */}
      <ThemeSelector showTrigger={false} />
    </div>
  );
};

/** Composes the Xiangqi Forge application shell and its active game panels. */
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
