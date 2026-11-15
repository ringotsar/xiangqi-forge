/**
 * Tests the playing levels the application computes for the computer opponent.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'vitest';
import {
  FULL_STRENGTH_LEVEL,
  HANDICAP_SEARCH_LINES,
  WEAKEST_LEVEL,
  choiceDepthForLevel,
  clampLevel,
  pickMoveForLevel,
  searchLinesForLevel,
  type CandidateMove,
} from '../modules/engine/opponent-level';

/** Builds candidates named after their score, in centipawns for the side to move. */
function candidatesCp(...scores: number[]): CandidateMove[] {
  return scores.map((value) => ({ uci: `cp${value}`, score: { type: 'cp', value } }));
}

/** Deterministic random source cycling through the given values. */
function sequence(...values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length] ?? 0;
    index += 1;
    return value;
  };
}

/** Small reproducible generator (mulberry32), so that statistics do not flake. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How often each move is chosen over `rounds` independent choices. */
function frequencies(
  candidates: CandidateMove[],
  level: number,
  rounds: number
): Map<string, number> {
  const random = seeded(20261112 + level);
  const counts = new Map<string, number>();
  for (let round = 0; round < rounds; round += 1) {
    const move = pickMoveForLevel(candidates, level, random) ?? 'none';
    counts.set(move, (counts.get(move) ?? 0) + 1);
  }
  return counts;
}

describe('levels of the computer opponent', () => {
  describe('what the engine is asked for', () => {
    it('asks for a single line at full strength and four below it', () => {
      expect(searchLinesForLevel(FULL_STRENGTH_LEVEL)).toBe(1);
      for (let level = WEAKEST_LEVEL; level < FULL_STRENGTH_LEVEL; level += 1) {
        expect(searchLinesForLevel(level)).toBe(HANDICAP_SEARCH_LINES);
      }
      expect(HANDICAP_SEARCH_LINES).toBe(4);
    });

    it('chooses among the lines of a depth one above the level', () => {
      expect(choiceDepthForLevel(0)).toBe(1);
      expect(choiceDepthForLevel(3)).toBe(4);
      expect(choiceDepthForLevel(15)).toBe(16);
    });

    it('brings any level into the 0 to 20 range', () => {
      expect(clampLevel(-5)).toBe(0);
      expect(clampLevel(27)).toBe(20);
      expect(clampLevel(9.6)).toBe(10);
      expect(clampLevel(Number.NaN)).toBe(20);
    });
  });

  describe('choice of the move', () => {
    it('returns no move when the engine reported no line', () => {
      expect(pickMoveForLevel([], 10)).toBeNull();
    });

    it('plays the only line whatever the level', () => {
      for (const level of [0, 3, 10, 20]) {
        expect(pickMoveForLevel(candidatesCp(-250), level, sequence(0.99))).toBe('cp-250');
      }
    });

    it('always plays the best move at full strength, in whatever order the lines come', () => {
      const random = seeded(1);
      for (let round = 0; round < 200; round += 1) {
        expect(pickMoveForLevel(candidatesCp(10, 80, -40, 35), 20, random)).toBe('cp80');
      }
    });

    it('applies the formula of the engine', () => {
      // Level 10: weakness 100. Scores 100, 80, 60, 0 centipawns are 208, 166,
      // 125 and 0 in the engine's scale, so the spread is capped at 126.
      //   draws 0, 99, 0, 0 -> totals 208, 166 + 130, 125 + 64, 0 + 162
      expect(pickMoveForLevel(candidatesCp(100, 80, 60, 0), 10, sequence(0, 0.999, 0, 0))).toBe('cp80');
      //   draws 99, 0, 0, 0 -> totals 208 + 97, 166 + 32, 125 + 64, 0 + 162
      expect(pickMoveForLevel(candidatesCp(100, 80, 60, 0), 10, sequence(0.999, 0, 0, 0))).toBe('cp100');
      //   draws 0, 0, 99, 0 -> totals 208, 198, 125 + 64 + 97, 162
      expect(pickMoveForLevel(candidatesCp(100, 80, 60, 0), 10, sequence(0, 0, 0.999, 0))).toBe('cp60');
    });

    it('prefers the later line when two totals are equal, as the engine does', () => {
      // Identical scores: the spread is 0, so every total equals the score.
      expect(pickMoveForLevel(
        [
          { uci: 'first', score: { type: 'cp', value: 25 } },
          { uci: 'second', score: { type: 'cp', value: 25 } },
        ],
        5,
        sequence(0.5)
      )).toBe('second');
    });

    it('never passes over a forced mate for an ordinary move', () => {
      const candidates: CandidateMove[] = [
        { uci: 'mate', score: { type: 'mate', value: 3 } },
        ...candidatesCp(900, 850, 400),
      ];
      for (const level of [0, 3, 10, 15, 19]) {
        // The draws most favourable to the ordinary moves.
        expect(pickMoveForLevel(candidates, level, sequence(0, 0.999, 0.999, 0.999))).toBe('mate');
        expect(frequencies(candidates, level, 500).get('mate')).toBe(500);
      }
    });

    it('prefers the slowest way of being mated', () => {
      const candidates: CandidateMove[] = [
        { uci: 'mated-in-1', score: { type: 'mate', value: -1 } },
        { uci: 'mated-in-4', score: { type: 'mate', value: -4 } },
      ];
      expect(pickMoveForLevel(candidates, 20)).toBe('mated-in-4');
    });

    it.each([
      // level, gap in centipawns still reachable, gap out of reach
      [15, 140, 145],
      [10, 212, 217],
      [3, 487, 492],
      [0, 899, 904],
    ])('at level %i can lose up to %i centipawns on a move, never %i', (level, reachable, unreachable) => {
      // The most favourable draws for the weaker move: none for the best, all for it.
      const luckiest = sequence(0, 0.999);
      expect(pickMoveForLevel(candidatesCp(0, -reachable), level, luckiest)).toBe(`cp${-reachable}`);
      const luckiestAgain = sequence(0, 0.999);
      expect(pickMoveForLevel(candidatesCp(0, -unreachable), level, luckiestAgain)).toBe('cp0');
    });

    it('plays the best move less often as the level goes down', () => {
      const candidates = candidatesCp(60, 40, 10, -30);
      const best = (level: number): number => frequencies(candidates, level, 4000).get('cp60') ?? 0;

      const atLevel = [19, 15, 10, 3, 0].map(best);
      for (let index = 1; index < atLevel.length; index += 1) {
        expect(atLevel[index]).toBeLessThan(atLevel[index - 1] ?? 0);
      }
      // Even the weakest level finds the best move now and then.
      expect(atLevel.at(-1)).toBeGreaterThan(0);
    });

    it('chooses a move less often the further it is behind the best one', () => {
      const counts = frequencies(candidatesCp(60, 40, 10, -30), 3, 8000);
      const of = (uci: string): number => counts.get(uci) ?? 0;
      expect(of('cp40')).toBeGreaterThan(of('cp10'));
      expect(of('cp10')).toBeGreaterThan(of('cp-30'));
    });

    it('draws on Math.random when no random source is given', () => {
      const candidates = candidatesCp(60, 40, 10, -30);
      const moves = new Set<string | null>();
      for (let round = 0; round < 300; round += 1) {
        moves.add(pickMoveForLevel(candidates, 0));
      }
      expect(moves.size).toBeGreaterThan(1);
      for (const move of moves) {
        expect(candidates.map((candidate) => candidate.uci)).toContain(move);
      }
    });
  });
});
