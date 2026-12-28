/**
 * Player-compartment demo (`§6.5.26 #comp-joueur`).
 *
 * @remarks
 * Mounts the **real** application compartment
 * (`src/modules/board-ui/PlayerCompartment.tsx`, imported directly) so the
 * charter and the app cannot drift: only the scenario selector above it is
 * design-system-local harness. Scenarios drive the compartment's own props
 * (`engineStatus`, `isThinking`) exactly as `derivePlayerViews` does in the
 * app — including the latched fallback colour: red persists while the next
 * turn retries the worker and clears the moment the `uciok` → `readyok`
 * handshake succeeds. The orange `rust` state is the reserved future colour
 * (no producer yet). The row-2 engine badge is shown here via the default
 * (`showEngineBadge` unset); in the app it is hidden in `humanVsBot`.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import {
  PlayerCompartment,
  type PlayerEngineStatus,
} from '../../../../src/modules/board-ui/PlayerCompartment';

type EngineScenario = 'worker' | 'fallback' | 'retry' | 'readyok' | 'rust';

/** Engine kind fed to the real compartment for each scenario. */
const SCENARIO_KINDS: Record<EngineScenario, PlayerEngineStatus> = {
  worker: 'ok',
  fallback: 'fallback',
  retry: 'fallback',
  readyok: 'ok',
  rust: 'rust',
};

const SCENARIO_CHIPS: readonly {
  readonly key: EngineScenario;
  readonly label: string;
  readonly caption: string;
}[] = [
  {
    key: 'worker',
    label: 'Worker calcule',
    caption: 'Le worker du bot calcule : badge « réflexion » vert (moteur standard).',
  },
  {
    key: 'fallback',
    label: 'Fallback joué',
    caption:
      'Le worker a échoué et l’évaluateur de secours a joué le coup : badge FALLBACK rouge verrouillé en ligne 2 à droite.',
  },
  {
    key: 'retry',
    label: 'Nouvelle tentative',
    caption:
      'Au tour suivant, un nouveau worker démarre : le badge FALLBACK reste affiché pendant la tentative.',
  },
  {
    key: 'readyok',
    label: 'Poignée de main OK',
    caption:
      'La poignée de main `uciok` → `readyok` réussit : le badge FALLBACK disparaît et le badge réflexion repasse au vert, avant même le coup.',
  },
  {
    key: 'rust',
    label: 'Rust (futur)',
    caption:
      'Badge RUST orange en ligne 2 à droite, réservé au futur moteur Rust — aucun producteur pour l’instant.',
  },
];

const CAPTIONS: Record<EngineScenario, string> = Object.fromEntries(
  SCENARIO_CHIPS.map((chip) => [chip.key, chip.caption]),
) as Record<EngineScenario, string>;

/** Renders the real player compartment in its thinking-colour scenarios. */
export const PlayerCompartmentDemo: React.FC = () => {
  const [scenario, setScenario] = useState<EngineScenario>('worker');

  return (
    <>
      <div className="demo-player-controls" role="group" aria-label="État du moteur du bot">
        {SCENARIO_CHIPS.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="state-chip demo-player-chip"
            data-engine-scenario={chip.key}
            aria-pressed={scenario === chip.key}
            onClick={() => setScenario(chip.key)}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="demo-player-stack" data-engine-scenario={scenario}>
        <PlayerCompartment
          position="top"
          camp="black"
          player={{
            name: 'Novice Li',
            elo: '1200',
            avatar: '🌱',
            isBot: true,
            isThinking: true,
            engineStatus: SCENARIO_KINDS[scenario],
          }}
          pieces={[
            { type: 'r', color: 'red', count: 2, value: 6, totalValue: 12 },
            { type: 'h', color: 'red', count: 2, value: 4, totalValue: 8 },
          ]}
          hasAdvantage
          advantageValue={4}
          isActiveTurn
        />
        <PlayerCompartment
          position="bottom"
          camp="red"
          player={{ name: 'Joueur Humain' }}
          clock={{ remainingMs: 1147000, active: false, flagged: false, low: false }}
          pieces={[{ type: 'c', color: 'black', count: 1, value: 6, totalValue: 6 }]}
          hasAdvantage={false}
          advantageValue={0}
        />
      </div>

      <p className="demo-player-caption" role="status" aria-live="polite">
        {CAPTIONS[scenario]}
      </p>
    </>
  );
};
