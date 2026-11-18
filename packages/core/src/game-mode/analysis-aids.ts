/**
 * Declarative registry of analysis aids and the rule controlling which aids each
 * game mode puts on screen.
 *
 * @remarks
 * An aid shows what the analysis engine thinks of the position. The engine
 * evaluates positions in the background in every mode; this registry is the single
 * data-driven source stating which aids exist, their initial switch state in the
 * laboratory, and their visibility across modes. Pure: no React, no I/O.
 *
 * @packageDocumentation
 */
import { showsAnalysisAids, type GameMode } from './types';

/**
 * Declarative metadata for a single analysis aid.
 */
export interface AnalysisAidDefinition<TId extends string = string> {
  /** Stable machine identifier (also used for i18n keys `ui.lab.aids.<id>.*` and `lab-aid-<id>` test IDs). */
  readonly id: TId;
  /**
   * Whether the aid is visible in non-analysis spectator modes (`botVsBot`).
   * In `analysis` every registered aid is shown; in `humanVsBot` and `humanVsHumanLocal`
   * none are shown; in `lab` each aid follows the player's session switch.
   */
  readonly shownInSpectatorMode: boolean;
  /** Initial state of the laboratory switch when the application starts. */
  readonly defaultLabEnabled: boolean;
}

/**
 * Ordered declarative catalogue of analysis aids:
 * - `evaluationBar`: the gauge beside the board, telling which side is ahead;
 * - `bestMoveArrow`: the arrow drawn on the board for the engine's best move;
 * - `evaluationGraph`: the curve of the evaluation, move after move;
 * - `engineBanner`: the engine's score in figures, the depth reached, its
 *   status and the lines it considers.
 */
export const ANALYSIS_AID_DEFINITIONS = [
  { id: 'evaluationBar', shownInSpectatorMode: true, defaultLabEnabled: false },
  { id: 'bestMoveArrow', shownInSpectatorMode: true, defaultLabEnabled: false },
  { id: 'evaluationGraph', shownInSpectatorMode: true, defaultLabEnabled: false },
  { id: 'engineBanner', shownInSpectatorMode: false, defaultLabEnabled: false },
] as const satisfies readonly AnalysisAidDefinition[];

/** One of the registered analysis aids. */
export type AnalysisAid = (typeof ANALYSIS_AID_DEFINITIONS)[number]['id'];

/** Ordered list of registered aid identifiers derived from {@link ANALYSIS_AID_DEFINITIONS}. */
export const ANALYSIS_AIDS = ANALYSIS_AID_DEFINITIONS.map(
  (definition) => definition.id,
) as readonly AnalysisAid[];

/** For each registered aid, whether it is shown on screen. */
export type AnalysisAidSwitches = Readonly<Record<AnalysisAid, boolean>>;

function buildSwitches(
  predicate: (definition: AnalysisAidDefinition<AnalysisAid>) => boolean,
): AnalysisAidSwitches {
  const result = {} as Record<AnalysisAid, boolean>;
  for (const definition of ANALYSIS_AID_DEFINITIONS) {
    result[definition.id] = predicate(definition);
  }
  return result;
}

/**
 * Initial switch state in the laboratory when the application starts: derived
 * declaratively from {@link ANALYSIS_AID_DEFINITIONS} (all aids off by default).
 */
export const LAB_AIDS_AT_START: AnalysisAidSwitches = Object.freeze(
  buildSwitches((definition) => definition.defaultLabEnabled),
);

/**
 * Computes which analysis aids are visible in the active game mode.
 *
 * @remarks
 * Driven strictly by {@link ANALYSIS_AID_DEFINITIONS} so adding a new aid extends
 * every mode screen without rewriting per-aid literals:
 * - `analysis` enables every registered aid;
 * - `botVsBot` enables aids marked `shownInSpectatorMode: true`;
 * - `humanVsBot` and `humanVsHumanLocal` disable every aid (fair play);
 * - `lab` returns the player's session switch positions.
 *
 * @param mode Active game mode.
 * @param labSwitches Player switch positions in `lab`; ignored in all other modes.
 * @returns Per-aid visibility map.
 *
 * @example
 * ```ts
 * aidsShownInMode('humanVsBot', { ...LAB_AIDS_AT_START, evaluationBar: true }).evaluationBar; // false
 * aidsShownInMode('lab', { ...LAB_AIDS_AT_START, evaluationBar: true }).evaluationBar; // true
 * ```
 */
export function aidsShownInMode(
  mode: GameMode,
  labSwitches: AnalysisAidSwitches,
): AnalysisAidSwitches {
  if (mode === 'lab') {
    return buildSwitches((definition) => Boolean(labSwitches[definition.id]));
  }
  if (!showsAnalysisAids(mode)) {
    return buildSwitches(() => false);
  }
  return buildSwitches((definition) => mode === 'analysis' || definition.shownInSpectatorMode);
}

/**
 * Returns a copy of `switches` with one aid turned on or off; all other aids keep
 * their position.
 */
export function withAidSwitched(
  switches: AnalysisAidSwitches,
  aid: AnalysisAid,
  on: boolean,
): AnalysisAidSwitches {
  return { ...switches, [aid]: on };
}
