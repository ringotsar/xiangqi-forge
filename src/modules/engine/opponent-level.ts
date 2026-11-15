/**
 * Chooses the move the computer opponent plays among the lines its engine
 * reports.
 *
 * @remarks
 * A bot's strength comes from four engine settings, set per bot in
 * `play-vs-ai/constants.ts`: the number of nodes the engine may search, its
 * maximum depth, its maximum thinking time, and the number of lines it reports
 * (`MultiPV`). The first three decide how far the engine sees. The fourth only
 * matters together with this module: an engine that reports several lines still
 * names the first one as its move, so when a bot asks for more than one line the
 * application chooses among them here, and the bot's choice level says how often
 * and how far it departs from the best one.
 *
 * The choice reproduces the rule Fairy-Stockfish applies for its own
 * `Skill Level` option (`Skill::pick_best` in its `search.cpp`). That option is
 * never sent to the engine, so the rule works with any UCI engine that supports
 * `MultiPV`. This module is pure: it holds no state and reads no clock, and the
 * random source is a parameter.
 *
 * @packageDocumentation
 */

/** Choice level at which the opponent plays the engine's best move. */
export const FULL_STRENGTH_LEVEL = 20;

/** Lowest choice level: the widest and most frequent departures from the best move. */
export const WEAKEST_LEVEL = 0;

/**
 * Largest number of lines (`MultiPV`) a bot may ask its engine for.
 *
 * @remarks
 * Every extra line is searched in full, so the same number of nodes reaches a
 * smaller depth, and a low choice level can reach worse moves. Eight is a
 * ceiling chosen for this application, not an engine limit; Fairy-Stockfish
 * itself uses four lines when its `Skill Level` is lowered.
 */
export const MAX_CANDIDATE_LINES = 8;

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
 * @param level Requested choice level; fractions are rounded.
 * @returns An integer between {@link WEAKEST_LEVEL} and {@link FULL_STRENGTH_LEVEL}.
 * A value that is not a number counts as full strength.
 */
export function clampLevel(level: number): number {
  if (Number.isNaN(level)) return FULL_STRENGTH_LEVEL;
  return Math.max(WEAKEST_LEVEL, Math.min(FULL_STRENGTH_LEVEL, Math.round(level)));
}

/**
 * Brings a number of lines into the supported range.
 *
 * @param lines Requested number of lines; fractions are rounded.
 * @returns An integer between 1 and {@link MAX_CANDIDATE_LINES}. A value that is
 * not a number counts as 1.
 */
export function clampCandidateLines(lines: number): number {
  if (Number.isNaN(lines)) return 1;
  return Math.max(1, Math.min(MAX_CANDIDATE_LINES, Math.round(lines)));
}

/**
 * Tells whether the application chooses the move, or the engine's own best move
 * is played.
 *
 * @param level Choice level, 0 to 20.
 * @param lines Number of lines the engine reports.
 * @returns `true` when there is more than one line to choose from and the level
 * is below {@link FULL_STRENGTH_LEVEL}.
 */
export function choosesAmongLines(level: number, lines: number): boolean {
  return clampCandidateLines(lines) > 1 && clampLevel(level) < FULL_STRENGTH_LEVEL;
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
 * Chooses the move the opponent plays at a given choice level.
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
 * @param level Choice level, 0 to 20. At {@link FULL_STRENGTH_LEVEL} the best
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
