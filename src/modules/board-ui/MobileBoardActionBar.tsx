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
  List,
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
  /** Toggles the solo pause (human-vs-bot only, PMB-06); the pause button renders only when offered. */
  onPauseToggle?: () => void;
  /** True while the solo match is paused: the board is inert and the button reads "resume". */
  isSoloPaused?: boolean;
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

const ACTION_BTN_BASE =
  'min-h-11 min-w-11 flex-1 px-1.5 py-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold leading-none transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

const ACTION_BTN_NEUTRAL = `${ACTION_BTN_BASE} bg-slate-50 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700`;

const ACTION_BTN_DANGER = `${ACTION_BTN_BASE} bg-red-50/80 dark:bg-red-950/35 border-red-200/90 dark:border-red-900/60 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60`;

const ACTION_BTN_PRIMARY = `${ACTION_BTN_BASE} bg-red-700 hover:bg-red-600 border-red-700 text-white shadow-xs`;

const ICON_BTN_NEUTRAL =
  'min-h-11 min-w-11 flex-1 rounded-xl border bg-slate-50 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 flex items-center justify-center transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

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
  isSoloPaused = false,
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
      // A paused solo match is inert, hardware keyboard included (PMB-06);
      // resuming happens through the veil or the bar's own button.
      if (isSoloPaused) {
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
    isSoloPaused,
    canGoBack,
    canGoForward,
    playDisabled,
    onFirst,
    onPrev,
    onNext,
    onLast,
    onTogglePlay,
  ]);

  const movesButton = (compactIconOnly = false) => {
    const tooltip =
      totalPlies > 0
        ? `${t('ui.board.openMovesSheet')} ${totalPlies}`
        : t('ui.board.openMovesSheet');
    return (
      <button
        type="button"
        data-testid="btn-mobile-sheet-moves"
        onClick={() => onOpenSheet('moves')}
        className={
          compactIconOnly ? `${ICON_BTN_NEUTRAL} relative` : `${ACTION_BTN_NEUTRAL} relative`
        }
        {...(compactIconOnly ? { 'aria-label': tooltip } : {})}
        title={tooltip}
      >
        <List className="w-4 h-4 shrink-0" aria-hidden="true" />
        {!compactIconOnly && <span className="max-w-full truncate">{t('ui.board.movesTab')}</span>}
        {totalPlies > 0 && (
          <span
            data-testid="mobile-moves-count"
            className="absolute top-1 right-1 px-1 min-w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[9px] font-mono font-extrabold flex items-center justify-center leading-none"
          >
            {totalPlies}
          </span>
        )}
      </button>
    );
  };

  const labAidsButton = () => {
    const hasActiveAids = activeLabAidCount > 0;
    const aidClasses = hasActiveAids
      ? `${ACTION_BTN_BASE} relative bg-purple-50 dark:bg-purple-950/45 border-purple-300 dark:border-purple-700 text-purple-800 dark:text-purple-200 hover:bg-purple-100 dark:hover:bg-purple-950/70`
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
        <span className="max-w-full truncate">{t('ui.board.aidsTab')}</span>
        <span
          data-testid="mobile-lab-aids-count"
          className={`absolute top-1 right-1 px-1 min-w-4 h-4 rounded-full text-[9px] font-mono font-extrabold flex items-center justify-center leading-none ${
            hasActiveAids
              ? 'bg-purple-700 text-white dark:bg-purple-400 dark:text-slate-950'
              : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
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
          className={`${ACTION_BTN_BASE} bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/70`}
          title={claimLabel}
        >
          <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="max-w-full truncate">{t('ui.board.shortClaimDraw')}</span>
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
        <span className="max-w-full truncate">{t('ui.board.shortDraw')}</span>
      </button>
    );
  };

  const renderButtons = () => {
    if (gameMode === 'analysis') {
      const playClasses = isPlaying
        ? 'min-h-11 min-w-11 flex-1 rounded-xl border bg-amber-700 hover:bg-amber-600 border-amber-700 text-white flex items-center justify-center transition-colors select-none'
        : 'min-h-11 min-w-11 flex-1 rounded-xl border bg-blue-700 hover:bg-blue-600 border-blue-700 text-white flex items-center justify-center transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

      return (
        <>
          <button
            type="button"
            data-testid="btn-first-move"
            onClick={onFirst}
            disabled={!canGoBack}
            className={ICON_BTN_NEUTRAL}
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
            className={ICON_BTN_NEUTRAL}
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
            className={ICON_BTN_NEUTRAL}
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
            className={ICON_BTN_NEUTRAL}
            aria-label={t('gameControls.lastMove')}
            title={t('gameControls.lastMove')}
          >
            <ChevronLast className="w-4 h-4" aria-hidden="true" />
          </button>
          {movesButton(true)}
        </>
      );
    }

    if (gameMode === 'botVsBot') {
      const botPlayClasses = isPlaying
        ? `${ACTION_BTN_BASE} bg-amber-700 hover:bg-amber-600 border-amber-700 text-white`
        : `${ACTION_BTN_BASE} bg-emerald-700 hover:bg-emerald-600 border-emerald-700 text-white`;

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
            <span className="max-w-full truncate">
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
              <span className="max-w-full truncate">{t('ui.board.shortRestart')}</span>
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
          {movesButton(false)}
        </>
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
              <Sparkles
                className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span className="max-w-full truncate">{t('ui.app.review')}</span>
            </button>
          )}
          {movesButton(false)}
        </>
      );
    }

    // Active match: humanVsBot, humanVsHumanLocal, or lab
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
            <span className="max-w-full truncate">{t('ui.board.shortUndo')}</span>
          </button>
        )}
        {offers('pause') && onPauseToggle && (
          <button
            type="button"
            data-testid="btn-solo-pause"
            onClick={onPauseToggle}
            aria-pressed={isSoloPaused}
            className={ACTION_BTN_NEUTRAL}
            aria-label={isSoloPaused ? t('ui.board.shortResume') : t('ui.board.shortPause')}
            title={isSoloPaused ? t('ui.board.shortResume') : t('ui.board.shortPause')}
          >
            {isSoloPaused ? (
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="max-w-full truncate">
              {isSoloPaused ? t('ui.board.shortResume') : t('ui.board.shortPause')}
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
            <span className="max-w-full truncate">{t('ui.board.shortResign')}</span>
          </button>
        )}
        {movesButton(false)}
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
          ? 'board-mobile-actions bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1.5 pr-[max(0.375rem,var(--safe-right))] shrink-0 select-none'
          : 'board-mobile-actions bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-1.5 pt-1.5 pb-[max(0.375rem,var(--safe-bottom))] pl-[max(0.375rem,var(--safe-left))] pr-[max(0.375rem,var(--safe-right))] shrink-0 select-none'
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
