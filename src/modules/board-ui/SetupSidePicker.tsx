/**
 * Renders the side picker (red, black or random) of the pre-game setup screen.
 *
 * @remarks
 * Extracted from `SetupScreen.tsx` (roadmap D11 / W-16); keeps ≥44 px touch targets.
 *
 * @packageDocumentation
 */
import React from 'react';
import { type PlayerSideChoice } from '@xiangqi-forge/core/solo-game';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '../ui-primitives';

interface SidePickerProps {
  readonly playerSide: PlayerSideChoice;
  readonly onSideChange: (side: PlayerSideChoice) => void;
  readonly compactLabel?: boolean;
}

export const SidePicker: React.FC<SidePickerProps> = ({
  playerSide,
  onSideChange,
  compactLabel = false,
}) => {
  const { t } = useI18n();
  const options: ReadonlyArray<{
    readonly id: PlayerSideChoice;
    readonly testId: string;
    readonly label: string;
    readonly activeClass: string;
    readonly marker: React.ReactNode;
  }> = [
    {
      id: 'red',
      testId: 'solo-side-red',
      label: t('soloGame.sideRed'),
      activeClass: 'bg-red-700 text-white shadow-sm',
      marker: (
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full bg-red-200 border border-white shrink-0"
        />
      ),
    },
    {
      id: 'random',
      testId: 'solo-side-random',
      label: t('soloGame.sideRandom'),
      activeClass: 'bg-amber-500 text-slate-950 shadow-sm',
      marker: (
        <span aria-hidden="true" className="text-xs leading-none shrink-0">
          🎲
        </span>
      ),
    },
    {
      id: 'black',
      testId: 'solo-side-black',
      label: t('soloGame.sideBlack'),
      activeClass: 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm',
      marker: (
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full bg-slate-400 border border-white shrink-0"
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-1">
      <span
        className={`text-xs font-bold text-slate-700 dark:text-slate-300 truncate ${
          compactLabel ? 'setup-compact-label' : ''
        }`}
      >
        {t('soloGame.chooseSide')}
      </span>
      <div
        role="group"
        aria-label={t('soloGame.chooseSide')}
        className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80"
      >
        {options.map((opt) => {
          const isActive = playerSide === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={opt.testId}
              aria-pressed={isActive}
              onClick={() => onSideChange(opt.id)}
              className={`min-h-11 px-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 min-w-0 ${FOCUS_OUTLINE_CLASS} ${
                isActive
                  ? opt.activeClass
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700/60'
              }`}
            >
              {opt.marker}
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
