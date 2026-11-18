/**
 * Renders the license and source code distribution modal for the application.
 *
 * @remarks
 * Displays GNU GPLv3 license information for Fairy-Stockfish, provides the direct
 * download link for the complete corresponding WebAssembly and NNUE sources, and
 * distinguishes proprietary application code from third-party license terms.
 * The UCI transport boundary is architectural, not a legal compliance finding.
 *
 * @packageDocumentation
 */
import React, { useEffect, useCallback } from 'react';
import {
  Scale,
  Download,
  ExternalLink,
  X,
  ShieldCheck,
  FileCode,
  CheckCircle2,
} from 'lucide-react';
import { useI18n } from '../i18n';

/** Properties defining the open state and dismiss handler for the license modal. */
export interface LicenseModalProps {
  /** Whether the modal is currently visible on screen. */
  readonly isOpen: boolean;
  /** Callback invoked when the user dismisses the modal. */
  readonly onClose: () => void;
}

/**
 * Modal presenting license information, GNU GPLv3 source distribution,
 * and project credits for Fairy-Stockfish.
 */
export const LicenseModal: React.FC<LicenseModalProps> = ({ isOpen, onClose }) => {
  const { t } = useI18n();

  // Close modal when pressing the Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    window.addEventListener('keydown', handleKeyDown);
    return (): void => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="license-modal-title"
      data-testid="license-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e): void => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-xl max-h-[90dvh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200 dark:border-emerald-800/60">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="license-modal-title"
                data-testid="license-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                {t('licenseModal.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('licenseModal.engineGplTitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="license-modal-close"
            onClick={onClose}
            aria-label={t('licenseModal.close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto modal-scroll space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {/* Engine License Section */}
          <section
            data-testid="engine-gpl-source-section"
            className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/70 dark:bg-slate-950/40 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {t('licenseModal.engineGplTitle')}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-mono font-bold text-[11px] border border-emerald-300 dark:border-emerald-800">
                {t('licenseModal.engineGplBadge')}
              </span>
            </div>

            <p className="text-slate-600 dark:text-slate-400">
              {t('licenseModal.engineGplDescription')}
            </p>

            {/* Source download action button */}
            <div className="pt-1">
              <a
                href="/engine/fairy-stockfish-nnue-src.zip"
                download="fairy-stockfish-nnue-src.zip"
                data-testid="download-gpl-zip"
                title={t('licenseModal.downloadTooltip')}
                className="w-full inline-flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white hover:bg-emerald-50 dark:bg-slate-800/90 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700/60 text-slate-900 dark:text-slate-100 font-semibold shadow-sm transition-all group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="truncate">{t('licenseModal.downloadSourceButton')}</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-400 shrink-0">
                  {t('licenseModal.sourceZipSize')}
                </span>
              </a>
            </div>

            {/* Archive details and contents */}
            <div className="rounded-lg bg-white/70 dark:bg-slate-900/60 p-3 border border-slate-200/80 dark:border-slate-800/80 space-y-1.5 text-[11px]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{t('licenseModal.sourceDetails')}</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{t('licenseModal.nnueCredits')}</span>
              </div>
            </div>

            {/* Link to official GitHub */}
            <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{t('licenseModal.repositoryLabel')}</span>
              <a
                href="https://github.com/fairy-stockfish/Fairy-Stockfish"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
              >
                <span>{t('licenseModal.repositoryLink')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </section>

          {/* First-party and third-party licensing notice */}
          <section className="border border-slate-200 dark:border-slate-800/80 rounded-xl p-3.5 bg-slate-50/50 dark:bg-slate-950/20 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
              {t('licenseModal.appNotice')}
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex justify-end">
          <button
            type="button"
            data-testid="license-modal-footer-close"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
          >
            {t('licenseModal.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
