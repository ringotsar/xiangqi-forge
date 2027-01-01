/**
 * Time-control (cadence) section of the solo lobby.
 *
 * @remarks
 * Extracted from `SoloGameLobby.tsx` (issue #356, lot 6). The custom
 * cadence form state is local to this section; the selected control is
 * owned by the lobby through props.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';
import { Clock3 } from 'lucide-react';
import {
  TIME_CONTROLS,
  TimeControlSchema,
  UNLIMITED_TIME_CONTROL,
  describeLocalizedControl,
  isUnlimitedTimeControl,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';

interface SoloLobbyCadenceSectionProps {
  /** Selected time control for the upcoming game. */
  timeControl: TimeControl;
  /** Updates the time control for the upcoming game. */
  onTimeControlChange: (control: TimeControl) => void;
}

/** Cadence picker and custom cadence form shown before a solo game starts. */
export function SoloLobbyCadenceSection({
  timeControl,
  onTimeControlChange,
}: SoloLobbyCadenceSectionProps) {
  const { t } = useI18n();

  // Custom cadence form state
  const [customMinutes, setCustomMinutes] = useState<string>('5');
  const [customIncrement, setCustomIncrement] = useState<string>('3');
  const [customError, setCustomError] = useState<string>('');

  const handleCadenceChange = (id: TimeControl['id']) => {
    setCustomError('');
    if (id === 'custom') {
      const initialSeconds = Math.max(1, Number(customMinutes) || 5) * 60;
      const incrementSeconds = Math.max(0, Number(customIncrement) || 0);
      onTimeControlChange({ id: 'custom', initialSeconds, incrementSeconds });
      return;
    }
    const preset = TIME_CONTROLS.find((c) => c.id === id);
    if (preset) {
      onTimeControlChange(preset);
    }
  };

  const handleApplyCustomCadence = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = TimeControlSchema.safeParse({
      id: 'custom',
      initialSeconds: Number(customMinutes) * 60,
      incrementSeconds: Number(customIncrement),
    });
    if (
      !result.success ||
      customMinutes.trim() === '' ||
      customIncrement.trim() === '' ||
      !Number.isInteger(Number(customMinutes)) ||
      Number(customMinutes) < 1
    ) {
      setCustomError(t('ui.timeControl.validationError'));
      return;
    }
    onTimeControlChange(result.data);
    setCustomError('');
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
        <div className="flex items-center gap-1.5">
          <Clock3 className="w-3.5 h-3.5 text-amber-500" />
          <label htmlFor="time-control">{t('soloGame.timeControlTitle')}</label>
        </div>
        <span data-testid="active-time-control" className="text-[11px] text-slate-500 font-mono">
          {describeLocalizedControl(timeControl, t)}
        </span>
      </div>

      <select
        id="time-control"
        aria-label={t('ui.timeControl.nextGameLabel')}
        value={timeControl.id}
        onChange={(e) => handleCadenceChange(e.target.value as TimeControl['id'])}
        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs font-medium text-slate-800 dark:text-slate-200 ${FOCUS_OUTLINE_CLASS}`}
      >
        <option value={UNLIMITED_TIME_CONTROL.id}>
          {describeLocalizedControl(UNLIMITED_TIME_CONTROL, t)}
        </option>
        {TIME_CONTROLS.filter((ctrl) => !isUnlimitedTimeControl(ctrl)).map((ctrl) => (
          <option key={ctrl.id} value={ctrl.id}>
            {describeLocalizedControl(ctrl, t)}
          </option>
        ))}
        <option value="custom">{t('ui.timeControl.custom')}</option>
      </select>

      {timeControl.id === 'custom' && (
        <form onSubmit={handleApplyCustomCadence} className="flex flex-col gap-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            {[
              {
                id: 'custom-minutes',
                label: t('ui.timeControl.minutes'),
                value: customMinutes,
                set: setCustomMinutes,
                min: 1,
                max: 180,
              },
              {
                id: 'custom-increment',
                label: t('ui.timeControl.increment'),
                value: customIncrement,
                set: setCustomIncrement,
                min: 0,
                max: 600,
              },
            ].map((field) => (
              <label key={field.id} htmlFor={field.id} className="text-[11px] flex flex-col gap-1">
                <span>{field.label}</span>
                <input
                  id={field.id}
                  type="number"
                  min={field.min}
                  max={field.max}
                  step="1"
                  required
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-1.5 text-xs"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-800 dark:bg-slate-700 text-white px-3 py-1.5 text-xs font-semibold"
          >
            {t('ui.timeControl.submitCustom')}
          </button>
          {customError && (
            <p role="alert" className="text-xs text-red-600">
              {customError}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
