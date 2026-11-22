/**
 * Chooses the bot opponent's move without depending on any engine's handicap rule.
 *
 * @remarks
 * This first-party design implements the C-00 specification with a truncated
 * Boltzmann distribution over UCI MultiPV scores. Gumbel-max samples it using one
 * uniform draw per reported line. No engine-internal score scale, constants or
 * handicap option is used; the same rule works with every MultiPV UCI engine.
 *
 * Level 20 and single-line searches use the best move. At lower levels, the
 * admissible loss is `45 * (20 - level)` centipawns and temperature is one third
 * of that loss. At the cutoff, a line has exp(-3) times the best line's weight.
 * These are application tuning parameters, not an Elo calibration. Winning
 * mates, ordinary scores and losing mates occupy separate priority classes;
 * randomness can never trade a known win for an ordinary move or an ordinary
 * move for a known loss. Within a mate class, each extra move of distance counts
 * as one comparison unit, favouring faster wins and slower losses.
 *
 * The module has no platform imports, mutable state or clock access. Its only
 * effect is reading the injected random source (Math.random by default).
 * Design and provenance: docs/architecture/provenance.md, C-00, 2026-11-18.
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
 * Extra lines consume the search budget, so the limit is a performance choice
 * for this application, not a constraint imposed by an engine.
 */
export const MAX_CANDIDATE_LINES = 8;

/** Maximum admissible loss per point below full strength, in centipawns. */
export const MAX_GAP_CP_PER_LEVEL = 45;

/** Sets the cutoff line's relative Boltzmann weight to exp(-3). */
const TEMPERATURE_DIVISOR = 3;

/** Keeps endpoint draws away from the infinities of the Gumbel quantile. */
const MIN_UNIFORM_DRAW = 1e-9;

/** Score of a candidate move as UCI reports it, relative to the side to move. */
export interface CandidateScore {
  /** `cp` for centipawns, `mate` for a forced mate. */
  readonly type: 'cp' | 'mate';
  /** Centipawns, or moves to mate (negative for a loss; zero means already mated). */
  readonly value: number;
}

/** First move of one line reported by the engine, with the score of that line. */
export interface CandidateMove {
  /** Move in UCI notation, for example `h3e3`. */
  readonly uci: string;
  /** Score of the line that starts with this move. */
  readonly score: CandidateScore;
}

/** Separates mate outcomes from centipawns without an engine-specific numeric scale. */
interface RankedCandidate {
  readonly uci: string;
  /** Winning mate > ordinary score > losing mate. */
  readonly priority: -1 | 0 | 1;
  /** Centipawns, or negated mate distance; higher is always better. */
  readonly value: number;
  readonly index: number;
}

/**
 * Brings a level into the supported range.
 *
 * @param level Requested choice level; fractions are rounded, infinities clamped.
 * @returns An integer between {@link WEAKEST_LEVEL} and {@link FULL_STRENGTH_LEVEL}.
 * NaN counts as full strength.
 */
export function clampLevel(level: number): number {
  if (Number.isNaN(level)) return FULL_STRENGTH_LEVEL;
  return Math.max(WEAKEST_LEVEL, Math.min(FULL_STRENGTH_LEVEL, Math.round(level)));
}

/**
 * Brings a number of lines into the supported range.
 *
 * @param lines Requested number of lines; fractions are rounded, infinities clamped.
 * @returns An integer between 1 and {@link MAX_CANDIDATE_LINES}. NaN counts as 1.
 */
export function clampCandidateLines(lines: number): number {
  if (Number.isNaN(lines)) return 1;
  return Math.max(1, Math.min(MAX_CANDIDATE_LINES, Math.round(lines)));
}

/**
 * Tells whether the application chooses among lines instead of playing `bestmove`.
 *
 * @param level Choice level, clamped to 0 through 20.
 * @param lines Number of reported lines, clamped to 1 through 8.
 * @returns `true` only below full strength and with more than one reported line.
 */
export function choosesAmongLines(level: number, lines: number): boolean {
  return clampCandidateLines(lines) > 1 && clampLevel(level) < FULL_STRENGTH_LEVEL;
}

