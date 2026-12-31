/**
 * Human-vs-bot actions of the mobile board bar (PMB-07, extracted for the
 * 500-line cap of `MobileBoardActionBar`).
 *
 * @remarks
 * In play: Annuler · Pause · Quitter · Nulle · Abandon · Paramètres (paused:
 * the bar sits inert under the pause dialog and the button keeps its Pause icon
 * and label — resuming happens through the dialog; 2026-12-30)
 * in `Button shape="compact"` primitives, labels hidden under 400 px (the
 * `aria-label` always carries the name). Ended: Rejouer (primary) · Revue ·
 * Réglages · Paramètres. In the landscape rail the parent adds the full-width
 * Coups button below this grid (`movesAction`).
 *
 * @packageDocumentation
 */
import React from 'react';
import {
  Flag,
  List,
  LogOut,
  Pause,
  RotateCcw,
  Settings,
  Sparkles,
  Undo2,
  Wrench,
} from 'lucide-react';
import { Button } from '@xiangqi-forge/ui';
import { useI18n } from '../i18n';
import { hasBoardCommand, isBoardCommandEnabled, type BoardCommand } from './board-commands';
import type { MobileSheetTab } from './MobileBoardActionBar';
import { ACTION_BTN_NEUTRAL, ICON_BTN_FLUID, LABEL_SMALL_HIDDEN } from './mobile-bar-classes';

export interface HumanVsBotMobileActionBarProps {
  gameStatus: 'playing' | 'ended';
  commands: readonly BoardCommand[];
  isHumanVsBotPaused: boolean;
  totalPlies: number;
  isReviewLoading: boolean;
  onUndo: () => void;
  onPauseToggle?: (() => void) | undefined;
  onLeave?: (() => void) | undefined;
  leaveDisabledReason?: string | undefined;
  onResign: () => void;
  onRestart: () => void;
  onReconfigure: () => void;
  onStartReview: () => void;
  onOpenSheet: (tab: MobileSheetTab) => void;
  /** The draw/claim action, built by the parent bar (shared with local play). */
  drawAction: React.ReactNode;
  /** Full-width Coups button for the landscape rail; null in the portrait bar. */
  movesAction: React.ReactNode;
}

/** The six human-vs-bot actions (playing) or the ended-match set. */
export const HumanVsBotMobileActionBar: React.FC<HumanVsBotMobileActionBarProps> = ({
  gameStatus,
  commands,
  isHumanVsBotPaused,
  totalPlies,
  isReviewLoading,
  onUndo,
  onPauseToggle,
  onLeave,
  leaveDisabledReason,
  onResign,
  onRestart,
  onReconfigure,
  onStartReview,
  onOpenSheet,
  drawAction,
  movesAction,
}) => {
  const { t } = useI18n();
  const offers = (id: Parameters<typeof hasBoardCommand>[1]): boolean =>
    hasBoardCommand(commands, id);
  const can = (id: Parameters<typeof isBoardCommandEnabled>[1]): boolean =>
    isBoardCommandEnabled(commands, id);

  const settingsButton = (
    <Button
      type="button"
      variant="discreet"
      shape="compact"
      data-testid="btn-mobile-sheet-options"
      onClick={() => onOpenSheet('options')}
      title={t('ui.board.shortSettings')}
      aria-label={t('ui.board.shortSettings')}
      className="flex-1"
    >
      <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className={LABEL_SMALL_HIDDEN}>{t('ui.board.shortSettings')}</span>
    </Button>
  );

  if (gameStatus === 'ended') {
    return (
      <>
        <Button
          type="button"
          variant="primary"
          shape="compact"
          data-testid="btn-restart-game"
          onClick={onRestart}
          title={t('soloGame.restart')}
          aria-label={t('ui.board.shortReplay')}
          className="flex-1"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={LABEL_SMALL_HIDDEN}>{t('ui.board.shortReplay')}</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          shape="compact"
          data-testid="btn-mobile-review"
          onClick={onStartReview}
          disabled={totalPlies === 0 || isReviewLoading}
          title={t('ui.app.reviewTitle')}
          aria-label={t('ui.app.review')}
          className="flex-1"
        >
          <Sparkles className="w-4 h-4 shrink-0 text-brand-cinnabar" aria-hidden="true" />
          <span className={LABEL_SMALL_HIDDEN}>{t('ui.app.review')}</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          shape="compact"
          data-testid="solo-start-btn"
          onClick={onReconfigure}
          title={t('soloGame.changeBot')}
          aria-label={t('ui.board.shortSetup')}
          className="flex-1"
        >
          <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={LABEL_SMALL_HIDDEN}>{t('ui.board.shortSetup')}</span>
        </Button>
        {settingsButton}
        {movesAction}
      </>
    );
  }

  const leaveDisabled = !can('leave');
  // Frozen while paused (user report, 2026-12-30): under the pause dialog the bar is
  // inert and greyed, so the button keeps its Pause icon and label instead of
  // switching to a play/resume affordance; resuming happens through the pause dialog.
  const pauseLabel = t('ui.board.shortPause');

  return (
    <>
      {offers('undo') && (
        <Button
          type="button"
          variant="secondary"
          shape="compact"
          data-testid="btn-undo-move"
          onClick={onUndo}
          disabled={!can('undo')}
          title={t('ui.common.undoTitle')}
          aria-label={t('ui.board.shortUndo')}
          className="flex-1"
        >
          <Undo2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={LABEL_SMALL_HIDDEN}>{t('ui.board.shortUndo')}</span>
        </Button>
      )}
      {offers('pause') && onPauseToggle && (
        <Button
          type="button"
          variant="secondary"
          shape="compact"
          data-testid="btn-humanVsBot-pause"
          onClick={onPauseToggle}
          aria-pressed={isHumanVsBotPaused}
          title={pauseLabel}
          aria-label={pauseLabel}
          className="flex-1"
        >
          <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={LABEL_SMALL_HIDDEN}>{pauseLabel}</span>
        </Button>
      )}
      {offers('leave') && onLeave && (
        <Button
          type="button"
          variant="discreet"
          shape="compact"
          data-testid="btn-humanVsBot-quit"
          onClick={onLeave}
          disabled={leaveDisabled}
          title={
            leaveDisabled && leaveDisabledReason ? leaveDisabledReason : t('ui.board.shortQuit')
          }
          aria-label={
            leaveDisabled && leaveDisabledReason
              ? `${t('ui.board.shortQuit')}. ${leaveDisabledReason}`
              : t('ui.board.shortQuit')
          }
          className="flex-1"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={LABEL_SMALL_HIDDEN}>{t('ui.board.shortQuit')}</span>
        </Button>
      )}
      {drawAction}
      {offers('resign') && (
        <Button
          type="button"
          variant="danger"
          shape="compact"
          data-testid="solo-resign-btn"
          onClick={onResign}
          disabled={!can('resign')}
          title={t('soloGame.resign')}
          aria-label={t('ui.board.shortResign')}
          className="flex-1"
        >
          <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={LABEL_SMALL_HIDDEN}>{t('ui.board.shortResign')}</span>
        </Button>
      )}
      {settingsButton}
      {movesAction}
    </>
  );
};

