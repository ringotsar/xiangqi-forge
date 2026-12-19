/**
 * Tests how the application chooses the bot opponent's move among the lines
 * its engine reports. The rule is first-party: a Boltzmann distribution over
 * centipawn scores, sampled with one Gumbel draw per line.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import {
  FULL_STRENGTH_LEVEL,
  MAX_CANDIDATE_LINES,
  MAX_GAP_CP_PER_LEVEL,
  WEAKEST_LEVEL,
  choosesAmongLines,
  clampCandidateLines,
  clampLevel,
  maxReachableGapCp,
  pickMoveForLevel,
  type CandidateMove,
} from '@xiangqi-forge/core/engine';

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
  rounds: number,
): Map<string, number> {
  const random = seeded(20261112 + level);
  const counts = new Map<string, number>();
  for (let round = 0; round < rounds; round += 1) {
    const move = pickMoveForLevel(candidates, level, random) ?? 'none';
    counts.set(move, (counts.get(move) ?? 0) + 1);
  }
  return counts;
}

describe("choice of the bot opponent's move", () => {
  describe('what the engine is asked for', () => {
    it('lets the application choose only below level 20 and among several lines', () => {
      expect(choosesAmongLines(WEAKEST_LEVEL, 2)).toBe(true);
      expect(choosesAmongLines(FULL_STRENGTH_LEVEL - 1, MAX_CANDIDATE_LINES)).toBe(true);

      expect(choosesAmongLines(FULL_STRENGTH_LEVEL, 4)).toBe(false);
      expect(choosesAmongLines(WEAKEST_LEVEL, 1)).toBe(false);
      expect(choosesAmongLines(WEAKEST_LEVEL, 0)).toBe(false);
    });

    it('brings any number of lines into the 1 to 8 range', () => {
      expect(MAX_CANDIDATE_LINES).toBe(8);
      expect(clampCandidateLines(-3)).toBe(1);
      expect(clampCandidateLines(0)).toBe(1);
      expect(clampCandidateLines(4)).toBe(4);
      expect(clampCandidateLines(2.6)).toBe(3);
      expect(clampCandidateLines(500)).toBe(8);
      expect(clampCandidateLines(Number.NaN)).toBe(1);
      expect(clampCandidateLines(Infinity)).toBe(8);
      expect(clampCandidateLines(-Infinity)).toBe(1);
    });

    it('brings any level into the 0 to 20 range', () => {
      expect(clampLevel(-5)).toBe(0);
      expect(clampLevel(27)).toBe(20);
      expect(clampLevel(9.6)).toBe(10);
      expect(clampLevel(Number.NaN)).toBe(20);
      expect(clampLevel(Infinity)).toBe(20);
      expect(clampLevel(-Infinity)).toBe(0);
    });
  });

  describe('the reachable gap', () => {
    it('grows by 45 centipawns for every point below full strength', () => {
      expect(MAX_GAP_CP_PER_LEVEL).toBe(45);
      expect(maxReachableGapCp(20)).toBe(0);
      expect(maxReachableGapCp(15)).toBe(225);
      expect(maxReachableGapCp(10)).toBe(450);
      expect(maxReachableGapCp(3)).toBe(765);
      expect(maxReachableGapCp(0)).toBe(900);
      expect(maxReachableGapCp(-5)).toBe(900);
      expect(maxReachableGapCp(Number.NaN)).toBe(0);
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

    it('draws no random number when there is no choice to make', () => {
      let draws = 0;
      const random = (): number => {
        draws += 1;
        return 0.999;
      };
      expect(pickMoveForLevel(candidatesCp(100, 80, 60), 20, random)).toBe('cp100');
      expect(pickMoveForLevel(candidatesCp(100), 0, random)).toBe('cp100');
      expect(pickMoveForLevel([], 0, random)).toBeNull();
      expect(pickMoveForLevel(candidatesCp(100, 80), Number.NaN, random)).toBe('cp100');
      expect(draws).toBe(0);
    });

    it('draws exactly one number per reported line, in ranked order', () => {
      let draws = 0;
      const random = sequence(0, 0.999, 0, 0);
      const counting = (): number => {
        draws += 1;
        return random();
      };
      expect(pickMoveForLevel(candidatesCp(0, 100, 80, 60), 10, counting)).toBe('cp80');
      expect(draws).toBe(4);
      expect(pickMoveForLevel(candidatesCp(100, 80, -1000), 10, counting)).toBe('cp80');
      expect(draws).toBe(7); // The excluded line still consumes its draw.
    });

    it('samples a Boltzmann rule in centipawns, with one decisive draw', () => {
      // Level 10: temperature 150. One very favourable Gumbel draw (0.999) is
      // enough to promote the line that receives it over the others (draw 0).
      expect(pickMoveForLevel(candidatesCp(100, 80, 60, 0), 10, sequence(0, 0.999, 0, 0))).toBe(
        'cp80',
      );
      expect(pickMoveForLevel(candidatesCp(100, 80, 60, 0), 10, sequence(0.999, 0, 0, 0))).toBe(
        'cp100',
      );
      expect(pickMoveForLevel(candidatesCp(100, 80, 60, 0), 10, sequence(0, 0, 0.999, 0))).toBe(
        'cp60',
      );
    });

    it('prefers the first reported line when perturbed totals are equal', () => {
      expect(
        pickMoveForLevel(
          [
            { uci: 'first', score: { type: 'cp', value: 25 } },
            { uci: 'second', score: { type: 'cp', value: 25 } },
          ],
          5,
          sequence(0.5),
        ),
      ).toBe('first');
    });

    it('uses temperature gap/3, not just an arbitrary preference for the best move', () => {
      // At level 10, T=150. These draws give the second line a Gumbel advantage
      // of ln(2), so it wins just below a gap of 150*ln(2), not just above it.
      expect(pickMoveForLevel(candidatesCp(0, -103), 10, sequence(0.25, 0.5))).toBe('cp-103');
      expect(pickMoveForLevel(candidatesCp(0, -105), 10, sequence(0.25, 0.5))).toBe('cp0');
    });

    it.each([0, 3, 10, 15, 19])('matches softmax probabilities at level %i', (level) => {
      const rounds = 12_000;
      const temperature = (45 * (20 - level)) / 3;
      const expected = 1 / (1 + Math.exp(-30 / temperature));
      const observed =
        (frequencies(candidatesCp(100, 70), level, rounds).get('cp100') ?? 0) / rounds;
      expect(Math.abs(observed - expected)).toBeLessThan(0.015);
    });

    it('gives equally scored moves equal chances below full strength', () => {
      const lines: CandidateMove[] = ['first', 'second', 'third'].map((uci) => ({
        uci,
        score: { type: 'cp', value: 40 },
      }));
      const counts = frequencies(lines, 10, 12_000);
      for (const { uci } of lines) {
        expect(Math.abs((counts.get(uci) ?? 0) / 12_000 - 1 / 3)).toBeLessThan(0.015);
      }
      expect(pickMoveForLevel(lines, 20)).toBe('first');
    });

    it('keeps the distribution unchanged by a common centipawn offset', () => {
      const lines = candidatesCp(60, 40, 10, -30);
      for (const offset of [-1_000_000, -500, 500, 1_000_000]) {
        const shifted = lines.map(({ uci, score }): CandidateMove => ({
          uci,
          score: { type: 'cp', value: score.value + offset },
        }));
        for (let seed = 0; seed < 100; seed += 1) {
          expect(pickMoveForLevel(shifted, 3, seeded(seed))).toBe(
            pickMoveForLevel(lines, 3, seeded(seed)),
          );
        }
      }
    });

    it('does not mutate candidates, their order or their scores', () => {
      const lines = Object.freeze(
        candidatesCp(10, 100, -30, 40).map((line) =>
          Object.freeze({ uci: line.uci, score: Object.freeze(line.score) }),
        ),
      );
      const before = JSON.stringify(lines);
      expect(pickMoveForLevel(lines, 10, sequence(0, 0.999, 0, 0))).toBe('cp40');
      expect(JSON.stringify(lines)).toBe(before);
    });

    it('does not depend on the order of lines with distinct scores', () => {
      const lines = candidatesCp(100, 80, 60, 0);
      for (let round = 0; round < 200; round += 1) {
        const random = seeded(round);
        const shuffled = [...lines].reverse();
        expect(pickMoveForLevel(shuffled, 10, random)).toBe(
          pickMoveForLevel(lines, 10, seeded(round)),
        );
      }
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

    it('ranks mates separately even beyond ordinary numeric score ranges', () => {
      for (let level = 0; level <= 20; level += 1) {
        const winning: CandidateMove[] = [
          ...candidatesCp(Number.MAX_VALUE),
          { uci: 'win', score: { type: 'mate', value: 1_000_000 } },
        ];
        expect(pickMoveForLevel(winning, level, sequence(0, 0.999))).toBe('win');

        const avoidingLoss: CandidateMove[] = [
          { uci: 'ordinary', score: { type: 'cp', value: -Number.MAX_VALUE } },
          { uci: 'lose', score: { type: 'mate', value: -1_000_000 } },
        ];
        expect(pickMoveForLevel(avoidingLoss, level, sequence(0, 0.999))).toBe('ordinary');
      }
    });

    it('prefers the fastest mate at full strength and treats mate zero as a loss', () => {
      const mates: CandidateMove[] = [
        { uci: 'slower', score: { type: 'mate', value: 9 } },
        { uci: 'mated', score: { type: 'mate', value: 0 } },
        { uci: 'faster', score: { type: 'mate', value: 2 } },
      ];
      expect(pickMoveForLevel(mates, 20)).toBe('faster');
      expect(
        pickMoveForLevel(
          [{ uci: 'mated', score: { type: 'mate', value: 0 } }, ...candidatesCp(-500)],
          20,
        ),
      ).toBe('cp-500');
    });

    it('can choose a different mate distance without changing the known outcome', () => {
      const mates: CandidateMove[] = [
        { uci: 'fast', score: { type: 'mate', value: 1 } },
        { uci: 'slow', score: { type: 'mate', value: 5 } },
        ...candidatesCp(10_000),
      ];
      expect(pickMoveForLevel(mates, 3, sequence(0, 0.999, 0.999))).toBe('slow');
    });

    it('ignores non-finite scores instead of choosing with NaN', () => {
      const candidates: CandidateMove[] = [
        { uci: 'nan', score: { type: 'cp', value: Number.NaN } },
        { uci: 'infinite', score: { type: 'cp', value: Number.POSITIVE_INFINITY } },
        { uci: 'mate-nan', score: { type: 'mate', value: Number.NaN } },
        { uci: 'mate-infinite', score: { type: 'mate', value: Infinity } },
        { uci: 'sound', score: { type: 'cp', value: 40 } },
      ];
      expect(pickMoveForLevel(candidates, 20)).toBe('sound');
      expect(pickMoveForLevel(candidates, 0, sequence(0.5))).toBe('sound');
    });

    it.each([
      // level, gap in centipawns still reachable, gap out of reach
      [15, 225, 230],
      [10, 450, 455],
      [3, 765, 770],
      [0, 900, 905],
    ])(
      'at level %i can lose up to %i centipawns on a move, never %i',
      (level, reachable, unreachable) => {
        // The draws most favourable to the weaker move: none for the best, all for it.
        expect(pickMoveForLevel(candidatesCp(0, -reachable), level, sequence(0, 0.999))).toBe(
          `cp${-reachable}`,
        );
        expect(pickMoveForLevel(candidatesCp(0, -unreachable), level, sequence(0, 0.999))).toBe(
          'cp0',
        );
      },
    );

    it('never exceeds the loss budget across all levels and many draws', () => {
      const lines = candidatesCp(0, -30, -80, -200, -450, -765, -900, -1200);
      for (let level = 0; level <= 20; level += 1) {
        const random = seeded(123 + level);
        for (let round = 0; round < 300; round += 1) {
          const uci = pickMoveForLevel(lines, level, random);
          const chosen = lines.find((line) => line.uci === uci);
          expect(chosen).toBeDefined();
          expect(-(chosen?.score.value ?? -Infinity)).toBeLessThanOrEqual(45 * (20 - level));
        }
      }
    });

    it.each([0, 1, -1, 2, Number.NaN, Infinity, -Infinity])(
      'handles endpoint and malformed random draws (%s) without NaN totals',
      (draw) => {
        expect(pickMoveForLevel(candidatesCp(80, 100, -1000), 10, sequence(draw))).toBe('cp100');
      },
    );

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
        expect(move).not.toBeNull();
        if (move !== null) {
          expect(candidates.map((candidate) => candidate.uci)).toContain(move);
        }
      }
    });
  });
});
