/**
 * Composes the application shell and coordinates the active Xiangqi session.
 *
 * @remarks
 * This top-level component connects module hooks and UI surfaces; game rules,
 * engine protocols, and domain parsing remain within their respective modules.
 *
 * The session graph is acyclic at declaration time:
 * `gameSession` → `engineAnalysis` → `gameModeController` → `gameReviewSession`
 * → `usePgnExport`. The one mutually dependent pair (game mode controller ↔
 * game review session) is wired through `reviewResetRef`/`modeResetRef`,
 * populated in a `useEffect` once both hooks exist; they only fire on user
 * action (load PGN / start review), never during render. Cross-session
 * references must always capture a value declared earlier in this component,
 * or go through those refs.
 *
 * @packageDocumentation
 */
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useXiangqiGameSession } from './modules/xiangqi-core/useXiangqiGameSession';
import { useGameModeController } from './modules/game-mode/useGameModeController';
import { useEngineAnalysis } from './modules/engine/useEngineAnalysis';
import { useGameReviewSession } from './modules/game-review/useGameReviewSession';
import { XiangqiBoard } from './modules/board-ui/XiangqiBoard';
import { EvaluationBar } from './modules/board-ui/EvaluationBar';
import { EvaluationGraph } from './modules/board-ui/EvaluationGraph';
import { MoveHistoryTable } from './modules/board-ui/MoveHistoryTable';
import { PlaybackControls, BoardToolbar } from './modules/board-ui/GameControls';
import { EngineBanner } from './modules/board-ui/EngineBanner';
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
  SoloGamePanel,
  GameOverModal,
  CustomDifficultyModal,
} from './modules/solo-game';
import { usePgnExport } from './modules/pgn-export';
import {
  GAME_MODES,
  InterruptGameModal,
  HumanVsHumanLocalPanel,
  isSoloMode,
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

  // Cross-session reset callbacks, one per direction of the game-mode ↔
  // game-review pair. Populated in a `useEffect` below, once both hooks
  // exist; they only fire on user action (load PGN, start review), never
  // during render. Created here, before either session, so hook order stays
  // stable and no const is captured before its declaration.
  const reviewResetRef = useRef<() => void>(() => {});
  const modeResetRef = useRef<() => void>(() => {});

  // 1. Core Xiangqi Game Session (PGN data, ply position, piece selection, navigation & playback)
  const gameSession = useXiangqiGameSession();

  // 2. Engine Analysis & Evaluation Session (depends on the game session only)
  const engineAnalysis = useEngineAnalysis({
    currentGame: gameSession.currentGame,
    positionFens: gameSession.positionFens,
  });

  // 3. Game Mode & Match Controller (analysis, human-vs-bot, laboratory, local human-vs-human, bot-vs-bot)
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
      reviewResetRef.current();
    },
  });

  // 4. Automated Game Review Session
  const gameReviewSession = useGameReviewSession({
    parsedPgn: gameSession.parsedPgn,
    getEvaluations: engineAnalysis.getReliableEvaluations,
    setParsedPgn: gameSession.setParsedPgn,
    setCurrentPly: gameSession.setCurrentPly,
    onReviewStarted: () => {
      modeResetRef.current();
    },
  });

  // Populate the cross-session callbacks now that both hooks exist. Runs
  // after every render; assignments are idempotent and fire no state update,
  // so this cannot loop. Until the first commit completes, the refs hold
  // no-op callbacks and are never invoked (user actions only).
  useEffect(() => {
    reviewResetRef.current = gameReviewSession.resetGameReview;
    modeResetRef.current = () => {
      gameModeController.clearGameOverModalTimer();
      gameModeController.setIsGameOverModalOpen(false);
      gameModeController.resetModeState();
    };
  });

  // 5. Formatted PGN Export & Download Session
  const { currentPgnText, handleDownloadPgn } = usePgnExport({
    parsedPgn: gameSession.parsedPgn,
    currentPly: gameSession.currentPly,
    gameMode: gameModeController.gameMode,
    gameResult: gameModeController.gameResult,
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
  // One human against the bot: `humanVsBot` and the laboratory
  const isSolo = isSoloMode(gameModeController.gameMode);
  const isLab = gameModeController.gameMode === 'lab';
  const isHumanVsHumanLocal = gameModeController.gameMode === 'humanVsHumanLocal';
  const isBotVsBot = gameModeController.gameMode === 'botVsBot';
  // What the analysis engine thinks, on screen: none in a game played by a human,
  // the player's own switches in the laboratory
  const aids = aidsShownInMode(gameModeController.gameMode, labAids);
  const botColor = gameModeController.actualHumanColor === 'red' ? 'black' : 'red';
  const botName = gameModeController.currentBotName;
  const botElo = gameModeController.currentDiffConfig.elo;

  const isRedBot = (isSolo && botColor === 'red') || isBotVsBot;
  const isBlackBot = (isSolo && botColor === 'black') || isBotVsBot;

  const redDisplayName = isSolo
    ? (botColor === 'red' ? botName : t('playerRow.human'))
    : isHumanVsHumanLocal
    ? (gameSession.parsedPgn.metadata.red && gameSession.parsedPgn.metadata.red !== '?'
        ? gameSession.parsedPgn.metadata.red
        : t('playerRow.localRed'))
    : isBotVsBot
    ? `${botName} (${t('moveHistory.red')})`
    : gameSession.parsedPgn.metadata.red || t('playerRow.redCamp');

  const blackDisplayName = isSolo
    ? (botColor === 'black' ? botName : t('playerRow.human'))
    : isHumanVsHumanLocal
    ? (gameSession.parsedPgn.metadata.black && gameSession.parsedPgn.metadata.black !== '?'
        ? gameSession.parsedPgn.metadata.black
        : t('playerRow.localBlack'))
    : isBotVsBot
    ? `${botName} (${t('moveHistory.black')})`
    : gameSession.parsedPgn.metadata.black || t('playerRow.blackCamp');

  const botInfo = useMemo(() => {
    if (!isSolo) return undefined;
    const diffCfg = gameModeController.currentDiffConfig;
    const title = t(`soloGame.bots.${gameModeController.botDifficulty}.title`);
    const desc = t(
      `soloGame.bots.${gameModeController.botDifficulty}.description`
    );
    const depthLabel = t('engineBanner.depth').replace(':', '').trim();
    const meta = `~${diffCfg.elo} Elo · ${depthLabel} ${diffCfg.depth}`;
    return {
      title,
      description: desc ? `${meta}\n${desc}` : meta,
    };
  }, [
    isSolo,
    gameModeController.currentBotPersona,
    gameModeController.currentDiffConfig,
    gameModeController.botDifficulty,
    t,
  ]);

  const redPlayer = useMemo(
    () => ({
      name: redDisplayName,
      avatar: isSolo && botColor === 'red' ? gameModeController.currentBotPersona.avatar : undefined,
      elo: isSolo && botColor === 'red' ? botElo : gameSession.parsedPgn.metadata.redElo,
      subtitle: isSolo && botColor === 'red' ? botInfo?.title : undefined,
      description: isSolo && botColor === 'red' ? botInfo?.description : undefined,
      isBot: isRedBot,
      isThinking: isRedBot && gameSession.currentTurn === 'red' && gameModeController.isBotThinking,
    }),
    [
      redDisplayName,
      isSolo,
      botColor,
      gameModeController.currentBotPersona.avatar,
      botElo,
      gameSession.parsedPgn.metadata.redElo,
      botInfo,
      isRedBot,
      gameSession.currentTurn,
      gameModeController.isBotThinking,
    ]
  );

  const blackPlayer = useMemo(
    () => ({
      name: blackDisplayName,
      avatar: isSolo && botColor === 'black' ? gameModeController.currentBotPersona.avatar : undefined,
      elo: isSolo && botColor === 'black' ? botElo : gameSession.parsedPgn.metadata.blackElo,
      subtitle: isSolo && botColor === 'black' ? botInfo?.title : undefined,
      description: isSolo && botColor === 'black' ? botInfo?.description : undefined,
      isBot: isBlackBot,
      isThinking: isBlackBot && gameSession.currentTurn === 'black' && gameModeController.isBotThinking,
    }),
    [
      blackDisplayName,
      isSolo,
      botColor,
      gameModeController.currentBotPersona.avatar,
      botElo,
      gameSession.parsedPgn.metadata.blackElo,
      botInfo,
      isBlackBot,
      gameSession.currentTurn,
      gameModeController.isBotThinking,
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
            {/* Game Context Header (Event, Site, Round, Date, Result) - hidden against the bot */}
            {!isSolo && (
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
                  redName={redDisplayName}
                  blackName={blackDisplayName}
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
            {/* Board Tools Toolbar (Flip Board, Coordinates, Theme, Live Undo/Restart) */}
            <BoardToolbar
              isFlipped={isFlipped}
              onFlip={handleFlip}
              onOpenThemeSelector={openPopover}
              styleMode={styleMode}
              onUndo={gameModeController.handleUndo}
              onRestart={gameModeController.handleRestart}
              canUndo={gameSession.currentPly > 0 && gameSession.currentPly === gameSession.totalPlies && !gameModeController.isBotThinking && gameModeController.gameMode !== 'botVsBot' && gameModeController.gameResult === null}
              gameMode={gameModeController.gameMode}
              isSoloGame={gameModeController.isSoloGame}
            />

            {/* Solo game (human-vs-bot, laboratory): setup and game controls panel */}
            {gameModeController.isSoloGame && (
              <SoloGamePanel
                opponentChoice={isLab ? 'settings' : 'difficulties'}
                playerSide={gameModeController.playerSideChoice}
                onSideChange={(side) => {
                  gameModeController.setPlayerSideChoice(side);
                  if (side === 'black') {
                    setIsFlipped(true);
                  } else if (side === 'red') {
                    setIsFlipped(false);
                  }
                }}
                difficulty={gameModeController.botDifficulty}
                onDifficultyChange={(diff) => {
                  gameModeController.setBotDifficulty(diff);
                }}
                customSettings={gameModeController.customBotSettings}
                onOpenCustomSettings={() => gameModeController.setIsCustomDifficultyModalOpen(true)}
                onResign={gameModeController.handleResign}
                onOfferDraw={gameModeController.handleOfferDraw}
                onStartNewGame={() =>
                  gameModeController.startSoloGame(gameModeController.playerSideChoice)
                }
                onConfigureNewGame={gameModeController.setupSoloLobby}
                onDownloadPgn={handleDownloadPgn}
                isBotThinking={gameModeController.isBotThinking}
                gameInProgress={
                  gameModeController.isSoloGameStarted &&
                  gameSession.parsedPgn.mainLine.length > 0 &&
                  gameModeController.gameResult === null
                }
                drawNotification={gameModeController.drawOfferNotification}
                hasEndedGame={gameModeController.gameResult !== null}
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
                It describes that engine only, never the game, its players or the bot. */}
            {aids.engineBanner && (
              <EngineBanner
                evaluation={engineAnalysis.displayedEvaluation}
                engineStatus={engineAnalysis.engineStatus}
                settings={engineAnalysis.engineSettings}
                onOpenSettings={() => setIsSettingsModalOpen(true)}
              />
            )}

            {/* Dedicated Local human-vs-human Configuration & Game Controls Panel */}
            {gameModeController.gameMode === 'humanVsHumanLocal' && (
              <HumanVsHumanLocalPanel
                matchStatus={gameModeController.matchStatus}
                timeControl={gameModeController.timeControl}
                onTimeControlChange={gameModeController.setTimeControl}
                onStartGame={gameModeController.startHumanVsHumanLocalGame}
                onResign={gameModeController.handleResign}
                onOfferDraw={gameModeController.handleOfferDraw}
                onDownloadPgn={handleDownloadPgn}
                currentTurn={gameSession.currentTurn}
                currentPly={gameSession.currentPly}
                drawNotification={gameModeController.drawOfferNotification}
                onConfigureNewGame={gameModeController.setupHumanVsHumanLocalLobby}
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
                  <span>{t('moveHistory.title')}</span>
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
                  {gameSession.totalPlies} {t('moveHistory.halfMoves')}
                </span>
              </div>

              {/* Move Playback Navigation Controls (First, Prev, Play/Pause, Next, Last, Speed) */}
              <PlaybackControls
                currentPly={gameSession.currentPly}
                totalPlies={gameSession.totalPlies}
                isPlaying={gameSession.isPlaying}
                playbackSpeed={gameSession.playbackSpeed}
                onSpeedChange={gameSession.setPlaybackSpeed}
                showSpeedSelector={gameModeController.gameMode === 'analysis' || gameModeController.gameResult !== null}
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
      {gameModeController.gameResult && (
        <GameOverModal
          isOpen={gameModeController.isGameOverModalOpen}
          onClose={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
          }}
          result={gameModeController.gameResult}
          pgnText={currentPgnText}
          onRestart={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
            if (isSolo) {
              gameModeController.startSoloGame(gameModeController.playerSideChoice);
            } else if (gameModeController.gameMode === 'humanVsHumanLocal') {
              gameModeController.startHumanVsHumanLocalGame();
            } else if (gameModeController.gameMode === 'botVsBot') {
              gameModeController.startBotVsBotGame();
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
          redName={redDisplayName}
          blackName={blackDisplayName}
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
            gameModeController.startSoloGame(gameModeController.playerSideChoice);
          }}
          onDownloadPgn={handleDownloadPgn}
        />
      )}

      {/* Custom Difficulty Modal */}
      <CustomDifficultyModal
        isOpen={gameModeController.isCustomDifficultyModalOpen}
        onClose={() => gameModeController.setIsCustomDifficultyModalOpen(false)}
        currentSettings={gameModeController.customBotSettings}
        onSave={(newSettings) => {
          gameModeController.setCustomBotSettings(newSettings);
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
