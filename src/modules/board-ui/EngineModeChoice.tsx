/**
 * Lets the user pick the analysis engine (local Fairy-Stockfish or cloud).
 *
 * @remarks
 * Edits the drafted `EngineSettings` through a callback; worker lifecycle and
 * URL validation remain owned by the engine module.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Brain, Globe } from 'lucide-react';
import { EngineSettings } from '../engine';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';
import { engineChoiceCheck } from './EngineChoiceCheck';

interface EngineModeChoiceProps {
  /** Settings being edited. */
  draft: EngineSettings;
  /** Replaces the drafted settings. */
  onDraftChange: (draft: EngineSettings) => void;
}

/** Pinned section offering the four engine modes and their contextual details. */
export const EngineModeChoice: React.FC<EngineModeChoiceProps> = ({ draft, onDraftChange }) => {
  const { translations } = useI18n();
  const m = translations.engineModal;
  const setDraft = onDraftChange;
  const isCloudMode = draft.engineMode === 'chessdb' || draft.engineMode === 'custom-api';

  return (
    <section
      data-testid="engine-choice"
      className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-xl p-3 sm:p-3.5 space-y-2.5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          <span className="font-semibold text-slate-900 dark:text-slate-200">{m.modes.title}</span>
        </div>
        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-pink-100 dark:bg-pink-950/60 border border-pink-200 dark:border-pink-800/80 text-pink-700 dark:text-pink-300">
          {isCloudMode ? m.modes.cloudPerformanceHint : m.modes.localPerformanceHint}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
        {/* Mode 1: Fairy-Stockfish HCE */}
        <button
          type="button"
          data-testid="engine-mode-fairy-stockfish-hce"
          onClick={() =>
            setDraft({
              ...draft,
              engineMode: 'fairy-stockfish-hce',
              model: 'stockfish-classic-hce',
              computeMode: 'local',
            })
          }
          className={`p-2.5 sm:p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all ${
            draft.engineMode === 'fairy-stockfish-hce'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-sm shadow-emerald-200 dark:shadow-emerald-950/30 ring-1 ring-emerald-500/50'
              : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
              {engineChoiceCheck(draft.engineMode === 'fairy-stockfish-hce', 'emerald')}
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
          data-testid="engine-mode-fairy-stockfish-nnue"
          onClick={() =>
            setDraft({
              ...draft,
              engineMode: 'fairy-stockfish-nnue',
              model: 'stockfish-nnue-full',
              computeMode: 'local',
            })
          }
          className={`p-2.5 sm:p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all ${
            draft.engineMode === 'fairy-stockfish-nnue'
              ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-500 shadow-sm shadow-purple-200 dark:shadow-purple-950/30 ring-1 ring-purple-500/50'
              : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
              {engineChoiceCheck(draft.engineMode === 'fairy-stockfish-nnue', 'purple')}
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
              {engineChoiceCheck(draft.engineMode === 'chessdb', 'sky')}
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
              {engineChoiceCheck(draft.engineMode === 'custom-api', 'indigo')}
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
            className={`w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-200 ${FOCUS_OUTLINE_CLASS}`}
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
  );
};
