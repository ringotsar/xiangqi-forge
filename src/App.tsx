/**
 * Composes the application shell and coordinates the active Xiangqi session.
 *
 * @remarks
 * This top-level component connects module hooks and UI surfaces; game rules,
 * engine protocols, and domain parsing remain within their respective modules.
 * The screens and windows live in `modules/app-shell/`; this file declares the
 * sessions and wires them to those components.
 *
 * The session graph is acyclic at declaration time:
 * `gameSession` → `gameModeController` → `engineAnalysis` → `gameReviewSession`
 * → `usePgnExport`. One link points the other way: the controller's "reset the
 * auxiliary state" action has to reach the engine and the review, which are
 * declared after it. That single link is a holder filled in a `useEffect`, never
 * during render — see `auxiliaryResetRef` below. Everything else is a plain
 * argument, so the order is visible to the compiler. `appScreen` still gates
 * `engineAnalysis` directly, with zero transient worker spawns on `home`/`setup`.
 *
 * @packageDocumentation
 */
import React, { useState, useCallback, useRef, useEffect, lazy, Suspense } from 'react';
import { useXiangqiGameSession } from './modules/xiangqi-core/useXiangqiGameSession';
import { useGameModeController } from './modules/game-mode/useGameModeController';
import { loadAnalysisBanner } from './modules/preferences/analysis-display-storage';
import { useEngineAnalysis } from './modules/engine/useEngineAnalysis';
import { useEngineIdleRelease } from './modules/engine/useEngineIdleRelease';
import { useGameReviewSession } from './modules/game-review/useGameReviewSession';
import {
  useIsDesktopViewport,
  useIsLandscapeMobile,
  useIsHeightLimitedLandscape,
  useBoardStageFit,
} from './modules/board-ui/useBoardViewport';
import { LanguageProvider } from './modules/i18n';
import { ThemeProvider } from './modules/theme';
import {
  BoardPieceThemeProvider,
  useBoardPieceTheme,
} from './modules/board-ui/board-theme-context';
import { ErrorBoundary } from './modules/board-ui/ErrorBoundary';
import { HomeScreen } from './modules/app-shell/HomeScreen';
import type { PlayerSideChoice } from './modules/solo-game';
import { usePgnExport } from './modules/pgn-export';
import { isUnlimitedTimeControl } from '@xiangqi-forge/core/time-control';
import {
  isSoloMode,
  usePlayerDisplay,
  aidsShownInMode,
  withAidSwitched,
  LAB_AIDS_AT_START,
  modeUsesSetupScreen,
  resolveAppScreen,
  shouldRunEngineOnScreen,
  type AnalysisAid,
  type AnalysisAidSwitches,
  type GameMode,
} from './modules/game-mode';
import { useAppWindows } from './modules/app-shell/useAppWindows';
import { useBoardCommandModel } from './modules/app-shell/useBoardCommandModel';
import { useHumanVsBotSuspense } from './modules/app-shell/useHumanVsBotSuspense';
import type { AppSessions } from './modules/app-shell/app-shell-types';
import { ScreenFallback } from './modules/app-shell/ScreenFallback';
import { MobileAppHeader } from './modules/app-shell/MobileAppHeader';
import { HumanVsBotResumeChoiceDialog } from './modules/app-shell/HumanVsBotResumeChoiceDialog';

// Screens reached by an action are requested at that moment, so a visitor who stays
// on the landing screen never downloads the board, the setup forms, the result
// windows or the shared dialogs. `HomeScreen` stays in the initial bundle on purpose:
// it *is* the first screen, so deferring it would add a round trip and save no byte.
// `ScreenFallback` covers the wait; the shared modals draw nothing while closed and
// are therefore mounted — and downloaded — only once one of them opens.
const BoardWorkspace = lazy(() =>
  import('./modules/app-shell/BoardWorkspace').then((module) => ({
    default: module.BoardWorkspace,
  })),
);
const Sidebar = lazy(() =>
  import('./modules/app-shell/Sidebar').then((module) => ({ default: module.Sidebar })),
);
const AppSharedModals = lazy(() =>
  import('./modules/app-shell/AppSharedModals').then((module) => ({
    default: module.AppSharedModals,
  })),
);
const SetupRoute = lazy(() =>
  import('./modules/app-shell/SetupRoute').then((module) => ({ default: module.SetupRoute })),
);
const MatchResultModals = lazy(() =>
  import('./modules/app-shell/MatchResultModals').then((module) => ({
    default: module.MatchResultModals,
  })),
);

