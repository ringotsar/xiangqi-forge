/**
 * Mobile shell assembly of the board workspace: action bar, eval strip,
 * save-failure alert and landscape rail.
 *
 * @remarks
 * Extracted from `BoardWorkspace.tsx` (issue #356, lot 7) as a hook rather
 * than a component: `landscapeRailContent` travels into `XiangqiBoard`'s
 * side column and `isHumanVsBotPaused` drives `inert` and the pause
 * dialog — values shared with the board stage that a component cannot
 * hand back to its parent. The mobile JSX branches (action bar stack and
 * bottom sheet) stay in `BoardWorkspace.tsx`.
 *
 * @packageDocumentation
 */
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../i18n';
import { CompactEvalStrip } from '../board-ui/CompactEvalStrip';
import { MobileBoardActionBar } from '../board-ui/MobileBoardActionBar';
import { boardCommandsFor } from '../board-ui/board-commands';
import type { AppSessions, AppWindows } from './app-shell-types';

interface UseBoardWorkspaceMobileShellOptions {
  sessions: AppSessions;
  windows: AppWindows;
  aids: {
    evaluationBar: boolean;
    evaluationGraph: boolean;
    bestMoveArrow: boolean;
    engineBanner: boolean;
  };
  isLandscapeMobile: boolean;
  isHeightLimitedLandscape: boolean;
  isPlaying: boolean;
  boardCommands: ReturnType<typeof boardCommandsFor>;
  activeLabAidCount: number;
  togglePlay: () => void;
  /** Saves the live humanVsBot match into its bot's slot and returns home (PMB-07 Quitter). */
  onLeaveHumanVsBot: () => boolean;
  /** True after a failed save: the board shows the failure alert until dismissed. */
  humanVsBotSaveFailed: boolean;
  onClearHumanVsBotSaveFailed: () => void;
}

/** Assembles the mobile action bar, eval strip, save alert and landscape rail. */
export function useBoardWorkspaceMobileShell({
  sessions,
  windows,
  aids,
  isLandscapeMobile,
  isHeightLimitedLandscape,
  isPlaying,
  boardCommands,
  activeLabAidCount,
  togglePlay,
  onLeaveHumanVsBot,
  humanVsBotSaveFailed,
  onClearHumanVsBotSaveFailed,
}: UseBoardWorkspaceMobileShellOptions) {
  const { t } = useI18n();
  const { gameSession, gameModeController, engineAnalysis, gameReviewSession } = sessions;
  const { setIsGeneralSettingsOpen, setMobileSheetOpen, setMobileSheetTab } = windows;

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

  return {
    mobileActionBar,
    landscapeEvalStrip,
    humanVsBotSaveAlert,
    landscapeRailContent,
    isHumanVsBotPaused,
    isMergedLandscapeRail,
  };
}
