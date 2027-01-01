/**
 * Hash size setting of the engine dialog.
 *
 * @remarks
 * Extracted from `EngineAdvancedSettings.tsx` (issue #356, lot 3). Cloud
 * modes disable it because the calculation runs remotely and the local
 * WASM memory is irrelevant.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HardDrive } from 'lucide-react';
import { type EngineSettings, HASH_SIZE_PRESETS } from '../engine';
import { useI18n } from '../i18n';

interface EngineHashSettingProps {
  /** Settings being edited. */
  draft: EngineSettings;
  /** Replaces the drafted settings. */
  onDraftChange: (draft: EngineSettings) => void;
  /** Whether the setting is greyed out (cloud modes). */
  disabled: boolean;
}

/** Hash size presets, greyed out in cloud modes. */
export const EngineHashSetting: React.FC<EngineHashSettingProps> = ({
  draft,
  onDraftChange,
  disabled,
}) => {
  const { translations } = useI18n();
  const m = translations.engineModal;
  const setDraft = onDraftChange;

  return (
    <section
      data-testid="engine-setting-hash"
      className={`border rounded-xl p-4 space-y-3 transition-opacity duration-200 ${
        disabled
          ? 'bg-slate-100/60 dark:bg-slate-950/20 border-slate-200/60 dark:border-slate-800/40 opacity-50'
          : 'bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <span className="font-semibold text-slate-900 dark:text-slate-200">{m.hash.title}</span>
        </div>
        {disabled ? (
          <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            {m.modes.notApplicableCloud}
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-md bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/80 text-xs font-mono font-bold text-purple-800 dark:text-purple-300">
            {draft.hashSizeMb} {m.hash.unit}
          </span>
        )}
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {m.hash.description}
      </p>
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 pt-1">
        {HASH_SIZE_PRESETS.map((mb) => (
          <button
            key={`hash_${mb}`}
            type="button"
            disabled={disabled}
            onClick={() => setDraft({ ...draft, hashSizeMb: mb })}
            className={`py-1.5 px-1 text-center rounded text-xs font-mono font-semibold transition-colors ${
              disabled
                ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed border border-slate-200/40 dark:border-slate-800/40'
                : draft.hashSizeMb === mb
                  ? 'bg-purple-600 text-white shadow-sm shadow-purple-900/30'
                  : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent'
            }`}
          >
            {mb} {m.hash.unit}
          </button>
        ))}
      </div>
    </section>
  );
};
