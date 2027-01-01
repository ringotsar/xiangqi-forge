/**
 * Desktop right column of the board workspace (extracted for the 500-line
 * cap of `BoardWorkspace`): board tools toolbar, mode panels, engine banner,
 * evaluation graph and the move list with playback controls.
 *
 * @packageDocumentation
 */
import { Sparkles } from 'lucide-react';
import { useI18n } from '../i18n';
import { BoardToolbar } from '../board-ui/BoardToolbar';
import { PlaybackControls } from '../board-ui/PlaybackControls';
import { EngineBanner } from '../board-ui/EngineBanner';
import { EvaluationGraph } from '../board-ui/EvaluationGraph';
import { MoveHistoryTable } from '../board-ui/MoveHistoryTable';
import { boardCommandsFor } from '../board-ui/board-commands';
import type { BoardPieceThemeContextValue } from '../board-ui/board-theme-context';
import { SoloGamePanel, type PlayerSideChoice } from '../solo-game';
import {
  HumanVsHumanLocalPanel,
  LabAnalysisPanel,
  type AnalysisAid,
  type AnalysisAidSwitches,
} from '../game-mode';
import type { AppSessions, AppWindows } from './app-shell-types';

/** Props of {@link BoardSideColumn}: sessions, windows and view flags. */
export interface BoardSideColumnProps {
  sessions: AppSessions;
  windows: AppWindows;
  isLab: boolean;
  isFlipped: boolean;
  onFlip: () => void;
  onOpenThemeSelector: () => void;
  styleMode: BoardPieceThemeContextValue['styleMode'];
  canUndo: boolean;
  boardCommands: ReturnType<typeof boardCommandsFor>;
  aids: { evaluationGraph: boolean };
  labAids: AnalysisAidSwitches;
  onLabAidChange: (aid: AnalysisAid, on: boolean) => void;
  onSoloSideChange: (side: PlayerSideChoice) => void;
  canShowDetailedBanner: boolean;
  showAnalysisBanner: boolean;
  isPlaying: boolean;
  togglePlay: () => void;
  onDownloadPgn: () => void;
  /** True while a humanVsBot match is paused: the move history is inert. */
  isHumanVsBotPaused?: boolean | undefined;
}

/** Desktop-only right column: tools, mode panels, banner, graph and moves. */
export function BoardSideColumn({
  sessions,
  windows,
  isLab,
  isFlipped,
  onFlip,
  onOpenThemeSelector,
  styleMode,
  canUndo,
  boardCommands,
  aids,
  labAids,
  onLabAidChange,
  onSoloSideChange,
  canShowDetailedBanner,
  showAnalysisBanner,
  isPlaying,
  togglePlay,
  onDownloadPgn,
  isHumanVsBotPaused = false,
}: BoardSideColumnProps) {
  const { t } = useI18n();
  const { gameSession, gameModeController, engineAnalysis, gameReviewSession } = sessions;
  const { setIsGeneralSettingsOpen } = windows;

  return (
    <section className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-y-auto overscroll-contain">
      {/* Board Tools Toolbar (Flip Board, Coordinates, Theme, Live Undo/Restart) */}
      <BoardToolbar
        isFlipped={isFlipped}
        onFlip={onFlip}
        onOpenThemeSelector={onOpenThemeSelector}
        styleMode={styleMode}
        onUndo={gameModeController.handleUndo}
        onRestart={gameModeController.handleRestart}
        canUndo={canUndo}
        gameMode={gameModeController.gameMode}
        isSoloGame={gameModeController.isSoloGame}
        commands={boardCommands}
      />

      {/* Solo game (human-vs-bot, laboratory): setup and game controls panel.
          onStartNewGame only feeds the panel's lobby branch, never rendered on
          the board screen; Nouvelle partie opens setup via onConfigureNewGame,
          where Démarrer triggers the resume choice (round-2 review B1bis). */}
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
          onOpenCustomSettings={() => gameModeController.setIsCustomDifficultyModalOpen(true)}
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

        <div inert={isHumanVsBotPaused}>
          <MoveHistoryTable
            mainLine={gameSession.parsedPgn.mainLine}
            currentPly={gameSession.currentPly}
            styleMode={styleMode}
            onSelectPly={gameSession.goToPly}
            onAnnotateMove={gameSession.annotateMove}
          />
        </div>
      </div>
    </section>
  );
}
