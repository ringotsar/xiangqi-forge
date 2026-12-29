/**
 * Player-compartment demo (`§6.31 #comp-joueur`).
 *
 * @remarks
 * Mounts the shared `@xiangqi-forge/ui` `PlayerCompartment` — the very
 * component the application renders through its i18n wrapper
 * (`src/modules/board-ui/PlayerCompartment.tsx`) — so the charter and the app
 * cannot drift: only the scenario selector above it, and the French labels
 * supplied below, are design-system-local. Scenarios drive the component's
 * own props (`engineStatus`, `isThinking`) exactly as `derivePlayerViews`
 * does in the app — including the latched fallback colour: red persists
 * while the next turn retries the worker and clears the moment the
 * `uciok` → `readyok` handshake succeeds. The orange `rust` state is the
 * reserved future colour (no producer yet). The row-2 engine badge is shown
 * here via the default (`showEngineBadge` unset); in the app it is hidden in
 * `humanVsBot`.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import {
  PlayerCompartment,
  type PlayerCompartmentLabels,
  type PlayerEngineStatus,
} from '@xiangqi-forge/ui';

type EngineScenario = 'worker' | 'fallback' | 'retry' | 'readyok' | 'rust' | 'worst-case';

/** Engine kind fed to the shared compartment for each scenario. */
const SCENARIO_KINDS: Record<EngineScenario, PlayerEngineStatus> = {
  worker: 'ok',
  fallback: 'fallback',
  retry: 'fallback',
  readyok: 'ok',
  rust: 'rust',
  // Worst case shows the latched fallback badge under a low, thinking clock.
  'worst-case': 'fallback',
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
      'Le worker a échoué et l’évaluateur de secours a joué le coup : badge SECOURS rouge verrouillé en ligne 2 à droite.',
  },
  {
    key: 'retry',
    label: 'Nouvelle tentative',
    caption:
      'Au tour suivant, un nouveau worker démarre : le badge SECOURS reste affiché pendant la tentative.',
  },
  {
    key: 'readyok',
    label: 'Poignée de main OK',
    caption:
      'La poignée de main `uciok` → `readyok` réussit : le badge SECOURS disparaît et le badge réflexion repasse au vert, avant même le coup.',
  },
  {
    key: 'worst-case',
    label: 'Pire cas',
    caption:
      'Fin de partie au format 360 px : 15 captures par camp, avantage +24, nom long, horloge basse en réflexion fallback et badge moteur visible (masqué en humanVsBot dans l’app) — captures, pastille d’avantage et badge moteur tiennent sur la ligne 2 sans rogner la dernière pièce ; en dessous de cette largeur, la ligne 2 défile en interne plutôt que de couper le layout.',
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

/** French piece names for the demo tooltip (dictionary `ui.pieces.*`). */
/*
 * The demo consumes frozen French label copies on purpose (charter
 * exposition): piece names and number formatting are duplicated here
 * instead of importing the app dictionaries, so the design-system graph
 * stays free of `@xiangqi-forge/core` i18n. Drift risk accepted — keep in
 * sync manually when piece names or the diff format change (2026-12-29).
 */
const PIECE_NAMES_FR: Record<string, string> = {
  k: 'Général',
  r: 'Char',
  c: 'Canon',
  h: 'Cavalier',
  e: 'Éléphant',
  a: 'Conseiller',
  p: 'Soldat',
};

/** Signed French point differential, mirroring `formatMaterialDiff(val, 'fr')`. */
function formatDiffFr(value: number): string {
  return new Intl.NumberFormat('fr-FR', { signDisplay: 'exceptZero' }).format(value);
}

/** French labels for one demo compartment, mirroring the app dictionary. */
function demoLabels(camp: 'red' | 'black', advantageValue: number): PlayerCompartmentLabels {
  const campWord = camp === 'red' ? 'Rouge' : 'Noir';
  const diff = formatDiffFr(advantageValue);
  return {
    redCamp: 'Camp Rouge',
    blackCamp: 'Camp Noir',
    toMove: 'Au trait',
    thinking: 'RÉFLEXION...',
    clockAria: 'Temps restant',
    advantageTitle: `${diff} pour ${campWord}`,
    materialDiffLabel: diff,
    engineFallback: 'SECOURS',
    engineRust: 'RUST',
    fallbackAlertTitle: 'Moteur de secours actif (~500 Elo)',
    pieceTooltip: (group) =>
      `${group.count}× ${PIECE_NAMES_FR[group.type] ?? group.type} (${group.color === 'red' ? 'Rouge' : 'Noir'}) — ${new Intl.NumberFormat('fr-FR').format(group.value)} pt`,
  };
}

/** Worst-case captures: every capturable opposing piece (15 tokens, endgame). */
const WORST_CASE_RED_CAPTURED = [
  { type: 'r', color: 'red', count: 2, value: 6, totalValue: 12 },
  { type: 'h', color: 'red', count: 2, value: 4, totalValue: 8 },
  { type: 'c', color: 'red', count: 2, value: 6, totalValue: 12 },
  { type: 'e', color: 'red', count: 2, value: 2, totalValue: 4 },
  { type: 'a', color: 'red', count: 2, value: 2, totalValue: 4 },
  { type: 'p', color: 'red', count: 5, value: 1, totalValue: 5 },
] as const;

const WORST_CASE_BLACK_CAPTURED = [
  { type: 'r', color: 'black', count: 2, value: 6, totalValue: 12 },
  { type: 'h', color: 'black', count: 2, value: 4, totalValue: 8 },
  { type: 'c', color: 'black', count: 2, value: 6, totalValue: 12 },
  { type: 'e', color: 'black', count: 2, value: 2, totalValue: 4 },
  { type: 'a', color: 'black', count: 2, value: 2, totalValue: 4 },
  { type: 'p', color: 'black', count: 5, value: 1, totalValue: 5 },
] as const;

/** Renders the shared player compartment in its thinking-colour scenarios. */
export const PlayerCompartmentDemo: React.FC = () => {
  const [scenario, setScenario] = useState<EngineScenario>('worker');
  const isWorstCase = scenario === 'worst-case';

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
          labels={demoLabels('black', isWorstCase ? 24 : 4)}
          player={
            isWorstCase
              ? {
                  name: 'fairy-stockfish HCE (Rouge)',
                  isBot: true,
                  isThinking: true,
                  engineStatus: SCENARIO_KINDS[scenario],
                }
              : {
                  name: 'Novice Li',
                  elo: '1200',
                  avatar: '🌱',
                  isBot: true,
                  isThinking: true,
                  engineStatus: SCENARIO_KINDS[scenario],
                }
          }
          clock={
            isWorstCase
              ? { remainingMs: 296000, active: true, flagged: false, low: true }
              : undefined
          }
          pieces={
            isWorstCase
              ? [...WORST_CASE_RED_CAPTURED]
              : [
                  { type: 'r', color: 'red', count: 2, value: 6, totalValue: 12 },
                  { type: 'h', color: 'red', count: 2, value: 4, totalValue: 8 },
                ]
          }
          hasAdvantage
          advantageValue={isWorstCase ? 24 : 4}
          isActiveTurn
        />
        <PlayerCompartment
          position="bottom"
          camp="red"
          labels={demoLabels('red', 0)}
          player={{ name: 'Joueur Humain' }}
          clock={{
            remainingMs: isWorstCase ? 754000 : 1147000,
            active: false,
            flagged: false,
            low: false,
          }}
          pieces={
            isWorstCase
              ? [...WORST_CASE_BLACK_CAPTURED]
              : [{ type: 'c', color: 'black', count: 1, value: 6, totalValue: 6 }]
          }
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
