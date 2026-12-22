/**
 * Presents validated engine modes and search settings for user configuration.
 *
 * @remarks
 * The modal edits typed settings through callbacks; worker lifecycle and URL
 * validation remain owned by the engine module.
 *
 * On opening, the dialog shows the choice of the engine and nothing else to
 * set. The other settings (number of lines, depth, search time, threads, hash)
 * and the strength estimate that follows them are folded under "advanced
 * settings", and folded again each time the dialog is opened. The analysis
 * mode and the laboratory open this same dialog.
 *
 * @packageDocumentation
 */
import { ModalShell } from '@xiangqi-forge/ui';
import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Sliders, Check, CheckCircle2 } from 'lucide-react';
import { EngineSettings, DEFAULT_ENGINE_SETTINGS } from '../engine';
import type { EngineSwitchState } from '../engine/engine-service';
import { useI18n } from '../i18n';
import { EngineAdvancedSettings } from './EngineAdvancedSettings';
import { EngineModeChoice } from './EngineModeChoice';
import { EngineSwitchWaitingWindow } from './EngineSwitchWaitingWindow';

export { ENGINE_SWITCH_CANCEL_DELAY_MS } from './EngineSwitchWaitingWindow';

interface EngineSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: EngineSettings;
  onSave: (settings: EngineSettings) => void;
  onReset: () => void;
  /**
   * Switch of engine in progress, when the caller can report it.
   *
   * @remarks
   * Non-null replaces the settings form with a waiting window: the settings were
   * already saved, and only the loading of the new binary is left. Without this
   * prop the modal behaves as before (no waiting window), which keeps the two
   * concerns testable apart.
   */
  engineSwitch?: EngineSwitchState | null;
  /** Abandons the switch in progress; the previous engine keeps serving. */
  onCancelSwitch?: () => void;
}

/** Edits validated engine mode and search settings in a modal dialog. */
export const EngineSettingsModal: React.FC<EngineSettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSave,
  onReset,
  engineSwitch = null,
  onCancelSwitch,
}) => {
  const { translations } = useI18n();
  const m = translations.engineModal;

  // Detect host machine logical cores
  const hardwareCores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? Math.max(1, navigator.hardwareConcurrency)
      : 4;

  const maxThreads = hardwareCores;
  const candidateThreadPresets = [1, 2, 4, 8, 12, 16];
  const threadPresets = Array.from(
    new Set([...candidateThreadPresets.filter((n) => n <= maxThreads), maxThreads]),
  ).sort((a, b) => a - b);

  const [draft, setDraft] = useState<EngineSettings>(() => ({
    ...currentSettings,
    threads: Math.min(currentSettings.threads, maxThreads),
  }));
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  // Sync draft when modal opens and ensure threads <= hardwareCores
  useEffect(() => {
    if (isOpen) {
      setDraft({
        ...currentSettings,
        threads: Math.min(currentSettings.threads, hardwareCores),
      });
      setResetSuccessMessage(null);
    }
  }, [isOpen, currentSettings, hardwareCores]);

  if (!isOpen) return null;

  // A switch is loading a new binary: settings are already saved, and the only
  // useful information left is how far the load got.
  if (engineSwitch) {
    return (
      <EngineSwitchWaitingWindow
        isOpen={isOpen}
        onClose={onClose}
        engineSwitch={engineSwitch}
        onCancelSwitch={onCancelSwitch}
      />
    );
  }

  const handleResetToDefaults = () => {
    const defaults = {
      ...DEFAULT_ENGINE_SETTINGS,
      threads: Math.min(DEFAULT_ENGINE_SETTINGS.threads, hardwareCores),
    };
    setDraft(defaults);
    onReset();
    setResetSuccessMessage(m.resetSuccess);
    setTimeout(() => {
      setResetSuccessMessage(null);
    }, 3500);
  };

  const handleApply = () => {
    onSave({
      ...draft,
      threads: Math.min(draft.threads, maxThreads),
    });
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      testId="engine-settings-dialog"
      labelledBy="engine-settings-title"
      panelClassName="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92dvh] shadow-2xl overflow-y-auto overscroll-contain modal-scroll"
    >
      {/* One scroll surface keeps the engine choices and Apply reachable on short screens. */}
      <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-600/20 border border-red-200 dark:border-red-500/30 flex items-center justify-center text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5">
              <Sliders className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="engine-settings-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
              >
                {m.headerTitle}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={m.closeAriaLabel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reset Feedback Notification */}
        {resetSuccessMessage && (
          <div className="bg-emerald-50 dark:bg-emerald-950/70 border-b border-emerald-200 dark:border-emerald-800 px-5 py-2 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>{resetSuccessMessage}</span>
          </div>
        )}

        {/* Pinned choice of the engine */}
        <div className="p-3.5 sm:p-4 space-y-2.5">
          <EngineModeChoice draft={draft} onDraftChange={setDraft} />
        </div>
      </div>

      {/* Scrollable content: the advanced settings, folded, then the engine's licence */}
      <div className="p-4 sm:p-5 space-y-5 text-slate-800 dark:text-slate-200 text-sm">
        <EngineAdvancedSettings
          draft={draft}
          onDraftChange={setDraft}
          hardwareCores={hardwareCores}
          maxThreads={maxThreads}
          threadPresets={threadPresets}
        />
      </div>

      {/* Modal Footer */}
      <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90 flex flex-wrap items-center justify-between gap-3">
        {/* Reset to defaults button */}
        <button
          type="button"
          data-testid="engine-settings-reset"
          onClick={handleResetToDefaults}
          title={m.resetButtonTooltip}
          className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 border border-slate-300 dark:border-slate-700 transition-colors"
        >
          <RotateCcw className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          <span>{m.resetButton}</span>
        </button>

        {/* Action buttons */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            data-testid="engine-settings-cancel"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700"
          >
            {m.cancelButton}
          </button>
          <button
            type="button"
            data-testid="engine-settings-apply"
            onClick={handleApply}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-950 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>{m.applyButton}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
