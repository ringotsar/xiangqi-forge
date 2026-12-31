/**
 * Board workspace of the shell: board stage, desktop side column and mobile
 * action bar, strip and sheet.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged (`AGENTS.md` §5.12: the
 * surfaces lay out the shared command list, none re-derives a condition). The
 * component receives the four wired sessions and the window states as props;
 * `App.tsx` keeps declaring the sessions (`AGENTS.md` §5.10).
 *
 * @packageDocumentation
 */
import { useEffect, useRef } from 'react';
import { MatchStatus } from '@xiangqi-forge/core/game-mode';
import { X } from 'lucide-react';
import { useI18n } from '../i18n';
import { XiangqiBoard } from '../board-ui/XiangqiBoard';
import { EvaluationBar } from '../board-ui/EvaluationBar';
import { GameContextBar } from '../board-ui/GameContextBar';
import { CompactEvalStrip } from '../board-ui/CompactEvalStrip';
import { BoardSideColumn } from './BoardSideColumn';
import { MobileBoardActionBar } from '../board-ui/MobileBoardActionBar';
import { HumanVsBotPauseDialog } from '../board-ui/HumanVsBotPauseDialog';
import { MobileMoveStrip } from '../board-ui/MobileMoveStrip';
import { MobileBoardSheet } from './MobileBoardSheet';
import { boardCommandsFor } from '../board-ui/board-commands';
import {
  useBoardPieceTheme,
  type BoardPieceThemeContextValue,
} from '../board-ui/board-theme-context';
import { GameReviewBanner } from '../game-review';
import type { PlayerSideChoice } from '../solo-game';
import { usePlayerDisplay, type AnalysisAid, type AnalysisAidSwitches } from '../game-mode';
import type { AppSessions, AppWindows, BoardStageRef } from './app-shell-types';

type PlayerDisplay = ReturnType<typeof usePlayerDisplay>;

/** Props of {@link BoardWorkspace}: the wired sessions, windows and view flags. */
export interface BoardWorkspaceProps {
  sessions: AppSessions;
  windows: AppWindows;
  player: PlayerDisplay;
  aids: {
    evaluationBar: boolean;
    evaluationGraph: boolean;
    bestMoveArrow: boolean;
    engineBanner: boolean;
  };
  labAids: AnalysisAidSwitches;
  onLabAidChange: (aid: AnalysisAid, on: boolean) => void;
  onSoloSideChange: (side: PlayerSideChoice) => void;
  isDesktopViewport: boolean;
  isLandscapeMobile: boolean;
  isHeightLimitedLandscape: boolean;
  isSolo: boolean;
  isLab: boolean;
  canShowDetailedBanner: boolean;
  showAnalysisBanner: boolean;
  isFlipped: boolean;
  onFlip: () => void;
  boardStageRef: BoardStageRef;
  boardCommands: ReturnType<typeof boardCommandsFor>;
  canFlipBoard: boolean;
  canUndo: boolean;
  isPlaying: boolean;
  togglePlay: () => void;
  canOfferDraw: boolean;
  canClaim60: boolean;
  activeLabAidCount: number;
  /** Saves the live humanVsBot match into its bot's slot and returns home (PMB-07 Quitter). */
  onLeaveHumanVsBot: () => boolean;
  /** True after a failed save: the board shows the failure alert until dismissed. */
  humanVsBotSaveFailed: boolean;
  onClearHumanVsBotSaveFailed: () => void;
  onDownloadPgn: () => void;
  styleMode: BoardPieceThemeContextValue['styleMode'];
  currentBoardTheme: BoardPieceThemeContextValue['currentBoardTheme'];
  currentPieceTheme: BoardPieceThemeContextValue['currentPieceTheme'];
  showCoordinates: BoardPieceThemeContextValue['showCoordinates'];
}

