/**
 * Tests curated-game lookup, filtering, search, and sample-game integration.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { LanguageProvider } from '../modules/i18n';
import { gameDatabase, SAMPLE_GAMES, DAN_TI_PAO_GAME } from '../modules/game-database';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { PgnImportModal } from '../modules/app-shell/PgnImportModal';

/** Renders under the interface-language provider: these assertions read the French UI. */
const renderWithLanguage = (element: React.ReactElement): string =>
  renderToString(React.createElement(LanguageProvider, null, element));

describe('Xiangqi Forge Game Database & 10 Memorable Games', () => {
  it('should contain all 10 memorable games plus reference samples', () => {
    const all = gameDatabase.getAll();
    expect(all.length).toBeGreaterThanOrEqual(13);

    const memorable = gameDatabase.getMemorableGames();
    expect(memorable).toHaveLength(10);
  });

  it('should verify all 10 memorable games have complete required metadata and long descriptions', () => {
    const memorable = gameDatabase.getMemorableGames();

    for (const game of memorable) {
      expect(game.id).toBeTruthy();
      expect(game.title).toBeTruthy();
      expect(game.year).toBeDefined();
      expect(game.context).toBeTruthy();
      expect(game.historicalSignificance).toBeTruthy();
      expect(game.longDescription).toBeTruthy();
      expect(game.longDescription.length).toBeGreaterThan(100);
      expect(game.pgn).toBeTruthy();
      expect(game.tags.length).toBeGreaterThan(0);
      expect(game.isMemorable).toBe(true);

      // Verify each game has a valid PGN that parses cleanly with strict legality
      const parsed = parsePgn(game.pgn, { strictLegality: true });
      expect(
        parsed.errors,
        `Errors in game ${game.title}: ${parsed.errors.join(', ')}`,
      ).toHaveLength(0);
      expect(parsed.mainLine.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('should verify specific memorable games match requested descriptions', () => {
    // 1. Qi Xing Ju Hui
    const g1 = gameDatabase.getById('qi-xing-ju-hui-1808');
    expect(g1).toBeDefined();
    expect(g1!.title).toContain('七星聚会');
    expect(g1!.title).toContain('Le Rassemblement des sept étoiles');
    expect(g1!.year).toBe(1808);
    expect(g1!.context).toContain('Baihuan Qipu');
    expect(g1!.configuration).toContain('7 pièces actives');
    expect(g1!.historicalSignificance).toContain('énigme suprême');

    // 2. Ye Ma Cao Tian
    const g2 = gameDatabase.getById('ye-ma-cao-tian-1570');
    expect(g2).toBeDefined();
    expect(g2!.title).toContain('野马操田');
    expect(g2!.title).toContain('Chevaux sauvages');
    expect(g2!.context).toContain('Shi Shen Mi Ji');
    expect(g2!.historicalSignificance).toContain('quatre grandes finales');

    // 3. Peng Shusheng vs Zhou Dexi
    const g3 = gameDatabase.getById('peng-vs-zhou-1931');
    expect(g3).toBeDefined();
    expect(g3!.title).toContain('Peng Shusheng');
    expect(g3!.title).toContain('Zhou Dexi');
    expect(g3!.year).toBe(1931);
    expect(g3!.historicalSignificance).toContain('Canon de coin');

    // 4. Yang Guanlin vs Hu Ronghua
    const g4 = gameDatabase.getById('yang-vs-hu-1960');
    expect(g4).toBeDefined();
    expect(g4!.redPlayer).toBe('Yang Guanlin');
    expect(g4!.blackPlayer).toBe('Hu Ronghua');
    expect(g4!.result).toBe('0-1');
    expect(g4!.historicalSignificance).toContain('La partie la plus célèbre du XXᵉ siècle');

    // 5. Hu Ronghua vs Wang Jialiang
    const g5 = gameDatabase.getById('hu-vs-wang-1962');
    expect(g5).toBeDefined();
    expect(g5!.historicalSignificance).toContain('combat du Dragon et du Tigre');

    // 6. Hu Ronghua vs Liu Dahua
    const g6 = gameDatabase.getById('hu-vs-liu-1980');
    expect(g6).toBeDefined();
    expect(g6!.historicalSignificance).toContain("fin d'une dynastie");

    // 7. Li Laiqun vs Hu Ronghua
    const g7 = gameDatabase.getById('li-vs-hu-1982');
    expect(g7).toBeDefined();
    expect(g7!.event).toContain('Coupe Wuyang');
    expect(g7!.historicalSignificance).toContain('blocus');

    // 8. Lu Qin vs Xu Yinchuan
    const g8 = gameDatabase.getById('lu-vs-xu-1993');
    expect(g8).toBeDefined();
    expect(g8!.historicalSignificance).toContain('opposition de style par excellence');

    // 9. Xu Yinchuan vs Wang Tianyi
    const g9 = gameDatabase.getById('xu-vs-wang-2012');
    expect(g9).toBeDefined();
    expect(g9!.historicalSignificance).toContain('passage de témoin contemporain');

    // 10. Xu Tianhong vs Tao Hanming
    const g10 = gameDatabase.getById('xu-vs-tao-1994');
    expect(g10).toBeDefined();
    expect(g10!.historicalSignificance).toContain('sacrifie un chariot');
  });

  it('should search games by title, players, year or tags', () => {
    const searchByHu = gameDatabase.search('Hu Ronghua');
    expect(searchByHu.length).toBeGreaterThanOrEqual(4);

    const searchByYear = gameDatabase.search('1960');
    expect(searchByYear.some((g) => g.id === 'yang-vs-hu-1960')).toBe(true);

    const searchByTag = gameDatabase.search('Dragon');
    expect(searchByTag.some((g) => g.id === 'hu-vs-wang-1962')).toBe(true);
  });

  it('should filter games by category', () => {
    const ancient = gameDatabase.getByCategory('ancient-study');
    expect(ancient.length).toBeGreaterThanOrEqual(2);
    expect(ancient.every((g) => g.category === 'ancient-study')).toBe(true);

    const championships = gameDatabase.getByCategory('national-championship');
    expect(championships.length).toBeGreaterThanOrEqual(5);
  });

  it('should preserve SAMPLE_GAMES backward compatibility', () => {
    expect(SAMPLE_GAMES.length).toBeGreaterThanOrEqual(13);
    // [0] must be Dan Ti Pao
    expect(SAMPLE_GAMES[0]!.title).toBe('Dan Ti Pao contre Zhong Pao');
    expect(SAMPLE_GAMES[0]!.pgn).toContain('Zhong Pao');
    // The session's default game is this very record, imported without the catalog.
    expect(DAN_TI_PAO_GAME.id).toBe(SAMPLE_GAMES[0]!.id);
    expect(DAN_TI_PAO_GAME.pgn).toBe(SAMPLE_GAMES[0]!.pgn);
    // [2] must be Tsume puzzle
    expect(SAMPLE_GAMES[2]!.title).toBe('Mat canonique (Tsume)');
    expect(SAMPLE_GAMES[2]!.pgn).toContain('C5+7#');
  });

  describe('PgnImportModal (Library & Import Popin)', () => {
    it('should render dialog backdrop with role, aria-modal and outside-click container when open', () => {
      const html = renderWithLanguage(
        React.createElement(PgnImportModal, {
          isOpen: true,
          onClose: vi.fn(),
          onLoadPgn: vi.fn(() => ({ success: true, errors: [] })),
          initialTab: 'database',
        }),
      );

      expect(html).toContain('role="dialog"');
      expect(html).toContain('aria-modal="true"');
      expect(html).toContain('fixed inset-0');
      expect(html).toContain('Bibliothèque');
    });

    it('should return null when isOpen is false', () => {
      const html = renderWithLanguage(
        React.createElement(PgnImportModal, {
          isOpen: false,
          onClose: vi.fn(),
          onLoadPgn: vi.fn(() => ({ success: true, errors: [] })),
          initialTab: 'database',
        }),
      );

      expect(html).toBe('');
    });
  });
});
