/**
 * Fixed bottom (portrait) / right-rail (landscape) action bar for the mobile zero-scroll
 * board shell (D11 / W-17).
 *
 * Exposes each mode's primary match or navigation controls with guaranteed >=44x44px touch
 * targets and opens the superimposed `MobileBoardSheet` for secondary panels (moves, PGN,
 * MultiPV/graph, Laboratory analysis aids, and game review).
 *
 * @packageDocumentation
 */

import React, { useEffect } from 'react';
import { isShortcutUnavailable } from '../keyboard/shortcuts';
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Flag,
  Handshake,
  Pause,
  Play,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Wrench,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { hasBoardCommand, isBoardCommandEnabled, type BoardCommand } from './board-commands';
import {
  HumanVsBotMobileActionBar,
  MovesButton,
  BarSettingsButton,
} from './HumanVsBotMobileActionBar';
import {
  ACTION_BTN_BASE,
  ACTION_BTN_DANGER,
  ACTION_BTN_NEUTRAL,
  ACTION_BTN_PRIMARY,
  ICON_BTN_FLUID,
  ICON_BTN_NEUTRAL,
  LABEL_SMALL_HIDDEN,
} from './mobile-bar-classes';

export type MobileSheetTab = 'moves' | 'analysis' | 'aids' | 'options';

export interface MobileBoardActionBarProps {
  gameMode: GameMode;
  matchStatus: MatchStatus;
  totalPlies: number;
  isPlaying: boolean;
  /** Commands offered on this board, from `boardCommandsFor`. */
  commands: readonly BoardCommand[];
  activeLabAidCount: number;
  isReviewLoading: boolean;
  onFirst: () => void;
  onPrev: () => void;
  onNext: () => void;
  onLast: () => void;
  onTogglePlay: () => void;
  onUndo: () => void;
  /** Toggles the humanVsBot pause (human-vs-bot only, PMB-06); the pause button renders only when offered. */
  onPauseToggle?: () => void;
  /** True while the humanVsBot match is paused: the workspace is inert under the veil and the bar button keeps its Pause icon/label. */
  isHumanVsBotPaused?: boolean;
  /** Quitter (PMB-07): saves the humanVsBot match and returns home; renders only when offered. */
  onLeave?: () => void;
  /** Accessible reason shown when Quitter is disabled (custom difficulty). */
  leaveDisabledReason?: string | undefined;
  onOfferDraw: () => void;
  onClaim60MovesDraw: () => void;
  onResign: () => void;
  onRestart: () => void;
  onReconfigure: () => void;
  onStartReview: () => void;
  onOpenSheet: (tab: MobileSheetTab) => void;
  /** Layout variant: bottom `'bar'` (portrait) or compact side `'rail'` (landscape). @defaultValue 'bar' */
  layout?: 'bar' | 'rail';
}

/**
 * Mode-specific mobile action bar with >=44x44px touch targets and zero layout drift.
 */
