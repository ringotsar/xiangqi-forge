/**
 * Computes the playing levels of the computer opponent inside the application.
 *
 * @remarks
 * A level is not an engine option here. The engine always searches at full
 * strength and reports its best lines; the application then chooses, among those
 * lines, the move that is actually played. Any UCI engine that supports `MultiPV`
 * can therefore be given the same levels, including engines that have no
 * handicap option of their own.
 *
 * The choice reproduces the rule Fairy-Stockfish applies for its own
 * `Skill Level` option (`Skill::pick_best` in its `search.cpp`), so a level means
 * what it meant when the engine applied it. This module is pure: it holds no
 * state and reads no clock, and the random source is a parameter.
 *
 * @packageDocumentation
 */

/** Level at which the opponent plays the engine's best move, without any handicap. */
export const FULL_STRENGTH_LEVEL = 20;

/** Lowest level: the widest and most frequent departures from the best move. */
export const WEAKEST_LEVEL = 0;

/**
 * Number of lines the engine is asked for (`MultiPV`) when the level is below
 * {@link FULL_STRENGTH_LEVEL}.
 *
 * @remarks
 * Four is the figure Fairy-Stockfish uses internally when its `Skill Level` is
 * lowered. Raising it lets weak levels reach worse moves and slows the search
 * down, since every extra line is searched in full; lowering it makes all
 * handicapped levels stronger.
 */
export const HANDICAP_SEARCH_LINES = 4;

/**
 * Value of a pawn in the engine's internal middlegame scale (`PawnValueMg`).
 * Caps the random part of the choice.
 */
const ENGINE_PAWN_VALUE_MG = 126;

/**
 * Value of a pawn in the engine's internal endgame scale (`PawnValueEg`): the
 * engine divides by it when it converts a score to the centipawns of its UCI
 * output, so multiplying by it converts back.
 */
const ENGINE_PAWN_VALUE_EG = 208;

/** Internal engine value of an immediate mate (`VALUE_MATE`). */
const ENGINE_VALUE_MATE = 32000;

/** Divisor of the engine's formula. */
const PUSH_DIVISOR = 128;

/** Score of a candidate move as UCI reports it, relative to the side to move. */
export interface CandidateScore {
  /** `cp` for centipawns, `mate` for a forced mate. */
  readonly type: 'cp' | 'mate';
  /** Centipawns, or number of moves to mate (negative when the mover is mated). */
  readonly value: number;
}

/** First move of one line reported by the engine, with the score of that line. */
export interface CandidateMove {
  /** Move in UCI notation, for example `h3e3`. */
  readonly uci: string;
  /** Score of the line that starts with this move. */
  readonly score: CandidateScore;
}

/**
 * Brings a level into the supported range.
 *
 * @param level Requested level; fractions are rounded.
 * @returns An integer between {@link WEAKEST_LEVEL} and {@link FULL_STRENGTH_LEVEL}.
 * A value that is not a number counts as full strength.
 */
export function clampLevel(level: number): number {
  if (Number.isNaN(level)) return FULL_STRENGTH_LEVEL;
  return Math.max(WEAKEST_LEVEL, Math.min(FULL_STRENGTH_LEVEL, Math.round(level)));
}

/**
 * Number of lines the engine must report for the application to apply a level.
 *
 * @param level Playing level, 0 to 20.
 * @returns `1` at full strength, {@link HANDICAP_SEARCH_LINES} below it.
 */
export function searchLinesForLevel(level: number): number {
  return clampLevel(level) >= FULL_STRENGTH_LEVEL ? 1 : HANDICAP_SEARCH_LINES;
}

/**
 * Search depth whose lines a handicapped level chooses from.
 *
 * @remarks
 * A weak level does not only choose a worse move among the best ones, it also
 * chooses early: the lines it looks at are those of a shallow search, even when
 * the engine is allowed to search deeper. When the search ends before reaching
 * this depth, the lines of the last depth reached are used instead.
 *
 * @param level Playing level, 0 to 20.
 * @returns The depth, in plies: one more than the level.
 */
export function choiceDepthForLevel(level: number): number {
  return clampLevel(level) + 1;
}

/** Converts a UCI score to the engine's internal scale. */
function toEngineValue(score: CandidateScore): number {
  if (score.type === 'mate') {
    const plies = Math.max(1, Math.abs(score.value) * 2 - 1);
    return score.value >= 0 ? ENGINE_VALUE_MATE - plies : -ENGINE_VALUE_MATE + plies;
  }
  return Math.round((score.value * ENGINE_PAWN_VALUE_EG) / 100);
}

/**
 * Chooses the move the opponent plays at a given level.
 *
 * @remarks
 * Each candidate receives a bonus made of two terms, both larger at weaker
 * levels: one proportional to how far the candidate is behind the best move, one
 * random. The candidate with the highest total is played. The bonus never makes
 * up the whole gap, so the further a move is behind the best one, the less often
 * it is chosen, and beyond a certain gap it never is: about 1.4 pawns at level
 * 15, 2.1 at level 10, 4.9 at level 3 and 9 at level 0. A forced mate is
 * therefore never passed over for an ordinary move.
 *
 * @param candidates Lines reported by the engine for the position. Their order
 * does not matter.
 * @param level Playing level, 0 to 20. At {@link FULL_STRENGTH_LEVEL} the best
 * candidate is returned.
 * @param random Source of random numbers in `[0, 1)`; `Math.random` by default.
 * @returns The chosen move in UCI notation, or `null` when there is no candidate.
 *
 * @example
 * ```ts
 * pickMoveForLevel(
 *   [
 *     { uci: 'h3e3', score: { type: 'cp', value: 30 } },
 *     { uci: 'b1c3', score: { type: 'cp', value: 10 } },
 *   ],
 *   20
 * ); // 'h3e3'
 * ```
 */
export function pickMoveForLevel(
  candidates: readonly CandidateMove[],
  level: number,
  random: () => number = Math.random
): string | null {
  const ranked = candidates
    .map((candidate) => ({ uci: candidate.uci, value: toEngineValue(candidate.score) }))
    .sort((a, b) => b.value - a.value);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  if (!best || !worst) return null;

  const clamped = clampLevel(level);
  if (clamped >= FULL_STRENGTH_LEVEL || ranked.length === 1) return best.uci;

  const spread = Math.min(best.value - worst.value, ENGINE_PAWN_VALUE_MG);
  const weakness = 120 - 2 * clamped;
  let chosen = best.uci;
  let highest = -Infinity;

  for (const candidate of ranked) {
    const draw = Math.min(weakness - 1, Math.floor(random() * weakness));
    const push = Math.trunc(
      (weakness * (best.value - candidate.value) + spread * draw) / PUSH_DIVISOR
    );
    // `>=`, as in the engine: on equal totals the later, weaker candidate wins.
    if (candidate.value + push >= highest) {
      highest = candidate.value + push;
      chosen = candidate.uci;
    }
  }

  return chosen;
}
