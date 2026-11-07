import { describe, it, expect } from 'vitest';
import {
  classifyMove,
  calculateMoveAccuracy,
  generateGameReview,
} from '../modules/game-review';
import { parsePgn } from '../modules/pgn-parser/parser';
import { SAMPLE_GAMES } from '../modules/board-ui/sample-games';
import { EngineEvaluation } from '../modules/engine/types';

describe('Game Review & Analysis System', () => {
  describe('calculateMoveAccuracy', () => {
    it('should return 100% for 0 centipawn loss', () => {
      expect(calculateMoveAccuracy(0)).toBe(100);
    });

    it('should return high accuracy (> 95%) for minimal loss (< 20 cp)', () => {
      const acc = calculateMoveAccuracy(15);
      expect(acc).toBeGreaterThan(95);
      expect(acc).toBeLessThanOrEqual(100);
    });

    it('should scale downward smoothly for moderate centipawn losses', () => {
      const acc50 = calculateMoveAccuracy(50);
      const acc150 = calculateMoveAccuracy(150);
      const acc300 = calculateMoveAccuracy(300);

      expect(acc50).toBeGreaterThan(acc150);
      expect(acc150).toBeGreaterThan(acc300);
      expect(acc300).toBeGreaterThan(0);
    });

    it('should remain bounded between 0 and 100 for extreme blunders', () => {
      const accBigLoss = calculateMoveAccuracy(1500);
      expect(accBigLoss).toBeGreaterThanOrEqual(0);
      expect(accBigLoss).toBeLessThan(20);
    });
  });

  describe('classifyMove', () => {
    it('should classify minimal loss (<= 5 cp) as best', () => {
      expect(classifyMove(0, 50, 50, true)).toBe('best');
      expect(classifyMove(4, 50, 46, true)).toBe('best');
    });

    it('should classify small loss (< 30 cp) as excellent', () => {
      expect(classifyMove(20, 50, 30, true)).toBe('excellent');
    });

    it('should classify moderate loss (< 75 cp) as good', () => {
      expect(classifyMove(50, 50, 0, true)).toBe('good');
    });

    it('should classify inaccuracy between 75 and 150 cp loss', () => {
      expect(classifyMove(100, 50, -50, true)).toBe('inaccuracy');
    });

    it('should classify mistake between 150 and 300 cp loss', () => {
      expect(classifyMove(200, 100, -100, true)).toBe('mistake');
    });

    it('should classify blunder for loss > 300 cp', () => {
      expect(classifyMove(350, 100, -250, true)).toBe('blunder');
    });

    it('should detect brilliant move when turning a lost position into winning/advantageous', () => {
      // Red was losing (-200 cp) and swings to strongly winning (+250 cp)
      expect(classifyMove(0, -200, 250, true)).toBe('brilliant');
      // Black perspective: Red score was +250 (Black was -250) and swings to -150 (Black is +150)
      expect(classifyMove(0, 250, -150, false)).toBe('brilliant');
    });
  });

  describe('generateGameReview', () => {
    it('should generate comprehensive review from sample game mainline', () => {
      const parsed = parsePgn(SAMPLE_GAMES[0]!.pgn);
      expect(parsed.mainLine.length).toBeGreaterThan(0);

      // Mock partial engine eval cache
      const mockEvalCache: Record<number, EngineEvaluation> = {
        0: {
          fen: parsed.initialFen,
          depth: 15,
          seldepth: 18,
          score: { type: 'cp', value: 20, scoreRed: 0.2, formatted: '+0.20' },
          nps: 300000,
          nodes: 10000,
          timeMs: 200,
          pvUci: ['b0c2'],
          isSearching: false,
          pvMoves: [
            {
              uci: 'b0c2',
              from: { col: 1, row: 0 },
              to: { col: 2, row: 2 },
              wxf: 'H2+3',
              chinese: '馬二進三',
            },
          ],
        },
        1: {
          fen: parsed.initialFen,
          depth: 15,
          seldepth: 18,
          score: { type: 'cp', value: 25, scoreRed: 0.25, formatted: '+0.25' },
          nps: 300000,
          nodes: 10000,
          timeMs: 200,
          pvUci: ['b9c7'],
          isSearching: false,
          pvMoves: [
            {
              uci: 'b9c7',
              from: { col: 1, row: 9 },
              to: { col: 2, row: 7 },
              wxf: 'H8+7',
              chinese: '馬８進７',
            },
          ],
        },
      };

      const review = generateGameReview(parsed.mainLine, mockEvalCache, parsed.initialFen);

      expect(review).toBeDefined();
      expect(review.totalPlies).toBe(parsed.mainLine.length);
      expect(review.reviewedMoves.length).toBe(parsed.mainLine.length);

      // Accuracy scores should be between 0 and 100
      expect(review.accuracyRed).toBeGreaterThanOrEqual(0);
      expect(review.accuracyRed).toBeLessThanOrEqual(100);
      expect(review.accuracyBlack).toBeGreaterThanOrEqual(0);
      expect(review.accuracyBlack).toBeLessThanOrEqual(100);

      // Quality counters should match total plies
      const totalRedMoves = Object.values(review.countsRed).reduce((a, b) => a + b, 0);
      const totalBlackMoves = Object.values(review.countsBlack).reduce((a, b) => a + b, 0);
      expect(totalRedMoves + totalBlackMoves).toBe(parsed.mainLine.length);

      // Critical moments array should be properly tracked
      expect(Array.isArray(review.criticalMoments)).toBe(true);
      for (const cm of review.criticalMoments) {
        expect(['inaccuracy', 'mistake', 'blunder']).toContain(cm.classification);
      }
    });

    it('should handle an empty mainline gracefully', () => {
      const review = generateGameReview([], {});
      expect(review.totalPlies).toBe(0);
      expect(review.accuracyRed).toBe(100);
      expect(review.accuracyBlack).toBe(100);
      expect(review.reviewedMoves).toEqual([]);
      expect(review.criticalMoments).toEqual([]);
    });
  });
});
