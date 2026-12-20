/**
 * Tests move-quality classification, accuracy calculation, and annotated review summaries.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import {
  classifyMove,
  calculateMoveAccuracy,
  generateGameReview,
  ANNOTATION_GLYPHS,
  CLASSIFICATION_TO_GLYPH,
} from '../modules/game-review';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { SAMPLE_GAMES } from '../modules/game-database';
import { EngineEvaluation } from '@xiangqi-forge/core/engine';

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

  describe('classifyMove with specific Annotation Glyphs', () => {
    it('! (Meilleur coup / coup précis) : conservation quasi parfaite avec écart significatif sur le 2e coup', () => {
      // Quasi-perfect preservation with significant gap to second best move (>= 50 cp)
      expect(classifyMove(0, 50, 50, true, 80)).toBe('best');
      expect(classifyMove(5, 50, 45, true, 60)).toBe('best');

      // When gap information is unmeasured, loss <= 10 cp defaults to best move
      expect(classifyMove(0, 50, 50, true)).toBe('best');
      expect(classifyMove(4, 50, 46, true)).toBe('best');

      // If loss is minimal but the 2nd best move is almost identical (gap < 50), it is classified as excellent
      expect(classifyMove(5, 50, 45, true, 5)).toBe('excellent');
    });

    it('should classify small loss (< 30 cp) as excellent', () => {
      expect(classifyMove(20, 50, 30, true)).toBe('excellent');
    });

    it("?! (Imprécision / douteux) : perte d'environ 30 à 90 centipions", () => {
      expect(classifyMove(30, 50, 20, true)).toBe('inaccuracy');
      expect(classifyMove(50, 50, 0, true)).toBe('inaccuracy');
      expect(classifyMove(75, 50, -25, true)).toBe('inaccuracy');
      expect(classifyMove(90, 50, -40, true)).toBe('inaccuracy');
    });

    it("? (Erreur) : perte typique d'environ 90 à 200 centipions", () => {
      expect(classifyMove(91, 50, -41, true)).toBe('mistake');
      expect(classifyMove(120, 50, -70, true)).toBe('mistake');
      expect(classifyMove(150, 50, -100, true)).toBe('mistake');
      expect(classifyMove(200, 100, -100, true)).toBe('mistake');
    });

    it('?? (Gaffe) : perte supérieure à environ 200 à 300 centipions (chute de 2 à 3 pions)', () => {
      expect(classifyMove(201, 100, -101, true)).toBe('blunder');
      expect(classifyMove(250, 100, -150, true)).toBe('blunder');
      expect(classifyMove(350, 100, -250, true)).toBe('blunder');
    });

    it('!! (Brillant) : doit répondre aux 4 conditions strictes (optimalité, sacrifice réel, maintien/sauvetage, non-trivialité)', () => {
      // 1. Coup optimal + sacrifice matériel réel + maintien de l'avantage gagnant (scoreAfter >= 150)
      expect(classifyMove(0, 100, 250, true, 40, true)).toBe('brilliant');
      expect(classifyMove(5, 50, 180, true, undefined, true)).toBe('brilliant');

      // Pour les Noirs : scoreAfterCp <= -150
      expect(classifyMove(0, -50, -200, false, 30, true)).toBe('brilliant');

      // 2. Coup optimal + sacrifice matériel réel + sauvetage d'une partie compromise vers la nulle (scoreBefore <= -150, scoreAfter >= -50)
      expect(classifyMove(0, -250, 0, true, undefined, true)).toBe('brilliant');
      expect(classifyMove(8, 200, -20, false, undefined, true)).toBe('brilliant');

      // 3. Échec si ce n'est PAS un sacrifice matériel réel (isSacrifice = false)
      // Même si l'évaluation bondit ou reste gagnante, un coup sans sacrifice est classé 'best' (!) et non 'brilliant' (!!)
      expect(classifyMove(0, -200, 250, true, undefined, false)).toBe('best');
      expect(classifyMove(0, 50, 250, true, 80, false)).toBe('best');

      // 4. Échec si le coup n'est pas optimal (perte > 10 centipions, ex: perte de 25 cp)
      expect(classifyMove(25, 100, 250, true, undefined, true)).toBe('excellent');

      // 5. Échec si la position reste perdante malgré le sacrifice (ne sauve pas la partie)
      expect(classifyMove(0, -500, -300, true, undefined, true)).toBe('best');
    });

    it('should verify isRealPieceSacrifice detects genuine piece sacrifices and rejects trivial trades', async () => {
      const { XiangqiGame } = await import('@xiangqi-forge/core/xiangqi-core');
      const { isRealPieceSacrifice } = await import('../modules/game-review');

      // Position standard initiale
      const game = new XiangqiGame();

      // Un coup de développement standard (H2+3) n'est PAS un sacrifice
      expect(isRealPieceSacrifice(game, { col: 1, row: 0 }, { col: 2, row: 2 })).toBe(false);

      // Position où Rouge donne volontairement son Canon (valeur 450) en prise directe au Chariot noir
      // Rangée 9 (Noirs) : Chariot noir en col 0 row 9 ('r8')
      // Rangée 4 (Rouges) : Canon rouge en col 1 row 4 ('1C7')
      // Rouge joue son Canon en col 0 row 4 (sur la colonne ouverte du Chariot noir, sans protection)
      const fen = 'r8/9/9/9/9/1C7/9/9/9/4K3k w - - 0 1';
      const sacGame = new XiangqiGame(fen);
      expect(isRealPieceSacrifice(sacGame, { col: 1, row: 4 }, { col: 0, row: 4 })).toBe(true);
    });

    it('should verify annotation glyphs definitions and mappings', () => {
      expect(ANNOTATION_GLYPHS['??'].glyph).toBe('??');
      expect(ANNOTATION_GLYPHS['??'].name).toBe('Gaffe');
      expect(ANNOTATION_GLYPHS['??'].description).toContain('200 à 300 centipions');

      expect(ANNOTATION_GLYPHS['?'].glyph).toBe('?');
      expect(ANNOTATION_GLYPHS['?'].name).toBe('Erreur');
      expect(ANNOTATION_GLYPHS['?'].description).toContain('90 à 200 centipions');

      expect(ANNOTATION_GLYPHS['?!'].glyph).toBe('?!');
      expect(ANNOTATION_GLYPHS['?!'].name).toBe('Imprécision / douteux');
      expect(ANNOTATION_GLYPHS['?!'].description).toContain('30 à 90 centipions');

      expect(ANNOTATION_GLYPHS['!'].glyph).toBe('!');
      expect(ANNOTATION_GLYPHS['!'].name).toBe('Meilleur coup / coup précis');
      expect(ANNOTATION_GLYPHS['!'].description).toContain('deuxième meilleur coup');

      expect(CLASSIFICATION_TO_GLYPH['blunder']).toBe('??');
      expect(CLASSIFICATION_TO_GLYPH['mistake']).toBe('?');
      expect(CLASSIFICATION_TO_GLYPH['inaccuracy']).toBe('?!');
      expect(CLASSIFICATION_TO_GLYPH['best']).toBe('!');
      expect(CLASSIFICATION_TO_GLYPH['brilliant']).toBe('!!');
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
