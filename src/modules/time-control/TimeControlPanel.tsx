/**
 * Renders time-control setup and live clock information for a match.
 *
 * @remarks
 * The panel is presentational; clock ticking and timeout handling are delegated
 * to the game-clock hook.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { Clock3 } from 'lucide-react';
import {
  TIME_CONTROLS,
  TimeControlSchema,
  UNLIMITED_TIME_CONTROL,
  formatClockTime,
  describeControl,
  describeLocalizedControl,
  isUnlimitedTimeControl,
  type ClockSnapshot,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';

export { describeControl };

interface Props {
  value: TimeControl;
  onChange: (control: TimeControl) => void;
  clock: ClockSnapshot;
  showClocks: boolean;
  isFinished: boolean;
  onStart: () => void;
}

/** Displays time-control choices and the active match clocks. */
export function TimeControlPanel({
  value,
  onChange,
  clock,
  showClocks,
  isFinished,
  onStart,
}: Props) {
  const { t } = useI18n();
  const [choice, setChoice] = useState<TimeControl['id']>(value.id);
  const [minutes, setMinutes] = useState('5');
  const [seconds, setSeconds] = useState('0');
  const [increment, setIncrement] = useState('3');
  const [error, setError] = useState('');

  const applyCustom = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = TimeControlSchema.safeParse({
      id: 'custom',
      initialSeconds: Number(minutes) * 60 + Number(seconds),
      incrementSeconds: Number(increment),
    });
    if (
      !result.success ||
      minutes.trim() === '' ||
      seconds.trim() === '' ||
      increment.trim() === '' ||
      !Number.isInteger(Number(minutes)) ||
      Number(minutes) < 0 ||
      !Number.isInteger(Number(seconds)) ||
      Number(seconds) < 0 ||
      Number(seconds) > 59
    ) {
      setError(t('ui.timeControl.validationError'));
      return;
    }
    onChange(result.data);
    setError('');
  };

  return (
    <section
      aria-label={t('ui.timeControl.ariaLabel')}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-3 shadow-sm"
    >
      <div className="flex items-center gap-2 text-sm font-bold">
        <Clock3 className="h-4 w-4" />
        {t('ui.timeControl.title')}
      </div>
      <p data-testid="active-time-control" className="text-xs text-slate-500 mb-1">
        {describeLocalizedControl(clock.control, t)}
      </p>
      {showClocks && (
        <div className="mb-2">
          <div className="grid grid-cols-2 gap-2">
            {(['red', 'black'] as const).map((color) => {
              const active = clock.activeColor === color;
              const low = clock.remainingMs[color] <= 10000;
              const camp = color === 'red' ? t('ui.timeControl.red') : t('ui.timeControl.black');
              return (
                <div
                  key={color}
                  data-testid={`clock-${color}`}
                  data-active={active}
                  data-flagged={clock.flaggedColor === color}
                  className={`rounded-lg border px-3 py-2 ${active ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-400' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'} ${low ? 'text-red-600 dark:text-red-400' : ''}`}
                >
                  <div className="flex justify-between text-xs">
                    <span>{camp}</span>
                    <span>
                      {active
                        ? t('ui.timeControl.toMove')
                        : clock.flaggedColor === color
                          ? t('ui.timeControl.expired')
                          : isFinished
                            ? t('ui.timeControl.finished')
                            : t('ui.timeControl.waiting')}
                    </span>
                  </div>
                  <div
                    role="timer"
                    aria-label={t('ui.timeControl.timeRemaining').replace(
                      '{camp}',
                      camp.toLowerCase(),
                    )}
                    aria-live="off"
                    className="font-mono tabular-nums text-2xl font-bold mt-1"
                  >
                    {formatClockTime(clock.remainingMs[color])}
                  </div>
                  <span className="text-[11px] opacity-70">
                    +{clock.control.incrementSeconds} s / coup
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="time-control" className="text-xs font-semibold">
          {t('ui.timeControl.nextGameLabel')}
        </label>
        <select
          id="time-control"
          value={choice}
          onChange={(event) => {
            const id = event.target.value as TimeControl['id'];
            setChoice(id);
            setError('');
            const preset = TIME_CONTROLS.find((control) => control.id === id);
            if (preset) onChange(preset);
          }}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-sm"
        >
          <option value={UNLIMITED_TIME_CONTROL.id}>
            {describeLocalizedControl(UNLIMITED_TIME_CONTROL, t)}
          </option>
          {TIME_CONTROLS.filter((control) => !isUnlimitedTimeControl(control)).map((control) => (
            <option key={control.id} value={control.id}>
              {describeLocalizedControl(control, t)}
            </option>
          ))}
          <option value="custom">{t('ui.timeControl.custom')}</option>
        </select>
      </div>
      {choice === 'custom' && (
        <form onSubmit={applyCustom} className="flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                id: 'custom-minutes',
                label: t('ui.timeControl.minutes'),
                value: minutes,
                set: setMinutes,
                max: 180,
              },
              {
                id: 'custom-seconds',
                label: t('ui.timeControl.seconds'),
                value: seconds,
                set: setSeconds,
                max: 59,
              },
              {
                id: 'custom-increment',
                label: t('ui.timeControl.increment'),
                value: increment,
                set: setIncrement,
                max: 600,
              },
            ].map((field) => (
              <label key={field.id} htmlFor={field.id} className="text-xs flex flex-col gap-1">
                {field.label}
                <input
                  id={field.id}
                  type="number"
                  min="0"
                  max={field.max}
                  step="1"
                  required
                  value={field.value}
                  onChange={(event) => field.set(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-800 dark:bg-slate-700 text-white px-3 py-2 text-xs font-semibold"
          >
            {t('ui.timeControl.submitCustom')}
          </button>
          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}
        </form>
      )}
      <p data-testid="next-time-control" className="text-xs text-slate-500">
        {t('ui.timeControl.nextGame')} {describeLocalizedControl(value, t)}.{' '}
        {t('ui.timeControl.nextGameDetails')}
      </p>
      <button
        type="button"
        onClick={onStart}
        className="rounded-lg bg-red-700 hover:bg-red-600 text-white px-3 py-2 text-xs font-bold"
      >
        {isFinished ? t('ui.timeControl.startNew') : t('ui.timeControl.restart')}
      </button>
    </section>
  );
}
