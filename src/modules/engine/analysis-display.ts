/**
 * Decides which engine reports on a position are worth showing, and when.
 *
 * @remarks
 * An engine searches by iterative deepening and reports after every depth, so a
 * single analysis produces a dozen scores within its first second, the earliest
 * of which are far from its conclusion. Showing each one makes every indicator
 * bound to the evaluation (bar, score, best-move arrow, graph) jump around before
 * settling. This file holds the rules that keep the display steady: which report
 * is shown first on a position ({@link isWorthDisplaying}), which later ones
 * replace it ({@link mayRefresh}), which ones are never worth keeping
 * ({@link mayReplace}), and which ones a computation may rely upon
 * ({@link isReliable}). It is pure: no timers, no React, no engine access;
 * callers supply the elapsed time.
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
 * Past this delay the latest report is shown whatever its depth; what replaces it
 * afterwards is decided by {@link mayRefresh}. The delay is counted from the first
 * report the engine sends on that position, not from the moment the position is
 * displayed: an engine that is still loading, or still ending its previous
 * search, would otherwise use the delay up before saying anything, and its first,
 * least reliable reports would all be shown. In ordinary navigation the first report follows the display by
 * little more than the debounce that precedes a search.
 *
 * One second is a choice of steadiness over reactivity. A value shown because
 * the delay ran out is replaced as soon as the minimum depth is reached, which
 * makes the indicators move three times instead of two; with 500 ms that happened
 * on most positions whenever the machine needed 0.6 to 0.9 s to reach that depth,
 * and the value shown while the engine starts was up to 3.5 pawns away from its
 * conclusion. The price is that the previous reading stays up to one second on a
 * machine that slow.
 */
export const ANALYSIS_DISPLAY_MAX_WAIT_MS = 1000;

/**
 * Tells whether a report can be relied upon: it is the conclusion of a search, or
 * it comes from {@link ANALYSIS_DISPLAY_MIN_DEPTH} or deeper.
 *
 * @param evaluation Report received from the engine.
 * @returns `false` for the first, shallow reports of a search still running.
 * @remarks
 * Anything computed from the analysis rather than displayed (a decision of the
 * computer opponent, the game review) must read reliable reports only.
 */
export function isReliable(evaluation: EngineEvaluation): boolean {
  return !evaluation.isSearching || evaluation.depth >= ANALYSIS_DISPLAY_MIN_DEPTH;
}

/**
 * Tells whether a report on a newly displayed position may be shown now.
 *
 * @param evaluation Report received from the engine for the displayed position.
 * @param waitedMs Time elapsed since the engine's first report on that position.
 * @returns `true` when the report is reliable (see {@link isReliable}) or has
 * been awaited for {@link ANALYSIS_DISPLAY_MAX_WAIT_MS}.
 * @remarks
 * A finished search is always shown: with a configured depth below the threshold,
 * a cloud provider or the fallback evaluator, no deeper report will ever come.
 *
 * @example
 * ```ts
 * isWorthDisplaying({ ...report, depth: 4, isSearching: true }, 120); // false
 * isWorthDisplaying({ ...report, depth: 4, isSearching: true }, 1000); // true
 * isWorthDisplaying({ ...report, depth: 12, isSearching: true }, 0); // true
 * ```
 */
export function isWorthDisplaying(evaluation: EngineEvaluation, waitedMs: number): boolean {
  return isReliable(evaluation) || waitedMs >= ANALYSIS_DISPLAY_MAX_WAIT_MS;
}

/**
 * Longest time, in milliseconds, an evaluation stays on display while the engine
 * goes on searching the same position.
 *
 * @remarks
 * Between the first evaluation shown and the conclusion of the search, the engine
 * sends a report per depth, each a little different from the last. They are left
 * out, so that the indicators move twice: to the first reliable value, then to the
 * final one. This delay only matters for searches that last longer: it is above
 * the default search time (4 s) on purpose, and it is what keeps the display
 * alive during a long or unlimited analysis.
 */
export const ANALYSIS_DISPLAY_REFRESH_MS = 5000;

/**
 * Tells whether a report may replace the evaluation already shown for its position.
 *
 * @param incoming Report received from the engine.
 * @param shown Evaluation currently shown for the same position, computed with
 * the same engine settings.
 * @param shownForMs Time elapsed since `shown` was put on display.
 * @returns `true` when `incoming` is the last report of its search, when it is the
 * first to reach {@link ANALYSIS_DISPLAY_MIN_DEPTH} while `shown` is below it, or
 * when `shown` has been on display for {@link ANALYSIS_DISPLAY_REFRESH_MS}.
 * @remarks
 * The second case exists because a report below the minimum depth is shown when
 * the engine is slow to reach it (see {@link ANALYSIS_DISPLAY_MAX_WAIT_MS}): such
 * a value must not stay until the end of the search.
 *
 * @example
 * ```ts
 * const searching = { ...report, isSearching: true };
 * mayRefresh({ ...searching, depth: 13 }, { ...searching, depth: 10 }, 800); // false
 * mayRefresh({ ...searching, depth: 10 }, { ...searching, depth: 7 }, 300); // true
 * mayRefresh({ ...searching, depth: 22 }, { ...searching, depth: 20 }, 5000); // true
 * mayRefresh({ ...report, depth: 18, isSearching: false }, { ...searching, depth: 10 }, 800); // true
 * ```
 */
export function mayRefresh(
  incoming: EngineEvaluation,
  shown: EngineEvaluation,
  shownForMs: number
): boolean {
  return (
    !incoming.isSearching ||
    (shown.depth < ANALYSIS_DISPLAY_MIN_DEPTH && incoming.depth >= ANALYSIS_DISPLAY_MIN_DEPTH) ||
    shownForMs >= ANALYSIS_DISPLAY_REFRESH_MS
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
