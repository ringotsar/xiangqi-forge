import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { SupportedLanguage, SupportedLanguageSchema, LanguageInfo, TranslationDictionary } from './types';
import { TRANSLATIONS, SUPPORTED_LANGUAGES_INFO } from './translations';

export const STORAGE_KEY = 'xiangqi-forge_language';
export const DEFAULT_LANGUAGE: SupportedLanguage = 'fr';

let memoryLanguageStore: Record<string, string> = {};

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

export function saveStoredLanguage(lang: SupportedLanguage): void {
  try {
    getLanguageStorage().setItem(STORAGE_KEY, lang);
  } catch {
    // Storage write error ignored
  }
}

interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  currentLanguageInfo: LanguageInfo;
  availableLanguages: LanguageInfo[];
  translations: TranslationDictionary;
  t: (path: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function getInitialLanguage(): SupportedLanguage {
  return loadStoredLanguage();
}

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
    return (Object.keys(SUPPORTED_LANGUAGES_INFO) as SupportedLanguage[]).map(
      (code) => SUPPORTED_LANGUAGES_INFO[code]
    );
  }, []);

  const translations = useMemo(() => {
    return TRANSLATIONS[language] || TRANSLATIONS[DEFAULT_LANGUAGE];
  }, [language]);

  const t = useCallback(
    (path: string, fallback?: string): string => {
      const keys = path.split('.');
      let current: unknown = translations;

      for (const k of keys) {
        if (current && typeof current === 'object' && k in current) {
          current = (current as Record<string, unknown>)[k];
        } else {
          return fallback ?? path;
        }
      }

      if (typeof current === 'string') {
        return current;
      }

      return fallback ?? path;
    },
    [translations]
  );

  const contextValue = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      currentLanguageInfo,
      availableLanguages,
      translations,
      t,
    }),
    [language, setLanguage, currentLanguageInfo, availableLanguages, translations, t]
  );

  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
};

export const useI18n = (): I18nContextValue => {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Fallback context when used outside LanguageProvider (e.g. isolated component unit tests)
    const fallbackTranslations = TRANSLATIONS[DEFAULT_LANGUAGE];
    return {
      language: DEFAULT_LANGUAGE,
      setLanguage: () => {},
      currentLanguageInfo: SUPPORTED_LANGUAGES_INFO[DEFAULT_LANGUAGE],
      availableLanguages: (Object.keys(SUPPORTED_LANGUAGES_INFO) as SupportedLanguage[]).map(
        (code) => SUPPORTED_LANGUAGES_INFO[code]
      ),
      translations: fallbackTranslations,
      t: (path: string, fallback?: string): string => {
        const keys = path.split('.');
        let current: unknown = fallbackTranslations;
        for (const k of keys) {
          if (current && typeof current === 'object' && k in current) {
            current = (current as Record<string, unknown>)[k];
          } else {
            return fallback ?? path;
          }
        }
        return typeof current === 'string' ? current : (fallback ?? path);
      },
    };
  }
  return ctx;
};