/**
 * Largest centipawn gap a bot at this level may concede to the best line.
 *
 * @remarks
 * The gap grows linearly from 0 at full strength to 900 at the weakest level.
 * It also sets the distribution's temperature: a weaker bot reaches further
 * and spreads its choices more evenly. Mate classes use the same numerical
 * cutoff on distance, with one comparison unit per move, but never mix with cp.
 *
 * @param level Choice level, clamped like {@link clampLevel}.
 * @returns A non-negative centipawn gap.
 *
 * @example
 * ```ts
 * maxReachableGapCp(20); // 0
 * maxReachableGapCp(10); // 450
 * maxReachableGapCp(0); // 900
 * ```
 */
export function maxReachableGapCp(level: number): number {
  return (FULL_STRENGTH_LEVEL - clampLevel(level)) * MAX_GAP_CP_PER_LEVEL;
}

/** Treats malformed scores as 0 cp; zero mate is a loss, as in the UCI parser. */
function rankCandidate(candidate: CandidateMove, index: number): RankedCandidate {
  const { type, value } = candidate.score;
  if (!Number.isFinite(value)) {
    return { uci: candidate.uci, priority: 0, value: 0, index };
  }
  if (type === 'mate') {
    return { uci: candidate.uci, priority: value > 0 ? 1 : -1, value: -value, index };
  }
  return { uci: candidate.uci, priority: 0, value, index };
}

/** Finite Gumbel quantile; invalid draws use the median rather than propagating NaN. */
function gumbel(draw: number): number {
  const finite = Number.isFinite(draw) ? draw : 0.5;
  const u = Math.max(MIN_UNIFORM_DRAW, Math.min(1 - MIN_UNIFORM_DRAW, finite));
  return -Math.log(-Math.log(u));
}

/**
 * Chooses the opponent's move with a level-controlled Boltzmann distribution.
 *
 * @remarks
 * Only the best outcome class (winning mate, cp, losing mate) is eligible.
 * Within that class, lines no further behind than {@link maxReachableGapCp}
 * receive weights proportional to exp(-gap / temperature). Gumbel-max samples
 * those weights without exponentiating scores. Subtracting the best score
 * keeps the computation stable and invariant under a common centipawn offset.
 *
 * Empty input, a single reported line and full strength read no random numbers.
 * Otherwise every reported line consumes one draw in ranked order, including
 * excluded lines, so a fixed sequence reproduces the choice. Equal raw scores
 * have equal probabilities; equal perturbed totals favour the first reported
 * line. Non-finite scores count as 0 cp. The input is never mutated; sorting
 * takes O(n log n) time and O(n) additional space.
 *
 * @param candidates UCI lines for the side to move. Order only breaks ties.
 * @param level Choice level, clamped to 0 through 20.
 * @param random Uniform draws in [0, 1), independent across lines; Math.random
 * by default. Endpoints are clamped to finite quantiles, non-finite draws to 0.5.
 * @returns The selected UCI move, or `null` if there are no candidates.
 *
 * @example
 * ```ts
 * pickMoveForLevel(
 *   [
 *     { uci: 'h3e3', score: { type: 'cp', value: 30 } },
 *     { uci: 'b1c3', score: { type: 'cp', value: 10 } },
 *   ],
 *   20,
 * ); // 'h3e3'
 * ```
 */
export function pickMoveForLevel(
  candidates: readonly CandidateMove[],
  level: number,
  random: () => number = Math.random,
): string | null {
  // Explicit call: `map` passes the array index as second argument, which worked
  // but read as an accident to every reviewer (and to static analysis).
  const ranked = candidates
    .map((candidate, index) => rankCandidate(candidate, index))
    .sort((a, b) => b.priority - a.priority || b.value - a.value || a.index - b.index);
  const best = ranked[0];
  if (!best) return null;

  const clamped = clampLevel(level);
  if (clamped === FULL_STRENGTH_LEVEL || ranked.length === 1) return best.uci;

  const maxGap = maxReachableGapCp(clamped);
  const temperature = maxGap / TEMPERATURE_DIVISOR;
  let chosen = best.uci;
  let highest = -Infinity;

  for (const candidate of ranked) {
    const draw = random();
    const gap = best.value - candidate.value;
    if (candidate.priority !== best.priority || gap > maxGap) continue;
    const total = -gap + temperature * gumbel(draw);
    if (total > highest) {
      highest = total;
      chosen = candidate.uci;
    }
  }

  return chosen;
}
