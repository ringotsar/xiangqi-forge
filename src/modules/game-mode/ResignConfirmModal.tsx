/**
 * Confirms a resignation before it ends the game.
 *
 * @remarks
 * Resigning is irreversible and reachable from three surfaces (the desktop
 * panel, the mobile action bar, the local match panel), so the confirmation
 * lives in one dialog that all three share. This dialog only gathers the
 * decision: `useMatchActions` still performs the resignation, and the clock
 * keeps running while the question is open — a confirmation must not buy the
 * player free thinking time.
 *
 * @packageDocumentation
 */
import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { ModalShell } from '../board-ui/ModalShell';

/** Properties of the resignation confirmation dialog. */
export interface ResignConfirmModalProps {
  readonly isOpen: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** Asks the user to confirm that the current game should be resigned. */
export const ResignConfirmModal: React.FC<ResignConfirmModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
}) => {
  const { t } = useI18n();

  if (!isOpen) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onCancel}
      testId="resign-confirm-modal"
      labelledBy="resign-modal-title"
      describedBy="resign-modal-desc"
      align="responsive"
      panelClassName="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-5 text-slate-800 dark:text-slate-100 text-center relative max-h-[92dvh] overflow-y-auto modal-scroll"
    >
      <button
        type="button"
        data-testid="resign-confirm-close-btn"
        onClick={onCancel}
        className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        title={t('resignModal.cancelButton')}
        aria-label={t('ui.common.close')}
      >
        <X className="w-5 h-5" />
      </button>

      <div className="flex flex-col items-center justify-center pt-2">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-lg shadow-rose-500/20">
          <AlertTriangle className="w-9 h-9" />
        </div>

        <h2
          id="resign-modal-title"
          data-testid="resign-confirm-title"
          className="text-xl font-black mt-3 tracking-tight text-slate-900 dark:text-white"
        >
          {t('resignModal.title')}
        </h2>

        <p
          id="resign-modal-desc"
          className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed"
        >
          {t('resignModal.description')}
        </p>
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
        <button
          type="button"
          data-testid="resign-confirm-cancel-btn"
          onClick={onCancel}
          className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-2xs hover:shadow-xs active:scale-[0.99]"
        >
          {t('resignModal.cancelButton')}
        </button>

        <button
          type="button"
          data-testid="resign-confirm-btn"
          onClick={onConfirm}
          className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/30 transition-all active:scale-[0.99] flex items-center justify-center gap-1.5"
        >
          {t('resignModal.confirmButton')}
        </button>
      </div>
    </ModalShell>
  );
};
