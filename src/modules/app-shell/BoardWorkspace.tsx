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
import { MatchStatus } from '@xiangqi-forge/core/game-mode';
import { Sparkles } from 'lucide-react';
import { useI18n } from '../i18n';
import { XiangqiBoard } from '../board-ui/XiangqiBoard';
import { EvaluationBar } from '../board-ui/EvaluationBar';
import { EvaluationGraph } from '../board-ui/EvaluationGraph';
import { MoveHistoryTable } from '../board-ui/MoveHistoryTable';
import { PlaybackControls, BoardToolbar } from '../board-ui/GameControls';
import { GameContextBar } from '../board-ui/GameContextBar';
import { EngineBanner } from '../board-ui/EngineBanner';
import { CompactEvalStrip } from '../board-ui/CompactEvalStrip';
import { MobileBoardActionBar } from '../board-ui/MobileBoardActionBar';
import { MobilePauseVeil } from '../board-ui/MobilePauseVeil';
import { MobileMoveStrip } from '../board-ui/MobileMoveStrip';
import { MobileBoardSheet } from './MobileBoardSheet';
import { boardCommandsFor } from '../board-ui/board-commands';
import {
  useBoardPieceTheme,
  type BoardPieceThemeContextValue,
} from '../board-ui/board-theme-context';
import { GameReviewBanner } from '../game-review';
import { SoloGamePanel, type PlayerSideChoice } from '../solo-game';
import {
  HumanVsHumanLocalPanel,
  LabAnalysisPanel,
  usePlayerDisplay,
  type AnalysisAid,
  type AnalysisAidSwitches,
} from '../game-mode';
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
      onPauseToggle={gameModeController.toggleSoloPause}
      isSoloPaused={gameModeController.isSoloPaused}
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
  const landscapeRailContent = (
    <div className="flex min-h-0 flex-col gap-2">
      {landscapeEvalStrip}
      {mobileActionBar}
    </div>
  );
  const isMergedLandscapeRail = isLandscapeMobile && isHeightLimitedLandscape;

  return (
    <>
      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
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
              className={`board-stage relative flex flex-1 min-h-0 items-center justify-center gap-2 sm:gap-3 ${
                gameModeController.isSoloPaused ? 'pointer-events-none' : ''
              }`}
            >
              {gameModeController.isSoloPaused &&
                gameModeController.gameMode === 'humanVsBot' &&
                gameModeController.matchStatus === 'playing' && (
                  <MobilePauseVeil onResume={gameModeController.toggleSoloPause} />
                )}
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
                onFlip={onFlip}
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
                  onSideChange={onSoloSideChange}
                  difficulty={gameModeController.botDifficulty}
                  onDifficultyChange={(diff) => {
                    gameModeController.setBotDifficulty(diff);
                  }}
                  customSettings={gameModeController.customBotSettings}
                  onOpenCustomSettings={() =>
                    gameModeController.setIsCustomDifficultyModalOpen(true)
                  }
                  onResign={gameModeController.requestResign}
                  onOfferDraw={gameModeController.handleOfferDraw}
                  onStartNewGame={() =>
                    gameModeController.startSoloGame(gameModeController.playerSideChoice)
                  }
                  onConfigureNewGame={() => gameModeController.requestReconfigure()}
                  onDownloadPgn={onDownloadPgn}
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
                  onAidChange={onLabAidChange}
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
                  onResign={gameModeController.requestResign}
                  onOfferDraw={gameModeController.handleOfferDraw}
                  onDownloadPgn={onDownloadPgn}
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
                <div className="flex items-center justify-between px-1 text-xs text-text-secondary font-semibold">
                  <div className="flex items-center gap-2">
                    <span>{t('moveHistory.title')}</span>
                    {gameSession.totalPlies > 0 && (
                      <button
                        onClick={gameReviewSession.startGameReview}
                        data-testid="btn-start-game-review-table"
                        aria-label={t('ui.app.reviewTitle')}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-badge-warm hover:bg-surface-card-hover border border-border-badge-warm text-[11px] font-bold text-text-primary shadow-2xs transition-all active:scale-95"
                        title={t('ui.app.reviewTooltip')}
                      >
                        <Sparkles className="w-3 h-3 text-brand-cinnabar" />
                        <span>{t('ui.app.review')}</span>
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-text-secondary">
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
              {isLandscapeMobile && !isMergedLandscapeRail ? (
                <div className="w-[196px] sm:w-[216px] shrink-0 flex flex-col gap-2 min-h-0">
                  {landscapeEvalStrip}
                  {mobileActionBar}
                </div>
              ) : isLandscapeMobile ? null : (
                <>
                  <MobileMoveStrip
                    mainLine={gameSession.parsedPgn.mainLine}
                    currentPly={gameSession.currentPly}
                    styleMode={styleMode}
                    onSelectPly={gameSession.goToPly}
                    onOpenMoveList={() => {
                      setMobileSheetTab('moves');
                      setMobileSheetOpen(true);
                    }}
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
                onLabAidChange={onLabAidChange}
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
                onDownloadPgn={onDownloadPgn}
                onOpenDatabase={windows.openDatabaseModal}
                onOpenImport={windows.openImportModal}
                canFlipBoard={canFlipBoard}
                isFlipped={isFlipped}
                onFlipBoard={onFlip}
              />
            </>
          )}
        </main>
      </div>
    </>
  );
}
