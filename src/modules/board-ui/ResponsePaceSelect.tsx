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
import { Field, Select, type SelectOption } from '@xiangqi-forge/ui';

/** Delays offered by name, in milliseconds; a custom value is added when needed. */
export const RESPONSE_PACE_CHOICES_MS = [0, 1000, 2000, 5000] as const;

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
  readonly defaultMs?: number;
  /** Offers the "bot default" entry, which a shared simulation field does not need. */
  readonly allowDefault?: boolean;
  /** Marks a simulation whose two sides hold different delays. */
  readonly mixed?: boolean;
  /** Optional one-line explanation, hidden on very short screens. */
  readonly hint?: string;
  /** `data-testid` of the `select`, for end-to-end and component tests. */
  readonly selectTestId?: string;
  readonly className?: string;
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
  if (value !== null && (mixed || !offered.includes(value))) {
    offered.push(value);
  }
  offered.sort((left, right) => left - right);

  let selectedValue: string;
  if (mixed) {
    selectedValue = '';
  } else if (value === null) {
    selectedValue = allowDefault ? 'default' : String(RESPONSE_PACE_CHOICES_MS[0]);
  } else {
    selectedValue = String(value);
  }

  const options: SelectOption[] = [];
  if (mixed) {
    options.push({ value: '', label: t('ui.setup.simulationPaceMixed') });
  }
  if (allowDefault) {
    options.push({
      value: 'default',
      label:
        defaultMs === undefined
          ? t('ui.setup.paceDefault')
          : `${t('ui.setup.paceDefault')} · ${describe(defaultMs)}`,
    });
  }
  for (const ms of offered) {
    options.push({ value: String(ms), label: describe(ms) });
  }

  return (
    <Field label={label} {...(hint !== undefined ? { hint } : {})} className={className}>
      <Select
        id={id}
        {...(selectTestId !== undefined ? { 'data-testid': selectTestId } : {})}
        options={options}
        value={selectedValue}
        onValueChange={(chosen) => {
          if (chosen === '') return;
          onChange(chosen === 'default' ? null : Number(chosen));
        }}
        className="font-semibold"
      />
    </Field>
  );
};
