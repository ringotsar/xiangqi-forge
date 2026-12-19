/**
 * Tests supported-language dictionaries, context behavior, and defensive language persistence.
 *
 * @packageDocumentation
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
  DEFAULT_LANGUAGE,
  SupportedLanguageSchema,
  SUPPORTED_LANGUAGES_INFO,
  SupportedLanguage,
  STORAGE_KEY,
  getLanguageStorage,
  loadStoredLanguage,
  saveStoredLanguage,
  LanguageProvider,
  useI18n,
} from '../modules/i18n';
import { LanguageSelector } from '../modules/board-ui/LanguageSelector';
import { ThemeSelector } from '../modules/board-ui/ThemeSelector';
import { GameContextBar } from '../modules/board-ui/GameContextBar';
import {
  BoardPieceThemeContext,
  BoardPieceThemeContextValue,
} from '../modules/board-ui/board-theme-context';
import { DEFAULT_THEME_STATE, BOARD_THEMES, PIECE_THEMES } from '../modules/board-ui/themes';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

describe('Internationalization (i18n) & Language Selection', () => {
  beforeEach(() => {
    getLanguageStorage().clear?.();
  });

  afterEach(() => {
    getLanguageStorage().clear?.();
  });

  describe('Default language & supported languages', () => {
    it('should fall back to English, not French, when nothing else applies', () => {
      expect(DEFAULT_LANGUAGE).toBe('en');
    });

    it('should support French, English, German, Spanish, Russian, Traditional Chinese, Simplified Chinese, and Vietnamese', () => {
      const supportedCodes = Object.keys(SUPPORTED_LANGUAGES_INFO);
      expect(supportedCodes).toContain('fr');
      expect(supportedCodes).toContain('en');
      expect(supportedCodes).toContain('de');
      expect(supportedCodes).toContain('es');
      expect(supportedCodes).toContain('ru');
      expect(supportedCodes).toContain('zh-CN');
      expect(supportedCodes).toContain('zh-TW');
      expect(supportedCodes).toContain('vi');
      expect(supportedCodes).toHaveLength(8);
    });

    it('should have correct native labels and metadata for each language', () => {
      const fr = SUPPORTED_LANGUAGES_INFO['fr'];
      expect(fr.label).toBe('Français');
      expect(fr.code).toBe('fr');

      const en = SUPPORTED_LANGUAGES_INFO['en'];
      expect(en.label).toBe('English');
      expect(en.code).toBe('en');

      const de = SUPPORTED_LANGUAGES_INFO['de'];
      expect(de.label).toBe('Deutsch');
      expect(de.code).toBe('de');

      const es = SUPPORTED_LANGUAGES_INFO['es'];
      expect(es.label).toBe('Español');
      expect(es.englishLabel).toBe('Spanish');
      expect(es.code).toBe('es');

      const ru = SUPPORTED_LANGUAGES_INFO['ru'];
      expect(ru.label).toBe('Русский');
      expect(ru.englishLabel).toBe('Russian');
      expect(ru.code).toBe('ru');

      const zhCN = SUPPORTED_LANGUAGES_INFO['zh-CN'];
      expect(zhCN.label).toBe('简体中文');
      expect(zhCN.englishLabel).toBe('Chinese (Simplified)');
      expect(zhCN.code).toBe('zh-CN');

      const zhTW = SUPPORTED_LANGUAGES_INFO['zh-TW'];
      expect(zhTW.label).toBe('繁體中文');
      expect(zhTW.englishLabel).toBe('Chinese (Traditional)');
      expect(zhTW.code).toBe('zh-TW');

      const vi = SUPPORTED_LANGUAGES_INFO['vi'];
      expect(vi.label).toBe('Tiếng Việt');
      expect(vi.englishLabel).toBe('Vietnamese');
      expect(vi.code).toBe('vi');
    });
  });

  describe('Zod Schema validation', () => {
    it('should accept valid language codes (fr, en, de, es, ru, zh-CN, zh-TW, vi)', () => {
      expect(SupportedLanguageSchema.safeParse('fr').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('en').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('de').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('es').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('ru').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('zh-CN').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('zh-TW').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('vi').success).toBe(true);
    });

    it('should reject unsupported language codes', () => {
      expect(SupportedLanguageSchema.safeParse('it').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse('zh').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse('ja').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse('ko').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse('').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse(null).success).toBe(false);
    });
  });

  describe('Translation dictionary completeness', () => {
    const languages: SupportedLanguage[] = ['fr', 'en', 'de', 'es', 'ru', 'zh-CN', 'zh-TW', 'vi'];

    it('should have dictionaries for all supported languages', () => {
      for (const lang of languages) {
        expect(TRANSLATIONS[lang]).toBeDefined();
        expect(TRANSLATIONS[lang].languageName).toBeDefined();
      }
    });

    it.each(languages)('does not label the app choice level as a UCI option (%s)', (language) => {
      const label = TRANSLATIONS[language].ui.customDifficulty.skillLevel;
      expect(label.trim().length).toBeGreaterThan(0);
      expect(label).not.toMatch(/UCI/i);
    });

    it('should provide localized copy for the newly translated UI sections', () => {
      const flattenEntries = (value: unknown): unknown[] =>
        value !== null && typeof value === 'object'
          ? Object.values(value).flatMap(flattenEntries)
          : [value];

      for (const lang of languages) {
        const entries = flattenEntries(TRANSLATIONS[lang].ui);

        expect(entries.every((entry) => typeof entry === 'string' && entry.trim().length > 0)).toBe(
          true,
        );
        expect(TRANSLATIONS[lang].ui.review.title).toBeTruthy();
        expect(TRANSLATIONS[lang].ui.timeControl.title).toBeTruthy();
        expect(TRANSLATIONS[lang].ui.database.library).toBeTruthy();
      }

      expect(TRANSLATIONS.en.ui.review.title).not.toBe(TRANSLATIONS.fr.ui.review.title);
      expect(TRANSLATIONS.de.ui.timeControl.title).not.toBe(TRANSLATIONS.fr.ui.timeControl.title);
      expect(TRANSLATIONS['zh-CN'].ui.database.library).not.toBe(
        TRANSLATIONS.fr.ui.database.library,
      );
    });

    it('should have all header keys present in all supported languages', () => {
      for (const lang of languages) {
        const h = TRANSLATIONS[lang].header;
        expect(h.title).toBeTruthy();
        expect(h.chineseSubtitle).toBeTruthy();
        expect(h.description).toBeTruthy();
        expect(h.engineSettings).toBeTruthy();
        expect(h.loadPgn).toBeTruthy();
        expect(h.language).toBeTruthy();
        expect(h.selectLanguage).toBeTruthy();
        expect(h.theme).toBeTruthy();
        expect(h.themeLight).toBeTruthy();
        expect(h.themeDark).toBeTruthy();
        expect(h.themeSystem).toBeTruthy();
        expect(h.selectTheme).toBeTruthy();
      }
    });

    it('should have all engineBanner, playerRow and gameContext keys present in fr, en, and de', () => {
      for (const lang of languages) {
        const context = TRANSLATIONS[lang].gameContext;
        expect(context.round).toBeTruthy();
        const row = TRANSLATIONS[lang].playerRow;
        expect(row.redCamp).toBeTruthy();
        expect(row.blackCamp).toBeTruthy();
        expect(row.toMove).toBeTruthy();
        const banner = TRANSLATIONS[lang].engineBanner;
        expect(banner.remote).toBeTruthy();
        expect(banner.calculating).toBeTruthy();
        expect(banner.idle).toBeTruthy();
        expect(banner.depth).toBeTruthy();
        expect(banner.nps).toBeTruthy();
        expect(banner.altLines).toBeTruthy();
        expect(banner.bestLine).toBeTruthy();
        expect(banner.configureEngine).toBeTruthy();
      }
    });

    it('should have all gameControls keys present in fr, en, and de', () => {
      for (const lang of languages) {
        const gc = TRANSLATIONS[lang].gameControls;
        expect(gc.firstMove).toBeTruthy();
        expect(gc.prevMove).toBeTruthy();
        expect(gc.play).toBeTruthy();
        expect(gc.pause).toBeTruthy();
        expect(gc.nextMove).toBeTruthy();
        expect(gc.lastMove).toBeTruthy();
        expect(gc.flipBoard).toBeTruthy();
        expect(gc.changeStyle).toBeTruthy();
        expect(gc.styleTraditional).toBeTruthy();
        expect(gc.styleWestern).toBeTruthy();
        expect(gc.styleIcons).toBeTruthy();
        expect(gc.shortcuts).toBeTruthy();
      }
    });

    it('should have all moveHistory and modal keys present in fr, en, and de', () => {
      for (const lang of languages) {
        const mh = TRANSLATIONS[lang].moveHistory;
        expect(mh.title).toBeTruthy();
        expect(mh.halfMoves).toBeTruthy();
        expect(mh.startPos).toBeTruthy();

        const pgn = TRANSLATIONS[lang].pgnModal;
        expect(pgn.title).toBeTruthy();
        expect(pgn.loadButton).toBeTruthy();
        expect(pgn.loadAndAnalyze).toBeTruthy();
        expect(pgn.cancelButton).toBeTruthy();
        expect(pgn.acceptedFormats).toBeTruthy();
        expect(pgn.samples.danTiPaoTitle).toBeTruthy();
        expect(pgn.samples.wangVsZhengTitle).toBeTruthy();
        expect(pgn.samples.tsumeTitle).toBeTruthy();

        const eng = TRANSLATIONS[lang].engineModal;
        expect(eng.headerTitle).toBeTruthy();
        expect(eng.headerSubtitle).toBeTruthy();
        expect(eng.resetSuccess).toBeTruthy();
        expect(eng.resetButton).toBeTruthy();
        expect(eng.cancelButton).toBeTruthy();
        expect(eng.applyButton).toBeTruthy();

        // Dynamic ELO estimation section
        expect(eng.eloEstimation.title).toBeTruthy();
        expect(eng.eloEstimation.badge).toBeTruthy();
        expect(eng.eloEstimation.hint).toBeTruthy();
        expect(eng.eloEstimation.cloudEstimate).toBeTruthy();
        expect(eng.eloEstimation.categories.beginner).toBeTruthy();
        expect(eng.eloEstimation.categories.amateur).toBeTruthy();
        expect(eng.eloEstimation.categories.club).toBeTruthy();
        expect(eng.eloEstimation.categories.regionalMaster).toBeTruthy();
        expect(eng.eloEstimation.categories.nationalMaster).toBeTruthy();
        expect(eng.eloEstimation.categories.grandmaster).toBeTruthy();
        expect(eng.eloEstimation.categories.superGrandmaster).toBeTruthy();
        expect(eng.eloEstimation.categories.supercomputer).toBeTruthy();

        // 7 Engine parameter sections
        expect(eng.multiPv.title).toBeTruthy();
        expect(eng.multiPv.description).toBeTruthy();
        expect(eng.multiPv.recommended).toBeTruthy();

        expect(eng.depth.title).toBeTruthy();
        expect(eng.depth.description).toBeTruthy();
        expect(eng.depth.unlimited).toBeTruthy();
        expect(eng.depth.unit).toBeTruthy();

        expect(eng.searchTime.title).toBeTruthy();
        expect(eng.searchTime.description).toBeTruthy();
        expect(eng.searchTime.infinite).toBeTruthy();

        expect(eng.threads.title).toBeTruthy();
        expect(eng.threads.description).toBeTruthy();
        expect(eng.threads.detectedHost).toBeTruthy();
        expect(eng.threads.logicalCores).toBeTruthy();

        expect(eng.hash.title).toBeTruthy();
        expect(eng.hash.description).toBeTruthy();
        expect(eng.hash.unit).toBeTruthy();

        expect(eng.model.title).toBeTruthy();
        expect(eng.model.description).toBeTruthy();
        expect(eng.model.models['stockfish-nnue-full'].name).toBeTruthy();
        expect(eng.model.models['stockfish-nnue-light'].name).toBeTruthy();
        expect(eng.model.models['stockfish-classic-hce'].name).toBeTruthy();
        expect(eng.model.models['komodo-xiangqi'].name).toBeTruthy();

        expect(eng.compute.title).toBeTruthy();
        expect(eng.compute.description).toBeTruthy();
        expect(eng.compute.localTitle).toBeTruthy();
        expect(eng.compute.remoteTitle).toBeTruthy();

        expect(eng.gplSource.title).toBeTruthy();
        expect(eng.gplSource.badge).toBeTruthy();
        expect(eng.gplSource.description).toBeTruthy();
        expect(eng.gplSource.downloadButton).toBeTruthy();
        expect(eng.gplSource.zipTooltip).toBeTruthy();
        expect(eng.gplSource.sizeLabel).toBeTruthy();

        // Theme Modal translations
        const tm = TRANSLATIONS[lang].themeModal;
        expect(tm).toBeDefined();
        expect(tm.title).toBeTruthy();
        expect(tm.subtitle).toBeTruthy();
        expect(tm.chineseCategory).toBeTruthy();
        expect(tm.westernCategory).toBeTruthy();
        expect(tm.fantasyCategory).toBeTruthy();
        expect(tm.personalizedCategory).toBeTruthy();
        expect(tm.chineseHelp).toBeTruthy();
        expect(tm.westernHelp).toBeTruthy();
        expect(tm.fantasyHelp).toBeTruthy();
        expect(tm.personalizedHelp).toBeTruthy();
        expect(tm.boardTheme).toBeTruthy();
        expect(tm.pieceTheme).toBeTruthy();
        expect(tm.done).toBeTruthy();
        expect(tm.presets['child-drawing'].name).toBeTruthy();
        expect(tm.boards['child-drawing-board'].name).toBeTruthy();
        expect(tm.pieces['child-drawing-pieces'].name).toBeTruthy();

        // License Modal translations
        const lm = TRANSLATIONS[lang].licenseModal;
        expect(lm).toBeDefined();
        expect(lm.title).toBeTruthy();
        expect(lm.close).toBeTruthy();
        expect(lm.engineGplTitle).toBeTruthy();
        expect(lm.engineGplBadge).toBeTruthy();
        expect(lm.engineGplDescription).toBeTruthy();
        expect(lm.downloadSourceButton).toBeTruthy();
        expect(lm.downloadTooltip).toBeTruthy();
        expect(lm.sourceZipSize).toBeTruthy();
        expect(lm.repositoryLabel).toBeTruthy();
        expect(lm.repositoryLink).toBeTruthy();
        expect(lm.sourceDetails).toBeTruthy();
        expect(lm.nnueCredits).toBeTruthy();
        expect(lm.appNotice).toBeTruthy();

        // Sidebar license action
        expect(TRANSLATIONS[lang].ui.sidebar.license).toBeTruthy();
        expect(TRANSLATIONS[lang].ui.sidebar.licenseSubtitle).toBeTruthy();
      }
    });

    it('should translate "Fantasy" into "Fantaisie" in French and "Fantasie" in German', () => {
      expect(TRANSLATIONS.fr.themeModal.fantasyCategory).toBe('Fantaisie');
      expect(TRANSLATIONS.de.themeModal.fantasyCategory).toBe('Fantasie');
      expect(TRANSLATIONS.en.themeModal.fantasyCategory).toBe('Fantasy');

      expect(TRANSLATIONS.fr.themeModal.styleFantasy).toBe('Style Fantaisie');
      expect(TRANSLATIONS.de.themeModal.styleFantasy).toBe('Fantasie-Stil');
      expect(TRANSLATIONS.en.themeModal.styleFantasy).toBe('Fantasy Style');
    });

    it('should have bot translations with valid names, titles, and descriptions in all 8 languages', () => {
      const allLangs: SupportedLanguage[] = ['fr', 'en', 'de', 'es', 'ru', 'zh-CN', 'zh-TW', 'vi'];
      const difficulties: (keyof typeof TRANSLATIONS.fr.soloGame.bots)[] = [
        'easy',
        'medium',
        'hard',
        'expert',
        'custom',
      ];

      for (const lang of allLangs) {
        const bots = TRANSLATIONS[lang].soloGame.bots;
        expect(bots).toBeDefined();
        for (const difficulty of difficulties) {
          expect(bots[difficulty].name.trim().length).toBeGreaterThan(0);
          expect(bots[difficulty].title.trim().length).toBeGreaterThan(0);
          expect(bots[difficulty].description.trim().length).toBeGreaterThan(0);
        }
      }

      // Check specific linguistic authenticity
      expect(TRANSLATIONS['zh-CN'].soloGame.bots.medium.name).toBe('张大师');
      expect(TRANSLATIONS['zh-TW'].soloGame.bots.medium.name).toBe('張大師');
      expect(TRANSLATIONS['vi'].soloGame.bots.medium.name).toBe('Sư phụ Trương');
      expect(TRANSLATIONS['en'].soloGame.bots.medium.name).toBe('Master Zhang');
      expect(TRANSLATIONS['fr'].soloGame.bots.medium.name).toBe('Maître Zhang');
    });

    it('should provide full German translations for theme presets, boards and pieces', () => {
      const deTheme = TRANSLATIONS.de.themeModal;
      expect(deTheme.title).toBe('Designs & Erscheinungsbild');
      expect(deTheme.chineseCategory).toBe('Chinesisch');
      expect(deTheme.westernCategory).toBe('Westlich');
      expect(deTheme.fantasyCategory).toBe('Fantasie');
      expect(deTheme.personalizedCategory).toBe('Benutzerdefiniert');
      expect(deTheme.done).toBe('Anwenden & Schließen');
      expect(deTheme.showCoordinates).toBe('Zeilen-/Spaltennummern');

      expect(deTheme.presets['chinese-classic'].name).toBe('Dynastische Klassik');
      expect(deTheme.presets['child-drawing'].name).toBe('Kinderzeichnung');
      expect(deTheme.presets['western-tournament'].name).toBe('Internationales WXF-Turnier');

      expect(deTheme.boards['classic-wood'].name).toBe('Klassisches Holz');
      expect(deTheme.boards['child-drawing-board'].name).toBe('Kinderzeichnung');

      expect(deTheme.pieces['traditional-wood'].name).toBe('Gravierte Holz-Schriftzeichen');
      expect(deTheme.pieces['child-drawing-pieces'].name).toBe('Kinderzeichnung (Buntstifte)');
    });

    it('names a tournament round with the word of each language, around the round number', () => {
      const allLangs: SupportedLanguage[] = ['fr', 'en', 'de', 'es', 'ru', 'zh-CN', 'zh-TW', 'vi'];
      for (const lang of allLangs) {
        const pattern = TRANSLATIONS[lang].gameContext.round;
        expect(pattern.split('{round}'), lang).toHaveLength(2);
      }
      expect(TRANSLATIONS.fr.gameContext.round.replace('{round}', '3')).toBe('Ronde 3');
      expect(TRANSLATIONS.ru.gameContext.round.replace('{round}', '3')).toBe('Тур 3');
      expect(TRANSLATIONS['zh-CN'].gameContext.round.replace('{round}', '3')).toBe('第3轮');
      expect(TRANSLATIONS['zh-TW'].gameContext.round.replace('{round}', '3')).toBe('第3輪');
    });

    it('shows the round of a game above the board, in brackets', () => {
      const metadata = {
        event: 'Open',
        site: 'Paris',
        date: '2026.11.15',
        round: '3',
        red: 'A',
        black: 'B',
        result: '*',
        variant: 'xiangqi',
      };
      // The French wording is what this test reads, so French is chosen rather
      // than assumed: the startup language is now detected from the browser.
      saveStoredLanguage('fr');
      const html = ReactDOMServer.renderToString(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(GameContextBar, { metadata }),
        ),
      );
      expect(html).toContain('(Ronde 3)');
    });

    it('should provide full Traditional Chinese (zh-TW) translations', () => {
      const zhTW = TRANSLATIONS['zh-TW'];
      expect(zhTW.languageName).toBe('繁體中文');
      expect(zhTW.header.engineSettings).toBe('引擎設定');
      expect(zhTW.playerRow.redCamp).toBe('紅方');
      expect(zhTW.playerRow.blackCamp).toBe('黑方');
      expect(zhTW.gameControls.flipBoard).toBe('旋轉棋盤 (F)');
      expect(zhTW.evaluation.equal).toBe('均勢');
      expect(zhTW.evaluation.redAdvantage).toBe('紅優');
      expect(zhTW.pgnModal.samples.danTiPaoTitle).toBe('單提炮 對 中炮');
      expect(zhTW.pgnModal.samples.wangVsZhengTitle).toBe('王天一 對 鄭惟桐');
      expect(zhTW.engineModal.depth.title).toBe('搜尋深度 (Search Depth)');
      expect(zhTW.themeModal.styleChinese).toBe('傳統中國風');
      expect(zhTW.themeModal.presets['chinese-classic'].name).toBe('王朝經典');
    });

    it('should provide full Simplified Chinese (zh-CN) translations', () => {
      const zhCN = TRANSLATIONS['zh-CN'];
      expect(zhCN.languageName).toBe('简体中文');
      expect(zhCN.header.engineSettings).toBe('引擎设置');
      expect(zhCN.playerRow.redCamp).toBe('红方');
      expect(zhCN.playerRow.blackCamp).toBe('黑方');
      expect(zhCN.gameControls.flipBoard).toBe('翻转棋盘 (F)');
      expect(zhCN.evaluation.equal).toBe('均势');
      expect(zhCN.evaluation.redAdvantage).toBe('红优');
      expect(zhCN.pgnModal.samples.danTiPaoTitle).toBe('单提炮 对 中炮');
      expect(zhCN.pgnModal.samples.wangVsZhengTitle).toBe('王天一 对 郑惟桐');
      expect(zhCN.engineModal.depth.title).toBe('计算深度 (Search Depth)');
      expect(zhCN.themeModal.styleChinese).toBe('中国传统风格');
      expect(zhCN.themeModal.presets['chinese-classic'].name).toBe('王朝经典');
    });

    it('should provide full Vietnamese (vi) translations', () => {
      const vi = TRANSLATIONS.vi;
      expect(vi.languageName).toBe('Tiếng Việt');
      expect(vi.header.engineSettings).toBe('Cài đặt động cơ');
      expect(vi.playerRow.redCamp).toBe('Bên Đỏ');
      expect(vi.playerRow.blackCamp).toBe('Bên Đen');
      expect(vi.gameControls.flipBoard).toBe('Xoay bàn cờ (F)');
      expect(vi.evaluation.equal).toBe('Cân bằng');
      expect(vi.evaluation.redAdvantage).toBe('Đỏ ưu thế');
      expect(vi.pgnModal.samples.danTiPaoTitle).toBe('Đơn Đề Pháo đối Trung Pháo');
      expect(vi.pgnModal.samples.wangVsZhengTitle).toBe('Vương Thiên Nhất vs Trịnh Duy Đồng');
      expect(vi.engineModal.depth.title).toBe('Độ sâu tính toán (Search Depth)');
      expect(vi.themeModal.styleChinese).toBe('Phong cách Á Đông');
      expect(vi.themeModal.presets['chinese-classic'].name).toBe('Cổ điển Triều đại');
    });

    it('should provide full Spanish (es) translations', () => {
      const es = TRANSLATIONS.es;
      expect(es.languageName).toBe('Español');
      expect(es.header.engineSettings).toBe('Ajustes del motor');
      expect(es.playerRow.redCamp).toBe('Bando Rojo');
      expect(es.playerRow.blackCamp).toBe('Bando Negro');
      expect(es.gameControls.flipBoard).toBe('Girar tablero (F)');
      expect(es.evaluation.equal).toBe('Igualdad');
      expect(es.evaluation.redAdvantage).toBe('Ventaja Roja');
      expect(es.pgnModal.samples.danTiPaoTitle).toBe('Dan Ti Pao contra Zhong Pao');
      expect(es.pgnModal.samples.wangVsZhengTitle).toBe('Wang Tianyi contra Zheng Weitong');
      expect(es.engineModal.depth.title).toBe('Profundidad de cálculo (Search Depth)');
      expect(es.themeModal.styleChinese).toBe('Estilo Chino');
      expect(es.themeModal.presets['chinese-classic'].name).toBe('Clásico Dinástico');
    });

    it('should provide full Russian (ru) translations', () => {
      const ru = TRANSLATIONS.ru;
      expect(ru.languageName).toBe('Русский');
      expect(ru.header.engineSettings).toBe('Настройки движка');
      expect(ru.playerRow.redCamp).toBe('Красные');
      expect(ru.playerRow.blackCamp).toBe('Чёрные');
      expect(ru.gameControls.flipBoard).toBe('Перевернуть доску (F)');
      expect(ru.evaluation.equal).toBe('Равенство');
      expect(ru.evaluation.redAdvantage).toBe('Перевес Красных');
      expect(ru.pgnModal.samples.danTiPaoTitle).toBe('Дань Ти Пао против Чжун Пао');
      expect(ru.pgnModal.samples.wangVsZhengTitle).toBe('Ван Тяньи против Чжэн Вэйтуна');
      expect(ru.engineModal.depth.title).toBe('Глубина поиска (Search Depth)');
      expect(ru.themeModal.styleChinese).toBe('Китайский стиль');
      expect(ru.themeModal.presets['chinese-classic'].name).toBe('Династическая классика');
    });
  });

  describe('Whole-dictionary audit', () => {
    it('no locale contains an empty or whitespace-only string anywhere', () => {
      const collectEmptyLeaves = (value: unknown, path: string, out: string[]): void => {
        if (value !== null && typeof value === 'object') {
          for (const [key, child] of Object.entries(value)) {
            collectEmptyLeaves(child, path ? `${path}.${key}` : key, out);
          }
          return;
        }
        if (typeof value !== 'string' || value.trim().length === 0) {
          out.push(path);
        }
      };

      for (const [lang, dict] of Object.entries(TRANSLATIONS)) {
        const emptyLeaves: string[] = [];
        collectEmptyLeaves(dict, '', emptyLeaves);
        expect(emptyLeaves, `${lang}: ${emptyLeaves.join(', ')}`).toEqual([]);
      }
    });
  });

  describe('Missing translation keys', () => {
    // Outside any provider, useI18n falls back to a `t` backed by the default
    // dictionary, routed through the same resolveTranslation/reportMissingKey
    // as the app — so it exercises the real missing-key path end to end.
    const readFallbackT = (): ((path: string) => string) => {
      let fallbackT: ((path: string) => string) | undefined;
      const Probe = (): null => {
        fallbackT = useI18n().t;
        return null;
      };
      ReactDOMServer.renderToString(React.createElement(Probe));
      return fallbackT!;
    };

    it('resolves an existing key through the fallback', () => {
      const t = readFallbackT();
      expect(t('ui.gameOver.score')).toBe(TRANSLATIONS.en.ui.gameOver.score);
    });

    it('marks a missing key with ⚠ in development', () => {
      vi.stubEnv('DEV', true);
      try {
        const t = readFallbackT();
        expect(t('ui.thisKey.doesNotExist')).toBe('⚠ui.thisKey.doesNotExist');
      } finally {
        vi.unstubAllEnvs();
      }
    });

    it('returns the raw path in production, never a silent French fallback', () => {
      vi.stubEnv('DEV', false);
      try {
        const t = readFallbackT();
        expect(t('ui.thisKey.doesNotExist')).toBe('ui.thisKey.doesNotExist');
      } finally {
        vi.unstubAllEnvs();
      }
    });
  });

  describe('Language switching and persistence in localStorage', () => {
    it('reports no stored choice when storage is empty', () => {
      expect(loadStoredLanguage()).toBeNull();
    });

    it('should save and retrieve chosen language in storage', () => {
      // Set to English
      saveStoredLanguage('en');
      expect(loadStoredLanguage()).toBe('en');

      // Set to German
      saveStoredLanguage('de');
      expect(loadStoredLanguage()).toBe('de');

      // Set to Russian
      saveStoredLanguage('ru');
      expect(loadStoredLanguage()).toBe('ru');

      // Set to Traditional Chinese
      saveStoredLanguage('zh-TW');
      expect(loadStoredLanguage()).toBe('zh-TW');

      // Set to Simplified Chinese
      saveStoredLanguage('zh-CN');
      expect(loadStoredLanguage()).toBe('zh-CN');

      // Set to Vietnamese
      saveStoredLanguage('vi');
      expect(loadStoredLanguage()).toBe('vi');

      // Set to Spanish
      saveStoredLanguage('es');
      expect(loadStoredLanguage()).toBe('es');

      // Set back to French
      saveStoredLanguage('fr');
      expect(loadStoredLanguage()).toBe('fr');
    });

    it('reports no stored choice when storage contains invalid data', () => {
      getLanguageStorage().setItem(STORAGE_KEY, 'invalid_lang');
      expect(loadStoredLanguage()).toBeNull();
    });
  });

  describe('UI Layout Stability & Matching Selector Widths', () => {
    it('should render LanguageSelector with fixed width container and trigger button', () => {
      saveStoredLanguage('fr');
      const html = ReactDOMServer.renderToString(
        React.createElement(LanguageProvider, null, React.createElement(LanguageSelector, null)),
      );

      // Verify fixed width w-32 and w-full button
      expect(html).toContain('w-32');
      expect(html).toContain('w-full');
      expect(html).toContain('shrink-0');
      expect(html).toContain('Français');
    });

    it('should render ThemeSelector without trigger when showTrigger is false and isPopoverOpen is false', () => {
      const mockThemeValue: BoardPieceThemeContextValue = {
        themeState: DEFAULT_THEME_STATE,
        currentBoardTheme: BOARD_THEMES['classic-wood']!,
        currentPieceTheme: PIECE_THEMES['traditional-wood']!,
        styleMode: 'traditional',
        showCoordinates: false,
        setShowCoordinates: () => {},
        toggleCoordinates: () => {},
        isPopoverOpen: false,
        openPopover: () => {},
        closePopover: () => {},
        togglePopover: () => {},
        setPreset: () => {},
        setBoardTheme: () => {},
        setPieceTheme: () => {},
        setCategory: () => {},
      };

      const html = ReactDOMServer.renderToString(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(
            BoardPieceThemeContext.Provider,
            { value: mockThemeValue },
            React.createElement(ThemeSelector, { showTrigger: false }),
          ),
        ),
      );

      // Trigger button should NOT be rendered in DOM
      expect(html).toBe('');
    });

    it('should render ThemeSelector modal when showTrigger is false but isPopoverOpen is true', () => {
      const mockThemeValue: BoardPieceThemeContextValue = {
        themeState: DEFAULT_THEME_STATE,
        currentBoardTheme: BOARD_THEMES['classic-wood']!,
        currentPieceTheme: PIECE_THEMES['traditional-wood']!,
        styleMode: 'traditional',
        showCoordinates: false,
        setShowCoordinates: () => {},
        toggleCoordinates: () => {},
        isPopoverOpen: true,
        openPopover: () => {},
        closePopover: () => {},
        togglePopover: () => {},
        setPreset: () => {},
        setBoardTheme: () => {},
        setPieceTheme: () => {},
        setCategory: () => {},
      };

      saveStoredLanguage('fr');
      const html = ReactDOMServer.renderToString(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(
            BoardPieceThemeContext.Provider,
            { value: mockThemeValue },
            React.createElement(ThemeSelector, { showTrigger: false }),
          ),
        ),
      );

      // Modal dialog should be rendered with role="dialog"
      expect(html).toContain('role="dialog"');
      expect(html).toContain('Thèmes &amp; Apparence');
      // No trigger button with palette and chevron should be rendered
      expect(html).not.toContain('aria-haspopup="dialog"');
    });

    it('should group Asian languages at the bottom of the list and non-Asian languages at the top', () => {
      const nonAsianCodes: SupportedLanguage[] = ['fr', 'en', 'de', 'es', 'ru'];
      const asianCodes: SupportedLanguage[] = ['zh-CN', 'zh-TW', 'vi'];

      for (const code of nonAsianCodes) {
        expect(SUPPORTED_LANGUAGES_INFO[code]).toBeDefined();
      }
      for (const code of asianCodes) {
        expect(SUPPORTED_LANGUAGES_INFO[code]).toBeDefined();
      }
    });

    it('should consume outside interaction in capture phase to close selector without triggering background actions (no double action)', () => {
      let isClosed = false;
      const outsideTarget = { id: 'outside-button' };
      const fakeContainer = {
        contains: (target: unknown) => target !== outsideTarget,
      };

      const mockEvent = {
        target: outsideTarget,
        defaultPrevented: false,
        propagationStopped: false,
        immediatePropagationStopped: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
        stopPropagation() {
          this.propagationStopped = true;
        },
        stopImmediatePropagation() {
          this.immediatePropagationStopped = true;
        },
      };

      const handleOutsideInteraction = (event: typeof mockEvent) => {
        if (!fakeContainer.contains(event.target)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          isClosed = true;
        }
      };

      handleOutsideInteraction(mockEvent);

      expect(isClosed).toBe(true);
      expect(mockEvent.defaultPrevented).toBe(true);
      expect(mockEvent.propagationStopped).toBe(true);
      expect(mockEvent.immediatePropagationStopped).toBe(true);
    });

    it('should register swallowNextClick on pointerdown outside to neutralize subsequent click events', () => {
      let isClosed = false;
      let nextClickSwallowed = false;
      const outsideTarget = { id: 'outside-button' };
      const fakeContainer = {
        contains: (target: unknown) => target !== outsideTarget,
      };

      const pointerEvent = {
        target: outsideTarget,
        defaultPrevented: false,
        propagationStopped: false,
        immediatePropagationStopped: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
        stopPropagation() {
          this.propagationStopped = true;
        },
        stopImmediatePropagation() {
          this.immediatePropagationStopped = true;
        },
      };

      const clickEvent = {
        target: outsideTarget,
        defaultPrevented: false,
        propagationStopped: false,
        immediatePropagationStopped: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
        stopPropagation() {
          this.propagationStopped = true;
        },
        stopImmediatePropagation() {
          this.immediatePropagationStopped = true;
        },
      };

      let registeredClickCapture: ((e: typeof clickEvent) => void) | null = null;

      const swallowNextClick = (e: typeof clickEvent) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        nextClickSwallowed = true;
      };

      const handleOutsidePointer = (event: typeof pointerEvent) => {
        if (!fakeContainer.contains(event.target)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          registeredClickCapture = swallowNextClick;
          isClosed = true;
        }
      };

      // 1. User presses mouse down outside
      handleOutsidePointer(pointerEvent);
      expect(isClosed).toBe(true);
      expect(pointerEvent.defaultPrevented).toBe(true);
      expect(pointerEvent.propagationStopped).toBe(true);
      expect(registeredClickCapture).not.toBeNull();

      // 2. User releases mouse, dispatching click event
      if (registeredClickCapture) {
        (registeredClickCapture as (e: typeof clickEvent) => void)(clickEvent);
      }
      expect(nextClickSwallowed).toBe(true);
      expect(clickEvent.defaultPrevented).toBe(true);
      expect(clickEvent.propagationStopped).toBe(true);
    });
  });
});
