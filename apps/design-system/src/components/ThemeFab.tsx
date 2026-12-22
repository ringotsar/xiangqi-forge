/**
 * Floating light/dark theme switcher isolated to `xiangqi-forge-design_theme`.
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';

const DESIGN_THEME_STORAGE_KEY = 'xiangqi-forge-design_theme';

function readInitialDarkMode(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

/** Floating circular toggle (`#theme-fab`) switching the charter between light and dark. */
export const ThemeFab: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(readInitialDarkMode);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    void root.offsetHeight;
    const frame = requestAnimationFrame(() => root.classList.remove('theme-switching'));

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute('content', isDark ? '#1e293b' : '#faf6ee');
    }

    // Deliberately no `localStorage` write here: persisting on mount would freeze the
    // system preference (`prefers-color-scheme`, read by the pre-paint script in
    // `index.html`) as an explicit choice before the user ever toggles the fab.
    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove('theme-switching');
    };
  }, [isDark]);

  const label = isDark ? 'Passer au thème clair' : 'Passer au thème sombre';

  const handleToggle = (): void => {
    const nextIsDark = !isDark;
    setIsDark(nextIsDark);
    try {
      localStorage.setItem(DESIGN_THEME_STORAGE_KEY, nextIsDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  };

  return (
    <button
      type="button"
      id="theme-fab"
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      onClick={handleToggle}
      className={`theme-fab ${FOCUS_OUTLINE_CLASS}`}
    >
      {isDark ? (
        <Sun className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Moon className="h-5 w-5" aria-hidden="true" />
      )}
    </button>
  );
};
