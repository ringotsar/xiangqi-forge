/**
 * Provides language selection, translations, and localized formatting to React UI.
 *
 * @remarks
 * This is the i18n state and persistence boundary; translation dictionaries and
 * stateless formatting functions remain in separate files.
 *
 * @packageDocumentation
 */
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  SupportedLanguage,
  SupportedLanguageSchema,
  LanguageInfo,
  TranslationDictionary,
} from './types';
import { TRANSLATIONS, SUPPORTED_LANGUAGES_INFO } from './translations';
import {
  formatLocalizedNumber,
  formatLocalizedDecimal,
  formatEvaluationScore,
  formatLocalizedPercentage,
  formatMaterialDiff,
  getDecimalSeparator,
  type DecimalFormatOptions,
} from './formatters';
import type { EngineScore } from '../engine/types';

/** Local-storage key used to persist the selected language. */
export const STORAGE_KEY = 'xiangqi-forge_language';
/** Language selected when no valid preference is stored. */
export const DEFAULT_LANGUAGE: SupportedLanguage = 'fr';

let memoryLanguageStore: Record<string, string> = {};

/** Returns browser storage or a memory-backed fallback for non-browser contexts. */
export function getLanguageStorage(): {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear?: () => void;
} {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.getItem('__test__');
      return localStorage;
    }
  } catch {
    // ignore
  }

  return {
    getItem: (key: string) => memoryLanguageStore[key] ?? null,
    setItem: (key: string, value: string) => {
      memoryLanguageStore[key] = value;
    },
    removeItem: (key: string) => {
      delete memoryLanguageStore[key];
    },
    clear: () => {
      memoryLanguageStore = {};
    },
  };
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null;
}

/**
 * Reports a missing translation key. In development the returned marker
 * (⚠path) makes the gap visible in the UI and the console warning points at
 * the exact path; in production the raw path is returned (there is no silent
 * French fallback — a missing key is a bug, not a language).
 */
function reportMissingKey(path: string): string {
  if (import.meta.env.DEV) {
    console.warn('[i18n] missing key: %s', path);
    return `⚠${path}`;
  }
  return path;
}

/** Resolves a dot-notation path against a translation dictionary. */
function resolveTranslation(translations: unknown, path: string): string {
  const keys = path.split('.');
  let current: unknown = translations;

  for (const k of keys) {
    if (isRecord(current) && k in current) {
      current = current[k];
    } else {
      return reportMissingKey(path);
    }
  }

  return typeof current === 'string' ? current : reportMissingKey(path);
}

/** Reads and validates the stored language, falling back to French when unavailable. */
export function loadStoredLanguage(): SupportedLanguage {
  try {
    const stored = getLanguageStorage().getItem(STORAGE_KEY);
    const parsed = SupportedLanguageSchema.safeParse(stored);
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    // Storage unavailable
  }
  return DEFAULT_LANGUAGE;
}

/** Persists a supported language when storage is available. */
export function saveStoredLanguage(lang: SupportedLanguage): void {
  try {
    getLanguageStorage().setItem(STORAGE_KEY, lang);
  } catch {
    // Storage write error ignored
  }
}

/** Current language, translations, and locale-aware formatting actions. */
export interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  currentLanguageInfo: LanguageInfo;
  availableLanguages: LanguageInfo[];
  translations: TranslationDictionary;
  t: (path: string) => string;
  decimalSeparator: string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDecimal: (value: number, options?: DecimalFormatOptions) => string;
  formatEvaluationScore: (score: EngineScore | null | undefined) => string;
  formatPercentage: (value: number, maxDecimals?: number) => string;
  formatMaterialDiff: (value: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function getInitialLanguage(): SupportedLanguage {
  return loadStoredLanguage();
}

/** Provides the selected language, translations, and formatting helpers to descendants. */
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(getInitialLanguage);

  const setLanguage = useCallback((newLang: SupportedLanguage) => {
    const validated = SupportedLanguageSchema.safeParse(newLang);
    const langToSet = validated.success ? validated.data : DEFAULT_LANGUAGE;
    setLanguageState(langToSet);
    saveStoredLanguage(langToSet);
  }, []);

  // Update HTML lang attribute on document element
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const currentLanguageInfo = useMemo(() => {
    return SUPPORTED_LANGUAGES_INFO[language] || SUPPORTED_LANGUAGES_INFO[DEFAULT_LANGUAGE];
  }, [language]);

  const availableLanguages = useMemo(() => {
    return Object.values(SUPPORTED_LANGUAGES_INFO);
  }, []);

  const translations = useMemo(() => {
    return TRANSLATIONS[language] || TRANSLATIONS[DEFAULT_LANGUAGE];
  }, [language]);

  const t = useCallback(
    (path: string): string => resolveTranslation(translations, path),
    [translations],
  );

  const decimalSeparator = useMemo(() => getDecimalSeparator(language), [language]);

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions): string =>
      formatLocalizedNumber(value, language, options),
    [language],
  );

  const formatDecimal = useCallback(
    (value: number, options?: DecimalFormatOptions): string =>
      formatLocalizedDecimal(value, language, options),
    [language],
  );

  const formatScore = useCallback(
    (score: EngineScore | null | undefined): string => formatEvaluationScore(score, language),
    [language],
  );

  const formatPercentage = useCallback(
    (value: number, maxDecimals: number = 1): string =>
      formatLocalizedPercentage(value, language, maxDecimals),
    [language],
  );

  const formatDiff = useCallback(
    (val: number): string => formatMaterialDiff(val, language),
    [language],
  );

  const contextValue = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      currentLanguageInfo,
      availableLanguages,
      translations,
      t,
      decimalSeparator,
      formatNumber,
      formatDecimal,
      formatEvaluationScore: formatScore,
      formatPercentage,
      formatMaterialDiff: formatDiff,
    }),
    [
      language,
      setLanguage,
      currentLanguageInfo,
      availableLanguages,
      translations,
      t,
      decimalSeparator,
      formatNumber,
      formatDecimal,
      formatScore,
      formatPercentage,
      formatDiff,
    ],
  );

  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
};

/** Reads translation and locale-formatting functions from the nearest provider. */
export const useI18n = (): I18nContextValue => {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Fallback context when used outside LanguageProvider (e.g. isolated component unit tests)
    const fallbackTranslations = TRANSLATIONS[DEFAULT_LANGUAGE];
    return {
      language: DEFAULT_LANGUAGE,
      setLanguage: () => {},
      currentLanguageInfo: SUPPORTED_LANGUAGES_INFO[DEFAULT_LANGUAGE],
      availableLanguages: Object.values(SUPPORTED_LANGUAGES_INFO),
      translations: fallbackTranslations,
      t: (path: string): string => resolveTranslation(fallbackTranslations, path),
      decimalSeparator: getDecimalSeparator(DEFAULT_LANGUAGE),
      formatNumber: (value: number, options?: Intl.NumberFormatOptions): string =>
        formatLocalizedNumber(value, DEFAULT_LANGUAGE, options),
      formatDecimal: (value: number, options?: DecimalFormatOptions): string =>
        formatLocalizedDecimal(value, DEFAULT_LANGUAGE, options),
      formatEvaluationScore: (score: EngineScore | null | undefined): string =>
        formatEvaluationScore(score, DEFAULT_LANGUAGE),
      formatPercentage: (value: number, maxDecimals: number = 1): string =>
        formatLocalizedPercentage(value, DEFAULT_LANGUAGE, maxDecimals),
      formatMaterialDiff: (val: number): string => formatMaterialDiff(val, DEFAULT_LANGUAGE),
    };
  }
  return ctx;
};