export const MobileBoardActionBar: React.FC<MobileBoardActionBarProps> = ({
  gameMode,
  matchStatus,
  totalPlies,
  isPlaying,
  commands,
  activeLabAidCount,
  isReviewLoading,
  onFirst,
  onPrev,
  onNext,
  onLast,
  onTogglePlay,
  onUndo,
  onPauseToggle,
  isHumanVsBotPaused = false,
  onLeave,
  leaveDisabledReason,
  onOfferDraw,
  onClaim60MovesDraw,
  onResign,
  onRestart,
  onReconfigure,
  onStartReview,
  onOpenSheet,
  layout = 'bar',
}) => {
  const { t } = useI18n();

  // The model owns presence and availability; this bar only lays them out.
  const offers = (id: Parameters<typeof hasBoardCommand>[1]): boolean =>
    hasBoardCommand(commands, id);
  const can = (id: Parameters<typeof isBoardCommandEnabled>[1]): boolean =>
    isBoardCommandEnabled(commands, id);
  const canGoBack = can('prev');
  const canGoForward = can('next');
  const isEnded = matchStatus === 'ended';
  const isLocal = gameMode === 'humanVsHumanLocal';
  const playDisabled = !can('playPause');

  // Preserve keyboard shortcuts when a hardware keyboard is paired with a phone/tablet.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // A paused humanVsBot match is inert, hardware keyboard included (PMB-06);
      // resuming happens through the veil only (the bar sits under it).
      if (isHumanVsBotPaused) {
        return;
      }
      if (isShortcutUnavailable(event)) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (canGoBack) onPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (canGoForward) onNext();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (canGoBack) onFirst();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (canGoForward) onLast();
      } else if (event.key === ' ' && hasBoardCommand(commands, 'playPause')) {
        event.preventDefault();
        if (!playDisabled) onTogglePlay();
      }
    };

    globalThis.window.addEventListener('keydown', handleKeyDown);
    return () => globalThis.window.removeEventListener('keydown', handleKeyDown);
  }, [
    commands,
    isHumanVsBotPaused,
    canGoBack,
    canGoForward,
    playDisabled,
    onFirst,
    onPrev,
    onNext,
    onLast,
    onTogglePlay,
  ]);

  const labAidsButton = () => {
    const hasActiveAids = activeLabAidCount > 0;
    const aidClasses = hasActiveAids
      ? `${ACTION_BTN_BASE} relative bg-surface-badge-warm border-border-badge-warm text-text-primary hover:bg-surface-card-hover`
      : `${ACTION_BTN_NEUTRAL} relative`;

    return (
      <button
        type="button"
        data-testid="btn-mobile-sheet-aids"
        onClick={() => onOpenSheet('aids')}
        className={aidClasses}
        title={t('ui.board.openAidsSheet')}
      >
        <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>{t('ui.board.aidsTab')}</span>
        <span
          data-testid="mobile-lab-aids-count"
          className={`absolute top-1 right-1 px-1 min-w-4 h-4 rounded-full text-[9px] font-mono font-extrabold flex items-center justify-center leading-none ${
            hasActiveAids
              ? 'bg-brand-cinnabar text-white'
              : 'bg-surface-card-muted text-text-secondary'
          }`}
        >
          {activeLabAidCount}
        </span>
      </button>
    );
  };

  const renderDrawAction = () => {
    const claimTestId = isLocal
      ? 'human-vs-human-local-claim-draw-60-btn'
      : 'solo-claim-draw-60-btn';
    const drawTestId = isLocal ? 'btn-local-draw' : 'solo-draw-btn';
    const claimLabel = isLocal ? t('humanVsHumanLocal.claimDraw60') : t('soloGame.claimDraw60');
    const drawLabel = isLocal ? t('humanVsHumanLocal.offerDraw') : t('soloGame.offerDraw');

    if (can('claimDraw')) {
      return (
        <button
          type="button"
          data-testid={claimTestId}
          onClick={onClaim60MovesDraw}
          className={`${ACTION_BTN_BASE} bg-surface-success border-border-success text-text-success hover:bg-surface-success-hover`}
          title={claimLabel}
        >
          <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
            {t('ui.board.shortClaimDraw')}
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        data-testid={drawTestId}
        onClick={onOfferDraw}
        disabled={!can('draw')}
        className={ACTION_BTN_NEUTRAL}
        title={drawLabel}
      >
        <Handshake className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
          {t('ui.board.shortDraw')}
        </span>
      </button>
    );
  };

  const renderButtons = () => {
    if (gameMode === 'analysis') {
      const playClasses = isPlaying
        ? 'min-h-11 min-w-0 flex-1 rounded-xl border bg-brand-cinnabar hover:bg-brand-cinnabar-end border-brand-cinnabar text-white flex items-center justify-center transition-colors select-none'
        : 'min-h-11 min-w-0 flex-1 rounded-xl border bg-surface-card hover:bg-surface-card-hover border-border-warm text-text-primary flex items-center justify-center transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

      return (
        <>
          <button
            type="button"
            data-testid="btn-first-move"
            onClick={onFirst}
            disabled={!canGoBack}
            className={ICON_BTN_FLUID}
            aria-label={t('gameControls.firstMove')}
            title={t('gameControls.firstMove')}
          >
            <ChevronFirst className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="btn-prev-move"
            onClick={onPrev}
            disabled={!canGoBack}
            className={ICON_BTN_FLUID}
            aria-label={t('gameControls.prevMove')}
            title={t('gameControls.prevMove')}
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="btn-play-pause"
            onClick={onTogglePlay}
            disabled={playDisabled}
            className={playClasses}
            aria-label={isPlaying ? t('gameControls.pause') : t('gameControls.play')}
            title={isPlaying ? t('gameControls.pause') : t('gameControls.play')}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            data-testid="btn-next-move"
            onClick={onNext}
            disabled={!canGoForward}
            className={ICON_BTN_FLUID}
            aria-label={t('gameControls.nextMove')}
            title={t('gameControls.nextMove')}
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="btn-last-move"
            onClick={onLast}
            disabled={!canGoForward}
            className={ICON_BTN_FLUID}
            aria-label={t('gameControls.lastMove')}
            title={t('gameControls.lastMove')}
          >
            <ChevronLast className="w-4 h-4" aria-hidden="true" />
          </button>
          <MovesButton compactIconOnly totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
          <BarSettingsButton className={ICON_BTN_FLUID} iconOnly onOpenSheet={onOpenSheet} />
        </>
      );
    }

    if (gameMode === 'botVsBot') {
      const botPlayClasses = isPlaying
        ? `${ACTION_BTN_BASE} bg-brand-cinnabar hover:bg-brand-cinnabar-end border-brand-cinnabar text-white`
        : `${ACTION_BTN_BASE} bg-surface-success hover:bg-surface-success-hover border-border-success text-text-success`;

      return (
        <>
          <button
            type="button"
            data-testid="btn-play-pause"
            onClick={onTogglePlay}
            disabled={playDisabled}
            className={botPlayClasses}
            title={isPlaying ? t('gameControls.pause') : t('gameControls.play')}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
              {isPlaying ? t('gameControls.pause') : t('gameControls.play')}
            </span>
          </button>
          {offers('restart') && (
            <button
              type="button"
              data-testid="btn-restart-game"
              onClick={onRestart}
              className={ACTION_BTN_NEUTRAL}
              title={t('soloGame.restart')}
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
                {t('ui.board.shortRestart')}
              </span>
            </button>
          )}
          <button
            type="button"
            data-testid="btn-prev-move"
            onClick={onPrev}
            disabled={!canGoBack}
            className={ICON_BTN_NEUTRAL}
            aria-label={t('gameControls.prevMove')}
            title={t('gameControls.prevMove')}
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="btn-next-move"
            onClick={onNext}
            disabled={!canGoForward}
            className={ICON_BTN_NEUTRAL}
            aria-label={t('gameControls.nextMove')}
            title={t('gameControls.nextMove')}
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <BarSettingsButton className={ACTION_BTN_NEUTRAL} onOpenSheet={onOpenSheet} />
          <MovesButton totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
        </>
      );
    }

    if (gameMode === 'humanVsBot') {
      return (
        <HumanVsBotMobileActionBar
          gameStatus={isEnded ? 'ended' : 'playing'}
          commands={commands}
          isHumanVsBotPaused={isHumanVsBotPaused}
          totalPlies={totalPlies}
          isReviewLoading={isReviewLoading}
          onUndo={onUndo}
          onPauseToggle={onPauseToggle}
          onLeave={onLeave}
          leaveDisabledReason={leaveDisabledReason}
          onResign={onResign}
          onRestart={onRestart}
          onReconfigure={onReconfigure}
          onStartReview={onStartReview}
          onOpenSheet={onOpenSheet}
          drawAction={renderDrawAction()}
          movesAction={
            layout === 'rail' ? (
              <MovesButton fullWidth totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
            ) : null
          }
        />
      );
    }

    if (isEnded) {
      const reconfigureTestId = isLocal ? 'human-vs-human-local-reconfigure-btn' : 'solo-start-btn';
      const reconfigureLabel = isLocal ? t('humanVsHumanLocal.newGame') : t('soloGame.changeBot');
      return (
        <>
          <button
            type="button"
            data-testid="btn-restart-game"
            onClick={onRestart}
            className={ACTION_BTN_PRIMARY}
            title={t('soloGame.restart')}
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{t('ui.board.shortReplay')}</span>
          </button>
          <button
            type="button"
            data-testid={reconfigureTestId}
            onClick={onReconfigure}
            className={ACTION_BTN_NEUTRAL}
            title={reconfigureLabel}
          >
            <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{t('ui.board.shortSetup')}</span>
          </button>
          {gameMode === 'lab' ? (
            labAidsButton()
          ) : (
            <button
              type="button"
              data-testid="btn-mobile-review"
              onClick={onStartReview}
              disabled={totalPlies === 0 || isReviewLoading}
              className={ACTION_BTN_NEUTRAL}
              title={t('ui.app.reviewTitle')}
            >
              <Sparkles className="w-4 h-4 shrink-0 text-brand-cinnabar" aria-hidden="true" />
              <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
                {t('ui.app.review')}
              </span>
            </button>
          )}
          <BarSettingsButton className={ACTION_BTN_NEUTRAL} onOpenSheet={onOpenSheet} />
          <MovesButton totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
        </>
      );
    }

    // Active match: humanVsHumanLocal or lab
    const resignTestId = isLocal ? 'btn-local-resign' : 'solo-resign-btn';
    const resignLabel = isLocal ? t('humanVsHumanLocal.resign') : t('soloGame.resign');
    return (
      <>
        {offers('undo') && (
          <button
            type="button"
            data-testid="btn-undo-move"
            onClick={onUndo}
            disabled={!can('undo')}
            className={ACTION_BTN_NEUTRAL}
            title={t('ui.common.undoTitle')}
          >
            <Undo2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
              {t('ui.board.shortUndo')}
            </span>
          </button>
        )}
        {gameMode === 'lab' && labAidsButton()}
        {renderDrawAction()}
        {offers('resign') && (
          <button
            type="button"
            data-testid={resignTestId}
            onClick={onResign}
            disabled={!can('resign')}
            className={ACTION_BTN_DANGER}
            title={resignLabel}
          >
            <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
              {t('ui.board.shortResign')}
            </span>
          </button>
        )}
        <BarSettingsButton className={ACTION_BTN_NEUTRAL} onOpenSheet={onOpenSheet} />
        <MovesButton totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
      </>
    );
  };

  const isRail = layout === 'rail';
  const railGridCols = gameMode === 'analysis' ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <nav
      data-testid="mobile-action-bar"
      aria-label={t('ui.board.actionBarLabel')}
      className={
        isRail
          ? 'board-mobile-actions bg-surface-sheet border border-border-warm rounded-xl p-1.5 pr-[max(0.375rem,var(--safe-right))] shrink-0 select-none'
          : 'board-mobile-actions bg-surface-sheet border-t border-border-warm px-1.5 pt-1.5 pb-[max(0.375rem,var(--safe-bottom))] pl-[max(0.375rem,var(--safe-left))] pr-[max(0.375rem,var(--safe-right))] shrink-0 select-none'
      }
    >
      <div
        className={
          isRail
            ? `board-action-row grid ${railGridCols} gap-1.5 w-full min-w-0`
            : 'board-action-row flex items-center gap-1 w-full min-w-0'
        }
      >
        {renderButtons()}
      </div>
    </nav>
  );
};
