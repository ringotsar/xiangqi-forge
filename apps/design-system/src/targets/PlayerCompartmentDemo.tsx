/**
 * Target player-compartment prototype (`§6.5.26 #comp-joueur`).
 *
 * @remarks
 * Shows the bot compartment in its thinking states, including the latched
 * fallback colour: red persists while the next turn retries the worker and
 * clears the moment the `uciok` → `readyok` handshake succeeds. The orange
 * `rust` state is the reserved future colour (no producer yet).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';

type EngineScenario = 'worker' | 'fallback' | 'retry' | 'readyok' | 'rust';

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

/** Renders the player-compartment thinking-colour scenarios. */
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
        <div className="demo-player-card" data-testid="demo-player-compartment-bot">
          <span className="demo-player-disc demo-player-disc-bot" aria-hidden="true">
            🌱
          </span>
          <span className="demo-player-identity">
            <strong>Novice Li</strong> <span className="demo-player-elo">(1200)</span>
          </span>
          <span
            className="demo-player-thinking"
            data-engine-status={scenario}
            role="status"
            aria-live="polite"
          >
            <span className="demo-player-spinner" aria-hidden="true" />
            RÉFLEXION…
          </span>
          <span className="demo-player-captures">
            <span className="demo-player-token" data-count="2">
              車
            </span>
            <span className="demo-player-token" data-count="2">
              馬
            </span>
            <span className="demo-player-advantage">+41</span>
          </span>
          {(scenario === 'fallback' || scenario === 'retry' || scenario === 'rust') && (
            <span
              className="demo-player-engine-badge"
              data-engine-status={scenario === 'retry' ? 'fallback' : scenario}
              data-testid="demo-player-engine-badge"
            >
              {scenario === 'rust' ? 'RUST' : 'FALLBACK'}
            </span>
          )}
        </div>

        <div className="demo-player-card" data-testid="demo-player-compartment-human">
          <span className="demo-player-disc demo-player-disc-human" aria-hidden="true">
            ○
          </span>
          <span className="demo-player-identity">
            <strong>Joueur Humain</strong>
          </span>
          <span className="demo-player-clock">🕐 19:07</span>
          <span className="demo-player-captures">
            <span className="demo-player-token" data-count="2">
              傌
            </span>
          </span>
        </div>
      </div>

      <p className="demo-player-caption" role="status" aria-live="polite">
        {CAPTIONS[scenario]}
      </p>
    </>
  );
};
