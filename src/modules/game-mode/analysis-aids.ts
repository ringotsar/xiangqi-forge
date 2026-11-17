/**
 * Says which analysis aids a game mode puts on screen.
 *
 * @remarks
 * An aid shows what the analysis engine thinks of the position. The engine
 * evaluates positions in the background in every mode; an aid only decides
 * whether the result is displayed. Pure: no React, no I/O.
 *
 * @packageDocumentation
 */
import { showsAnalysisAids, type GameMode } from './types';

/**
 * The aids, in the order they are offered:
 * - `evaluationBar`: the gauge beside the board, telling which side is ahead;
 * - `bestMoveArrow`: the arrow drawn on the board for the engine's best move;
 * - `evaluationGraph`: the curve of the evaluation, move after move;
 * - `engineBanner`: the engine's score in figures, the depth reached, its
 *   status and the lines it considers.
 */
export const ANALYSIS_AIDS = [
  'evaluationBar',
  'bestMoveArrow',
  'evaluationGraph',
  'engineBanner',
] as const;

/** One of the analysis aids. */
export type AnalysisAid = (typeof ANALYSIS_AIDS)[number];

/** For each aid, whether it is on. */
export type AnalysisAidSwitches = Readonly<Record<AnalysisAid, boolean>>;

/**
 * The switches of the laboratory when the application starts: every aid off.
 * A game there begins like any game against the bot, and the player turns
 * on the aids wanted.
 */
export const LAB_AIDS_AT_START: AnalysisAidSwitches = {
  evaluationBar: false,
  bestMoveArrow: false,
  evaluationGraph: false,
  engineBanner: false,
};

/**
 * Returns the aids a mode shows.
 *
 * @remarks
 * - `analysis` shows the four of them.
 * - `botVsBot` shows the bar, the arrow and the graph: nobody plays, the game
 *   is watched. The banner is left to the analysis mode.
 * - `humanVsBot` and `humanVsHumanLocal` show none: they would tell a player who is winning and
 *   which move to play.
 * - `lab` shows the ones the player switched on.
 *
 * @param mode Mode on screen.
 * @param labSwitches The player's switches in the laboratory; ignored elsewhere.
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
  if (mode === 'lab') return labSwitches;
  const shown = showsAnalysisAids(mode);
  return {
    evaluationBar: shown,
    bestMoveArrow: shown,
    evaluationGraph: shown,
    engineBanner: mode === 'analysis',
  };
}

/**
 * Returns the switches with one aid turned on or off; the others keep their
 * position.
 */
export function withAidSwitched(
  switches: AnalysisAidSwitches,
  aid: AnalysisAid,
  on: boolean,
): AnalysisAidSwitches {
  return { ...switches, [aid]: on };
}
