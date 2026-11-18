/**
 * Collects supported language metadata and translation dictionaries.
 *
 * @remarks
 * This aggregation is the single lookup table for language content; React
 * selection and persistence are handled by the i18n context.
 *
 * @packageDocumentation
 */
import type { SupportedLanguage, LanguageInfo, TranslationDictionary } from './types';
import { fr, en, de, es, ru, zhCN, zhTW, vi } from './locales';

export { fr, en, de, es, ru, zhCN, zhTW, vi };

/** Display metadata for all supported language choices. */
export const SUPPORTED_LANGUAGES_INFO: Record<SupportedLanguage, LanguageInfo> = {
  fr: {
    code: 'fr',
    label: 'Français',
    englishLabel: 'French',
    flagAlt: 'Drapeau français',
  },
  en: {
    code: 'en',
    label: 'English',
    englishLabel: 'English',
    flagAlt: 'English flag',
  },
  de: {
    code: 'de',
    label: 'Deutsch',
    englishLabel: 'German',
    flagAlt: 'Deutsche Flagge',
  },
  es: {
    code: 'es',
    label: 'Español',
    englishLabel: 'Spanish',
    flagAlt: 'Bandera de España',
  },
  ru: {
    code: 'ru',
    label: 'Русский',
    englishLabel: 'Russian',
    flagAlt: 'Российский флаг',
  },
  'zh-CN': {
    code: 'zh-CN',
    label: '简体中文',
    englishLabel: 'Chinese (Simplified)',
    flagAlt: 'Simplified Chinese flag',
  },
  'zh-TW': {
    code: 'zh-TW',
    label: '繁體中文',
    englishLabel: 'Chinese (Traditional)',
    flagAlt: 'Traditional Chinese flag',
  },
  vi: {
    code: 'vi',
    label: 'Tiếng Việt',
    englishLabel: 'Vietnamese',
    flagAlt: 'Cờ Việt Nam',
  },
};

/** Complete UI translations indexed by supported language code. */
export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  fr,
  en,
  de,
  es,
  ru,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  vi,
};

/** Default application language when no valid user preference is stored. */
export const DEFAULT_LANGUAGE: SupportedLanguage = 'fr';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Looks up a dot-separated key path in any typed translation dictionary or domain sub-catalog.
 *
 * @param catalog Root translation dictionary or domain sub-catalog object.
 * @param path Dot-notation key path (e.g. `'ui.common.cancel'`).
 * @returns The localized string when found, or `undefined` when absent or pointing to a subtree.
 *
 * @remarks
 * Never silently falls back to another language; platform adapters decide how missing keys are
 * surfaced in development versus production (`AGENTS.md` §5.3).
 *
 * @example
 * ```ts
 * lookupTranslation(TRANSLATIONS.en, 'moveHistory.red'); // 'Red'
 * lookupTranslation(TRANSLATIONS.en, 'ui.missing.key'); // undefined
 * ```
 */
export function lookupTranslation(catalog: unknown, path: string): string | undefined {
  if (!path) return undefined;
  let current: unknown = catalog;
  for (const segment of path.split('.')) {
    if (isRecord(current) && Object.prototype.hasOwnProperty.call(current, segment)) {
      current = current[segment];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}
