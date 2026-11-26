/**
 * Folds the advanced search settings (lines, depth, time, threads, hash) of the engine dialog.
 *
 * @remarks
 * Folded again each time the dialog opens: choosing the engine is all the
 * dialog asks for. Cloud modes grey out the settings that do not apply to them.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Sliders, Cpu, Layers, Clock, Gauge, HardDrive, ChevronDown } from 'lucide-react';
import { EngineSettings, HASH_SIZE_PRESETS } from '../engine';
import { useI18n } from '../i18n';
import { EngineEloEstimationCard } from './EngineEloEstimationCard';

interface EngineAdvancedSettingsProps {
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
}

/** Collapsible `<details>` holding the strength estimate and the five search settings. */
export const EngineAdvancedSettings: React.FC<EngineAdvancedSettingsProps> = ({
  draft,
  onDraftChange,
  hardwareCores,
  maxThreads,
  threadPresets,
}) => {
  const { translations } = useI18n();
  const m = translations.engineModal;
  const setDraft = onDraftChange;

  // Cloud & non-pertinent states determination
  const isChessDb = draft.engineMode === 'chessdb';
  const isCustomApi = draft.engineMode === 'custom-api';
  const isCloudMode = isChessDb || isCustomApi;

  // In ChessDB (instant pre-computed database lookup), depth and search time are non-configurable
  const isDepthDisabled = isChessDb;
  const isSearchTimeDisabled = isChessDb;

  // In both Cloud modes (ChessDB & Custom API), calculation is performed remotely: host CPU and local WASM RAM are irrelevant
  const isThreadsDisabled = isCloudMode;
  const isHashDisabled = isCloudMode;

  return (
    <details
      data-testid="engine-advanced-settings"
      className="group rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/60"
    >
      <summary
        data-testid="engine-advanced-settings-toggle"
        className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Sliders className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <span className="min-w-0">
            <span className="block font-semibold text-slate-900 dark:text-slate-200">
              {m.advanced.title}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {m.advanced.summary}
            </span>
          </span>
        </span>
        <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="p-3 sm:p-4 space-y-5 border-t border-slate-200 dark:border-slate-800/80">
        {/* Estimated strength: it follows the settings below, so it sits with them */}
        <EngineEloEstimationCard draft={draft} hardwareCores={hardwareCores} />

        {/* ============================================================ */}
        {/* 2. MultiPV (Nombre de lignes d'analyse)                       */}
        {/* ============================================================ */}
        <section
          data-testid="engine-setting-multipv"
          className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span className="font-semibold text-slate-900 dark:text-slate-200">
                {m.multiPv.title}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-red-100 dark:bg-red-950/60 border border-red-200 dark:border-red-800/80 text-xs font-mono font-bold text-red-700 dark:text-red-300">
              {draft.multiPv} {draft.multiPv > 1 ? m.multiPv.badgeMultiple : m.multiPv.badgeOne}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {m.multiPv.description}
          </p>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={draft.multiPv}
              onChange={(e) => setDraft({ ...draft, multiPv: Number.parseInt(e.target.value, 10) })}
              style={{
                background: `linear-gradient(to right, #dc2626 0%, #dc2626 ${((draft.multiPv - 1) / 4) * 100}%, var(--slider-track, #e2e8f0) ${((draft.multiPv - 1) / 4) * 100}%, var(--slider-track, #e2e8f0) 100%)`,
              }}
              className="flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-red-600 dark:accent-red-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                key={`multipv_${val}`}
                type="button"
                onClick={() => setDraft({ ...draft, multiPv: val })}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  draft.multiPv === val
                    ? 'bg-red-600 text-white border-transparent shadow-sm shadow-red-900/30'
                    : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-transparent'
                }`}
              >
                {val} {val === 1 ? m.multiPv.recommended : m.multiPv.linesUnit}
              </button>
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 3. Profondeur de calcul (Search Depth)                        */}
        {/* ============================================================ */}
        <section
          data-testid="engine-setting-depth"
          className={`border rounded-xl p-4 space-y-3 transition-opacity duration-200 ${
            isDepthDisabled
              ? 'bg-slate-100/60 dark:bg-slate-950/20 border-slate-200/60 dark:border-slate-800/40 opacity-50'
              : 'bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="font-semibold text-slate-900 dark:text-slate-200">
                {m.depth.title}
              </span>
            </div>
            {isDepthDisabled ? (
              <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                {m.modes.notApplicableCloud}
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300">
                {draft.depth === 0 ? m.depth.unlimited : `${draft.depth} ${m.depth.unit}`}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {m.depth.description}
          </p>
          <div className="flex items-center gap-3">
            <input
              type="range"
              disabled={isDepthDisabled}
              min={0}
              max={36}
              step={2}
              value={draft.depth}
              onChange={(e) => setDraft({ ...draft, depth: Number.parseInt(e.target.value, 10) })}
              style={{
                background: `linear-gradient(to right, #059669 0%, #059669 ${(draft.depth / 36) * 100}%, var(--slider-track, #e2e8f0) ${(draft.depth / 36) * 100}%, var(--slider-track, #e2e8f0) 100%)`,
              }}
              className="flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-emerald-600 dark:accent-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[
              { label: m.depth.unlimited.replace(' (∞)', ''), value: 0 },
              { label: `14 ${m.depth.unit}`, value: 14 },
              { label: m.depth.defaultLabel, value: 18 },
              { label: `22 ${m.depth.unit}`, value: 22 },
              { label: `26 ${m.depth.unit}`, value: 26 },
              { label: `30 ${m.depth.unit}`, value: 30 },
            ].map((opt) => (
              <button
                key={`depth_${opt.value}`}
                type="button"
                disabled={isDepthDisabled}
                onClick={() => setDraft({ ...draft, depth: opt.value })}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  isDepthDisabled
                    ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed border-slate-200/40 dark:border-slate-800/40'
                    : draft.depth === opt.value
                      ? 'bg-emerald-600 text-white border-transparent shadow-sm shadow-emerald-900/30'
                      : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 4. Temps de réflexion par coup (Search Time)                 */}
        {/* ============================================================ */}
        <section
          data-testid="engine-setting-search-time"
          className={`border rounded-xl p-4 space-y-3 transition-opacity duration-200 ${
            isSearchTimeDisabled
              ? 'bg-slate-100/60 dark:bg-slate-950/20 border-slate-200/60 dark:border-slate-800/40 opacity-50'
              : 'bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="font-semibold text-slate-900 dark:text-slate-200">
                {m.searchTime.title}
              </span>
            </div>
            {isSearchTimeDisabled ? (
              <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                {m.modes.notApplicableCloud}
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-xs font-mono font-bold text-amber-800 dark:text-amber-300">
                {draft.searchTimeSeconds === 0
                  ? m.searchTime.infinite
                  : `${draft.searchTimeSeconds} ${
                      draft.searchTimeSeconds > 1 ? m.searchTime.unitMultiple : m.searchTime.unitOne
                    }`}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {m.searchTime.description}
          </p>
          <div className="flex items-center gap-3">
            <input
              type="range"
              disabled={isSearchTimeDisabled}
              min={0}
              max={30}
              step={1}
              value={draft.searchTimeSeconds}
              onChange={(e) =>
                setDraft({ ...draft, searchTimeSeconds: Number.parseInt(e.target.value, 10) })
              }
              style={{
                background: `linear-gradient(to right, #d97706 0%, #d97706 ${(draft.searchTimeSeconds / 30) * 100}%, var(--slider-track, #e2e8f0) ${(draft.searchTimeSeconds / 30) * 100}%, var(--slider-track, #e2e8f0) 100%)`,
              }}
              className="flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-amber-600 dark:accent-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[
              { label: `${m.searchTime.infinite.replace(' (∞)', '')} (0s)`, value: 0 },
              { label: m.searchTime.fastLabel, value: 2 },
              { label: m.searchTime.defaultLabel, value: 4 },
              { label: '8s', value: 8 },
              { label: m.searchTime.deepLabel, value: 12 },
              { label: '20s', value: 20 },
            ].map((opt) => (
              <button
                key={`time_${opt.value}`}
                type="button"
                disabled={isSearchTimeDisabled}
                onClick={() => setDraft({ ...draft, searchTimeSeconds: opt.value })}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  isSearchTimeDisabled
                    ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed border-slate-200/40 dark:border-slate-800/40'
                    : draft.searchTimeSeconds === opt.value
                      ? 'bg-amber-600 text-white border-transparent shadow-sm shadow-amber-900/30'
                      : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 5. Cœurs CPU (Threads) - Max borné par le matériel hôte      */}
        {/* ============================================================ */}
        <section
          data-testid="engine-setting-threads"
          className={`border rounded-xl p-4 space-y-3 transition-opacity duration-200 ${
            isThreadsDisabled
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
            {isThreadsDisabled ? (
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
              disabled={isThreadsDisabled}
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
                disabled={isThreadsDisabled}
                onClick={() => setDraft({ ...draft, threads: num })}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  isThreadsDisabled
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

        {/* ============================================================ */}
        {/* 6. Mémoire allouée / table de hachage (Hash Size)             */}
        {/* ============================================================ */}
        <section
          data-testid="engine-setting-hash"
          className={`border rounded-xl p-4 space-y-3 transition-opacity duration-200 ${
            isHashDisabled
              ? 'bg-slate-100/60 dark:bg-slate-950/20 border-slate-200/60 dark:border-slate-800/40 opacity-50'
              : 'bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span className="font-semibold text-slate-900 dark:text-slate-200">
                {m.hash.title}
              </span>
            </div>
            {isHashDisabled ? (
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
                disabled={isHashDisabled}
                onClick={() => setDraft({ ...draft, hashSizeMb: mb })}
                className={`py-1.5 px-1 text-center rounded text-xs font-mono font-semibold transition-colors ${
                  isHashDisabled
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
      </div>
    </details>
  );
};
