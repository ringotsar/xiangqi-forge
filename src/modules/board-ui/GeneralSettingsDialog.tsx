import React from 'react';
import { X } from 'lucide-react';
import { useXiangqiAudio } from '../audio';
import { useI18n } from '../i18n';
import { DarkModeToggle } from './DarkModeToggle';
import { LanguageSelector } from './LanguageSelector';
import { ModalShell } from '../ui-primitives';

import { useBoardPieceTheme } from './board-theme-context';

const ROW =
  'w-full min-h-11 px-3 rounded-xl text-left text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 focus-visible:ring-2 focus-visible:ring-focus-ring';

/** Entry point for application-wide preferences; opens at most one dialog at a time. */
export function GeneralSettingsDialog({
  isOpen,
  onClose,
  onOpenAppearance,
  onOpenEngine,
  analysisBanner,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onOpenAppearance: () => void;
  readonly onOpenEngine: () => void;
  readonly analysisBanner?: { enabled: boolean; onChange: (enabled: boolean) => void } | undefined;
}): React.ReactElement {
  const { t } = useI18n();
  const { showCoordinates, toggleCoordinates } = useBoardPieceTheme();
  const { soundEnabled, toggleSound } = useXiangqiAudio();

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      testId="general-settings-dialog"
      labelledBy="general-settings-title"
      align="responsive"
      panelClassName="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 p-4 pb-[max(1rem,var(--safe-bottom))] shadow-xl"
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 id="general-settings-title" className="font-bold text-slate-900 dark:text-white">
          {t('ui.sidebar.generalSettings')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('ui.common.close')}
          className="size-11 shrink-0 grid place-items-center rounded-lg text-slate-700 dark:text-slate-200 focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <LanguageSelector touchTarget dropDirection="down" />
        <DarkModeToggle showLabel className="min-h-11" />
        <button
          type="button"
          className={ROW}
          onClick={onOpenAppearance}
          data-testid="settings-appearance"
        >
          {t('ui.home.boardTheme')}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={showCoordinates}
          className={ROW}
          onClick={toggleCoordinates}
          data-testid="settings-coordinates"
        >
          {t('gameControls.coordinatesLabel')}
          <span
            aria-hidden="true"
            className={`ml-2 inline-block size-2 rounded-full ${showCoordinates ? 'bg-emerald-600' : 'bg-slate-400'}`}
          />
        </button>
        <button
          type="button"
          role="switch"
          aria-label={t('gameControls.soundOn')}
          aria-checked={soundEnabled}
          className={ROW}
          onClick={toggleSound}
          data-testid="settings-sound"
        >
          {soundEnabled ? t('gameControls.soundOn') : t('gameControls.soundOff')}
          <kbd
            aria-hidden="true"
            data-testid="settings-sound-shortcut"
            className="ml-2 hidden rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 [@media(pointer:fine)]:inline-block dark:border-slate-600 dark:text-slate-400"
          >
            M
          </kbd>
        </button>
        {analysisBanner && (
          <button
            type="button"
            role="switch"
            aria-checked={analysisBanner.enabled}
            className={ROW}
            onClick={() => analysisBanner.onChange(!analysisBanner.enabled)}
            data-testid="settings-analysis-banner"
          >
            {t('ui.lab.aids.engineBanner.label')}
          </button>
        )}
        <button
          type="button"
          className={ROW}
          onClick={onOpenEngine}
          data-testid="settings-analysis-engine"
        >
          {t('ui.sidebar.engineSettings')}
        </button>
      </div>
    </ModalShell>
  );
}
