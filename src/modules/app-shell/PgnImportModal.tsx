/**
 * Provides the UI for loading and parsing PGN text or sample games.
 *
 * @remarks
 * File and text input are passed to parser callbacks; game-state replacement
 * remains outside the modal.
 *
 * @packageDocumentation
 */
import React, { useState, useEffect } from 'react';
import { AlertTriangle, BookOpen, Sparkles, Upload, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { PgnDatabaseBrowser } from './PgnDatabaseBrowser';
import { PgnImportTab } from '../board-ui/PgnImportTab';

interface PgnImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadPgn: (pgnContent: string) => { success: boolean; errors: string[] };
  initialTab?: 'database' | 'import';
}

/** Imports PGN text and reports parsing issues to the user. */
export const PgnImportModal: React.FC<PgnImportModalProps> = ({
  isOpen,
  onClose,
  onLoadPgn,
  initialTab = 'database',
}) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'database' | 'import'>(initialTab);
  const [errorMessages, setErrorMessages] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setErrorMessages([]);
    }
  }, [isOpen, initialTab]);

  // Handle escape key
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const submitPgn = (content: string) => {
    const res = onLoadPgn(content);
    if (res.success) {
      setErrorMessages([]);
      onClose();
    } else {
      setErrorMessages(res.errors);
    }
  };

  return (
    <div
      role="dialog"
      data-testid="pgn-modal"
      aria-modal="true"
      aria-label={t('pgnModal.title')}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col text-slate-800 dark:text-slate-100 max-h-[92dvh] overflow-hidden transition-colors">
        {/* Header with Navigation Tabs */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-600/10 text-red-600 dark:text-red-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{t('pgnModal.title')}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 font-semibold border border-red-200 dark:border-red-800">
                  {t('pgnModal.databaseBadge')}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                {t('pgnModal.databaseSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switchers */}
            <div className="flex items-center bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                data-testid="tab-database"
                onClick={() => setActiveTab('database')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                  activeTab === 'database'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('ui.database.library')}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                  10
                </span>
              </button>

              <button
                type="button"
                data-testid="tab-import"
                onClick={() => setActiveTab('import')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                  activeTab === 'import'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('ui.database.importPgn')}</span>
              </button>
            </div>

            <button
              data-testid="pgn-modal-close"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors ml-2"
              title={t('ui.database.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Error message banner */}
        {errorMessages.length > 0 && (
          <div
            data-testid="pgn-error-banner"
            className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3 text-red-800 dark:text-red-200 text-xs"
          >
            <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <strong className="font-semibold text-red-900 dark:text-red-300">
                {t('pgnModal.errorTitle')}
              </strong>
              <ul className="list-disc list-inside space-y-0.5">
                {errorMessages.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 1: Games Database Explorer */}
        {activeTab === 'database' && <PgnDatabaseBrowser onSubmitPgn={submitPgn} />}

        {/* TAB 2: Custom PGN Import / Upload */}
        {activeTab === 'import' && <PgnImportTab onSubmitPgn={submitPgn} onClose={onClose} />}
      </div>
    </div>
  );
};