/** The board stage and the desktop and mobile shells around it. */
export function BoardWorkspace({
  sessions,
  windows,
  player,
  aids,
  labAids,
  onLabAidChange,
  onSoloSideChange,
  isDesktopViewport,
  isLandscapeMobile,
  isHeightLimitedLandscape,
  isSolo,
  isLab,
  canShowDetailedBanner,
  showAnalysisBanner,
  isFlipped,
  onFlip,
  boardStageRef,
  boardCommands,
  canFlipBoard,
  canUndo,
  isPlaying,
  togglePlay,
  canOfferDraw,
  canClaim60,
  activeLabAidCount,
  onLeaveHumanVsBot,
  humanVsBotSaveFailed,
  onClearHumanVsBotSaveFailed,
  onDownloadPgn,
  styleMode,
  currentBoardTheme,
  currentPieceTheme,
  showCoordinates,
}: BoardWorkspaceProps) {
  const { t } = useI18n();
  const { openPopover } = useBoardPieceTheme();
  const { gameSession, gameModeController, engineAnalysis, gameReviewSession } = sessions;
  const {
    setIsGeneralSettingsOpen,
    mobileSheetOpen,
    setMobileSheetOpen,
    mobileSheetTab,
    setMobileSheetTab,
  } = windows;
  const { redPlayer, blackPlayer, redDisplayName, blackDisplayName, redClock, blackClock } = player;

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
      onPauseToggle={gameModeController.toggleHumanVsBotPause}
      isHumanVsBotPaused={gameModeController.isHumanVsBotPaused}
      onLeave={() => {
        onLeaveHumanVsBot();
      }}
      onOfferDraw={gameModeController.handleOfferDraw}
      onClaim60MovesDraw={gameModeController.handleClaim60MovesDraw}
      onResign={gameModeController.requestResign}
      onRestart={
        gameModeController.gameMode === 'botVsBot'
          ? () => gameModeController.startBotVsBotGame()
          : gameModeController.handleRestart
      }
      onReconfigure={() => gameModeController.requestReconfigure()}
      onStartReview={gameReviewSession.startGameReview}
      onOpenSheet={(tab) => {
        setMobileSheetTab(tab);
        setMobileSheetOpen(true);
      }}
    />
  );

  // Landscape phone: compartments, compact eval strip and action rail share
  // ONE right-hand column beside the board (user capture, 2026-12-28) — no
  // separate rail column next to the compartments anymore. The strip/bar
  // travel into XiangqiBoard's side column via `sideColumnContent`.
  const landscapeEvalStrip = aids.engineBanner ? (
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
  ) : null;
  const canLeaveHumanVsBot =
    gameModeController.gameMode === 'humanVsBot' && gameModeController.botDifficulty !== 'custom';

  const isHumanVsBotPaused =
    gameModeController.isHumanVsBotPaused &&
    gameModeController.gameMode === 'humanVsBot' &&
    gameModeController.matchStatus === 'playing';

  // While paused, the pause dialog itself carries the save-failure alert:
  // this workspace copy sits inert behind it.
  const humanVsBotSaveAlert =
    !isHumanVsBotPaused && humanVsBotSaveFailed ? (
      <div
        role="alert"
        data-testid="humanVsBot-save-failed-alert"
        className="flex items-center gap-2 rounded-xl border border-border-danger bg-surface-danger px-3 py-1.5 text-sm font-bold text-text-danger"
      >
        <span className="flex-1">{t('interruptModal.suspendHumanVsBotError')}</span>
        <button
          type="button"
          aria-label={t('ui.common.close')}
          onClick={onClearHumanVsBotSaveFailed}
          className="flex min-h-11 min-w-11 items-center justify-center"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    ) : null;

  // A save failure already shown inside the pause dialog must not resurface
  // at the next pause: resuming clears the flag (the workspace copy of the
  // alert is not mounted in the desktop column).
  const wasHumanVsBotPausedRef = useRef(isHumanVsBotPaused);
  useEffect(() => {
    const wasPaused = wasHumanVsBotPausedRef.current;
    wasHumanVsBotPausedRef.current = isHumanVsBotPaused;
    if (wasPaused && !isHumanVsBotPaused) onClearHumanVsBotSaveFailed();
  }, [isHumanVsBotPaused, onClearHumanVsBotSaveFailed]);

  const landscapeRailContent = (
    <div className="flex min-h-0 flex-col gap-2">
      {landscapeEvalStrip}
      {humanVsBotSaveAlert}
      {mobileActionBar}
    </div>
  );
  const isMergedLandscapeRail = isLandscapeMobile && isHeightLimitedLandscape;

  return (
    <>
      {/* Main Content Workspace */}
      <div className="relative flex-1 flex flex-col min-w-0 min-h-0">
        <div inert={isHumanVsBotPaused} className="flex flex-1 flex-col min-h-0">
          <main
            className={`flex-1 max-w-7xl w-full mx-auto px-0 py-2 sm:px-0 sm:py-3 lg:p-6 gap-2 sm:gap-3 lg:gap-5 items-stretch min-h-0 ${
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

              {/* No stage card (user request, 2026-12-27): board and compartments
                are drawn directly on the app background — the padding and border
                it carried now go to the fitted SVG height. */}
              <div
                data-testid="board-area"
                data-fen={gameSession.currentGame.getFen()}
                data-ply={gameSession.currentPly}
                ref={boardStageRef}
                className="board-stage relative flex flex-1 min-h-0 items-center justify-center gap-2 sm:gap-3"
              >
                {/* Responsive Vector Xiangqi Board (the eval bar now rides
                  beside the board inside XiangqiBoard, so stacked
                  compartments span its width too — 2026-12-29). */}
                <div
                  className="board-frame min-w-0 flex-1 min-h-0"
                  // Side layout: the frame must also hold the right-hand
                  // compartments column, beyond the usual 520px board cap.
                  style={isHeightLimitedLandscape ? { maxWidth: '800px' } : undefined}
                >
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
                    compartmentsLayout={isHeightLimitedLandscape ? 'side' : 'stacked'}
                    sideColumnContent={isMergedLandscapeRail ? landscapeRailContent : undefined}
                    evaluationBar={
                      aids.evaluationBar ? (
                        <div
                          className="board-eval-bar shrink-0"
                          style={{ height: 'var(--board-svg-h, min(420px, 50dvh))' }}
                        >
                          <EvaluationBar
                            evaluation={engineAnalysis.displayedEvaluation}
                            isFlipped={isFlipped}
                          />
                        </div>
                      ) : undefined
                    }
                    lastMove={gameSession.lastMove}
                    pvMove={
                      aids.bestMoveArrow
                        ? (engineAnalysis.positionEvaluation?.pvMoves?.[0] ?? null)
                        : null
                    }
                    isInCheck={gameSession.isInCheck}
                    activeTurn={gameSession.currentTurn}
                    gameEnded={gameModeController.matchStatus === MatchStatus.ENDED}
                    isPaused={gameModeController.isHumanVsBotPaused}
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
              <BoardSideColumn
                sessions={sessions}
                windows={windows}
                isLab={isLab}
                isFlipped={isFlipped}
                onFlip={onFlip}
                onOpenThemeSelector={openPopover}
                styleMode={styleMode}
                canUndo={canUndo}
                boardCommands={boardCommands}
                aids={aids}
                labAids={labAids}
                onLabAidChange={onLabAidChange}
                onSoloSideChange={onSoloSideChange}
                canShowDetailedBanner={canShowDetailedBanner}
                showAnalysisBanner={showAnalysisBanner}
                isPlaying={isPlaying}
                togglePlay={togglePlay}
                onDownloadPgn={onDownloadPgn}
                isHumanVsBotPaused={gameModeController.isHumanVsBotPaused}
              />
            )}

            {/* Mobile shell (D11 / W-17): fixed action bar + bottom sheet */}
            {!isDesktopViewport && (
              <>
                {isLandscapeMobile && !isMergedLandscapeRail ? (
                  <div className="w-[196px] sm:w-[216px] shrink-0 flex flex-col gap-2 min-h-0">
                    {landscapeEvalStrip}
                    {humanVsBotSaveAlert}
                    {mobileActionBar}
                  </div>
                ) : isLandscapeMobile ? null : (
                  <>
                    <MobileMoveStrip
                      isPaused={gameModeController.isHumanVsBotPaused}
                      mainLine={gameSession.parsedPgn.mainLine}
                      currentPly={gameSession.currentPly}
                      styleMode={styleMode}
                      onSelectPly={gameSession.goToPly}
                      onOpenMoveList={() => {
                        setMobileSheetTab('moves');
                        setMobileSheetOpen(true);
                      }}
                    />
                    {humanVsBotSaveAlert}
                    {mobileActionBar}
                  </>
                )}
              </>
            )}
          </main>
        </div>
        {isHumanVsBotPaused && (
          <HumanVsBotPauseDialog
            onResume={gameModeController.toggleHumanVsBotPause}
            saveFailed={humanVsBotSaveFailed}
            onDismissSaveFailed={onClearHumanVsBotSaveFailed}
            resumeClockFailed={gameModeController.humanVsBotResumeClockFailed}
            onDismissResumeClockFailed={gameModeController.clearHumanVsBotResumeClockFailed}
            onQuit={() => {
              onLeaveHumanVsBot();
            }}
            quitDisabled={!canLeaveHumanVsBot}
            quitDisabledReason={
              canLeaveHumanVsBot ? undefined : t('ui.board.quitCustomUnavailable')
            }
            onOpenSettings={() => {
              // The options sheet only exists below the desktop viewport;
              // on wider viewports the same consultation opens the general
              // settings dialog instead (the sheet would never mount).
              if (isDesktopViewport) {
                setIsGeneralSettingsOpen(true);
              } else {
                setMobileSheetTab('options');
                setMobileSheetOpen(true);
              }
            }}
          />
        )}
        {!isDesktopViewport && (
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
            onLabAidChange={onLabAidChange}
            onOpenAnalysisSettings={() => setIsGeneralSettingsOpen(true)}
            isHumanVsBotPaused={gameModeController.isHumanVsBotPaused}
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
            onDownloadPgn={onDownloadPgn}
            onOpenDatabase={windows.openDatabaseModal}
            onOpenImport={windows.openImportModal}
            canFlipBoard={canFlipBoard}
            isFlipped={isFlipped}
            onFlipBoard={onFlip}
          />
        )}
      </div>
    </>
  );
}