const XiangqiForgeAppContent: React.FC = () => {
  const {
    currentBoardTheme,
    currentPieceTheme,
    styleMode,
    showCoordinates,
    openPopover,
    isPopoverOpen: isAppearanceOpen,
  } = useBoardPieceTheme();

  // Top-level screen state (D11 / W-15): boots on the zero-scroll landing screen
  const [isAtHome, setIsAtHome] = useState<boolean>(true);

  // Board orientation and analysis banner states
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showAnalysisBanner, setShowAnalysisBanner] = useState(loadAnalysisBanner);
  // The laboratory's switches, one per analysis aid; kept for the session, whatever the mode on screen
  const [labAids, setLabAids] = useState<AnalysisAidSwitches>(LAB_AIDS_AT_START);

  // Window, sidebar and mobile-sheet states of the shell
  const windows = useAppWindows();

  const boardStageRef = useRef<HTMLDivElement | null>(null);

  const handleFlip = useCallback(() => setIsFlipped((f) => !f), []);

  // The mode controller runs before the engine and the review, yet its "reset the
  // auxiliary state" action must reach both. That is the only cross-session link that
  // points forward, and it is held here: one mutable holder, filled after the commit
  // that created the two sessions, read only by user actions. Nothing is written
  // during render, so an abandoned render cannot leave a stale callback behind.
  // React 19.3.1 does export `useEffectEvent`, but an effect event may only be called from the
  // effects of the component that created it: it must not travel into another hook, which is
  // exactly what this link has to do. Hence the holder.
  const auxiliaryResetRef = useRef<{
    clearEvaluations: () => void;
    resetReview: () => void;
  } | null>(null);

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
      windows.setMobileMenuOpen(false);
      setIsAtHome(true);
    },
    onResetAuxiliaryState: () => {
      auxiliaryResetRef.current?.clearEvaluations();
      auxiliaryResetRef.current?.resetReview();
    },
  });

  // Drafts and suspended copies of humanVsBot matches across routes
  const humanVsBotSuspense = useHumanVsBotSuspense({
    gameModeController,
    setIsAtHome,
    setMobileSheetOpen: windows.setMobileSheetOpen,
  });

  // Active top-level screen (D11): home | setup | board
  const appScreen = humanVsBotSuspense.humanVsBotDraft
    ? 'setup'
    : resolveAppScreen(isAtHome, gameModeController.gameMode, gameModeController.matchStatus);

  // The saved-match toast only lives while staying on home: leaving for the
  // setup or a board consumes it, so it cannot resurrect on a later return
  // home (e.g. after a replacement game left before two plies, which wrote
  // no save). Landing home from a save sets it in the same batch, while the
  // screen is already 'home', so the notice itself is unaffected.
  const setSavedNoticePersona = humanVsBotSuspense.setSavedNoticePersona;
  useEffect(() => {
    if (appScreen !== 'home') setSavedNoticePersona(null);
  }, [appScreen, setSavedNoticePersona]);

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
    // No forward reference here: the controller already exists at this point.
    onReviewStarted: () => {
      gameModeController.clearGameOverModalTimer();
      gameModeController.setIsGameOverModalOpen(false);
      gameModeController.resetModeState();
    },
  });

  // Fill the forward link once both sessions exist. The dependency list is explicit, so
  // the compiler checks that the holder always points at the current callbacks; nothing
  // here updates state, so an extra run is free.
  useEffect(() => {
    auxiliaryResetRef.current = {
      clearEvaluations: engineAnalysis.clearEvalCache,
      resetReview: gameReviewSession.resetGameReview,
    };
  }, [engineAnalysis.clearEvalCache, gameReviewSession.resetGameReview]);

  // 5. Formatted PGN Export & Download Session
  const { currentPgnText, handleDownloadPgn } = usePgnExport({
    parsedPgn: gameSession.parsedPgn,
    currentPly: gameSession.currentPly,
    gameMode: gameModeController.gameMode,
    gameResult: gameModeController.gameResult,
  });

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
  const player = usePlayerDisplay({
    gameMode: gameModeController.gameMode,
    metadata: gameSession.parsedPgn.metadata,
    humanColor: gameModeController.actualHumanColor,
    botName: gameModeController.currentBotName,
    difficulty: gameModeController.currentDiffConfig,
    persona: gameModeController.currentBotPersona,
    isBotThinking: gameModeController.isBotThinking,
    // Colour signal of the *bot* engine kind (latched by OpponentEngine:
    // 'ok' | 'fallback' | 'rust'), not the analysis engine's fallback state.
    botEngineKinds: gameModeController.botMoveEngineKinds,
    currentTurn: gameSession.currentTurn,
    matchStatus: gameModeController.matchStatus,
    clock:
      isUnlimitedTimeControl(gameModeController.clock.control) ||
      (gameModeController.gameMode === 'botVsBot' &&
        gameSession.parsedPgn.headers['TimeControl'] === '-')
        ? null
        : gameModeController.clock,
  });

  // Zero-scroll board shell (D11 / W-17): track desktop vs compact viewport and keep
  // the board SVG + compartments fitted to the stage's width and remaining height.
  const isDesktopViewport = useIsDesktopViewport();
  const canShowDetailedBanner =
    appScreen === 'board' && isDesktopViewport && gameModeController.gameMode === 'analysis';
  const isLandscapeMobile = useIsLandscapeMobile();
  const isHeightLimitedLandscape = useIsHeightLimitedLandscape();
  let viewportVariant = 'portrait';
  if (isDesktopViewport) {
    viewportVariant = 'desktop';
  } else if (isLandscapeMobile) {
    viewportVariant = 'landscape';
  }
  const bannerVisible = canShowDetailedBanner ? showAnalysisBanner : aids.engineBanner;
  const gameModeKey = [
    appScreen,
    viewportVariant,
    isHeightLimitedLandscape ? 'side' : 'stacked',
    gameModeController.gameMode,
    gameSession.totalPlies,
    gameSession.currentPly,
    gameModeController.matchStatus,
    bannerVisible ? 1 : 0,
    aids.evaluationBar ? 1 : 0,
    showCoordinates ? 1 : 0,
    gameReviewSession.isGameReviewBannerVisible ? 1 : 0,
  ].join(':');
  useBoardStageFit(boardStageRef, gameModeKey);

  // Play/undo/draw/resign model shared by the three board surfaces
  const commands = useBoardCommandModel({
    gameSession,
    gameModeController,
    engineAnalysis,
    gameReviewSession,
    isSolo,
    labAids,
  });

  const sessions: AppSessions = {
    gameSession,
    gameModeController,
    engineAnalysis,
    gameReviewSession,
  };

  // The five shared windows draw nothing while closed, so nothing is mounted and
  // nothing is downloaded until one of them is asked for. Every consumer renders
  // this value, so the gate is decided once, here.
  const anySharedWindowOpen =
    windows.isImportModalOpen ||
    windows.isGeneralSettingsOpen ||
    windows.isSettingsModalOpen ||
    windows.isLicenseModalOpen ||
    isAppearanceOpen;

  const sharedModals = anySharedWindowOpen ? (
    <Suspense fallback={<span data-testid="windows-loading" hidden />}>
      <AppSharedModals
        windows={windows}
        engineAnalysis={engineAnalysis}
        onLoadPgn={handleLoadPgn}
        canShowDetailedBanner={canShowDetailedBanner}
        showAnalysisBanner={showAnalysisBanner}
        setShowAnalysisBanner={setShowAnalysisBanner}
        onOpenAppearance={openPopover}
      />
    </Suspense>
  ) : null;

  if (appScreen === 'home') {
    return (
      <>
        <HomeScreen
          onSelectMode={handleSelectModeFromHome}
          savedNoticePersona={humanVsBotSuspense.savedNoticePersona}
          onDiscardSavedNotice={humanVsBotSuspense.discardSavedNotice}
          onDismissSavedNotice={() => humanVsBotSuspense.setSavedNoticePersona(null)}
          onOpenDatabase={windows.openDatabaseModal}
          onOpenImport={windows.openImportModal}
          onOpenSettings={() => windows.setIsGeneralSettingsOpen(true)}
          onOpenLicense={() => windows.setIsLicenseModalOpen(true)}
        />
        {sharedModals}
      </>
    );
  }

  const resumeChoiceDialog = humanVsBotSuspense.resumeChoiceRequest ? (
    <HumanVsBotResumeChoiceDialog
      suspended={humanVsBotSuspense.resumeChoiceRequest.suspended}
      onContinue={humanVsBotSuspense.chooseResumeChoiceContinue}
      onNewGame={humanVsBotSuspense.chooseResumeChoiceNewGame}
      onCancel={humanVsBotSuspense.cancelResumeChoice}
    />
  ) : null;

  if (appScreen === 'setup' && modeUsesSetupScreen(gameModeController.gameMode)) {
    return (
      <>
        <Suspense fallback={<ScreenFallback />}>
          <SetupRoute
            mode={gameModeController.gameMode}
            sessions={sessions}
            windows={windows}
            humanVsBotSuspense={humanVsBotSuspense}
            onSoloSideChange={handleSoloSideChange}
            labAids={labAids}
            onLabAidChange={handleLabAidChange}
            sharedModals={sharedModals}
          />
        </Suspense>
        {resumeChoiceDialog}
      </>
    );
  }

  return (
    <div
      data-screen={appScreen}
      className="app-shell bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row font-sans selection:bg-red-800 selection:text-white transition-colors duration-150"
    >
      <MobileAppHeader
        isDesktopViewport={isDesktopViewport}
        isLandscapeMobile={isLandscapeMobile}
        gameMode={gameModeController.gameMode}
        canFlipBoard={commands.canFlipBoard}
        isFlipped={isFlipped}
        onFlip={handleFlip}
        onOpenMenu={() => windows.setMobileMenuOpen(true)}
      />

      {/* The sidebar, the workspace and the result windows are all fetched on
          demand; one boundary covers the board screen so the wait has a shape. */}
      <Suspense fallback={<ScreenFallback />}>
        <Sidebar
          currentMode={gameModeController.gameMode}
          onSelectMode={gameModeController.selectMode}
          onGoHome={() => gameModeController.requestGoHome()}
          onOpenDatabase={windows.openDatabaseModal}
          onOpenImport={windows.openImportModal}
          onOpenEngineSettings={() => windows.setIsGeneralSettingsOpen(true)}
          onOpenLicense={() => windows.setIsLicenseModalOpen(true)}
          isCollapsed={windows.isSidebarCollapsed}
          onToggleCollapse={windows.toggleSidebar}
          mobileOpen={windows.mobileMenuOpen}
          onCloseMobile={() => windows.setMobileMenuOpen(false)}
        />

        <BoardWorkspace
          sessions={sessions}
          windows={windows}
          player={player}
          aids={aids}
          labAids={labAids}
          onLabAidChange={handleLabAidChange}
          onSoloSideChange={handleSoloSideChange}
          isDesktopViewport={isDesktopViewport}
          isLandscapeMobile={isLandscapeMobile}
          isHeightLimitedLandscape={isHeightLimitedLandscape}
          isSolo={isSolo}
          isLab={isLab}
          canShowDetailedBanner={canShowDetailedBanner}
          showAnalysisBanner={showAnalysisBanner}
          isFlipped={isFlipped}
          onFlip={handleFlip}
          boardStageRef={boardStageRef}
          boardCommands={commands.boardCommands}
          canFlipBoard={commands.canFlipBoard}
          canUndo={commands.canUndo}
          isPlaying={commands.isPlaying}
          togglePlay={commands.togglePlay}
          canOfferDraw={commands.canOfferDraw}
          canClaim60={commands.canClaim60}
          activeLabAidCount={commands.activeLabAidCount}
          onLeaveHumanVsBot={humanVsBotSuspense.leaveHumanVsBotMatch}
          humanVsBotSaveFailed={humanVsBotSuspense.humanVsBotSaveFailed}
          onClearHumanVsBotSaveFailed={() => humanVsBotSuspense.setHumanVsBotSaveFailed(false)}
          onDownloadPgn={handleDownloadPgn}
          styleMode={styleMode}
          currentBoardTheme={currentBoardTheme}
          currentPieceTheme={currentPieceTheme}
          showCoordinates={showCoordinates}
        />

        {resumeChoiceDialog}

        <MatchResultModals
          sessions={sessions}
          humanVsBotSuspense={humanVsBotSuspense}
          player={player}
          isSolo={isSolo}
          currentPgnText={currentPgnText}
          onDownloadPgn={handleDownloadPgn}
          sharedModals={sharedModals}
        />
      </Suspense>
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
