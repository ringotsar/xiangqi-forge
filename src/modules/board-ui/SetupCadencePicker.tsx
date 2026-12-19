/**
 * Renders the time-control picker and its custom-cadence modal of the pre-game setup screen.
 *
 * @remarks
 * Extracted from `SetupScreen.tsx` (roadmap D11 / W-16). Custom time-control editing lives
 * inside a focus-trapped `ModalShell` so the setup screen never scrolls.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { Clock3, SlidersHorizontal, X } from 'lucide-react';
import {
  TIME_CONTROLS,
  TimeControlSchema,
  UNLIMITED_TIME_CONTROL,
  describeLocalizedControl,
  isUnlimitedTimeControl,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';
import { IconButton, ModalShell, Select, FOCUS_OUTLINE_CLASS } from '../ui-primitives';

interface CadencePickerProps {
  readonly timeControl: TimeControl;
  readonly onTimeControlChange: (control: TimeControl) => void;
  readonly onOpenCustomModal: () => void;
  readonly showNextHint?: boolean;
  readonly compactLabel?: boolean;
}

export const CadencePicker: React.FC<CadencePickerProps> = ({
  timeControl,
  onTimeControlChange,
  onOpenCustomModal,
  showNextHint = false,
  compactLabel = false,
}) => {
  const { t } = useI18n();

  const handleSelectChange = (nextId: TimeControl['id']) => {
    if (nextId === 'custom') {
      onOpenCustomModal();
      return;
    }
    const preset = TIME_CONTROLS.find((ctrl) => ctrl.id === nextId);
    if (preset) {
      onTimeControlChange(preset);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={`flex min-h-7 items-center justify-between gap-2 text-xs font-bold text-text-primary ${
          compactLabel ? 'setup-compact-label' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Clock3
            aria-hidden="true"
            className="w-3.5 h-3.5 text-[#b91c1c] dark:text-red-400 shrink-0"
          />
          <span id="time-control-label" className="truncate cursor-default">
            {t('ui.timeControl.title')}
          </span>
        </div>
        <div className="flex items-center gap-1 min-w-0 shrink-0">
          <span
            data-testid="active-time-control"
            className="text-xs text-text-secondary font-mono truncate tabular-nums"
          >
            {describeLocalizedControl(timeControl, t)}
          </span>
          {timeControl.id === 'custom' && (
            <IconButton
              data-testid="btn-edit-custom-cadence"
              onClick={onOpenCustomModal}
              aria-label={t('ui.setup.editCustomCadence')}
              title={t('ui.setup.editCustomCadence')}
              variant="ghost"
              className="-my-2 -mr-2 shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </IconButton>
          )}
        </div>
      </div>

      <Select<TimeControl['id']>
        id="time-control"
        aria-labelledby="time-control-label"
        value={timeControl.id}
        onValueChange={handleSelectChange}
        options={[
          {
            value: UNLIMITED_TIME_CONTROL.id,
            label: describeLocalizedControl(UNLIMITED_TIME_CONTROL, t),
          },
          ...TIME_CONTROLS.filter((ctrl) => !isUnlimitedTimeControl(ctrl)).map((ctrl) => ({
            value: ctrl.id,
            label: describeLocalizedControl(ctrl, t),
          })),
          { value: 'custom', label: t('ui.timeControl.custom') },
        ]}
        className="w-full min-w-0 font-semibold"
      />

      {showNextHint && (
        <p
          data-testid="next-time-control"
          className="setup-optional-hint text-xs text-text-secondary leading-snug line-clamp-2"
        >
          {t('ui.timeControl.nextGame')} {describeLocalizedControl(timeControl, t)}.
        </p>
      )}
    </div>
  );
};

interface CustomCadenceModalProps {
  readonly isOpen: boolean;
  readonly initialControl: TimeControl;
  readonly onClose: () => void;
  readonly onApply: (control: TimeControl) => void;
}

export const CustomCadenceModal: React.FC<CustomCadenceModalProps> = ({
  isOpen,
  initialControl,
  onClose,
  onApply,
}) => {
  const { t } = useI18n();
  const defaultMinutes = String(Math.max(1, Math.floor(initialControl.initialSeconds / 60)));
  const preservedSeconds = initialControl.initialSeconds % 60;
  const defaultIncrement = String(initialControl.incrementSeconds);

  const [minutes, setMinutes] = useState<string>(defaultMinutes);
  const [increment, setIncrement] = useState<string>(defaultIncrement);
  const [error, setError] = useState<string>('');

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const minVal = Number(minutes);
    const incVal = Number(increment);
    const hasValidDigits =
      minutes.trim() !== '' &&
      increment.trim() !== '' &&
      Number.isInteger(minVal) &&
      minVal >= 1 &&
      Number.isInteger(incVal) &&
      incVal >= 0;

    // Preserve legacy sub-minute seconds when only the increment is edited.
    const extraSeconds = minutes.trim() === defaultMinutes ? preservedSeconds : 0;
    const parsed = TimeControlSchema.safeParse({
      id: 'custom',
      initialSeconds: minVal * 60 + extraSeconds,
      incrementSeconds: incVal,
    });

    if (!hasValidDigits || !parsed.success) {
      setError(t('ui.timeControl.validationError'));
      return;
    }

    setError('');
    onApply(parsed.data);
    onClose();
  };

  const fields = [
    {
      id: 'custom-minutes',
      label: t('ui.timeControl.minutes'),
      value: minutes,
      set: setMinutes,
      min: 1,
      max: 180,
    },
    {
      id: 'custom-increment',
      label: t('ui.timeControl.increment'),
      value: increment,
      set: setIncrement,
      min: 0,
      max: 600,
    },
  ];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      testId="custom-cadence-modal"
      labelledBy="custom-cadence-title"
      align="responsive"
      panelClassName="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 shadow-2xl flex flex-col gap-3.5 text-slate-800 dark:text-slate-100 max-h-[90dvh] overflow-y-auto modal-scroll"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="custom-cadence-title"
          className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white"
        >
          {t('ui.setup.customCadenceTitle')}
        </h2>
        <button
          type="button"
          data-testid="custom-cadence-close"
          onClick={onClose}
          aria-label={t('ui.common.close')}
          title={t('ui.common.close')}
          className="w-11 h-11 -my-1 -mr-1 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          {fields.map((field) => (
            <label
              key={field.id}
              htmlFor={field.id}
              className="text-xs font-semibold text-text-primary flex flex-col gap-1"
            >
              <span className="truncate">{field.label}</span>
              <input
                id={field.id}
                type="number"
                min={field.min}
                max={field.max}
                step="1"
                required
                value={field.value}
                onChange={(e) => field.set(e.target.value)}
                className={`w-full min-h-11 rounded-xl border border-slate-500 dark:border-slate-400/70 bg-surface-card px-2.5 py-2 text-xs font-mono text-text-primary ${FOCUS_OUTLINE_CLASS}`}
              />
            </label>
          ))}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          data-testid="custom-cadence-submit"
          className="w-full min-h-11 rounded-xl bg-red-700 hover:bg-red-800 dark:bg-red-700 dark:hover:bg-red-600 text-white px-4 py-2.5 text-xs font-extrabold transition-colors shadow-sm"
        >
          {t('ui.timeControl.submitCustom')}
        </button>
      </form>
    </ModalShell>
  );
};
