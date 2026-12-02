/**
 * Renders the laboratory opponent and analysis cards of the pre-game setup screen.
 *
 * @remarks
 * Extracted from `SetupScreen.tsx` (roadmap D11 / W-16); `lab` mode only.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Activity, Settings, SlidersHorizontal } from 'lucide-react';
import type { EngineMode } from '@xiangqi-forge/core/engine';
import {
  ANALYSIS_AID_DEFINITIONS,
  type AnalysisAid,
  type AnalysisAidSwitches,
} from '@xiangqi-forge/core/game-mode';
import { BOT_PERSONAS, type BotCustomSettings } from '@xiangqi-forge/core/solo-game';
import { useI18n } from '../i18n';

interface LabOpponentCardProps {
  readonly customSettings: BotCustomSettings;
  readonly onOpenCustomSettings: () => void;
  readonly isFallbackActive: boolean;
}

export const LabOpponentCard: React.FC<LabOpponentCardProps> = ({
  customSettings,
  onOpenCustomSettings,
  isFallbackActive,
}) => {
  const { t, formatNumber, formatDecimal } = useI18n();
  const persona = BOT_PERSONAS.custom;
  const formatSeconds = (value: number): string =>
    `${formatDecimal(value, { minDecimals: 0, maxDecimals: 1 })}s`;

  const settingRows: ReadonlyArray<{
    readonly id: string;
    readonly label: string;
    readonly value: string;
  }> = [
    {
      id: 'nodes',
      label: t('ui.customDifficulty.nodes'),
      value:
        customSettings.nodes > 0
          ? formatNumber(customSettings.nodes)
          : t('ui.customDifficulty.nodesUnlimited'),
    },
    {
      id: 'multiPv',
      label: t('ui.customDifficulty.candidateLines'),
      value: String(customSettings.multiPv),
    },
    {
      id: 'skillLevel',
      label: t('ui.customDifficulty.skillLevel'),
      value: `${customSettings.skillLevel} / 20`,
    },
    {
      id: 'depth',
      label: t('ui.customDifficulty.searchDepth'),
      value: `${customSettings.depth} ${t('engineModal.depth.unit')}`,
    },
    {
      id: 'movetime',
      label: t('ui.customDifficulty.maxThinkingTime'),
      value: formatSeconds(customSettings.movetimeSeconds),
    },
    {
      id: 'minMoveDelay',
      label: t('ui.customDifficulty.minMoveDelay'),
      value: formatSeconds(customSettings.minMoveDelaySeconds),
    },
  ];

  return (
    <div
      data-testid="lab-opponent"
      className="p-2.5 sm:p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-1.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden="true" className="text-lg leading-none shrink-0">
            {persona.avatar}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              {t('soloGame.bots.custom.name')}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight truncate">
              {t('ui.lab.opponentTitle')}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="lab-opponent-settings-btn"
          onClick={onOpenCustomSettings}
          className="min-h-11 px-2.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5 shrink-0 transition-colors shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[9rem]">{t('ui.lab.opponentSettings')}</span>
        </button>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-0.5 text-[11px]">
        {settingRows.map((row) => (
          <div key={row.id} className="flex items-baseline justify-between gap-1.5 min-w-0">
            <dt className="text-slate-600 dark:text-slate-300 truncate">{row.label}</dt>
            <dd
              data-testid={`lab-opponent-${row.id}`}
              className="font-mono font-bold text-slate-900 dark:text-slate-100 shrink-0"
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      {isFallbackActive && (
        <div
          role="alert"
          data-testid="solo-fallback-alert"
          className="px-2 py-1 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 text-[11px] truncate"
        >
          {t('soloGame.fallbackAlertTitle')}
        </div>
      )}
    </div>
  );
};

interface LabAnalysisCardProps {
  readonly engineMode: EngineMode;
  readonly onOpenAnalysisSettings: () => void;
  readonly aids: AnalysisAidSwitches;
  readonly onAidChange: (aid: AnalysisAid, enabled: boolean) => void;
}

export const LabAnalysisCard: React.FC<LabAnalysisCardProps> = ({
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
      className="p-2.5 sm:p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-lg bg-teal-500 text-slate-950 flex items-center justify-center shrink-0"
          >
            <Activity className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              {t('ui.lab.aidsTitle')}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight truncate">
              <strong
                data-testid="lab-analysis-engine"
                className="font-semibold text-slate-800 dark:text-slate-200"
              >
                {engineNames[engineMode]}
              </strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="lab-analysis-settings-btn"
          onClick={onOpenAnalysisSettings}
          className="min-h-11 px-2.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <Settings aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[8.5rem]">{t('ui.lab.analysisSettings')}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {ANALYSIS_AID_DEFINITIONS.filter(({ id }) => id !== 'engineBanner').map(({ id: aid }) => {
          const on = aids[aid];
          return (
            <button
              key={aid}
              type="button"
              role="switch"
              data-testid={`lab-aid-${aid}`}
              aria-checked={on}
              onClick={() => onAidChange(aid, !on)}
              className={`min-h-11 px-2 py-1.5 rounded-xl border text-left flex items-center justify-between gap-1.5 min-w-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                on
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 dark:border-teal-600 text-slate-900 dark:text-white'
                  : 'bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <span className="text-[11px] font-semibold leading-tight line-clamp-2 min-w-0">
                {t(`ui.lab.aids.${aid}.label`)}
              </span>
              <span
                aria-hidden="true"
                className={`inline-flex h-4 w-7 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                  on ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                    on ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
