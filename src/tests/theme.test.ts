/**
 * Tests theme preference resolution, storage recovery, and theme-selector behavior.
 *
 * @packageDocumentation
 */
import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  THEME_OPTIONS,
  ThemeModeSchema,
  loadStoredTheme,
  saveStoredTheme,
  getThemeStorage,
  resolveTheme,
} from '../modules/theme';
import {} from '../modules/i18n';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

describe('Theme Management & Selector (clair, sombre, système, par défaut système)', () => {
  beforeEach(() => {
    getThemeStorage().clear?.();
  });

  afterEach(() => {
    getThemeStorage().clear?.();
  });

  describe('Default Theme & Configuration', () => {
    it('should have system as the default theme ("par défaut système")', () => {
      expect(DEFAULT_THEME).toBe('system');
    });

    it('should offer exactly 3 modes: system, light, and dark', () => {
      const modes = THEME_OPTIONS.map((opt) => opt.mode);
      expect(modes).toEqual(['system', 'light', 'dark']);
      expect(THEME_OPTIONS).toHaveLength(3);
    });

    it('should have labels and descriptions for each theme option', () => {
      const systemOpt = THEME_OPTIONS.find((opt) => opt.mode === 'system')!;
      expect(systemOpt.defaultLabel).toBe('Système');
      expect(systemOpt.labelKey).toBe('header.themeSystem');
      expect(systemOpt.description).toBeTruthy();

      const lightOpt = THEME_OPTIONS.find((opt) => opt.mode === 'light')!;
      expect(lightOpt.defaultLabel).toBe('Clair');
      expect(lightOpt.labelKey).toBe('header.themeLight');
      expect(lightOpt.description).toBeTruthy();

      const darkOpt = THEME_OPTIONS.find((opt) => opt.mode === 'dark')!;
      expect(darkOpt.defaultLabel).toBe('Sombre');
      expect(darkOpt.labelKey).toBe('header.themeDark');
      expect(darkOpt.description).toBeTruthy();
    });
  });

  describe('Zod Schema Validation', () => {
    it('should accept valid theme modes: "light", "dark", "system"', () => {
      expect(ThemeModeSchema.safeParse('light').success).toBe(true);
      expect(ThemeModeSchema.safeParse('dark').success).toBe(true);
      expect(ThemeModeSchema.safeParse('system').success).toBe(true);
    });

    it('should reject invalid or unsupported theme modes', () => {
      expect(ThemeModeSchema.safeParse('auto').success).toBe(false);
      expect(ThemeModeSchema.safeParse('sepia').success).toBe(false);
      expect(ThemeModeSchema.safeParse('solarized').success).toBe(false);
      expect(ThemeModeSchema.safeParse('').success).toBe(false);
      expect(ThemeModeSchema.safeParse(null).success).toBe(false);
      expect(ThemeModeSchema.safeParse(undefined).success).toBe(false);
      expect(ThemeModeSchema.safeParse(123).success).toBe(false);
    });
  });

  describe('Theme Storage & Persistence', () => {
    it('should return DEFAULT_THEME ("system") when storage is empty', () => {
      expect(loadStoredTheme()).toBe('system');
    });

    it('should persist and load "light" (clair) theme', () => {
      saveStoredTheme('light');
      expect(loadStoredTheme()).toBe('light');
    });

    it('should persist and load "dark" (sombre) theme', () => {
      saveStoredTheme('dark');
      expect(loadStoredTheme()).toBe('dark');
    });

    it('should persist and load "system" (système) theme', () => {
      saveStoredTheme('light');
      expect(loadStoredTheme()).toBe('light');
      saveStoredTheme('system');
      expect(loadStoredTheme()).toBe('system');
    });

    it('should fall back to "system" when corrupted data is in storage', () => {
      getThemeStorage().setItem(THEME_STORAGE_KEY, 'invalid_corrupted_value');
      expect(loadStoredTheme()).toBe('system');
    });
  });

  describe('Theme Resolution Logic', () => {
    it('should resolve explicit "light" mode to "light"', () => {
      expect(resolveTheme('light', 'dark')).toBe('light');
      expect(resolveTheme('light', 'light')).toBe('light');
    });

    it('should resolve explicit "dark" mode to "dark"', () => {
      expect(resolveTheme('dark', 'light')).toBe('dark');
      expect(resolveTheme('dark', 'dark')).toBe('dark');
    });

    it('should resolve "system" mode according to system preference', () => {
      expect(resolveTheme('system', 'dark')).toBe('dark');
      expect(resolveTheme('system', 'light')).toBe('light');
    });
  });

  describe('Translations Completeness', () => {
    const supportedLanguages = ['fr', 'en', 'de', 'es', 'ru', 'zh-TW', 'zh-CN', 'vi'] as const;

    it('should provide theme translations in all supported languages', () => {
      for (const lang of supportedLanguages) {
        const header = TRANSLATIONS[lang].header;
        expect(header.theme).toBeTruthy();
        expect(header.themeLight).toBeTruthy();
        expect(header.themeDark).toBeTruthy();
        expect(header.themeSystem).toBeTruthy();
        expect(header.selectTheme).toBeTruthy();
      }
    });

    it('should have correct French terms for the selector', () => {
      const frHeader = TRANSLATIONS.fr.header;
      expect(frHeader.theme).toBe('Thème');
      expect(frHeader.themeLight).toBe('Clair');
      expect(frHeader.themeDark).toBe('Sombre');
      expect(frHeader.themeSystem).toBe('Système');
      expect(frHeader.selectTheme).toBe('Choisir le thème');
    });
  });
});
