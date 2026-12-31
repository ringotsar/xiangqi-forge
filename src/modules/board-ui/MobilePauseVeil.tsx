/**
 * Non-modal pause veil over the board workspace of a paused humanVsBot match (PMB-06).
 *
 * @remarks
 * Rendered only while a human-vs-bot match is paused (clock frozen by
 * `MatchClock.freeze`): mounted at the board-workspace root, it covers everything below
 * the app header/sidebar (board, compartments, strip, action bar,
 * desktop side column) with a flat dark dim — no backdrop blur, which low-end devices pay for
 * dearly. On phones the card rises as a bottom sheet flush with the workspace bottom (top
 * corners rounded only — the `BottomSheetDialog` panel geometry, shared via
 * `BOTTOM_SHEET_PANEL_CLASS`); from `sm` up it centers as a card. Resume is the primary
 * action and quit the secondary one. Deliberately NOT a `ModalShell` (hence not
 * `BottomSheetDialog` itself): the match keeps its place behind the veil, there is no
 * focus trap — the header/sidebar stay usable, and the options sheet or settings opened
 * from the veil sit above it. Quitting from the veil saves the frozen snapshot first
 * (PMB-07); when no snapshot can be cut (custom difficulty) the quit action stays visible
 * but disabled with its accessible reason.
 *
 * @packageDocumentation
 */

import { BOTTOM_SHEET_PANEL_CLASS, Button } from '@xiangqi-forge/ui';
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

/** Pause veil covering the board workspace while a humanVsBot match is paused. */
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
      className="pointer-events-auto absolute inset-0 z-20 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
    >
      <div
        className={`${BOTTOM_SHEET_PANEL_CLASS} sm:max-w-xs border border-border-warm-strong bg-surface-sheet p-5 pb-[calc(1.25rem+var(--safe-bottom))] text-center shadow-xl sm:pb-5`}
      >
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
