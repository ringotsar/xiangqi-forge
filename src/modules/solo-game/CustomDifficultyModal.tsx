/**
 * Provides controls for configuring custom bot search difficulty.
 *
 * @remarks
 * The modal edits configuration data and delegates engine validation and
 * execution to the engine module.
 *
 * @packageDocumentation
 */
import React, { useState, useEffect } from 'react';
import { X, Sliders, Check, RotateCcw } from 'lucide-react';
import { BotCustomSettings } from './types';
import {
  BOT_NODE_LIMIT_STEPS,
  DEFAULT_BOT_CUSTOM_SETTINGS,
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
} from './constants';
import { MAX_CANDIDATE_LINES } from '../engine';
import { EngineModelId } from '../engine/settings';
import { useI18n } from '../i18n';

interface CustomDifficultyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: BotCustomSettings;
  onSave: (settings: BotCustomSettings) => void;
}

/**
 * Position of a node limit on the slider: the step of
 * {@link BOT_NODE_LIMIT_STEPS} closest to it, the last one for "no limit".
 */
function nodeLimitStepIndex(nodes: number): number {
  const lastIndex = BOT_NODE_LIMIT_STEPS.length - 1;
  if (nodes <= 0) return lastIndex;
  let closest = 0;
  for (let index = 0; index < lastIndex; index++) {
    const step = BOT_NODE_LIMIT_STEPS[index] ?? 0;
    const best = BOT_NODE_LIMIT_STEPS[closest] ?? 0;
    if (Math.abs(step - nodes) < Math.abs(best - nodes)) closest = index;
  }
  return closest;
}

