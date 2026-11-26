/**
 * Shows the estimated playing strength of the drafted engine settings.
 *
 * @remarks
 * Pure presentation: the estimate itself comes from `estimateEngineElo` in the
 * engine module; this file only maps its category to a colour theme.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Award } from 'lucide-react';
import { EngineSettings, estimateEngineElo, EloCategory } from '../engine';
import { useI18n } from '../i18n';

/** Tailwind classes used to colour one strength category. */
interface EloColorTheme {
  readonly iconBg: string;
  readonly iconColor: string;
  readonly categoryBadge: string;
  readonly valueText: string;
  readonly progressBar: string;
}

/** Maps an Elo category to its colour theme. */
export function getCategoryColorTheme(category: EloCategory): EloColorTheme {
  switch (category) {
    case 'beginner':
      return {
        iconBg:
          'bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        categoryBadge:
          'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        valueText: 'text-emerald-600 dark:text-emerald-400',
        progressBar: 'bg-emerald-500 dark:bg-emerald-400',
      };
    case 'amateur':
      return {
        iconBg: 'bg-teal-100 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800',
        iconColor: 'text-teal-600 dark:text-teal-400',
        categoryBadge:
          'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
        valueText: 'text-teal-600 dark:text-teal-400',
        progressBar: 'bg-teal-500 dark:bg-teal-400',
      };
    case 'club':
      return {
        iconBg: 'bg-sky-100 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800',
        iconColor: 'text-sky-600 dark:text-sky-400',
        categoryBadge:
          'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        valueText: 'text-sky-600 dark:text-sky-400',
        progressBar: 'bg-sky-500 dark:bg-sky-400',
      };
    case 'regionalMaster':
      return {
        iconBg:
          'bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800',
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        categoryBadge:
          'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        valueText: 'text-indigo-600 dark:text-indigo-400',
        progressBar: 'bg-indigo-500 dark:bg-indigo-400',
      };
    case 'nationalMaster':
      return {
        iconBg:
          'bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800',
        iconColor: 'text-purple-600 dark:text-purple-400',
        categoryBadge:
          'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        valueText: 'text-purple-600 dark:text-purple-400',
        progressBar: 'bg-purple-500 dark:bg-purple-400',
      };
    case 'grandmaster':
      return {
        iconBg: 'bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800',
        iconColor: 'text-rose-600 dark:text-rose-400',
        categoryBadge:
          'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        valueText: 'text-rose-600 dark:text-rose-400',
        progressBar: 'bg-rose-500 dark:bg-rose-400',
      };
    case 'superGrandmaster':
      return {
        iconBg: 'bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800',
        iconColor: 'text-amber-600 dark:text-amber-400',
        categoryBadge:
          'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        valueText: 'text-amber-600 dark:text-amber-400',
        progressBar: 'bg-amber-500 dark:bg-amber-400',
      };
    case 'supercomputer':
    default:
      return {
        iconBg:
          'bg-fuchsia-100 dark:bg-fuchsia-950/60 border border-fuchsia-200 dark:border-fuchsia-800',
        iconColor: 'text-fuchsia-600 dark:text-fuchsia-400',
        categoryBadge:
          'bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800',
        valueText: 'text-fuchsia-600 dark:text-fuchsia-400',
        progressBar: 'bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500',
      };
  }
}

interface EngineEloEstimationCardProps {
  /** Settings being edited; the estimate follows them live. */
  draft: EngineSettings;
  /** Logical cores of the host, which bound the thread count. */
  hardwareCores: number;
}

/** Card displaying the dynamic Elo estimate for the drafted settings. */
export const EngineEloEstimationCard: React.FC<EngineEloEstimationCardProps> = ({
  draft,
  hardwareCores,
}) => {
  const { translations } = useI18n();
  const m = translations.engineModal;

  // Dynamic engine Elo rating estimation based on selected mode & search settings
  const eloEstimation = estimateEngineElo(draft, hardwareCores);
  const eloColorTheme = getCategoryColorTheme(eloEstimation.category);
  const categoryLabel = m.eloEstimation.categories[eloEstimation.category];

  return (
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
  );
};
