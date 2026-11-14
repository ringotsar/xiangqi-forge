/**
 * Decides which engine reports on a position are worth showing, and when.
 *
 * @remarks
 * An engine searches by iterative deepening and reports after every depth, so a
 * single analysis produces a dozen scores within its first second, the earliest
 * of which are far from its conclusion. Showing each one makes every indicator
 * bound to the evaluation (bar, score, best-move arrow, graph) jump around before
 * settling. This file holds the two rules that keep the display steady. It is
 * pure: no timers, no React, no engine access; callers supply the elapsed time.
 *
 * @packageDocumentation
 */
import type { EngineEvaluation } from './types';

/**
 * Search depth, in plies, from which a report on a newly displayed position is
 * shown as soon as it arrives.
 *
 * @remarks
 * Measured with Fairy-Stockfish HCE on the 18 positions of the sample game
 * (2 threads, default limits): consecutive reports differ by up to 4.1 pawns
 * below depth 8 and by less than 1 pawn above it; a depth-10 score is within
 * 0.5 pawn of the final one in every position, against 1.3 pawns at depth 8.
 * Depth 10 took 0.3 s on average and 1.4 s at worst on that machine, hence the
 * companion limit {@link ANALYSIS_DISPLAY_MAX_WAIT_MS}.
 */
export const ANALYSIS_DISPLAY_MIN_DEPTH = 10;

/**
 * Longest time, in milliseconds, the reports of the engine on a newly displayed
 * position are withheld because none has reached
 * {@link ANALYSIS_DISPLAY_MIN_DEPTH} yet.
 *
 * @remarks
 * Past this delay the latest report is shown whatever its depth, and so is every
 * following one. The delay is counted from the first report the engine sends on
 * that position, not from the moment the position is displayed: an engine that is
 * still loading, or still ending its previous search, would otherwise use the
 * delay up before saying anything, and its first, least reliable reports would
 * all be shown. In ordinary navigation the first report follows the display by
 * little more than the debounce that precedes a search. Raising the delay
 * steadies the display on slow machines at the price of a longer wait on the
 * previous reading.
 */
export const ANALYSIS_DISPLAY_MAX_WAIT_MS = 500;

/**
 * Tells whether a report on a newly displayed position may be shown now.
 *
 * @param evaluation Report received from the engine for the displayed position.
 * @param waitedMs Time elapsed since the engine's first report on that position.
 * @returns `true` when the report is the last one of its search, is deep enough,
 * or has been awaited for {@link ANALYSIS_DISPLAY_MAX_WAIT_MS}.
 * @remarks
 * A finished search is always shown: with a configured depth below the threshold,
 * a cloud provider or the fallback evaluator, no deeper report will ever come.
 *
 * @example
 * ```ts
 * isWorthDisplaying({ ...report, depth: 4, isSearching: true }, 120); // false
 * isWorthDisplaying({ ...report, depth: 4, isSearching: true }, 500); // true
 * isWorthDisplaying({ ...report, depth: 12, isSearching: true }, 0); // true
 * ```
 */
export function isWorthDisplaying(evaluation: EngineEvaluation, waitedMs: number): boolean {
  return (
    !evaluation.isSearching ||
    evaluation.depth >= ANALYSIS_DISPLAY_MIN_DEPTH ||
    waitedMs >= ANALYSIS_DISPLAY_MAX_WAIT_MS
  );
}

/**
 * Tells whether a report may replace the evaluation already kept for its position.
 *
 * @param incoming Report received from the engine.
 * @param kept Evaluation currently kept for the same position, if any.
 * @param sameSettings Whether `kept` was computed with the engine settings in
 * force now. Pass `false` after the engine or its limits were changed.
 * @returns `false` only when `incoming` is an intermediate report, shallower than
 * `kept`, and both come from the same settings.
 * @remarks
 * A position whose analysis was interrupted is searched again when it is displayed
 * again, and that new search starts over from depth 1. Its first reports must not
 * overwrite the deeper result already known. Two kinds of report always replace
 * what is kept: the last one of a search, which is the engine's conclusion, and
 * any report obtained with other settings, since the user asked for a different
 * analysis.
 *
 * @example
 * ```ts
 * const searching = { ...report, isSearching: true };
 * mayReplace({ ...searching, depth: 6 }, { ...searching, depth: 14 }, true); // false
 * mayReplace({ ...searching, depth: 14 }, { ...searching, depth: 14 }, true); // true
 * mayReplace({ ...searching, depth: 6 }, { ...searching, depth: 14 }, false); // true
 * mayReplace({ ...report, depth: 13, isSearching: false }, { ...searching, depth: 14 }, true); // true
 * ```
 */
export function mayReplace(
  incoming: EngineEvaluation,
  kept: EngineEvaluation | undefined,
  sameSettings: boolean
): boolean {
  if (!kept || !sameSettings || !incoming.isSearching) return true;
  return incoming.depth >= kept.depth;
}
