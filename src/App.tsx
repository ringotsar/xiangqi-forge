import type { TimeControl } from '@xiangqi-forge/core/time-control';
/**
 * Composes the application shell and coordinates the active Xiangqi session.
 *
 * @remarks
 * This top-level component connects module hooks and UI surfaces; game rules,
 * engine protocols, and domain parsing remain within their respective modules.
 *
 * The session graph is acyclic at declaration time:
 * `gameSession` → `gameModeController` → `engineAnalysis` → `gameReviewSession`
 * → `usePgnExport`. Cross-session callbacks that only fire on user action are
 * wired through refs populated in a `useEffect` once all hooks exist, never
 * during render, so `appScreen` gates `engineAnalysis` directly with zero
 * transient worker spawns on `home` or `setup`.
 *
 * @packageDocumentation
 */
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useXiangqiGameSession } from './modules/xiangqi-core/useXiangqiGameSession';
import { useGameModeController } from './modules/game-mode/useGameModeController';
import {
  loadSidebarCollapsed,
  saveSidebarCollapsed,
} from './modules/preferences/desktop-layout-storage';
import {
  loadAnalysisBanner,
  saveAnalysisBanner,
} from './modules/preferences/analysis-display-storage';
import { GeneralSettingsDialog } from './modules/board-ui/GeneralSettingsDialog';
import { useEngineAnalysis } from './modules/engine/useEngineAnalysis';
import { useEngineIdleRelease } from './modules/engine/useEngineIdleRelease';
import { useGameReviewSession } from './modules/game-review/useGameReviewSession';
import { XiangqiBoard } from './modules/board-ui/XiangqiBoard';
import { EvaluationBar } from './modules/board-ui/EvaluationBar';
import { EvaluationGraph } from './modules/board-ui/EvaluationGraph';
import { MoveHistoryTable } from './modules/board-ui/MoveHistoryTable';
import { PlaybackControls, BoardToolbar } from './modules/board-ui/GameControls';
import { boardCommandsFor, isBoardCommandEnabled } from './modules/board-ui/board-commands';
import { EngineBanner } from './modules/board-ui/EngineBanner';
import { GameContextBar } from './modules/board-ui/GameContextBar';
import { PgnImportModal } from './modules/board-ui/PgnImportModal';
import { EngineSettingsModal } from './modules/board-ui/EngineSettingsModal';
import { LicenseModal } from './modules/board-ui/LicenseModal';
import {
  clearSuspendedSoloMatch,
  loadSuspendedSoloMatch,
  saveSuspendedSoloMatch,
} from './modules/solo-game/solo-match-storage';
import { HomeScreen } from './modules/board-ui/HomeScreen';
import { SetupScreen } from './modules/board-ui/SetupScreen';
import { Sidebar } from './modules/board-ui/Sidebar';
import { CompactEvalStrip } from './modules/board-ui/CompactEvalStrip';
import { MobileBoardActionBar } from './modules/board-ui/MobileBoardActionBar';
import type { MobileSheetTab } from './modules/board-ui/MobileBoardActionBar';
import { MobileMoveStrip } from './modules/board-ui/MobileMoveStrip';
import { MobileBoardSheet } from './modules/board-ui/MobileBoardSheet';
import {
  useIsDesktopViewport,
  useIsLandscapeMobile,
  useBoardStageFit,
} from './modules/board-ui/useBoardViewport';
import { LanguageProvider, useI18n } from './modules/i18n';
import { ThemeProvider } from './modules/theme';
import { ThemeSelector } from './modules/board-ui/ThemeSelector';
import {
  BoardPieceThemeProvider,
  useBoardPieceTheme,
} from './modules/board-ui/board-theme-context';
import { ErrorBoundary } from './modules/board-ui/ErrorBoundary';
import type { EngineEvaluation } from './modules/engine';
import {
  SoloGamePanel,
  GameOverModal,
  CustomDifficultyModal,
  type PlayerSideChoice,
  type BotPresetDifficulty,
} from './modules/solo-game';
import { usePgnExport } from './modules/pgn-export';
import { useSoundShortcut, useXiangqiAudio } from './modules/audio';
import {
  GAME_MODES,
  InterruptGameModal,
  ResignConfirmModal,
  HumanVsHumanLocalPanel,
  isSoloMode,
  usePlayerDisplay,
  aidsShownInMode,
  withAidSwitched,
  LAB_AIDS_AT_START,
  LabAnalysisPanel,
  modeUsesSetupScreen,
  resolveAppScreen,
  shouldRunEngineOnScreen,
  type AnalysisAid,
  type AnalysisAidSwitches,
  type GameMode,
} from './modules/game-mode';
import { GameReviewModal, GameReviewBanner } from './modules/game-review';
import { Sparkles, Menu, RotateCcw, SlidersHorizontal } from 'lucide-react';

