/**
 * Non-modal pause veil over the board zone of a paused humanVsBot match (PMB-06).
 *
 * @remarks
 * Rendered only while a human-vs-bot match is paused (clock frozen by
 * `MatchClock.freeze`): it covers the board area (compartments included)
 * with a flat dark dim — no backdrop blur, which low-end devices pay for
 * dearly — and offers resume as the primary action and quit as
 * the secondary one. Deliberately NOT a `ModalShell`: the match keeps its
 * place behind the veil, the status bar stays untouched, and there is no
 * focus trap — the app remains usable around the board. Quitting from the
 * veil saves the frozen snapshot first (PMB-07); when no snapshot can be
 * cut (custom difficulty) the quit action stays visible but disabled with
 * its accessible reason.
 *
 * @packageDocumentation
 */

import { Button } from '@xiangqi-forge/ui';
import { useI18n } from '../i18n';

export interface MobilePauseVeilProps {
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
}

/** Pause veil covering the board zone while a humanVsBot match is paused. */
export function MobilePauseVeil({
  onResume,
  onQuit,
  onOpenSettings,
  quitDisabled = false,
  quitDisabledReason,
}: MobilePauseVeilProps) {
  const { t } = useI18n();

  return (
    <div
      data-testid="mobile-pause-veil"
      role="region"
      aria-label={t('ui.board.pauseTitle')}
      className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-black/40 px-4"
    >
      <div className="w-full max-w-xs rounded-2xl border border-border-warm-strong bg-surface-sheet p-5 text-center shadow-xl">
        <p className="text-base font-bold text-text-primary">{t('ui.board.pauseTitle')}</p>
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
      </div>
    </div>
  );
}
