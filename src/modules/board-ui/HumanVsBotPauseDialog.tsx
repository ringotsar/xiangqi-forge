/**
 * Pause dialog of a paused humanVsBot match: bottom drawer on phones,
 * centered modal on wider viewports (PMB-06).
 *
 * @remarks
 * Rendered only while a human-vs-bot match is paused (clock frozen by
 * `MatchClock.freeze`); the board workspace stays `inert` behind it (see
 * `BoardWorkspace`). On phones it is a `BottomSheetDialog` drawer flush
 * with the screen bottom, header covered; from `sm` it is a centered
 * `ModalShell`. Both presentations sit over a flat dark dim (`bg-black/40`
 * — no backdrop blur, which low-end devices pay for dearly). Dismissal
 * gestures never resume the match — backdrop taps are ignored and Escape
 * is a no-op — so an accidental tap, or Escape closing a settings sheet
 * stacked above, cannot unpause by surprise; only the primary action
 * resumes. Settings open above the dialog for consultation while paused.
 * Quitting saves the frozen snapshot first (PMB-07); when no snapshot can
 * be cut (custom difficulty) the quit action stays visible but disabled
 * with its accessible reason.
 *
 * @packageDocumentation
 */

import { BottomSheetDialog, Button, ModalShell } from '@xiangqi-forge/ui';
import { X } from 'lucide-react';
import { useI18n } from '../i18n';
import { useIsSmallViewport } from './useBoardViewport';

export interface HumanVsBotPauseDialogProps {
  /** Resumes the paused match (unfreezes the clock, re-arms the bot). */
  onResume: () => void;
  /** Saves the frozen match and leaves; rendered only when provided (PMB-07). */
  onQuit?: () => void;
  /** Opens the options sheet for consultation while paused; rendered only when provided. */
  onOpenSettings?: () => void;
  /** True when leaving cannot save (custom difficulty): quit stays disabled. */
  quitDisabled?: boolean;
  /** Accessible explanation shown with the disabled quit action. */
  quitDisabledReason?: string | undefined;
  /** True when the last save attempt failed: an inline alert explains it. */
  saveFailed?: boolean;
  /** Dismisses the save-failure alert. */
  onDismissSaveFailed?: () => void;
  /** True when the last resume attempt could not unfreeze the clock. */
  resumeClockFailed?: boolean;
  /** Dismisses the resume-clock failure alert. */
  onDismissResumeClockFailed?: () => void;
}

/** Dismissal (backdrop tap, Escape) must not resume the match by surprise. */
const stayPaused = () => undefined;

/** Pause dialog of a paused humanVsBot match (drawer on phones, centered modal above `sm`). */
export function HumanVsBotPauseDialog({
  onResume,
  onQuit,
  onOpenSettings,
  quitDisabled = false,
  quitDisabledReason,
  saveFailed = false,
  onDismissSaveFailed,
  resumeClockFailed = false,
  onDismissResumeClockFailed,
}: HumanVsBotPauseDialogProps) {
  const { t } = useI18n();
  const isSmallViewport = useIsSmallViewport();

  const content = (
    <>
      <h2 id="humanVsBot-pause-title" className="text-base font-bold text-text-primary">
        {t('ui.board.pauseTitle')}
      </h2>
      {saveFailed && (
        <div
          role="alert"
          data-testid="humanVsBot-save-failed-alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-border-danger bg-surface-danger px-3 py-1.5 text-sm font-bold text-text-danger"
        >
          <span className="flex-1">{t('interruptModal.suspendHumanVsBotError')}</span>
          {onDismissSaveFailed && (
            <button
              type="button"
              aria-label={t('ui.common.close')}
              onClick={onDismissSaveFailed}
              className="flex min-h-11 min-w-11 items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {resumeClockFailed && (
        <div
          role="alert"
          data-testid="humanVsBot-resume-clock-alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-border-danger bg-surface-danger px-3 py-1.5 text-sm font-bold text-text-danger"
        >
          <span className="flex-1">{t('ui.board.resumeClockError')}</span>
          {onDismissResumeClockFailed && (
            <button
              type="button"
              aria-label={t('ui.common.close')}
              onClick={onDismissResumeClockFailed}
              className="flex min-h-11 min-w-11 items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-col gap-2">
        <Button
          type="button"
          variant="primary"
          autoFocus
          data-testid="btn-pause-resume"
          onClick={onResume}
          className="w-full"
        >
          {t('ui.board.shortResume')}
        </Button>
        {onOpenSettings && (
          <Button
            type="button"
            variant="discreet"
            data-testid="btn-pause-settings"
            onClick={onOpenSettings}
            className="w-full"
          >
            {t('ui.board.shortSettings')}
          </Button>
        )}
        {onQuit && (
          <>
            <Button
              type="button"
              variant="secondary"
              data-testid="btn-pause-quit"
              onClick={onQuit}
              disabled={quitDisabled}
              aria-describedby={
                quitDisabled && quitDisabledReason ? 'pause-quit-reason' : undefined
              }
              className="w-full"
            >
              {t('ui.board.shortQuit')}
            </Button>
            {quitDisabled && quitDisabledReason && (
              <p id="pause-quit-reason" className="text-xs text-text-secondary">
                {quitDisabledReason}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );

  if (isSmallViewport) {
    return (
      <BottomSheetDialog
        isOpen
        onClose={stayPaused}
        closeOnBackdrop={false}
        testId="mobile-pause-veil"
        labelledBy="humanVsBot-pause-title"
        backdropClassName="bg-black/40"
        panelClassName="border-t border-border-warm-strong bg-surface-sheet px-5 pt-5 pb-[calc(1.25rem+var(--safe-bottom))] text-center shadow-xl"
      >
        {content}
      </BottomSheetDialog>
    );
  }

  return (
    <ModalShell
      isOpen
      align="center"
      onClose={stayPaused}
      closeOnBackdrop={false}
      testId="mobile-pause-veil"
      labelledBy="humanVsBot-pause-title"
      backdropClassName="bg-black/40"
      panelClassName="w-full max-w-xs rounded-3xl border border-border-warm-strong bg-surface-sheet p-5 text-center shadow-xl"
    >
      {content}
    </ModalShell>
  );
}
