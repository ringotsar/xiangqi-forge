/**
 * Resolves and provides application light/dark theme preference.
 *
 * @remarks
 * This context owns theme preference persistence and system-color-scheme
 * subscriptions; board-specific appearance is handled by board UI themes.
 *
 * @packageDocumentation
 */
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  ThemeMode,
  ThemeModeSchema,
  ResolvedTheme,
  ThemeOptionInfo,
  ThemeContextValue,
} from './types';

/** Local-storage key used to persist the selected theme mode. */
export const THEME_STORAGE_KEY = 'xiangqi-forge_theme';
/** Theme mode used when no valid preference is stored. */
export const DEFAULT_THEME: ThemeMode = 'system';

/** Theme modes available in the appearance settings. */
export const THEME_OPTIONS: ThemeOptionInfo[] = [
  {
    mode: 'system',
    labelKey: 'header.themeSystem',
    defaultLabel: 'Système',
    description: 'Suit le thème de votre appareil',
  },
  {
    mode: 'light',
    labelKey: 'header.themeLight',
    defaultLabel: 'Clair',
    description: 'Interface lumineuse',
  },
  {
    mode: 'dark',
    labelKey: 'header.themeDark',
    defaultLabel: 'Sombre',
    description: 'Interface sombre et contrastée',
  },
];

let memoryThemeStore: Record<string, string> = {};

/** Returns browser storage or a memory-backed fallback for non-browser contexts. */
export function getThemeStorage(): {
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
    getItem: (key: string) => memoryThemeStore[key] ?? null,
    setItem: (key: string, value: string) => {
      memoryThemeStore[key] = value;
    },
    removeItem: (key: string) => {
      delete memoryThemeStore[key];
    },
    clear: () => {
      memoryThemeStore = {};
    },
  };
}

/** Reads and validates the stored theme, falling back to the default on invalid data. */
export function loadStoredTheme(): ThemeMode {
  try {
    const stored = getThemeStorage().getItem(THEME_STORAGE_KEY);
    const parsed = ThemeModeSchema.safeParse(stored);
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    // Storage unavailable
  }
  return DEFAULT_THEME;
}

/** Persists the selected theme mode when storage is available. */
export function saveStoredTheme(theme: ThemeMode): void {
  try {
    getThemeStorage().setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage write error ignored
  }
}

/** Resolves the operating system's light or dark color-scheme preference. */
export function getSystemPreferredTheme(): ResolvedTheme {
  if (typeof window !== 'undefined' && window.matchMedia) {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      // ignore
    }
  }
  return 'dark';
}

/** Resolves a selected theme mode to a concrete light or dark appearance. */
export function resolveTheme(
  mode: ThemeMode,
  systemPreference: ResolvedTheme = getSystemPreferredTheme(),
): ResolvedTheme {
  if (mode === 'system') {
    return systemPreference;
  }
  return mode;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Provides theme preference and resolved appearance to the application. */
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(loadStoredTheme);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemPreferredTheme);

  // Monitor OS prefers-color-scheme dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    try {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleMediaChange = (e: MediaQueryListEvent | MediaQueryList) => {
        setSystemTheme(e.matches ? 'dark' : 'light');
      };

      setSystemTheme(mediaQuery.matches ? 'dark' : 'light');

      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMediaChange);
        return () => mediaQuery.removeEventListener('change', handleMediaChange);
      } else if (
        typeof (mediaQuery as { addListener?: (fn: (e: MediaQueryListEvent) => void) => void })
          .addListener === 'function'
      ) {
        const legacyQuery = mediaQuery as {
          addListener: (fn: (e: MediaQueryListEvent) => void) => void;
          removeListener: (fn: (e: MediaQueryListEvent) => void) => void;
        };
        legacyQuery.addListener(handleMediaChange);
        return () => legacyQuery.removeListener(handleMediaChange);
      }
    } catch {
      // matchMedia failure fallback
    }
  }, []);

  const resolvedTheme: ResolvedTheme = useMemo(() => {
    return theme === 'system' ? systemTheme : theme;
  }, [theme, systemTheme]);

  // Apply dark class and style.colorScheme to <html> element
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = resolvedTheme;

    // Keep the mobile browser/status bar colour in sync with the resolved theme.
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute('content', resolvedTheme === 'dark' ? '#020617' : '#f8fafc');
    }
  }, [resolvedTheme]);

  const setTheme = useCallback((newTheme: ThemeMode) => {
    const validated = ThemeModeSchema.safeParse(newTheme);
    const themeToSet = validated.success ? validated.data : DEFAULT_THEME;
    setThemeState(themeToSet);
    saveStoredTheme(themeToSet);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      availableThemes: THEME_OPTIONS,
    }),
    [theme, resolvedTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

/** Reads the current theme and update action from the nearest provider. */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    return {
      theme: 'system',
      resolvedTheme: isDark ? 'dark' : 'light',
      setTheme: () => {},
      availableThemes: THEME_OPTIONS,
    };
  }
  return context;
}
