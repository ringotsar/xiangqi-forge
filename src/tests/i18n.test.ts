import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  SupportedLanguageSchema,
  SUPPORTED_LANGUAGES_INFO,
  TRANSLATIONS,
  SupportedLanguage,
  STORAGE_KEY,
  getLanguageStorage,
  loadStoredLanguage,
  saveStoredLanguage,
} from '../modules/i18n';

describe('Internationalization (i18n) & Language Selection', () => {
  beforeEach(() => {
    getLanguageStorage().clear?.();
  });

  afterEach(() => {
    getLanguageStorage().clear?.();
  });

  describe('Default language & supported languages', () => {
    it('should have French (fr) as the default language', () => {
      expect(DEFAULT_LANGUAGE).toBe('fr');
    });

    it('should support French, English, and German', () => {
      const supportedCodes = Object.keys(SUPPORTED_LANGUAGES_INFO);
      expect(supportedCodes).toContain('fr');
      expect(supportedCodes).toContain('en');
      expect(supportedCodes).toContain('de');
      expect(supportedCodes).toHaveLength(3);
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
    });
  });

  describe('Zod Schema validation', () => {
    it('should accept valid language codes (fr, en, de)', () => {
      expect(SupportedLanguageSchema.safeParse('fr').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('en').success).toBe(true);
      expect(SupportedLanguageSchema.safeParse('de').success).toBe(true);
    });

    it('should reject unsupported language codes', () => {
      expect(SupportedLanguageSchema.safeParse('es').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse('zh').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse('it').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse('').success).toBe(false);
      expect(SupportedLanguageSchema.safeParse(null).success).toBe(false);
    });
  });

  describe('Translation dictionary completeness', () => {
    const languages: SupportedLanguage[] = ['fr', 'en', 'de'];

    it('should have dictionaries for all supported languages', () => {
      for (const lang of languages) {
        expect(TRANSLATIONS[lang]).toBeDefined();
        expect(TRANSLATIONS[lang].languageName).toBeDefined();
      }
    });

    it('should have all header keys present in fr, en, and de', () => {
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

    it('should have all gameHeader keys present in fr, en, and de', () => {
      for (const lang of languages) {
        const gh = TRANSLATIONS[lang].gameHeader;
        expect(gh.round).toBeTruthy();
        expect(gh.redCamp).toBeTruthy();
        expect(gh.blackCamp).toBeTruthy();
        expect(gh.toMove).toBeTruthy();
        expect(gh.local).toBeTruthy();
        expect(gh.remote).toBeTruthy();
        expect(gh.calculating).toBeTruthy();
        expect(gh.idle).toBeTruthy();
        expect(gh.depth).toBeTruthy();
        expect(gh.nps).toBeTruthy();
        expect(gh.altLines).toBeTruthy();
        expect(gh.bestLine).toBeTruthy();
        expect(gh.configureEngine).toBeTruthy();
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
      }
    });
  });

  describe('Language switching and persistence in localStorage', () => {
    it('should default to French when storage is empty', () => {
      expect(loadStoredLanguage()).toBe('fr');
    });

    it('should save and retrieve chosen language in storage', () => {
      // Set to English
      saveStoredLanguage('en');
      expect(loadStoredLanguage()).toBe('en');

      // Set to German
      saveStoredLanguage('de');
      expect(loadStoredLanguage()).toBe('de');

      // Set back to French
      saveStoredLanguage('fr');
      expect(loadStoredLanguage()).toBe('fr');
    });

    it('should fallback to default language (fr) when storage contains invalid data', () => {
      getLanguageStorage().setItem(STORAGE_KEY, 'invalid_lang');
      expect(loadStoredLanguage()).toBe('fr');
    });
  });
});
