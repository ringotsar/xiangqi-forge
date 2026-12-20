/**
 * Tests the startup language contract: browser hints, Chinese script and region
 * rules, precedence of an explicit choice, and the English fallback.
 *
 * @packageDocumentation
 */
import { describe, it, expect, beforeEach, afterEach, beforeAll, vi } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
  DEFAULT_LANGUAGE,
  resolveInitialLanguage,
  matchSupportedLanguage,
  type SupportedLanguage,
} from '@xiangqi-forge/core/i18n';
import {
  LanguageProvider,
  browserLanguages,
  getLanguageStorage,
  resolveBootLanguage,
  saveStoredLanguage,
  useI18n,
} from '../modules/i18n';
import { loadDictionary } from '../modules/i18n/dictionary-loader';

/** Renders the provider and reports the language it settled on. */
function bootLanguage(): SupportedLanguage {
  let language: SupportedLanguage | undefined;
  const Probe = (): null => {
    language = useI18n().language;
    return null;
  };
  ReactDOMServer.renderToString(
    React.createElement(LanguageProvider, null, React.createElement(Probe)),
  );
  return language!;
}

/** Replaces the browser hints for one test. */
function stubBrowserLanguages(languages: string[], primary?: string): void {
  vi.stubGlobal('navigator', {
    languages,
    ...(primary === undefined ? {} : { language: primary }),
  });
}

describe('Startup language — browser hint matching', () => {
  it('accepts a supported code with any region', () => {
    expect(matchSupportedLanguage('fr')).toBe('fr');
    expect(matchSupportedLanguage('fr-CA')).toBe('fr');
    expect(matchSupportedLanguage('de-AT')).toBe('de');
    expect(matchSupportedLanguage('es-419')).toBe('es');
    expect(matchSupportedLanguage('ru-RU')).toBe('ru');
    expect(matchSupportedLanguage('vi-VN')).toBe('vi');
  });

  it('ignores case and surrounding whitespace', () => {
    expect(matchSupportedLanguage('FR-ca')).toBe('fr');
    expect(matchSupportedLanguage('  DE  ')).toBe('de');
    expect(matchSupportedLanguage('ZH-HANT-TW')).toBe('zh-TW');
  });

  it('reads a bare or Simplified Chinese tag as Simplified', () => {
    expect(matchSupportedLanguage('zh')).toBe('zh-CN');
    expect(matchSupportedLanguage('zh-CN')).toBe('zh-CN');
    expect(matchSupportedLanguage('zh-SG')).toBe('zh-CN');
    expect(matchSupportedLanguage('zh-Hans')).toBe('zh-CN');
    expect(matchSupportedLanguage('zh-Hans-CN')).toBe('zh-CN');
  });

  it('reads a Traditional Chinese script or region as Traditional', () => {
    expect(matchSupportedLanguage('zh-TW')).toBe('zh-TW');
    expect(matchSupportedLanguage('zh-HK')).toBe('zh-TW');
    expect(matchSupportedLanguage('zh-MO')).toBe('zh-TW');
    expect(matchSupportedLanguage('zh-Hant')).toBe('zh-TW');
    expect(matchSupportedLanguage('zh-Hant-HK')).toBe('zh-TW');
    // A script subtag wins over a contradictory region.
    expect(matchSupportedLanguage('zh-Hant-CN')).toBe('zh-TW');
  });

  it('matches nothing for an unsupported or empty tag', () => {
    expect(matchSupportedLanguage('ja-JP')).toBeNull();
    expect(matchSupportedLanguage('pt-BR')).toBeNull();
    expect(matchSupportedLanguage('arbitrary')).toBeNull();
    expect(matchSupportedLanguage('')).toBeNull();
    expect(matchSupportedLanguage('   ')).toBeNull();
  });
});

describe('Startup language — resolution order', () => {
  it('prefers the stored choice over every browser hint', () => {
    expect(resolveInitialLanguage({ stored: 'de', browserLanguages: ['fr-FR', 'es-ES'] })).toBe(
      'de',
    );
  });

  it('detects from the browser when nothing is stored', () => {
    expect(resolveInitialLanguage({ stored: null, browserLanguages: ['fr-FR'] })).toBe('fr');
    expect(resolveInitialLanguage({ stored: null, browserLanguages: ['ja-JP', 'es-AR'] })).toBe(
      'es',
    );
  });

  it('takes the first supported hint, in the order the browser declares them', () => {
    expect(
      resolveInitialLanguage({ stored: null, browserLanguages: ['pt-BR', 'zh-Hant-TW', 'fr'] }),
    ).toBe('zh-TW');
  });

  it('falls back to English when no hint is supported, including no hint at all', () => {
    expect(resolveInitialLanguage({ stored: null, browserLanguages: ['ja-JP', 'ko-KR'] })).toBe(
      'en',
    );
    expect(resolveInitialLanguage({ stored: null, browserLanguages: [] })).toBe('en');
  });
});

describe('Startup language — browser hint collection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('orders navigator.languages first, then the primary language, without duplicates', () => {
    stubBrowserLanguages(['fr-FR', 'en-US', 'fr-FR'], 'fr-FR');
    expect(browserLanguages()).toEqual(['fr-FR', 'en-US']);
  });

  it('keeps the primary language when navigator.languages is absent', () => {
    vi.stubGlobal('navigator', { language: 'de-DE' });
    expect(browserLanguages()).toEqual(['de-DE']);
  });

  it('returns nothing when no navigator exists', () => {
    vi.stubGlobal('navigator', undefined);
    expect(browserLanguages()).toEqual([]);
  });
});

describe('Startup language — what the provider displays', () => {
  /**
   * The provider shows the boot language only when that language's dictionary is
   * already in the loader's cache; otherwise the first render falls back to English
   * and retries the real language from an effect. `renderToString` runs no effects,
   * so the retry never fires here. The dom setup preloads French only — this suite
   * asserts boot languages de, vi and es, so it warms exactly those three.
   */
  beforeAll(async () => {
    await Promise.all([loadDictionary('de'), loadDictionary('vi'), loadDictionary('es')]);
  });

  beforeEach(() => {
    getLanguageStorage().clear?.();
  });

  afterEach(() => {
    getLanguageStorage().clear?.();
    vi.unstubAllGlobals();
  });

  it('displays the detected language on a first visit', () => {
    stubBrowserLanguages(['de-DE', 'en-US'], 'de-DE');
    expect(bootLanguage()).toBe('de');
    expect(resolveBootLanguage()).toBe('de');
  });

  it('displays the stored language even when the browser says otherwise', () => {
    saveStoredLanguage('vi');
    stubBrowserLanguages(['fr-FR'], 'fr-FR');
    expect(bootLanguage()).toBe('vi');
  });

  it('displays English when the browser language is not one of the eight', () => {
    stubBrowserLanguages(['ja-JP'], 'ja-JP');
    expect(bootLanguage()).toBe(DEFAULT_LANGUAGE);
    expect(bootLanguage()).toBe('en');
  });

  it('does not mistake a corrupted stored value for a choice', () => {
    getLanguageStorage().setItem('xiangqi-forge_language', 'klingon');
    stubBrowserLanguages(['es-ES'], 'es-ES');
    expect(bootLanguage()).toBe('es');
  });

  it('does not persist the detected language, so a changed hint is followed next time', () => {
    stubBrowserLanguages(['de-DE'], 'de-DE');
    expect(bootLanguage()).toBe('de');
    expect(getLanguageStorage().getItem('xiangqi-forge_language')).toBeNull();
  });
});
