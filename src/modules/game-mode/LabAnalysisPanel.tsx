/**
 * Renders the analysis side of the laboratory: the engine that analyses the
 * game, the button that opens its settings and one switch per analysis aid.
 *
 * @remarks
 * Presentational: the switches and the engine belong to the parent. The panel
 * stays on screen before, during and after the game, so that an aid can be
 * turned on or off at any moment.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Activity, Settings } from 'lucide-react';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';
import type { EngineMode } from '@xiangqi-forge/core/engine';
import {
  ANALYSIS_AID_DEFINITIONS,
  type AnalysisAid,
  type AnalysisAidSwitches,
} from '@xiangqi-forge/core/game-mode';

/** Props of {@link LabAnalysisPanel}. */
export interface LabAnalysisPanelProps {
  /** Engine that analyses the game, as chosen in the engine settings. */
  engineMode: EngineMode;
  /** Opens the settings of the analysis engine. */
  onOpenAnalysisSettings: () => void;
  /** Position of each switch. */
  aids: AnalysisAidSwitches;
  /** Called when the player flips a switch, with the position asked for. */
  onAidChange: (aid: AnalysisAid, on: boolean) => void;
}

/** Shows the analysis engine of the laboratory and a switch for each aid. */
export const LabAnalysisPanel: React.FC<LabAnalysisPanelProps> = ({
  engineMode,
  onOpenAnalysisSettings,
  aids,
  onAidChange,
}) => {
  const { t, translations } = useI18n();
  const modes = translations.engineModal.modes;
  const engineNames: Record<EngineMode, string> = {
    'fairy-stockfish-hce': modes.fairyHceTitle,
    'fairy-stockfish-nnue': modes.fairyNnueTitle,
    chessdb: modes.chessDbTitle,
    'custom-api': modes.customApiTitle,
  };

  return (
    <div
      data-testid="lab-analysis"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-md dark:shadow-xl flex flex-col gap-3 text-slate-800 dark:text-slate-100 transition-colors"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-teal-500 text-slate-950 shadow-sm">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
              {t('ui.lab.analysisTitle')}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {t('ui.lab.analysisEngine')}{' '}
              <strong
                data-testid="lab-analysis-engine"
                className="text-slate-800 dark:text-slate-200"
              >
                {engineNames[engineMode]}
              </strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          data-testid="lab-analysis-settings-btn"
          onClick={onOpenAnalysisSettings}
          className="shrink-0 py-1.5 px-2.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{t('ui.lab.analysisSettings')}</span>
        </button>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
          {t('ui.lab.aidsTitle')}
        </div>
        <ul className="flex flex-col gap-1.5">
          {ANALYSIS_AID_DEFINITIONS.filter(({ id }) => id !== 'engineBanner').map(({ id: aid }) => {
            const on = aids[aid];
            const labelId = `lab-aid-${aid}-label`;
            const hintId = `lab-aid-${aid}-hint`;
            return (
              <li
                key={aid}
                className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <div
                    id={labelId}
                    className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {t(`ui.lab.aids.${aid}.label`)}
                  </div>
                  <div
                    id={hintId}
                    className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug"
                  >
                    {t(`ui.lab.aids.${aid}.hint`)}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  data-testid={`lab-aid-${aid}`}
                  aria-checked={on}
                  aria-labelledby={labelId}
                  aria-describedby={hintId}
                  onClick={() => onAidChange(aid, !on)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${FOCUS_OUTLINE_CLASS} ${
                    on ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      on ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
