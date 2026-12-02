import React from 'react';
import { X } from 'lucide-react';
import { useXiangqiAudio } from '../audio';
import { useI18n } from '../i18n';
import { DarkModeToggle } from './DarkModeToggle';
import { LanguageSelector } from './LanguageSelector';
import { ModalShell, Switch } from '../ui-primitives';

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
        <Switch
          checked={showCoordinates}
          onCheckedChange={toggleCoordinates}
          label={t('gameControls.coordinatesLabel')}
          testId="settings-coordinates"
          className="px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
        />
        <Switch
          checked={soundEnabled}
          onCheckedChange={toggleSound}
          label={soundEnabled ? t('gameControls.soundOn') : t('gameControls.soundOff')}
          testId="settings-sound"
          className="px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
        />
        {analysisBanner && (
          <Switch
            checked={analysisBanner.enabled}
            onCheckedChange={analysisBanner.onChange}
            label={t('ui.lab.aids.engineBanner.label')}
            testId="settings-analysis-banner"
            className="px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
          />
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
