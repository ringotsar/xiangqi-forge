/**
 * CPU thread count setting of the engine dialog.
 *
 * @remarks
 * Extracted from `EngineAdvancedSettings.tsx` (issue #356, lot 3). The
 * slider is bounded by the host core count; cloud modes disable it because
 * the calculation runs remotely.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Cpu } from 'lucide-react';
import { type EngineSettings } from '../engine';
import { useI18n } from '../i18n';

interface EngineThreadsSettingProps {
  /** Settings being edited. */
  draft: EngineSettings;
  /** Replaces the drafted settings. */
  onDraftChange: (draft: EngineSettings) => void;
  /** Logical cores of the host. */
  hardwareCores: number;
  /** Upper bound of the thread slider (the host core count). */
  maxThreads: number;
  /** Thread shortcuts offered as buttons. */
  threadPresets: readonly number[];
  /** Whether the setting is greyed out (cloud modes). */
  disabled: boolean;
}

/** Thread count slider and presets, greyed out in cloud modes. */
export const EngineThreadsSetting: React.FC<EngineThreadsSettingProps> = ({
  draft,
  onDraftChange,
  hardwareCores,
  maxThreads,
  threadPresets,
  disabled,
}) => {
  const { translations } = useI18n();
  const m = translations.engineModal;
  const setDraft = onDraftChange;

  return (
    <section
      data-testid="engine-setting-threads"
      className={`border rounded-xl p-4 space-y-3 transition-opacity duration-200 ${
        disabled
          ? 'bg-slate-100/60 dark:bg-slate-950/20 border-slate-200/60 dark:border-slate-800/40 opacity-50'
          : 'bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <span className="font-semibold text-slate-900 dark:text-slate-200">
            {m.threads.title}
          </span>
        </div>
        {disabled ? (
          <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            {m.modes.notApplicableCloud}
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-md bg-sky-100 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/80 text-xs font-mono font-bold text-sky-800 dark:text-sky-300">
            {Math.min(draft.threads, maxThreads)}{' '}
            {draft.threads > 1 ? m.threads.badgeMultiple : m.threads.badgeOne}
          </span>
        )}
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {m.threads.description}
      </p>
      <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
        <span>
          {m.threads.detectedHost}{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {hardwareCores} {m.threads.logicalCores} (max)
          </strong>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          disabled={disabled}
          min={1}
          max={maxThreads}
          step={1}
          value={Math.min(draft.threads, maxThreads)}
          onChange={(e) =>
            setDraft({
              ...draft,
              threads: Math.min(Number.parseInt(e.target.value, 10), maxThreads),
            })
          }
          style={{
            background: `linear-gradient(to right, #0284c7 0%, #0284c7 ${
              maxThreads > 1
                ? ((Math.min(draft.threads, maxThreads) - 1) / (maxThreads - 1)) * 100
                : 0
            }%, var(--slider-track, #e2e8f0) ${
              maxThreads > 1
                ? ((Math.min(draft.threads, maxThreads) - 1) / (maxThreads - 1)) * 100
                : 0
            }%, var(--slider-track, #e2e8f0) 100%)`,
          }}
          className="flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-sky-600 dark:accent-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
      <div className="flex flex-wrap gap-1.5 pt-1">
        {threadPresets.map((num) => (
          <button
            key={`thread_${num}`}
            type="button"
            disabled={disabled}
            onClick={() => setDraft({ ...draft, threads: num })}
            className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
              disabled
                ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed border-slate-200/40 dark:border-slate-800/40'
                : Math.min(draft.threads, maxThreads) === num
                  ? 'bg-sky-600 text-white border-transparent shadow-sm shadow-sky-900/30'
                  : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-transparent'
            }`}
          >
            {num} {num === 1 ? m.threads.unitOne : m.threads.unitMultiple}
          </button>
        ))}
      </div>
    </section>
  );
};