/** Props of the shared Coups sheet button of the mobile bar. */
export interface MovesButtonProps {
  totalPlies: number;
  onOpenSheet: (tab: MobileSheetTab) => void;
  /** Icon-only rendering (analysis navigation row). */
  compactIconOnly?: boolean;
  /** Full-width row under the landscape grid. */
  fullWidth?: boolean;
}

/** Coups button shared by every mobile bar branch (PMB-07). */
export const MovesButton: React.FC<MovesButtonProps> = ({
  totalPlies,
  onOpenSheet,
  compactIconOnly = false,
  fullWidth = false,
}) => {
  const { t } = useI18n();
  const tooltip =
    totalPlies > 0 ? `${t('ui.board.openMovesSheet')} ${totalPlies}` : t('ui.board.openMovesSheet');
  return (
    <button
      type="button"
      data-testid="btn-mobile-sheet-moves"
      onClick={() => onOpenSheet('moves')}
      className={`${
        compactIconOnly ? `${ICON_BTN_FLUID} relative` : `${ACTION_BTN_NEUTRAL} relative`
      }${fullWidth ? ' col-span-2' : ''}`}
      {...(compactIconOnly ? { 'aria-label': tooltip } : {})}
      title={tooltip}
    >
      <List className="w-4 h-4 shrink-0" aria-hidden="true" />
      {!compactIconOnly && (
        <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
          {t('ui.board.movesTab')}
        </span>
      )}
      {totalPlies > 0 && (
        <span
          data-testid="mobile-moves-count"
          className="absolute top-1 right-1 px-1 min-w-4 h-4 rounded-full bg-surface-card-muted text-text-primary text-[9px] font-mono font-extrabold flex items-center justify-center leading-none"
        >
          {totalPlies}
        </span>
      )}
    </button>
  );
};

/** Props of the shared Paramètres button of the mobile bar. */
export interface BarSettingsButtonProps {
  onOpenSheet: (tab: MobileSheetTab) => void;
  className: string;
  iconOnly?: boolean;
}

/** Paramètres button living in every mobile bar since PMB-07 (header button removed). */
export const BarSettingsButton: React.FC<BarSettingsButtonProps> = ({
  onOpenSheet,
  className,
  iconOnly = false,
}) => {
  const { t } = useI18n();
  return (
    <button
      type="button"
      data-testid="btn-mobile-sheet-options"
      onClick={() => onOpenSheet('options')}
      className={className}
      aria-label={t('ui.board.shortSettings')}
      title={t('ui.board.shortSettings')}
    >
      <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
      {!iconOnly && (
        <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
          {t('ui.board.shortSettings')}
        </span>
      )}
    </button>
  );
};