/** Edits the engine search limits used by a custom bot difficulty. */
export const CustomDifficultyModal: React.FC<CustomDifficultyModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSave,
}) => {
  const { formatDecimal, formatNumber, t, translations } = useI18n();
  const [form, setForm] = useState<BotCustomSettings>({ ...currentSettings });

  useEffect(() => {
    if (isOpen) {
      setForm({ ...currentSettings });
    }
  }, [isOpen, currentSettings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleReset = () => {
    setForm({ ...DEFAULT_BOT_CUSTOM_SETTINGS });
  };

  const handleSave = () => {
    onSave(form);
    onClose();
  };

  const calculatedElo = Math.min(
    2800,
    Math.max(1000, 1000 + form.skillLevel * 70 + form.depth * 25),
  );
  const drawThresholdCp = form.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;
  const drawThresholdPawns = drawThresholdCp / 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-difficulty-title"
      data-testid="custom-difficulty-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl flex flex-col gap-4 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="custom-difficulty-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                {t('ui.customDifficulty.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('ui.customDifficulty.description')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t('ui.common.close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Estimated Force Badge */}
        <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border border-amber-200 dark:border-amber-800/50">
          <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-300 uppercase tracking-wide">
            {t('ui.customDifficulty.estimatedStrength')}
          </div>
          <div className="text-xl font-extrabold text-amber-700 dark:text-amber-400 font-mono">
            ~{calculatedElo} Elo
          </div>
        </div>

        {/* Settings Sliders */}
        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
          {/* Skill Level (0 to 20) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="skill-level">{t('ui.customDifficulty.skillLevel')}</label>
              <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                {form.skillLevel} / 20
              </span>
            </div>
            <input
              id="skill-level"
              type="range"
              min="0"
              max="20"
              step="1"
              value={form.skillLevel}
              onChange={(e) =>
                setForm({ ...form, skillLevel: Number.parseInt(e.target.value, 10) })
              }
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0 ({t('ui.customDifficulty.beginner')})</span>
              <span>10 ({t('ui.customDifficulty.club')})</span>
              <span>20 ({t('ui.customDifficulty.grandmaster')})</span>
            </div>
          </div>

          {/* Node limit (1 000 to 1 000 000, then no limit) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="node-limit">{t('ui.customDifficulty.nodes')}</label>
              <span
                data-testid="custom-node-limit-value"
                className="font-mono text-amber-600 dark:text-amber-400 font-bold"
              >
                {form.nodes > 0
                  ? formatNumber(form.nodes)
                  : t('ui.customDifficulty.nodesUnlimited')}
              </span>
            </div>
            <input
              id="node-limit"
              type="range"
              min="0"
              max={BOT_NODE_LIMIT_STEPS.length - 1}
              step="1"
              value={nodeLimitStepIndex(form.nodes)}
              onChange={(e) =>
                setForm({
                  ...form,
                  nodes: BOT_NODE_LIMIT_STEPS[Number.parseInt(e.target.value, 10)] ?? 0,
                })
              }
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>{formatNumber(BOT_NODE_LIMIT_STEPS[0] ?? 0)}</span>
              <span>{t('ui.customDifficulty.nodesUnlimited')}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('ui.customDifficulty.nodesHint')}
            </p>
          </div>

          {/* Search Depth (1 to 26) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="search-depth">{t('ui.customDifficulty.searchDepth')}</label>
              <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                {form.depth} {t('engineModal.depth.unit')}
              </span>
            </div>
            <input
              id="search-depth"
              type="range"
              min="2"
              max="24"
              step="1"
              value={form.depth}
              onChange={(e) => setForm({ ...form, depth: Number.parseInt(e.target.value, 10) })}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>2 ({t('ui.customDifficulty.veryFast')})</span>
              <span>12 ({t('ui.customDifficulty.tactical')})</span>
              <span>24 ({t('ui.customDifficulty.strategic')})</span>
            </div>
          </div>

          {/* Movetime (0.5s to 10s) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="movetime">{t('ui.customDifficulty.maxThinkingTime')}</label>
              <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                {formatDecimal(form.movetimeSeconds, { minDecimals: 0, maxDecimals: 1 })}s
              </span>
            </div>
            <input
              id="movetime"
              type="range"
              min="0.5"
              max="10"
              step="0.5"
              value={form.movetimeSeconds}
              onChange={(e) =>
                setForm({ ...form, movetimeSeconds: Number.parseFloat(e.target.value) })
              }
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>
                {formatDecimal(0.5, { minDecimals: 1, maxDecimals: 1 })}s (
                {t('ui.customDifficulty.instantBlitz')})
              </span>
              <span>
                {formatDecimal(2.0, { minDecimals: 1, maxDecimals: 1 })}s (
                {t('ui.customDifficulty.classical')})
              </span>
              <span>10s ({t('ui.customDifficulty.relaxed')})</span>
            </div>
          </div>

          {/* Minimum delay before a move (0s to 5s) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="min-move-delay">{t('ui.customDifficulty.minMoveDelay')}</label>
              <span
                data-testid="custom-min-move-delay-value"
                className="font-mono text-amber-600 dark:text-amber-400 font-bold"
              >
                {formatDecimal(form.minMoveDelaySeconds, { minDecimals: 0, maxDecimals: 1 })}s
              </span>
            </div>
            <input
              id="min-move-delay"
              type="range"
              min="0"
              max="5"
              step="0.1"
              value={form.minMoveDelaySeconds}
              onChange={(e) =>
                setForm({ ...form, minMoveDelaySeconds: Number.parseFloat(e.target.value) })
              }
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0s</span>
              <span>5s</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('ui.customDifficulty.minMoveDelayHint')}
            </p>
          </div>

          {/* Candidate moves (MultiPV) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="candidate-lines">{t('ui.customDifficulty.candidateLines')}</label>
              <span
                data-testid="custom-candidate-lines-value"
                className="font-mono text-amber-600 dark:text-amber-400 font-bold"
              >
                {form.multiPv}
              </span>
            </div>
            <input
              id="candidate-lines"
              type="range"
              min="1"
              max={MAX_CANDIDATE_LINES}
              step="1"
              value={form.multiPv}
              onChange={(e) => setForm({ ...form, multiPv: Number.parseInt(e.target.value, 10) })}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>1</span>
              <span>{MAX_CANDIDATE_LINES}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('ui.customDifficulty.candidateLinesHint')}
            </p>
          </div>

          {/* Engine Model */}
          <div className="space-y-1.5">
            <span id="engine-model-label" className="text-xs font-semibold block">
              {t('ui.customDifficulty.model')}
            </span>
            <div
              role="group"
              aria-labelledby="engine-model-label"
              className="grid grid-cols-2 gap-2 text-xs"
            >
              {(
                [
                  'stockfish-nnue-full',
                  'stockfish-nnue-light',
                  'stockfish-classic-hce',
                ] as EngineModelId[]
              ).map((modelId) => {
                const info = translations.engineModal.model.models[modelId];
                const isSelected = form.model === modelId;
                return (
                  <button
                    key={modelId}
                    type="button"
                    onClick={() => setForm({ ...form, model: modelId })}
                    className={`p-2 rounded-lg border text-left flex flex-col gap-0.5 transition-all ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="font-bold text-[11px] truncate">{info.name}</span>
                    <span className="text-[10px] text-slate-400">{info.badge}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Draw Acceptance Threshold */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="draw-threshold">{t('ui.customDifficulty.drawThreshold')}</label>
              <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                {formatDecimal(drawThresholdPawns, {
                  minDecimals: 2,
                  maxDecimals: 2,
                  signDisplay: 'always',
                })}{' '}
                {t('ui.customDifficulty.pawns')} ({drawThresholdCp} cp)
              </span>
            </div>
            <input
              id="draw-threshold"
              type="range"
              min="0"
              max="300"
              step="10"
              value={drawThresholdCp}
              onChange={(e) =>
                setForm({
                  ...form,
                  drawAcceptanceThresholdCp: Number.parseInt(e.target.value, 10),
                })
              }
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0 cp ({t('ui.customDifficulty.drawEven')})</span>
              <span>120 cp ({t('ui.customDifficulty.default')})</span>
              <span>300 cp ({t('ui.customDifficulty.aggressive')})</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('ui.customDifficulty.drawExplanation')}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('ui.customDifficulty.reset')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {t('engineModal.cancelButton')}
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-md shadow-amber-950/30 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{t('ui.customDifficulty.apply')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
