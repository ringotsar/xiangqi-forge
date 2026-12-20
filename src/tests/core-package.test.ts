/**
 * Verifies the `@xiangqi-forge/core` workspace contracts introduced in Phase 1 (C-01, C-02):
 * unified material scale, declarative analysis aids, structured review explanations,
 * Vite/Metro-portable lazy i18n sub-catalogs, pure game catalogue, and host resource limits.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  CAPTURABLE_PIECE_TYPES,
  INITIAL_XIANGQI_FEN,
  PIECE_CENTIPAWN_VALUES,
  PIECE_DISPLAY_ORDER,
  PIECE_MATERIAL_VALUES,
  STARTING_PIECE_COUNTS,
  computeMaterialAnalysis,
  parseFen,
} from '@xiangqi-forge/core/xiangqi-core';
import {
  PIECE_VALUES,
  detectEngineResourceLimits,
  resolveEffectiveEngineResources,
} from '@xiangqi-forge/core/engine';
import {
  ANALYSIS_AIDS,
  ANALYSIS_AID_DEFINITIONS,
  GAME_MODES,
  LAB_AIDS_AT_START,
  aidsShownInMode,
  withAidSwitched,
  type GameMode,
} from '@xiangqi-forge/core/game-mode';
import {
  ReviewExplanationCode,
  formatReviewExplanation,
  generateGameReview,
  resolveReviewExplanation,
} from '@xiangqi-forge/core/game-review';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { exportXiangqiPgn } from '@xiangqi-forge/core/pgn-export';
import {
  DEFAULT_LANGUAGE,
  createLazySubcatalog,
  lookupTranslation,
  type SupportedLanguage,
} from '@xiangqi-forge/core/i18n';
import { GameCatalog, toSampleGames, type GameEntry } from '@xiangqi-forge/core/game-database';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

describe('@xiangqi-forge/core workspace & package contracts (C-01, C-02)', () => {
  it('round-trips escaped PGN tag values and keeps comments on one line', () => {
    const exported = exportXiangqiPgn({
      redPlayer: 'Red ] "\\ player\r\n[Event "injected"]',
      blackPlayer: 'Black',
      result: '*',
      moves: parsePgn('1. C2=5 H8+7 *').mainLine.map((node) => node.move),
      annotatedNodes: [{ comment: 'close }\r\n[Event "injected"] {open' }],
    });
    const parsed = parsePgn(exported);
    expect(parsed.errors).toEqual([]);
    expect(parsed.headers.Red).toBe('Red ] "\\ player [Event "injected"]');
    expect(parsed.mainLine[0]?.comment).toBe('close  [Event "injected"] open');
    expect(exported.split('\n').filter((line) => line.startsWith('[Event '))).toHaveLength(1);
    expect(exported).toContain('{close  [Event "injected"] open}');
    expect(exported).not.toMatch(/\n\[Event "injected"\]/);
  });

  it('declares Bun workspaces and exposes TypeScript source subpaths with no intermediate build', () => {
    const rootPkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8'),
    ) as { workspaces?: string[]; license?: string; dependencies?: Record<string, string> };
    const corePkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'packages/core/package.json'), 'utf-8'),
    ) as {
      name: string;
      private: boolean;
      license: string;
      exports: Record<string, string>;
      dependencies?: Record<string, string>;
    };

    expect(rootPkg.workspaces).toEqual(['packages/*', 'apps/*']);
    expect(rootPkg.dependencies?.['@xiangqi-forge/core']).toBe('workspace:*');
    expect(corePkg.name).toBe('@xiangqi-forge/core');
    expect(corePkg.private).toBe(true);
    expect(corePkg.license).toBe('UNLICENSED');
    expect(Object.keys(corePkg.dependencies ?? {})).toEqual(['zod']);

    for (const target of Object.values(corePkg.exports)) {
      expect(target.endsWith('.ts')).toBe(true);
      expect(fs.existsSync(path.resolve(process.cwd(), 'packages/core', target))).toBe(true);
    }
  });

  describe('canonical material unification', () => {
    it('shares one centipawn table with fallback-evaluator and derives exact pawn units', () => {
      expect(PIECE_VALUES).toBe(PIECE_CENTIPAWN_VALUES);
      expect(PIECE_MATERIAL_VALUES.k).toBe(0);
      for (const type of CAPTURABLE_PIECE_TYPES) {
        expect(PIECE_MATERIAL_VALUES[type]).toBe(PIECE_CENTIPAWN_VALUES[type] / 100);
      }
      expect(PIECE_DISPLAY_ORDER).toEqual([...CAPTURABLE_PIECE_TYPES, 'k']);

      const startingPiecesPerSide = Object.values(STARTING_PIECE_COUNTS).reduce((a, b) => a + b, 0);
      expect(startingPiecesPerSide).toBe(16);

      const initial = computeMaterialAnalysis(parseFen(INITIAL_XIANGQI_FEN).board);
      expect(initial.advantageCamp).toBe('equal');
      expect(initial.netDiff).toBe(0);
      expect(initial.redCaptured).toEqual([]);
      expect(initial.blackCaptured).toEqual([]);
    });
  });

  describe('declarative analysis-aid registry', () => {
    it('derives aid list, initial lab state, and per-mode visibility from ANALYSIS_AID_DEFINITIONS', () => {
      expect(ANALYSIS_AIDS).toEqual(ANALYSIS_AID_DEFINITIONS.map((def) => def.id));
      expect(Object.isFrozen(LAB_AIDS_AT_START)).toBe(true);

      for (const def of ANALYSIS_AID_DEFINITIONS) {
        expect(LAB_AIDS_AT_START[def.id]).toBe(def.defaultLabEnabled);
        expect(aidsShownInMode('analysis', LAB_AIDS_AT_START)[def.id]).toBe(true);
        expect(aidsShownInMode('botVsBot', LAB_AIDS_AT_START)[def.id]).toBe(
          def.shownInSpectatorMode,
        );
        expect(aidsShownInMode('humanVsBot', LAB_AIDS_AT_START)[def.id]).toBe(false);
        expect(aidsShownInMode('humanVsHumanLocal', LAB_AIDS_AT_START)[def.id]).toBe(false);
      }

      const toggled = withAidSwitched(LAB_AIDS_AT_START, 'evaluationBar', true);
      for (const mode of Object.keys(GAME_MODES) as GameMode[]) {
        const shown = aidsShownInMode(mode, toggled);
        expect(Object.keys(shown)).toEqual([...ANALYSIS_AIDS]);
      }
      expect(aidsShownInMode('lab', toggled).evaluationBar).toBe(true);
      expect(aidsShownInMode('lab', toggled).engineBanner).toBe(false);
    });
  });

  describe('structured game-review explanation codes', () => {
    it('maps every classification variant to a machine code and formats it in all 8 languages', () => {
      expect(resolveReviewExplanation('blunder', 260, 0, -260, true)).toEqual({
        code: ReviewExplanationCode.BLUNDER,
        params: { lossCp: 260 },
      });
      expect(resolveReviewExplanation('mistake', 140, 0, -140, true)).toEqual({
        code: ReviewExplanationCode.MISTAKE,
        params: { lossCp: 140 },
      });
      expect(resolveReviewExplanation('inaccuracy', 55, 0, -55, true)).toEqual({
        code: ReviewExplanationCode.INACCURACY,
        params: { lossCp: 55 },
      });
      expect(resolveReviewExplanation('brilliant', 0, -220, 0, true)).toEqual({
        code: ReviewExplanationCode.BRILLIANT_SAVING,
      });
      expect(resolveReviewExplanation('brilliant', 0, 220, 0, false)).toEqual({
        code: ReviewExplanationCode.BRILLIANT_SAVING,
      });
      expect(resolveReviewExplanation('brilliant', 0, 120, 260, true)).toEqual({
        code: ReviewExplanationCode.BRILLIANT_WINNING,
      });
      expect(resolveReviewExplanation('best', 5, 40, 35, true, 120)).toEqual({
        code: ReviewExplanationCode.BEST_WITH_GAP,
        params: { gapCp: 120 },
      });
      expect(resolveReviewExplanation('best', 5, 40, 35, true)).toEqual({
        code: ReviewExplanationCode.BEST_NO_GAP,
      });
      expect(resolveReviewExplanation('excellent', 12, 30, 18, true)).toEqual({
        code: ReviewExplanationCode.EXCELLENT,
        params: { lossCp: 12 },
      });
      expect(resolveReviewExplanation('good', 22, 30, 8, true)).toEqual({
        code: ReviewExplanationCode.GOOD,
      });

      const allCodes = Object.values(ReviewExplanationCode);
      const languages = Object.keys(TRANSLATIONS) as SupportedLanguage[];
      expect(languages).toHaveLength(8);
      for (const language of languages) {
        for (const code of allCodes) {
          const text = formatReviewExplanation(
            code,
            { lossCp: 150, gapCp: 95 },
            language,
            TRANSLATIONS[language],
          );
          expect(text.length).toBeGreaterThan(0);
          expect(text).not.toContain('{pawns}');
          expect(text).not.toContain('{cp}');
          expect(text).not.toContain('{gap}');
        }
      }
    });

    it('attaches explanationCode and re-localizable parameters to reviewed moves', () => {
      const parsed = parsePgn('1. C2=5 H8+7 *');
      const review = generateGameReview(
        parsed.mainLine,
        {},
        INITIAL_XIANGQI_FEN,
        'fr',
        TRANSLATIONS.fr,
      );
      expect(review.reviewedMoves).toHaveLength(2);
      for (const move of review.reviewedMoves) {
        expect(Object.values(ReviewExplanationCode)).toContain(move.explanationCode);
        expect(move.explanation).toBe(
          formatReviewExplanation(
            move.explanationCode,
            move.explanationParams,
            'fr',
            TRANSLATIONS.fr,
          ),
        );
        const english = formatReviewExplanation(
          move.explanationCode,
          move.explanationParams,
          'en',
          TRANSLATIONS.en,
        );
        expect(english.length).toBeGreaterThan(0);
      }

      const serialized = exportXiangqiPgn({
        redPlayer: 'Red',
        blackPlayer: 'Black',
        result: '*',
        moves: parsed.mainLine.map((node) => node.move),
      });
      expect(serialized).toContain('1. C2=5 H8+7 *');
    });
  });

  describe('PGN export escaping', () => {
    it('escapes quotes and backslashes in tag values and keeps each tag on one line', () => {
      const serialized = exportXiangqiPgn({
        redPlayer: 'Alice "The Wall"] \\ end',
        blackPlayer: 'Bob\r\n\n[Event "Injected"]',
        result: '*',
        moves: [],
      });
      const lines = serialized.split('\n');
      expect(lines).toContain('[Red "Alice \\"The Wall\\"] \\\\ end"]');
      expect(lines).toContain('[Black "Bob [Event \\"Injected\\"]"]');
      expect(lines.filter((line) => line.startsWith('[Event '))).toEqual([
        '[Event "Xiangqi Game"]',
      ]);
    });

    it('keeps braces out of comments so a comment cannot close early or open a tag', () => {
      const parsed = parsePgn('1. C2=5 H8+7 *');
      const serialized = exportXiangqiPgn({
        redPlayer: 'Red',
        blackPlayer: 'Black',
        result: '*',
        moves: parsed.mainLine.map((node) => node.move),
        annotatedNodes: [{ comment: 'close } then [Event "x"] {open' }],
      });
      expect(serialized).toContain('{close  then [Event "x"] open}');
      expect(serialized.split('\n').filter((line) => line.startsWith('[Event '))).toHaveLength(1);
    });
  });

  describe('pure translation lookup & bundler-portable lazy sub-catalogs', () => {
    it('resolves string leaves only and rejects missing, empty, subtree or prototype paths', () => {
      expect(DEFAULT_LANGUAGE).toBe('en');
      expect(lookupTranslation(TRANSLATIONS.fr, 'moveHistory.red')).toBe(
        TRANSLATIONS.fr.moveHistory.red,
      );
      expect(lookupTranslation(TRANSLATIONS.en, '')).toBeUndefined();
      expect(lookupTranslation(TRANSLATIONS.en, 'moveHistory')).toBeUndefined();
      expect(lookupTranslation(TRANSLATIONS.en, 'moveHistory.missing')).toBeUndefined();
      expect(lookupTranslation(TRANSLATIONS.en, 'constructor')).toBeUndefined();
      expect(lookupTranslation(TRANSLATIONS.en, 'toString')).toBeUndefined();
      expect(lookupTranslation(null, 'moveHistory.red')).toBeUndefined();
    });

    it('deduplicates concurrent loads, caches resolved sub-catalogs, and retries after failures', async () => {
      const calls: Record<SupportedLanguage, number> = {
        fr: 0,
        en: 0,
        de: 0,
        es: 0,
        ru: 0,
        'zh-CN': 0,
        'zh-TW': 0,
        vi: 0,
      };
      let failEnOnce = true;

      const makeLoader = (lang: SupportedLanguage) =>
        vi.fn(async () => {
          calls[lang] += 1;
          if (lang === 'en' && failEnOnce) {
            failEnOnce = false;
            throw new Error('transient network failure');
          }
          if (lang === 'de') {
            return Promise.resolve({ label: `label:${lang}` });
          }
          return { label: `label:${lang}` };
        });

      const subcatalog = createLazySubcatalog<{ readonly label: string }>({
        fr: makeLoader('fr'),
        en: makeLoader('en'),
        de: () => {
          calls.de += 1;
          throw new Error('sync loader error');
        },
        es: makeLoader('es'),
        ru: makeLoader('ru'),
        'zh-CN': makeLoader('zh-CN'),
        'zh-TW': makeLoader('zh-TW'),
        vi: makeLoader('vi'),
      });

      expect(subcatalog.isLoaded('fr')).toBe(false);
      expect(subcatalog.getCached('fr')).toBeUndefined();

      // Concurrent loads share a single underlying promise
      const [first, second] = await Promise.all([subcatalog.load('fr'), subcatalog.load('fr')]);
      expect(first).toEqual({ label: 'label:fr' });
      expect(second).toBe(first);
      expect(calls.fr).toBe(1);
      expect(subcatalog.isLoaded('fr')).toBe(true);
      expect(subcatalog.getCached('fr')).toBe(first);

      // Cached hit does not invoke the loader again
      expect(await subcatalog.load('fr')).toBe(first);
      expect(calls.fr).toBe(1);

      // Rejected async loader clears in-flight entry so retry succeeds
      await expect(subcatalog.load('en')).rejects.toThrow('transient network failure');
      expect(subcatalog.isLoaded('en')).toBe(false);
      expect(await subcatalog.load('en')).toEqual({ label: 'label:en' });
      expect(calls.en).toBe(2);

      // Synchronous throw turns into a clean rejected Promise
      await expect(subcatalog.load('de')).rejects.toThrow('sync loader error');

      // Clearing cache invalidates both resolved and in-flight requests
      const staleInFlight = subcatalog.load('es');
      subcatalog.clearCache();
      expect(await staleInFlight).toEqual({ label: 'label:es' });
      expect(subcatalog.isLoaded('es')).toBe(false);
      expect(subcatalog.isLoaded('fr')).toBe(false);
      expect(subcatalog.getCached('fr')).toBeUndefined();
      await subcatalog.load('fr');
      expect(calls.fr).toBe(2);
    });
  });

  describe('pure GameCatalog isolation & host resource limits', () => {
    it('starts empty by default and indexes, filters, and adapts supplied entries without mutating state', () => {
      const empty = new GameCatalog();
      expect(empty.getAll()).toEqual([]);
      expect(empty.getStats()).toEqual({ total: 0, memorableCount: 0, categoriesCount: 5 });

      const sample: GameEntry = {
        id: 'study-1',
        title: 'Endgame Study',
        shortTitle: 'Study',
        year: 2026,
        category: 'ancient-study',
        categoryLabel: 'Ancient Study',
        redPlayer: 'Red',
        blackPlayer: 'Black',
        result: '1-0',
        resultLabel: 'Red wins',
        shortDescription: 'Concise summary',
        context: 'Classical endgame study',
        historicalSignificance: 'Illustrates chariot coordination',
        longDescription: 'Full description',
        tags: ['Endgame', 'Chariot'],
        pgn: '1. C2=5 *',
        isMemorable: true,
      };

      const catalog = new GameCatalog([sample]);
      catalog.addCustomGame(sample); // duplicate ignored
      expect(catalog.getStats().total).toBe(1);
      expect(catalog.getById('study-1')?.title).toBe('Endgame Study');
      expect(catalog.filter({ tag: 'chariot', isMemorableOnly: true })).toHaveLength(1);
      expect(catalog.getSampleGames(['study-1'])).toHaveLength(1);
      expect(toSampleGames(catalog.getAll())[0]?.description).toBe('Concise summary');
    });

    it('accepts explicit EngineHostInfo descriptors without touching global navigator', () => {
      expect(detectEngineResourceLimits(undefined)).toEqual({ isMobile: false });
      expect(
        detectEngineResourceLimits({
          userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8)',
          hardwareConcurrency: 8,
        }),
      ).toEqual({ isMobile: true, maxThreads: 4, maxHashSizeMb: 256 });
      expect(
        detectEngineResourceLimits({
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
          maxTouchPoints: 5,
          hardwareConcurrency: 4,
        }),
      ).toEqual({ isMobile: true, maxThreads: 3, maxHashSizeMb: 256 });
      expect(
        detectEngineResourceLimits({
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',
          maxTouchPoints: 0,
          hardwareConcurrency: 10,
        }),
      ).toEqual({ isMobile: false });
      expect(
        resolveEffectiveEngineResources(8, 1024, {
          isMobile: true,
          maxThreads: 3,
          maxHashSizeMb: 256,
        }),
      ).toEqual({ threads: 3, hashSizeMb: 256 });
    });
  });
});
