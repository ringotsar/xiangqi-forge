/**
 * Selects the minimum delay a bot waits before playing a move it has found.
 *
 * @remarks
 * The delay paces the presentation only: a bot that answers sooner is held
 * back, and the wait is shortened when the clock leaves no room for it. The
 * shared simulation field sets one delay for both sides, then each side can
 * still be fine-tuned under the advanced settings; a solo preparation keeps the
 * persona's own delay unless the player names another one.
 *
 * @packageDocumentation
 */
import { useI18n } from '../i18n';

/** Delays offered by name, in milliseconds; a custom value is added when needed. */
export const RESPONSE_PACE_CHOICES_MS = [0, 500, 1000, 1500, 2000] as const;

const selectClass =
  'min-h-11 min-w-0 w-full rounded-xl border border-slate-300 bg-white px-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-950';

/** Props of the shared minimum-delay select. */
export interface ResponsePaceSelectProps {
  /** Element id used by the label's `htmlFor`. */
  readonly id: string;
  /** Visible label. */
  readonly label: string;
  /** Chosen delay in milliseconds; `null` keeps what the persona defines. */
  readonly value: number | null;
  /** Reports the chosen delay, `null` for the persona's own. */
  readonly onChange: (ms: number | null) => void;
  /** Delay the persona plays when the value is `null`. */
  readonly defaultMs?: number | undefined;
  /** Offers the "bot default" entry, which a shared simulation field does not need. */
  readonly allowDefault?: boolean | undefined;
  /** Marks a simulation whose two sides hold different delays. */
  readonly mixed?: boolean | undefined;
  /** Optional one-line explanation, hidden on very short screens. */
  readonly hint?: string | undefined;
  /** `data-testid` of the `select`, for end-to-end and component tests. */
  readonly selectTestId?: string | undefined;
  readonly className?: string | undefined;
}

/** Renders the minimum response delay of one bot or of both simulated sides. */
export const ResponsePaceSelect: React.FC<ResponsePaceSelectProps> = ({
  id,
  label,
  value,
  onChange,
  defaultMs,
  allowDefault = false,
  mixed = false,
  hint,
  selectTestId,
  className = '',
}) => {
  const { t, formatDecimal } = useI18n();

  /** `Aucun`, `0,5 s`, `1 s`… in the reader's language. */
  const describe = (ms: number): string =>
    ms === 0
      ? t('ui.setup.paceNone')
      : `${formatDecimal(ms / 1000, { minDecimals: 0, maxDecimals: 1 })} s`;

  const offered: number[] = [...RESPONSE_PACE_CHOICES_MS];
  if (mixed && value !== null) offered.push(value);
  else if (value !== null && !offered.includes(value)) offered.push(value);
  offered.sort((left, right) => left - right);

  return (
    <label className={`flex min-w-0 flex-col gap-1 text-xs font-bold ${className}`} htmlFor={id}>
      {label}
      <select
        id={id}
        data-testid={selectTestId}
        className={selectClass}
        value={mixed ? '' : value === null ? 'default' : String(value)}
        onChange={(event) => {
          const chosen = event.target.value;
          if (chosen === '') return;
          onChange(chosen === 'default' ? null : Number(chosen));
        }}
      >
        {mixed && <option value="">{t('ui.setup.simulationPaceMixed')}</option>}
        {allowDefault && (
          <option value="default">
            {defaultMs === undefined
              ? t('ui.setup.paceDefault')
              : `${t('ui.setup.paceDefault')} · ${describe(defaultMs)}`}
          </option>
        )}
        {offered.map((ms) => (
          <option key={ms} value={String(ms)}>
            {describe(ms)}
          </option>
        ))}
      </select>
      {hint && (
        <span className="setup-optional-hint font-normal text-[11px] leading-snug text-slate-600 dark:text-slate-300">
          {hint}
        </span>
      )}
    </label>
  );
};