const XiangqiForgeAppContent: React.FC = () => {
  const { t } = useI18n();
  const { currentBoardTheme, currentPieceTheme, styleMode, showCoordinates, openPopover } =
    useBoardPieceTheme();
  // `M` mutes and unmutes from any screen; the sound service is the single source
  // of truth, so every toggle button reflects it.
  const { toggleSound } = useXiangqiAudio();
  useSoundShortcut({ onToggle: toggleSound });

  // Top-level screen state (D11 / W-15): boots on the zero-scroll landing screen
  const [soloDraft, setSoloDraft] = useState<{
    side: PlayerSideChoice;
    difficulty: BotPresetDifficulty;
    control: TimeControl;
  } | null>(null);
  const [suspendedSolo, setSuspendedSolo] = useState(loadSuspendedSoloMatch);
  const [soloSaveFailed, setSoloSaveFailed] = useState(false);
  const [isAtHome, setIsAtHome] = useState<boolean>(true);

  // Board orientation and modal display states
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [modalInitialTab, setModalInitialTab] = useState<'database' | 'import'>('database');
  const [showAnalysisBanner, setShowAnalysisBanner] = useState(loadAnalysisBanner);
  const [isGeneralSettingsOpen, setIsGeneralSettingsOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState<boolean>(false);
  // The laboratory's switches, one per analysis aid; kept for the session, whatever the mode on screen
  const [labAids, setLabAids] = useState<AnalysisAidSwitches>(LAB_AIDS_AT_START);

  // Sidebar Layout State (collapsible and mobile-responsive)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(loadSidebarCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  // Mobile bottom-sheet drawer (D11 / W-17): moves/PGN, analysis graph, lab aids, options.
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [mobileSheetTab, setMobileSheetTab] = useState<MobileSheetTab>('moves');

  const boardStageRef = useRef<HTMLDivElement | null>(null);

  const toggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  }, []);

  const handleFlip = useCallback(() => setIsFlipped((f) => !f), []);

  // Cross-session callbacks populated in a `useEffect` once all hooks exist;
  // they only fire on user action (load PGN, start review, offer draw, mode
  // reset), never during render. Created here so hook order stays stable and
  // `appScreen` can gate `useEngineAnalysis` directly without transient renders.
  const reviewResetRef = useRef<() => void>(() => {});
  const modeResetRef = useRef<() => void>(() => {});
  const evalClearRef = useRef<() => void>(() => {});
  const evalLookupRef = useRef<(ply: number) => EngineEvaluation | null>(() => null);

  // 1. Core Xiangqi Game Session (PGN data, ply position, piece selection, navigation & playback)
  const gameSession = useXiangqiGameSession();

  // 2. Game Mode & Match Controller (analysis, human-vs-bot, laboratory, local human-vs-human, bot-vs-bot)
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
    onBoardFlipChange: setIsFlipped,
    onGoHome: () => {
      setMobileMenuOpen(false);
      setIsAtHome(true);
    },
    onResetAuxiliaryState: () => {
      evalClearRef.current();
      reviewResetRef.current();
    },
  });

  const willSuspendSolo =
    gameModeController.gameMode === 'humanVsBot' && gameModeController.pendingModeChange === 'home';
  const willPrepareSolo =
    gameModeController.gameMode === 'humanVsBot' &&
    gameModeController.pendingModeChange === 'humanVsBot';

  const suspendCurrentSolo = (): boolean => {
    const snapshot = gameModeController.captureSoloMatch();
    if (snapshot && !saveSuspendedSoloMatch(snapshot)) {
      setSoloSaveFailed(true);
      return false;
    }
    if (snapshot) setSuspendedSolo(snapshot);
    setSoloSaveFailed(false);
    return true;
  };

  const confirmMatchTransition = () => {
    if (willPrepareSolo) {
      if (gameModeController.botDifficulty === 'custom') return;
      setMobileSheetOpen(false);
      setSoloDraft({
        side: gameModeController.playerSideChoice,
        difficulty: gameModeController.botDifficulty,
        control: gameModeController.timeControl,
      });
      gameModeController.cancelPendingModeChange();
      return;
    }
    if (!willSuspendSolo || suspendCurrentSolo()) gameModeController.confirmPendingModeChange();
  };

  const resumeSuspendedSolo = (): boolean => {
    if (!suspendedSolo || !clearSuspendedSoloMatch()) return false;
    if (!gameModeController.resumeSoloGame(suspendedSolo)) return false;
    setSuspendedSolo(null);
    setIsAtHome(false);
    return true;
  };

  // Active top-level screen (D11): home | setup | board
  const appScreen = soloDraft
    ? 'setup'
    : resolveAppScreen(isAtHome, gameModeController.gameMode, gameModeController.matchStatus);

  // 3. Engine Analysis & Evaluation Session (strictly limited to the active `board` screen)
  const engineAnalysis = useEngineAnalysis({
    currentGame: gameSession.currentGame,
    positionFens: gameSession.positionFens,
    enabled: shouldRunEngineOnScreen(appScreen),
  });

  // 3 bis. A hidden tab stops its analysis after a minute and gives the engine's
  // memory back after a quarter of an hour. On return, the analysis resumes on the
  // same worker after a stop, or loads a replacement after a release.
  useEngineIdleRelease({ restartAnalysis: engineAnalysis.restart });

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

  // Populate the cross-session callbacks now that all hooks exist. Runs
  // after every render; assignments are idempotent and fire no state update,
  // so this cannot loop. Until the first commit completes, the refs hold
  // no-op callbacks and are never invoked (user actions only).
  useEffect(() => {
    evalClearRef.current = engineAnalysis.clearEvalCache;
    evalLookupRef.current = engineAnalysis.getReliableEvaluationUpTo;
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

  const openDatabaseModal = useCallback(() => {
    setModalInitialTab('database');
    setIsImportModalOpen(true);
  }, []);

  const openImportModal = useCallback(() => {
    setModalInitialTab('import');
    setIsImportModalOpen(true);
  }, []);

  // Enter a mode directly from the landing screen (no live game is active on home)
  const handleSelectModeFromHome = (mode: GameMode) => {
    setIsAtHome(false);
    if (mode !== 'analysis') {
      gameModeController.selectMode(mode, true);
    }
  };

  // Handle loading new PGN from database or paste (also leaves home into analysis on success)
  const handleLoadPgn = (pgnString: string) => {
    return gameSession.loadPgn(pgnString, () => {
      setIsAtHome(false);
      gameModeController.resetModeState();
      engineAnalysis.clearEvalCache();
      gameReviewSession.resetGameReview();
    });
  };

  const handleSoloSideChange = (side: PlayerSideChoice) => {
    gameModeController.setPlayerSideChoice(side);
    if (side === 'black') {
      setIsFlipped(true);
    } else if (side === 'red') {
      setIsFlipped(false);
    }
  };

  const handleLabAidChange = (aid: AnalysisAid, on: boolean) => {
    setLabAids((current) => withAidSwitched(current, aid, on));
  };

  // Presentation data lives in game-mode; App only wires the active sessions.
  const isSolo = isSoloMode(gameModeController.gameMode);
  const isLab = gameModeController.gameMode === 'lab';
  // What the analysis engine thinks, on screen: none in a game played by a human,
  // the player's own switches in the laboratory
  const aids = aidsShownInMode(gameModeController.gameMode, { ...labAids, engineBanner: false });
  const { redPlayer, blackPlayer, redDisplayName, blackDisplayName, redClock, blackClock } =
    usePlayerDisplay({
      gameMode: gameModeController.gameMode,
      metadata: gameSession.parsedPgn.metadata,
      humanColor: gameModeController.actualHumanColor,
      botName: gameModeController.currentBotName,
      difficulty: gameModeController.currentDiffConfig,
      persona: gameModeController.currentBotPersona,
      botDifficulty: gameModeController.botDifficulty,
      isBotThinking: gameModeController.isBotThinking,
      currentTurn: gameSession.currentTurn,
      matchStatus: gameModeController.matchStatus,
      clock:
        gameModeController.gameMode === 'botVsBot' &&
        gameSession.parsedPgn.headers['TimeControl'] === '-'
          ? null
          : gameModeController.clock,
    });

  // Zero-scroll board shell (D11 / W-17): track desktop vs compact viewport and keep
  // the board SVG + compartments fitted to the stage's width and remaining height.
  const isDesktopViewport = useIsDesktopViewport();
  const canShowDetailedBanner =
    appScreen === 'board' && isDesktopViewport && gameModeController.gameMode === 'analysis';
  const isLandscapeMobile = useIsLandscapeMobile();
  let viewportVariant = 'portrait';
  if (isDesktopViewport) {
    viewportVariant = 'desktop';
  } else if (isLandscapeMobile) {
    viewportVariant = 'landscape';
  }
  const gameModeKey = [
    appScreen,
    viewportVariant,
    gameModeController.gameMode,
    gameSession.totalPlies,
    gameSession.currentPly,
    gameModeController.matchStatus,
    (canShowDetailedBanner ? showAnalysisBanner : aids.engineBanner) ? 1 : 0,
    aids.evaluationBar ? 1 : 0,
    gameReviewSession.isGameReviewBannerVisible ? 1 : 0,
  ].join(':');
  useBoardStageFit(boardStageRef, gameModeKey);

  const sharedModals = (
    <>
      {/* PGN Import Modal */}
      <PgnImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onLoadPgn={handleLoadPgn}
        initialTab={modalInitialTab}
      />

      <GeneralSettingsDialog
        isOpen={isGeneralSettingsOpen}
        onClose={() => setIsGeneralSettingsOpen(false)}
        analysisBanner={
          canShowDetailedBanner
            ? {
                enabled: showAnalysisBanner,
                onChange: (enabled) => {
                  setShowAnalysisBanner(enabled);
                  saveAnalysisBanner(enabled);
                },
              }
            : undefined
        }
        onOpenAppearance={() => {
          setIsGeneralSettingsOpen(false);
          openPopover();
        }}
        onOpenEngine={() => {
          setIsGeneralSettingsOpen(false);
          setIsSettingsModalOpen(true);
        }}
      />

      {/* Engine Settings Modal */}
      <EngineSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        currentSettings={engineAnalysis.engineSettings}
        onSave={engineAnalysis.updateEngineSettings}
        onReset={engineAnalysis.resetEngineSettings}
        engineSwitch={engineAnalysis.engineSwitch}
        onCancelSwitch={engineAnalysis.cancelEngineSwitch}
      />

      {/* License & Source Code Modal */}
      <LicenseModal isOpen={isLicenseModalOpen} onClose={() => setIsLicenseModalOpen(false)} />

      {/* Board & Piece Theme Selector Modal (opened from home or board controls) */}
      <ThemeSelector showTrigger={false} />
    </>
  );

  if (appScreen === 'home') {
    return (
      <>
        <HomeScreen
          onSelectMode={handleSelectModeFromHome}
          onResumeSolo={suspendedSolo ? resumeSuspendedSolo : undefined}
          onOpenDatabase={openDatabaseModal}
          onOpenImport={openImportModal}
          onOpenSettings={() => setIsGeneralSettingsOpen(true)}
          onOpenLicense={() => setIsLicenseModalOpen(true)}
        />
        {sharedModals}
      </>
    );
  }

  if (appScreen === 'setup' && modeUsesSetupScreen(gameModeController.gameMode)) {
    const startSetupGame = soloDraft
      ? () => {
          if (!suspendCurrentSolo()) return;
          gameModeController.setTimeControl(soloDraft.control);
          gameModeController.setPlayerSideChoice(soloDraft.side);
          gameModeController.setBotDifficulty(soloDraft.difficulty);
          gameModeController.startSoloGame(soloDraft.side, soloDraft.difficulty);
          setSoloDraft(null);
        }
      : gameModeController.gameMode === 'humanVsHumanLocal'
        ? gameModeController.startHumanVsHumanLocalGame
        : () => gameModeController.startSoloGame(gameModeController.playerSideChoice);

    return (
      <>
        <SetupScreen
          mode={gameModeController.gameMode}
          onGoHome={() => {
            if (soloDraft) {
              setSoloDraft(null);
              setSoloSaveFailed(false);
            } else gameModeController.requestGoHome();
          }}
          draftingSolo={soloDraft !== null}
          soloSaveNotice={
            soloDraft ? (soloSaveFailed ? 'failed' : suspendedSolo ? 'replace' : 'save') : undefined
          }
          playerSide={soloDraft?.side ?? gameModeController.playerSideChoice}
          onSideChange={
            soloDraft ? (side) => setSoloDraft({ ...soloDraft, side }) : handleSoloSideChange
          }
          difficulty={soloDraft?.difficulty ?? gameModeController.botDifficulty}
          onDifficultyChange={
            soloDraft
              ? (difficulty) => setSoloDraft({ ...soloDraft, difficulty })
              : gameModeController.setBotDifficulty
          }
          customSettings={gameModeController.customBotSettings}
          onOpenCustomSettings={() => gameModeController.setIsCustomDifficultyModalOpen(true)}
          soloPaceMs={gameModeController.soloResponsePaceMs}
          onSoloPaceChange={gameModeController.setSoloResponsePaceMs}
          timeControl={soloDraft?.control ?? gameModeController.timeControl}
          onTimeControlChange={
            soloDraft
              ? (control) => setSoloDraft({ ...soloDraft, control })
              : gameModeController.setTimeControl
          }
          engineMode={engineAnalysis.engineSettings.engineMode}
          onOpenAnalysisSettings={() => setIsGeneralSettingsOpen(true)}
          labAids={labAids}
          onLabAidChange={handleLabAidChange}
          isFallbackActive={engineAnalysis.isFallbackActive}
          onStartGame={startSetupGame}
          onStartSimulation={gameModeController.startBotVsBotGame}
        />
        <CustomDifficultyModal
          isOpen={gameModeController.isCustomDifficultyModalOpen}
          onClose={() => gameModeController.setIsCustomDifficultyModalOpen(false)}
          currentSettings={gameModeController.customBotSettings}
          onSave={gameModeController.setCustomBotSettings}
        />
        {sharedModals}
      </>
    );
  }

  // Mobile shell derived state for the fixed action bar (D11 / W-17).
  // A live simulation is "playing" while it runs; once it ends, the same
  // controls replay its moves instead of resuming a finished match.
  const isSimulationRunning =
    gameModeController.gameMode === 'botVsBot' && gameModeController.matchStatus === 'playing';
  const isPlaying = isSimulationRunning
    ? !gameModeController.isBotVsBotPaused
    : gameSession.isPlaying;
  // Pause / resume belongs to the simulation only while it runs.
  const togglePlay = isSimulationRunning
    ? gameModeController.toggleBotVsBotPause
    : gameSession.togglePlay;
  const canUndo =
    gameSession.currentPly > 0 &&
    (!isSolo || Math.max(0, gameSession.currentPly - 2) >= gameModeController.resumePly) &&
    gameSession.currentPly === gameSession.totalPlies &&
    !gameModeController.isBotThinking &&
    gameModeController.gameMode !== 'botVsBot' &&
    gameModeController.gameResult === null;
  const canOfferDraw =
    gameModeController.matchStatus === 'playing' &&
    (gameModeController.gameMode === 'humanVsHumanLocal' || gameSession.totalPlies > 0) &&
    !gameModeController.isBotThinking;
  const canClaim60 = gameModeController.canClaim60MovesDraw;
  // The controller owns the rule and the confirmation, so all three surfaces share it.
  const canResign = gameModeController.canResign;
  const requestResign = gameModeController.requestResign;
  // One command list for the three surfaces (desktop toolbar, desktop strip, mobile bar):
  // each lays it out its own way, none re-derives when a command exists.
  const boardCommands = boardCommandsFor({
    mode: gameModeController.gameMode,
    matchStatus: gameModeController.matchStatus,
    currentPly: gameSession.currentPly,
    totalPlies: gameSession.totalPlies,
    canUndo,
    canOfferDraw,
    canClaimDraw60: canClaim60,
    canResign,
    isReviewLoading: gameReviewSession.isReviewLoading,
  });
  const canFlipBoard = isBoardCommandEnabled(boardCommands, 'flip');
  const activeLabAidCount = Object.values(labAids).filter(Boolean).length;

  // Mobile fixed action bar (shared between portrait stack and landscape right column).
  const mobileActionBar = (
    <MobileBoardActionBar
      layout={isLandscapeMobile ? 'rail' : 'bar'}
      gameMode={gameModeController.gameMode}
      matchStatus={gameModeController.matchStatus}
      totalPlies={gameSession.totalPlies}
      isPlaying={isPlaying}
      commands={boardCommands}
      activeLabAidCount={activeLabAidCount}
      isReviewLoading={gameReviewSession.isReviewLoading}
      onFirst={gameSession.goToFirst}
      onPrev={gameSession.goToPrev}
      onNext={gameSession.goToNext}
      onLast={gameSession.goToLast}
      onTogglePlay={togglePlay}
      onUndo={gameModeController.handleUndo}
      onOfferDraw={gameModeController.handleOfferDraw}
      onClaim60MovesDraw={gameModeController.handleClaim60MovesDraw}
      onResign={requestResign}
      onRestart={
        gameModeController.gameMode === 'botVsBot'
          ? () => gameModeController.startBotVsBotGame()
          : gameModeController.handleRestart
      }
      onReconfigure={() => gameModeController.requestReconfigure()}
      onStartReview={gameReviewSession.startGameReview}
      onFlipBoard={handleFlip}
      onOpenSheet={(tab) => {
        setMobileSheetTab(tab);
        setMobileSheetOpen(true);
      }}
    />
  );

  return (
    <div
      data-screen={appScreen}
      className="app-shell bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row font-sans selection:bg-red-800 selection:text-white transition-colors duration-150"
    >
      {/* Mobile Top Navbar (mounted exclusively on viewports < lg to avoid duplicate testids) */}
      {!isDesktopViewport && (
        <header
          data-testid="mobile-header"
          className="lg:hidden bg-white/95 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shrink-0 pt-[var(--safe-top)] pl-[var(--safe-left)] pr-[var(--safe-right)]"
        >
          <div
            className={`${isLandscapeMobile ? 'h-11' : 'h-12'} px-2.5 flex items-center justify-between gap-2 min-w-0`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                data-testid="btn-mobile-menu"
                aria-label={t('ui.common.openMenu')}
                className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
                title={t('ui.common.openMenu')}
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-1.5 min-w-0">
                <picture className="shrink-0 flex items-center justify-center">
                  <source type="image/svg+xml" srcSet="/logo_circle.svg" />
                  <img
                    src="/logo_circle.png"
                    alt="Xiangqi Forge Logo"
                    className="w-7 h-7 object-contain shadow-sm rounded-full shrink-0"
                  />
                </picture>
                <div className="flex flex-col min-w-0">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight truncate">
                    Xiangqi Forge
                  </span>
                  <span className="hidden min-[360px]:inline text-[9px] font-chinese text-red-600 dark:text-red-400 leading-tight truncate">
                    象棋分析器
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span className="hidden min-[400px]:inline-block max-w-[7rem] truncate text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {GAME_MODES[gameModeController.gameMode]?.badgeLabel ?? ''}
              </span>
              {canFlipBoard && (
                <button
                  type="button"
                  data-testid="btn-flip-board"
                  data-view={isFlipped ? 'black' : 'red'}
                  data-flipped={isFlipped ? 'true' : 'false'}
                  onClick={handleFlip}
                  className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition-colors"
                  aria-label={t('gameControls.flipBoard')}
                  title={t('gameControls.flipBoard')}
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                data-testid="btn-mobile-sheet-options"
                onClick={() => {
                  setMobileSheetTab('options');
                  setMobileSheetOpen(true);
                }}
                className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition-colors"
                aria-label={t('ui.board.displayOptions')}
                title={t('ui.board.displayOptions')}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Left Sidebar */}
      <Sidebar
        currentMode={gameModeController.gameMode}
        onSelectMode={gameModeController.selectMode}
        onGoHome={() => gameModeController.requestGoHome()}
        onOpenDatabase={openDatabaseModal}
        onOpenImport={openImportModal}
        onOpenEngineSettings={() => setIsGeneralSettingsOpen(true)}
        onOpenLicense={() => setIsLicenseModalOpen(true)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <main
          className={`flex-1 max-w-7xl w-full mx-auto p-2 sm:p-3 lg:p-6 gap-2 sm:gap-3 lg:gap-5 items-stretch min-h-0 ${
            isLandscapeMobile ? 'flex flex-row' : 'flex flex-col lg:grid lg:grid-cols-12'
          }`}
        >
          {/* Left Column: Context Bar, Board & Evaluation Gauge (Cols 1..7) */}
          <section className="lg:col-span-7 flex flex-col gap-1.5 sm:gap-3 min-h-0 overflow-hidden flex-1">
            {/* Game Context Header (desktop inline; inside the Moves sheet on mobile) */}
            {isDesktopViewport && !isSolo && (
              <GameContextBar metadata={gameSession.parsedPgn.metadata} />
            )}

            {/* Game Review Banner (desktop inline; inside the Moves sheet on mobile) */}
            {isDesktopViewport &&
              gameModeController.gameMode === 'analysis' &&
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

            {/* Mobile compact eval strip (D11 / W-17): shown only when the engine banner aid is active */}
            {!isDesktopViewport && !isLandscapeMobile && aids.engineBanner && (
              <CompactEvalStrip
                evaluation={engineAnalysis.displayedEvaluation}
                engineStatus={engineAnalysis.engineStatus}
                onOpenDetails={() => {
                  setMobileSheetTab('analysis');
                  setMobileSheetOpen(true);
                }}
                onOpenSettings={() => {
                  setMobileSheetOpen(false);
                  setIsGeneralSettingsOpen(true);
                }}
              />
            )}

            <div
              data-testid="board-area"
              data-fen={gameSession.currentGame.getFen()}
              data-ply={gameSession.currentPly}
              ref={boardStageRef}
              className="board-stage flex-1 min-h-0 flex items-center justify-center gap-2 sm:gap-3 bg-white dark:bg-slate-900/50 p-2 sm:p-3 lg:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-xl transition-colors"
            >
              {/* Dynamic Vertical Eval Bar */}
              {aids.evaluationBar && (
                <div
                  className="board-eval-bar shrink-0"
                  style={{ height: 'var(--board-svg-h, min(420px, 50dvh))' }}
                >
                  <EvaluationBar
                    evaluation={engineAnalysis.displayedEvaluation}
                    isFlipped={isFlipped}
                  />
                </div>
              )}

              {/* Responsive Vector Xiangqi Board */}
              <div className="board-frame min-w-0 flex-1 min-h-0">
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
                  pvMove={
                    aids.bestMoveArrow
                      ? (engineAnalysis.positionEvaluation?.pvMoves?.[0] ?? null)
                      : null
                  }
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

          {/* Right Column: Metadata, Move List, Engine Stats & Graph (Cols 8..12) — desktop only */}
          {isDesktopViewport && (
            <section className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-y-auto overscroll-contain">
              {/* Board Tools Toolbar (Flip Board, Coordinates, Theme, Live Undo/Restart) */}
              <BoardToolbar
                isFlipped={isFlipped}
                onFlip={handleFlip}
                onOpenThemeSelector={openPopover}
                styleMode={styleMode}
                onUndo={gameModeController.handleUndo}
                onRestart={gameModeController.handleRestart}
                canUndo={canUndo}
                gameMode={gameModeController.gameMode}
                isSoloGame={gameModeController.isSoloGame}
                commands={boardCommands}
              />

              {/* Solo game (human-vs-bot, laboratory): setup and game controls panel */}
              {gameModeController.isSoloGame && (
                <SoloGamePanel
                  opponentChoice={isLab ? 'settings' : 'difficulties'}
                  playerSide={gameModeController.playerSideChoice}
                  onSideChange={handleSoloSideChange}
                  difficulty={gameModeController.botDifficulty}
                  onDifficultyChange={(diff) => {
                    gameModeController.setBotDifficulty(diff);
                  }}
                  customSettings={gameModeController.customBotSettings}
                  onOpenCustomSettings={() =>
                    gameModeController.setIsCustomDifficultyModalOpen(true)
                  }
                  onResign={requestResign}
                  onOfferDraw={gameModeController.handleOfferDraw}
                  onStartNewGame={() =>
                    gameModeController.startSoloGame(gameModeController.playerSideChoice)
                  }
                  onConfigureNewGame={() => gameModeController.requestReconfigure()}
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
                  onOpenAnalysisSettings={() => setIsGeneralSettingsOpen(true)}
                  aids={labAids}
                  onAidChange={handleLabAidChange}
                />
              )}

              {/* Engine banner: what the analysis engine reports about the position on the board.
                It describes that engine only, never the game, its players or the bot. */}
              {canShowDetailedBanner && showAnalysisBanner && (
                <EngineBanner
                  evaluation={engineAnalysis.displayedEvaluation}
                  engineStatus={engineAnalysis.engineStatus}
                  settings={engineAnalysis.engineSettings}
                  onOpenSettings={() => setIsGeneralSettingsOpen(true)}
                />
              )}

              {/* Dedicated Local human-vs-human Configuration & Game Controls Panel */}
              {gameModeController.gameMode === 'humanVsHumanLocal' && (
                <HumanVsHumanLocalPanel
                  matchStatus={gameModeController.matchStatus}
                  timeControl={gameModeController.timeControl}
                  onTimeControlChange={gameModeController.setTimeControl}
                  onStartGame={gameModeController.startHumanVsHumanLocalGame}
                  onResign={requestResign}
                  onOfferDraw={gameModeController.handleOfferDraw}
                  onDownloadPgn={handleDownloadPgn}
                  currentTurn={gameSession.currentTurn}
                  currentPly={gameSession.currentPly}
                  drawNotification={gameModeController.drawOfferNotification}
                  onConfigureNewGame={() => gameModeController.requestReconfigure()}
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
              <div className="flex flex-col gap-1.5 shrink-0">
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
                  <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {gameSession.totalPlies} {t('moveHistory.halfMoves')}
                  </span>
                </div>

                {/* Move Playback Navigation Controls (First, Prev, Play/Pause, Next, Last, Speed) */}
                <PlaybackControls
                  currentPly={gameSession.currentPly}
                  totalPlies={gameSession.totalPlies}
                  isPlaying={isPlaying}
                  playbackSpeed={gameSession.playbackSpeed}
                  onSpeedChange={gameSession.setPlaybackSpeed}
                  commands={boardCommands}
                  onFirst={gameSession.goToFirst}
                  onPrev={gameSession.goToPrev}
                  onTogglePlay={togglePlay}
                  gameMode={gameModeController.gameMode}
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
          )}

          {/* Mobile shell (D11 / W-17): fixed action bar + bottom sheet */}
          {!isDesktopViewport && (
            <>
              {isLandscapeMobile ? (
                <div className="w-[196px] sm:w-[216px] shrink-0 flex flex-col gap-2 min-h-0">
                  {aids.engineBanner && (
                    <CompactEvalStrip
                      evaluation={engineAnalysis.displayedEvaluation}
                      engineStatus={engineAnalysis.engineStatus}
                      onOpenDetails={() => {
                        setMobileSheetTab('analysis');
                        setMobileSheetOpen(true);
                      }}
                      onOpenSettings={() => {
                        setMobileSheetOpen(false);
                        setIsGeneralSettingsOpen(true);
                      }}
                    />
                  )}
                  {mobileActionBar}
                </div>
              ) : (
                <>
                  <MobileMoveStrip
                    mainLine={gameSession.parsedPgn.mainLine}
                    currentPly={gameSession.currentPly}
                    styleMode={styleMode}
                    onSelectPly={gameSession.goToPly}
                  />
                  {mobileActionBar}
                </>
              )}

              <MobileBoardSheet
                isOpen={mobileSheetOpen}
                activeTab={mobileSheetTab}
                onSelectTab={setMobileSheetTab}
                onClose={() => setMobileSheetOpen(false)}
                gameMode={gameModeController.gameMode}
                matchStatus={gameModeController.matchStatus}
                styleMode={styleMode}
                aids={aids}
                labAids={labAids}
                onLabAidChange={handleLabAidChange}
                onOpenAnalysisSettings={() => setIsGeneralSettingsOpen(true)}
                onReconfigure={() => gameModeController.requestReconfigure()}
                canOfferDraw={canOfferDraw}
                canClaim60MovesDraw={canClaim60}
                onOfferDraw={gameModeController.handleOfferDraw}
                parsedPgn={gameSession.parsedPgn}
                mainLine={gameSession.parsedPgn.mainLine}
                currentPly={gameSession.currentPly}
                totalPlies={gameSession.totalPlies}
                onSelectPly={gameSession.goToPly}
                onAnnotateMove={gameSession.annotateMove}
                playbackSpeed={gameSession.playbackSpeed}
                onSpeedChange={gameSession.setPlaybackSpeed}
                engineSettings={engineAnalysis.engineSettings}
                evalHistory={engineAnalysis.evalHistory}
                gameReviewData={gameReviewSession.gameReviewData}
                isGameReviewBannerVisible={gameReviewSession.isGameReviewBannerVisible}
                isReviewLoading={gameReviewSession.isReviewLoading}
                redName={redDisplayName}
                blackName={blackDisplayName}
                onStartReview={gameReviewSession.startGameReview}
                onOpenReviewSummary={() => gameReviewSession.setIsGameReviewModalOpen(true)}
                onDismissReviewBanner={() => gameReviewSession.setIsGameReviewBannerVisible(false)}
                onDownloadPgn={handleDownloadPgn}
                onOpenDatabase={openDatabaseModal}
                onOpenImport={openImportModal}
                canFlipBoard={canFlipBoard}
                isFlipped={isFlipped}
                onFlipBoard={handleFlip}
              />
            </>
          )}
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

      {sharedModals}

      {/* Resignation Confirmation Modal, shared by the desktop panel, the mobile bar and the local panel */}
      <ResignConfirmModal
        isOpen={gameModeController.pendingResign}
        onConfirm={gameModeController.confirmResign}
        onCancel={gameModeController.cancelResign}
      />

      {/* Interrupt Game Confirmation Modal when switching mode or returning home during live play */}
      <InterruptGameModal
        isOpen={gameModeController.pendingModeChange !== null}
        currentMode={gameModeController.gameMode}
        targetMode={gameModeController.pendingModeChange}
        draftingSolo={willPrepareSolo}
        soloSave={
          willSuspendSolo
            ? soloSaveFailed
              ? 'failed'
              : suspendedSolo
                ? 'replace'
                : 'save'
            : undefined
        }
        onConfirm={confirmMatchTransition}
        onCancel={() => {
          setSoloSaveFailed(false);
          gameModeController.cancelPendingModeChange();
        }}
      />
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
