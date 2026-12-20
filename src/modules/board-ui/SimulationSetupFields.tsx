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
const fieldClass =
  'min-h-11 min-w-0 w-full rounded-xl border border-slate-300 bg-white px-2 dark:border-slate-700 dark:bg-slate-950';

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
              <select
                aria-label={t(`moveHistory.${side}`)}
                data-testid={`simulation-engine-${side}`}
                className={fieldClass}
                value={bot.engine}
                onChange={(event) => {
                  const engine = event.target.value;
                  if (engine === 'fairy-stockfish-hce' || engine === 'fairy-stockfish-nnue')
                    update({ engine });
                }}
              >
                <option value="fairy-stockfish-hce">
                  {LOCAL_ENGINE_NAMES['fairy-stockfish-hce']}
                </option>
                <option value="fairy-stockfish-nnue">
                  {LOCAL_ENGINE_NAMES['fairy-stockfish-nnue']}
                </option>
              </select>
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
                      <label key={key} className="min-w-0 text-xs">
                        {t(`ui.customDifficulty.${label}`)}
                        {key.endsWith('Ms') ? ' (ms)' : ''}
                        <input
                          className={fieldClass}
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
                      </label>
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
      <label className="text-xs font-bold">
        {t('ui.timeControl.nextGameLabel')}
        <select
          data-testid="simulation-cadence"
          className={fieldClass}
          value={draft.timeControl?.id ?? ''}
          onChange={(event) =>
            onChange({
              ...draft,
              timeControl: TIME_CONTROLS.find(({ id }) => id === event.target.value) ?? null,
            })
          }
        >
          <option value="">{t('ui.setup.simulationUntimed')}</option>
          {TIME_CONTROLS.filter((control) => !isUnlimitedTimeControl(control)).map((control) => (
            <option key={control.id} value={control.id}>
              {describeLocalizedControl(control, t)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
