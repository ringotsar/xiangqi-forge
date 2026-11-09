import React, { useState, useEffect } from 'react';
import { X, Sliders, Check, RotateCcw } from 'lucide-react';
import { AiCustomSettings } from './types';
import { DEFAULT_AI_CUSTOM_SETTINGS, DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP } from './constants';
import { ENGINE_MODELS_INFO, EngineModelId } from '../engine/settings';
import { useI18n } from '../i18n';

interface CustomDifficultyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: AiCustomSettings;
  onSave: (settings: AiCustomSettings) => void;
}

export const CustomDifficultyModal: React.FC<CustomDifficultyModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSave,
}) => {
  const { formatDecimal } = useI18n();
  const [form, setForm] = useState<AiCustomSettings>({ ...currentSettings });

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
    setForm({ ...DEFAULT_AI_CUSTOM_SETTINGS });
  };

  const handleSave = () => {
    onSave(form);
    onClose();
  };

  const calculatedElo = Math.min(2800, Math.max(1000, 1000 + form.skillLevel * 70 + form.depth * 25));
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
              <h2 id="custom-difficulty-title" className="text-base font-bold text-slate-900 dark:text-white">
                Difficulté Personnalisée Fairy-Stockfish
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ajustez précisément le niveau de force et le temps de calcul du robot
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Estimated Force Badge */}
        <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border border-amber-200 dark:border-amber-800/50 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-300 uppercase tracking-wide">
              Force Théorique Estimée
            </div>
            <div className="text-xl font-extrabold text-amber-700 dark:text-amber-400 font-mono">
              ~{calculatedElo} Elo
            </div>
          </div>
          <div className="text-right text-xs text-amber-900/80 dark:text-amber-300/80 font-medium">
            <div>Niveau IA : {form.skillLevel} / 20</div>
            <div>Profondeur : {form.depth} demi-coups</div>
          </div>
        </div>

        {/* Settings Sliders */}
        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
          {/* Skill Level (0 to 20) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="skill-level">Niveau de compétence (Skill Level UCI)</label>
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
              onChange={(e) => setForm({ ...form, skillLevel: Number.parseInt(e.target.value, 10) })}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0 (Débutant)</span>
              <span>10 (Club)</span>
              <span>20 (Grand Maître)</span>
            </div>
          </div>

          {/* Search Depth (1 to 26) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="search-depth">Profondeur de calcul (Search Depth)</label>
              <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                {form.depth} demi-coups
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
              <span>2 (Ultra rapide)</span>
              <span>12 (Tactique)</span>
              <span>24 (Stratégique)</span>
            </div>
          </div>

          {/* Movetime (0.5s to 10s) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="movetime">Temps maximum de réflexion par coup</label>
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
              onChange={(e) => setForm({ ...form, movetimeSeconds: Number.parseFloat(e.target.value) })}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>{formatDecimal(0.5, { minDecimals: 1, maxDecimals: 1 })}s (Blitz instantané)</span>
              <span>{formatDecimal(2.0, { minDecimals: 1, maxDecimals: 1 })}s (Classique)</span>
              <span>10s (Réflexion posée)</span>
            </div>
          </div>

          {/* Engine Model */}
          <div className="space-y-1.5">
            <span id="engine-model-label" className="text-xs font-semibold block">
              Réseau neuronal / Moteur
            </span>
            <div
              role="group"
              aria-labelledby="engine-model-label"
              className="grid grid-cols-2 gap-2 text-xs"
            >
              {(['stockfish-nnue-full', 'stockfish-nnue-light', 'stockfish-classic-hce'] as EngineModelId[]).map(
                (modelId) => {
                  const info = ENGINE_MODELS_INFO[modelId];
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
                }
              )}
            </div>
          </div>

          {/* Draw Acceptance Threshold */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label htmlFor="draw-threshold">Seuil d'acceptation de la nulle</label>
              <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                {formatDecimal(drawThresholdPawns, { minDecimals: 2, maxDecimals: 2, signDisplay: 'always' })} pions ({drawThresholdCp} cp)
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
              <span>0 cp (Nulle si mené/égal)</span>
              <span>120 cp (Défaut)</span>
              <span>300 cp (Combatif)</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Le bot accepte la nulle s'il est mené ou si son avantage ne dépasse pas ce seuil.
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
            <span>Réinitialiser</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-md shadow-amber-950/30 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Appliquer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
