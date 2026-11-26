/**
 * Provides language selection, translations, and localized formatting to React UI.
 *
 * @remarks
 * This is the i18n state and persistence boundary; translation dictionaries and
 * stateless formatting functions remain in separate files.
 *
 * @packageDocumentation
 */
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import {
  DEFAULT_DICTIONARY,
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES_INFO,
  SupportedLanguageSchema,
  formatEvaluationScore,
  formatLocalizedDecimal,
  formatLocalizedNumber,
  formatLocalizedPercentage,
  formatMaterialDiff,
  getDecimalSeparator,
  lookupTranslation,
  type DecimalFormatOptions,
  type LanguageInfo,
  type SupportedLanguage,
  type TranslationDictionary,
} from '@xiangqi-forge/core/i18n';
import type { EngineScore } from '@xiangqi-forge/core/engine';
import { LANGUAGE_PREFERENCE } from '../preferences/registry';
import {
  getPreferenceStorage,
  loadOptionalPreference,
  savePreference,
} from '../preferences/preference-storage';
import { resolveBootLanguage } from './boot-language';
import { dictionaryFor, isDictionaryLoaded, loadDictionary } from './dictionary-loader';

export { DEFAULT_LANGUAGE };
export { browserLanguages, resolveBootLanguage } from './boot-language';

/** Local-storage key used to persist the selected language. */
export const STORAGE_KEY = LANGUAGE_PREFERENCE.storageKey;

/** Returns the shared preference storage (browser store or memory fallback). */
export const getLanguageStorage = getPreferenceStorage;

/**
 * Reads the language an earlier visit chose.
 *
 * @returns The stored language when storage holds one the schema accepts, `null`
 * otherwise — an absent value and a corrupted one are both "no choice", never a
 * default. What a visit displays in that case is decided by
 * {@link resolveBootLanguage}, not here.
 */
export function loadStoredLanguage(): SupportedLanguage | null {
  return loadOptionalPreference(LANGUAGE_PREFERENCE);
}

/** Persists a supported language when storage is available. */
export function saveStoredLanguage(lang: SupportedLanguage): void {
  savePreference(LANGUAGE_PREFERENCE, lang);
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
  return lookupTranslation(translations, path) ?? reportMissingKey(path);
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
  return resolveBootLanguage();
}

/** The pair actually rendered: a language and the dictionary that goes with it. */
interface DisplayedLanguage {
  /** Language whose strings are on screen. */
  readonly language: SupportedLanguage;
  /** Dictionary those strings come from. */
  readonly translations: TranslationDictionary;
  /**
   * Language the visitor asked for but that could not be shown yet, when the first
   * render had to fall back. The provider retries it once the application is mounted.
   */
  readonly pendingLanguage?: SupportedLanguage;
}

/**
 * Reads what the first render can show without waiting.
 *
 * @returns The boot language when its dictionary is already in memory, and the default
 * language otherwise. In the browser the boot dictionary is requested before mounting
 * (`src/main.tsx`), so the first case is the normal one; the second one is what a
 * failure or a cold entry point looks like, and it still renders a complete interface.
 */
function getInitialDisplay(): DisplayedLanguage {
  const bootLanguage = getInitialLanguage();
  if (isDictionaryLoaded(bootLanguage) || bootLanguage === DEFAULT_LANGUAGE) {
    return { language: bootLanguage, translations: dictionaryFor(bootLanguage) };
  }
  return {
    language: DEFAULT_LANGUAGE,
    translations: DEFAULT_DICTIONARY,
    pendingLanguage: bootLanguage,
  };
}

/** Provides the selected language, translations, and formatting helpers to descendants. */
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialDisplay] = useState<DisplayedLanguage>(getInitialDisplay);
  const [display, setDisplay] = useState<DisplayedLanguage>(initialDisplay);
  const { language, translations, pendingLanguage } = display;
  // Each request takes a ticket; only the newest one may change the screen. Two quick
  // picks therefore settle on the last choice, whatever order the downloads finish in.
  const requestTicket = useRef(0);

  const setLanguage = useCallback((newLang: SupportedLanguage) => {
    const validated = SupportedLanguageSchema.safeParse(newLang);
    const langToSet = validated.success ? validated.data : DEFAULT_LANGUAGE;
    const ticket = requestTicket.current + 1;
    requestTicket.current = ticket;

    if (isDictionaryLoaded(langToSet) || langToSet === DEFAULT_LANGUAGE) {
      setDisplay({ language: langToSet, translations: dictionaryFor(langToSet) });
      saveStoredLanguage(langToSet);
      return;
    }

    // The current language stays on screen while the new one arrives: no blank frame,
    // no half-translated interface, and nothing is persisted until it can be honoured.
    void loadDictionary(langToSet).then(
      (dictionary) => {
        if (requestTicket.current !== ticket) return;
        setDisplay({ language: langToSet, translations: dictionary });
        saveStoredLanguage(langToSet);
      },
      () => {
        // Download failed: the previous language remains, and remains the stored one.
      },
    );
  }, []);

  // The entry point waits for the boot dictionary before mounting, but it bounds that
  // wait. When the bound wins, the first render shows the default language and this
  // retries the real one — once, and never over a choice made in the meantime.
  useEffect(() => {
    if (!pendingLanguage) return;
    const ticket = requestTicket.current + 1;
    requestTicket.current = ticket;
    void loadDictionary(pendingLanguage).then(
      (dictionary) => {
        if (requestTicket.current !== ticket) return;
        setDisplay({ language: pendingLanguage, translations: dictionary });
      },
      () => {
        // Still unavailable: the default language stays, and stays stored.
      },
    );
  }, [pendingLanguage]);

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
    const fallbackTranslations = DEFAULT_DICTIONARY;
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
