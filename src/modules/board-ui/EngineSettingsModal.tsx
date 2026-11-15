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
import React, { useState, useEffect } from 'react';
import {
  X,
  RotateCcw,
  Sliders,
  Cpu,
  Layers,
  Clock,
  Gauge,
  HardDrive,
  Brain,
  Check,
  CheckCircle2,
  Globe,
  Download,
  Code2,
  Award,
  ChevronDown,
} from 'lucide-react';
import {
  EngineSettings,
  DEFAULT_ENGINE_SETTINGS,
  HASH_SIZE_PRESETS,
  estimateEngineElo,
  EloCategory,
} from '../engine';
import { useI18n } from '../i18n';

interface EngineSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: EngineSettings;
  onSave: (settings: EngineSettings) => void;
  onReset: () => void;
}

interface EloColorTheme {
  readonly iconBg: string;
  readonly iconColor: string;
  readonly categoryBadge: string;
  readonly valueText: string;
  readonly progressBar: string;
}

function getCategoryColorTheme(category: EloCategory): EloColorTheme {
  switch (category) {
    case 'beginner':
      return {
        iconBg: 'bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        categoryBadge: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        valueText: 'text-emerald-600 dark:text-emerald-400',
        progressBar: 'bg-emerald-500 dark:bg-emerald-400',
      };
    case 'amateur':
      return {
        iconBg: 'bg-teal-100 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800',
        iconColor: 'text-teal-600 dark:text-teal-400',
        categoryBadge: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
        valueText: 'text-teal-600 dark:text-teal-400',
        progressBar: 'bg-teal-500 dark:bg-teal-400',
      };
    case 'club':
      return {
        iconBg: 'bg-sky-100 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800',
        iconColor: 'text-sky-600 dark:text-sky-400',
        categoryBadge: 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        valueText: 'text-sky-600 dark:text-sky-400',
        progressBar: 'bg-sky-500 dark:bg-sky-400',
      };
    case 'regionalMaster':
      return {
        iconBg: 'bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800',
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        categoryBadge: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        valueText: 'text-indigo-600 dark:text-indigo-400',
        progressBar: 'bg-indigo-500 dark:bg-indigo-400',
      };
    case 'nationalMaster':
      return {
        iconBg: 'bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800',
        iconColor: 'text-purple-600 dark:text-purple-400',
        categoryBadge: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        valueText: 'text-purple-600 dark:text-purple-400',
        progressBar: 'bg-purple-500 dark:bg-purple-400',
      };
    case 'grandmaster':
      return {
        iconBg: 'bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800',
        iconColor: 'text-rose-600 dark:text-rose-400',
        categoryBadge: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        valueText: 'text-rose-600 dark:text-rose-400',
        progressBar: 'bg-rose-500 dark:bg-rose-400',
      };
    case 'superGrandmaster':
      return {
        iconBg: 'bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800',
        iconColor: 'text-amber-600 dark:text-amber-400',
        categoryBadge: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        valueText: 'text-amber-600 dark:text-amber-400',
        progressBar: 'bg-amber-500 dark:bg-amber-400',
      };
    case 'supercomputer':
    default:
      return {
        iconBg: 'bg-fuchsia-100 dark:bg-fuchsia-950/60 border border-fuchsia-200 dark:border-fuchsia-800',
        iconColor: 'text-fuchsia-600 dark:text-fuchsia-400',
        categoryBadge: 'bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800',
        valueText: 'text-fuchsia-600 dark:text-fuchsia-400',
        progressBar: 'bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500',
      };
  }
}

