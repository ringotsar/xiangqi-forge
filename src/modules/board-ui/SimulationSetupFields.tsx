/**
 * botVsBot simulation setup fields: per-side engine dropdowns, shared
 * minimum-delay dropdown, advanced numeric tuning, and next-game cadence.
 *
 * @remarks
 * Every dropdown and field uses the shared `@xiangqi-forge/ui` primitives
 * (`Select`/`Field`/`Input` — charter §6.10/§6.9) exactly like
 * `ResponsePaceSelect`, so the whole setup screen shares one look, one
 * keyboard behaviour, and one mobile bottom-sheet drawer. Native
 * `<select>`/`<input>` elements are deliberately not used here (2026-12-29
 * alignment request: only the delay dropdown used the common component).
 *
 * @packageDocumentation
 */
import { LOCAL_ENGINE_NAMES } from '@xiangqi-forge/core/engine';
import {
  copySimulationBot,
  type SimulationBot,
  type SimulationSetup,
} from '@xiangqi-forge/core/game-mode';
import {
  describeLocalizedControl,
  isUnlimitedTimeControl,
  TIME_CONTROLS,
} from '@xiangqi-forge/core/time-control';
import { Field, Input, Select, type SelectOption } from '@xiangqi-forge/ui';
import { useI18n } from '../i18n';
import { ResponsePaceSelect } from './ResponsePaceSelect';

const numberFields = [
  ['nodes', 'nodes', 0, 10_000_000],
  ['depth', 'searchDepth', 0, 64],
  ['movetimeMs', 'maxThinkingTime', 1, 120_000],
  ['minMoveDelayMs', 'minMoveDelay', 0, 120_000],
  ['multiPv', 'candidateLines', 1, 5],
  ['skillLevel', 'skillLevel', 0, 20],
] as const;

const ENGINE_OPTIONS: readonly SelectOption[] = [
  { value: 'fairy-stockfish-hce', label: LOCAL_ENGINE_NAMES['fairy-stockfish-hce'] },
  { value: 'fairy-stockfish-nnue', label: LOCAL_ENGINE_NAMES['fairy-stockfish-nnue'] },
];

export function SimulationSetupFields({
  draft,
  onChange,
}: {
  draft: SimulationSetup;
  onChange: (draft: SimulationSetup) => void;
}) {
  const { t } = useI18n();
  const redDelayMs = draft.bots.red.minMoveDelayMs;
  const blackDelayMs = draft.bots.black.minMoveDelayMs;
  const sharedDelayMs = redDelayMs === blackDelayMs ? redDelayMs : null;
  const cadenceOptions: SelectOption[] = [
    { value: '', label: t('ui.setup.simulationUntimed') },
    ...TIME_CONTROLS.filter((control) => !isUnlimitedTimeControl(control)).map((control) => ({
      value: control.id,
      label: describeLocalizedControl(control, t),
    })),
  ];
  return (
    <div className="grid gap-2" data-testid="simulation-setup-fields">
      <div className="grid gap-2 min-[520px]:grid-cols-2">
        {(['red', 'black'] as const).map((side) => {
          const bot = draft.bots[side];
          const update = (patch: Partial<SimulationBot>) =>
            onChange({ ...draft, bots: { ...draft.bots, [side]: { ...bot, ...patch } } });
          return (
            <fieldset
              key={side}
              className="min-w-0 rounded-2xl border border-slate-300 px-3 pb-2 dark:border-slate-700"
            >
              <legend className="px-1 text-sm font-bold">{t(`moveHistory.${side}`)}</legend>
              <Select
                aria-label={t(`moveHistory.${side}`)}
                data-testid={`simulation-engine-${side}`}
                options={ENGINE_OPTIONS}
                value={bot.engine}
                onValueChange={(engine) => {
                  if (engine === 'fairy-stockfish-hce' || engine === 'fairy-stockfish-nnue')
                    update({ engine });
                }}
                className="font-semibold"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="min-h-11 text-xs font-bold underline"
                  onClick={() => onChange(copySimulationBot(draft, side))}
                  data-testid={`simulation-copy-${side}`}
                >
                  {t('ui.setup.copySimulationBot')}
                </button>
                <details className="contents">
                  <summary className="min-h-11 cursor-pointer py-3 text-xs font-bold">
                    {t('ui.setup.simulationAdvanced')}
                  </summary>
                  <div className="col-span-2 grid grid-cols-2 gap-2">
                    {numberFields.map(([key, label, min, max]) => (
                      <Field
                        key={key}
                        className="min-w-0"
                        label={`${t(`ui.customDifficulty.${label}`)}${
                          key.endsWith('Ms') ? ' (ms)' : ''
                        }`}
                      >
                        <Input
                          data-testid={`simulation-${side}-${key}`}
                          type="number"
                          min={min}
                          max={max}
                          value={bot[key]}
                          onChange={(event) => {
                            const value = event.target.valueAsNumber;
                            if (Number.isFinite(value))
                              update({ [key]: Math.min(max, Math.max(min, Math.trunc(value))) });
                          }}
                        />
                      </Field>
                    ))}
                  </div>
                </details>
              </div>
            </fieldset>
          );
        })}
      </div>
      <ResponsePaceSelect
        id="simulation-pace"
        selectTestId="simulation-pace"
        label={t('ui.setup.simulationPaceLabel')}
        value={sharedDelayMs}
        mixed={sharedDelayMs === null}
        onChange={(ms) => {
          if (ms === null) return;
          onChange({
            ...draft,
            bots: {
              red: { ...draft.bots.red, minMoveDelayMs: ms },
              black: { ...draft.bots.black, minMoveDelayMs: ms },
            },
          });
        }}
        hint={t('ui.setup.simulationPaceHint')}
      />
      <Field label={t('ui.timeControl.nextGameLabel')}>
        <Select
          data-testid="simulation-cadence"
          options={cadenceOptions}
          value={draft.timeControl?.id ?? ''}
          onValueChange={(id) =>
            onChange({
              ...draft,
              timeControl: TIME_CONTROLS.find(({ id: controlId }) => controlId === id) ?? null,
            })
          }
          className="font-semibold"
        />
      </Field>
    </div>
  );
}