/** Edits validated engine mode and search settings in a modal dialog. */
export const EngineSettingsModal: React.FC<EngineSettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSave,
  onReset,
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
    new Set([...candidateThreadPresets.filter((n) => n <= maxThreads), maxThreads])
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

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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

  // Dynamic engine Elo rating estimation based on selected mode & search settings
  const eloEstimation = estimateEngineElo(draft, hardwareCores);
  const eloColorTheme = getCategoryColorTheme(eloEstimation.category);
  const categoryLabel = m.eloEstimation.categories[eloEstimation.category];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="engine-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 dark:bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 transition-colors">
        {/* ============================================================ */}
        {/* PINNED TOP CONTAINER (Header, choice of the engine)           */}
        {/* (Non-scrollable, kept permanently visible during adjustments) */}
        {/* ============================================================ */}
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
            {/* 1. CHOIX DU MOTEUR D'ANALYSE */}
            <section data-testid="engine-choice" className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-xl p-3 sm:p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                  <span className="font-semibold text-slate-900 dark:text-slate-200">
                    {m.modes.title}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-pink-100 dark:bg-pink-950/60 border border-pink-200 dark:border-pink-800/80 text-pink-700 dark:text-pink-300">
                  {isCloudMode ? m.modes.cloudPerformanceHint : m.modes.localPerformanceHint}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                {/* Mode 1: Fairy-Stockfish HCE */}
                <button
                  type="button"
                  data-testid="engine-mode-fairy-hce"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      engineMode: 'fairy-hce',
                      model: 'stockfish-classic-hce',
                      computeMode: 'local',
                    })
                  }
                  className={`p-2.5 sm:p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all ${
                    draft.engineMode === 'fairy-hce'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-sm shadow-emerald-200 dark:shadow-emerald-950/30 ring-1 ring-emerald-500/50'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                      {draft.engineMode === 'fairy-hce' && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {m.modes.fairyHceTitle}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100/70 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-slate-700">
                      {m.modes.fairyHceBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {m.modes.fairyHceDesc}
                  </p>
                </button>

                {/* Mode 2: Fairy-Stockfish NNUE */}
                <button
                  type="button"
                  data-testid="engine-mode-fairy-nnue"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      engineMode: 'fairy-nnue',
                      model: 'stockfish-nnue-full',
                      computeMode: 'local',
                    })
                  }
                  className={`p-2.5 sm:p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all ${
                    draft.engineMode === 'fairy-nnue'
                      ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-500 shadow-sm shadow-purple-200 dark:shadow-purple-950/30 ring-1 ring-purple-500/50'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                      {draft.engineMode === 'fairy-nnue' && (
                        <Check className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                      )}
                      {m.modes.fairyNnueTitle}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-100/70 dark:bg-slate-800 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-slate-700">
                      {m.modes.fairyNnueBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {m.modes.fairyNnueDesc}
                  </p>
                </button>

                {/* Mode 3: ChessDB Cloud */}
                <button
                  type="button"
                  data-testid="engine-mode-chessdb"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      engineMode: 'chessdb',
                      computeMode: 'remote',
                    })
                  }
                  className={`p-2.5 sm:p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all ${
                    draft.engineMode === 'chessdb'
                      ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-500 shadow-sm shadow-sky-200 dark:shadow-sky-950/30 ring-1 ring-sky-500/50'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                      {draft.engineMode === 'chessdb' && (
                        <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      )}
                      {m.modes.chessDbTitle}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-100/70 dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-slate-700">
                      {m.modes.chessDbBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {m.modes.chessDbDesc}
                  </p>
                </button>

                {/* Mode 4: API Personnalisée */}
                <button
                  type="button"
                  data-testid="engine-mode-custom-api"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      engineMode: 'custom-api',
                      computeMode: 'remote',
                    })
                  }
                  className={`p-2.5 sm:p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all ${
                    draft.engineMode === 'custom-api'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 shadow-sm shadow-indigo-200 dark:shadow-indigo-950/30 ring-1 ring-indigo-500/50'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                      {draft.engineMode === 'custom-api' && (
                        <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      )}
                      {m.modes.customApiTitle}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-100/70 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-700">
                      {m.modes.customApiBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {m.modes.customApiDesc}
                  </p>
                </button>
              </div>

              {/* Détails contextuels selon le mode sélectionné */}
              {draft.engineMode === 'custom-api' && (
                <div className="pt-2 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 rounded-lg p-3">
                  <label
                    htmlFor="custom-api-endpoint"
                    className="text-[11px] text-slate-700 dark:text-slate-300 block mb-1 font-medium"
                  >
                    {m.modes.endpointLabel}
                  </label>
                  <input
                    id="custom-api-endpoint"
                    type="text"
                    value={draft.remoteEndpointUrl ?? ''}
                    onChange={(e) => setDraft({ ...draft, remoteEndpointUrl: e.target.value })}
                    placeholder={m.modes.endpointPlaceholder}
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {draft.engineMode === 'chessdb' && (
                <div className="pt-2 bg-sky-50/50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/40 rounded-lg p-3 text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0" />
                  <span>{m.modes.chessDbNote}</span>
                </div>
              )}
            </section>

          </div>
        </div>

        {/* Scrollable content: the advanced settings, folded, then the engine's licence */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-slate-800 dark:text-slate-200 text-sm">
          {/* Everything but the choice of the engine. Folded each time the dialog opens:
              choosing the engine is all the dialog asks for. */}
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
                  <span className="block font-semibold text-slate-900 dark:text-slate-200">{m.advanced.title}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {m.advanced.summary}
                  </span>
                </span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="p-3 sm:p-4 space-y-5 border-t border-slate-200 dark:border-slate-800/80">
              {/* Estimated strength: it follows the settings below, so it sits with them */}
              <div
                data-testid="engine-elo-estimation"
                className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-xl p-3 sm:p-3.5 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${eloColorTheme.iconBg}`}
                    >
                      <Award className={`w-4 h-4 ${eloColorTheme.iconColor}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                          {m.eloEstimation.title}
                        </span>
                        <span
                          data-testid="engine-elo-category"
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${eloColorTheme.categoryBadge}`}
                        >
                          {categoryLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {eloEstimation.isCloud ? m.eloEstimation.cloudEstimate : m.eloEstimation.hint}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      data-testid="engine-elo-value"
                      className={`text-lg sm:text-xl font-mono font-black tracking-tight ${eloColorTheme.valueText}`}
                    >
                      {eloEstimation.isCloud ? `${eloEstimation.elo}+` : `~${eloEstimation.elo}`}{' '}
                      <span className="text-xs font-sans font-bold text-slate-500 dark:text-slate-400">
                        ELO
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Bar / Gauge */}
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${eloColorTheme.progressBar}`}
                    style={{ width: `${eloEstimation.progressPercent}%` }}
                  />
                </div>
              </div>

              {/* ============================================================ */}
              {/* 2. MultiPV (Nombre de lignes d'analyse)                       */}
              {/* ============================================================ */}
              <section data-testid="engine-setting-multipv" className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 space-y-3">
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
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        draft.multiPv === val
                          ? 'bg-red-600 text-white shadow-sm shadow-red-900/30 font-semibold'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent'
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
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        isDepthDisabled
                          ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed border border-slate-200/40 dark:border-slate-800/40'
                          : draft.depth === opt.value
                          ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-900/30 font-semibold'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent'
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
                            draft.searchTimeSeconds > 1
                              ? m.searchTime.unitMultiple
                              : m.searchTime.unitOne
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
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        isSearchTimeDisabled
                          ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed border border-slate-200/40 dark:border-slate-800/40'
                          : draft.searchTimeSeconds === opt.value
                          ? 'bg-amber-600 text-white shadow-sm shadow-amber-900/30 font-semibold'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent'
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
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        isThreadsDisabled
                          ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed border border-slate-200/40 dark:border-slate-800/40'
                          : Math.min(draft.threads, maxThreads) === num
                          ? 'bg-sky-600 text-white shadow-sm shadow-sky-900/30 font-semibold'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent'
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

          {/* ============================================================ */}
          {/* 7. Code Source du Moteur & Licence Libre (GNU GPLv3)         */}
          {/* ============================================================ */}
          <section
            data-testid="engine-gpl-source-section"
            className="border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/40"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold text-slate-900 dark:text-slate-200">
                  {m.gplSource.title}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-[11px] font-mono font-bold text-emerald-800 dark:text-emerald-300">
                {m.gplSource.badge}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {m.gplSource.description}
            </p>
            <div className="pt-1">
              <a
                href="/engine/fairy-stockfish-nnue-src.zip"
                download="fairy-stockfish-nnue-src.zip"
                data-testid="download-gpl-zip"
                className="w-full sm:w-auto inline-flex items-center justify-between gap-4 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 dark:bg-slate-800/90 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 hover:border-emerald-300 dark:hover:border-emerald-700/60 transition-all text-xs group shadow-sm"
                title={m.gplSource.zipTooltip}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="font-semibold">{m.gplSource.downloadButton}</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-400 shrink-0">
                  {m.gplSource.sizeLabel}
                </span>
              </a>
            </div>
          </section>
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
      </div>
    </div>
  );
};
