/**
 * Provides the application theme toggle control.
 *
 * @remarks
 * Theme persistence and system-preference resolution are delegated to the theme
 * context rather than implemented in this component.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Sun, Moon, Laptop } from 'lucide-react';
import { useTheme, ThemeMode } from '../theme';
import { useI18n } from '../i18n';

/** Toggles the application between its light and dark themes. */
export const DarkModeToggle: React.FC<{
  className?: string;
  showLabel?: boolean;
  variant?: 'default' | 'homeSegmented';
}> = ({ className = '', showLabel = false, variant = 'default' }) => {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();

  const cycleTheme = () => {
    if (theme === 'system') setTheme('light');
    else if (theme === 'light') setTheme('dark');
    else setTheme('system');
  };

  const getLabel = (mode: ThemeMode): string => {
    switch (mode) {
      case 'light':
        return t('header.themeLight');
      case 'dark':
        return t('header.themeDark');
      case 'system':
      default:
        return t('header.themeSystem');
    }
  };

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={cycleTheme}
        title={`${t('header.theme')} : ${getLabel(theme)}`}
        aria-label={`${t('header.theme')} : ${getLabel(theme)}`}
        className={`w-full px-2.5 py-2 rounded-xl text-xs font-medium flex items-center justify-between bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/70 transition-colors shadow-2xs ${className}`}
      >
        <span className="flex items-center gap-2">
          {theme === 'light' && <Sun className="w-4 h-4 text-amber-500 shrink-0" />}
          {theme === 'dark' && <Moon className="w-4 h-4 text-indigo-400 shrink-0" />}
          {theme === 'system' && (
            <Laptop className="w-4 h-4 text-sky-500 dark:text-sky-400 shrink-0" />
          )}
          <span className="truncate">{t('header.theme')}</span>
        </span>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {getLabel(theme)}
        </span>
      </button>
    );
  }

  if (variant === 'homeSegmented') {
    return (
      <button
        type="button"
        data-testid="dark-mode-toggle"
        onClick={cycleTheme}
        title={`${t('header.theme')} : ${getLabel(theme)}`}
        aria-label={`${t('header.theme')} : ${getLabel(theme)}`}
        className={`relative w-11 h-11 flex items-center justify-center shrink-0 text-[#C81D24] dark:text-[#EF4444] hover:bg-[#F5EFE4] dark:hover:bg-[#1E293B] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-600 ${className}`.trim()}
      >
        {theme === 'light' && <Sun className="w-[18px] h-[18px]" />}
        {theme === 'dark' && <Moon className="w-[18px] h-[18px]" />}
        {theme === 'system' && <Laptop className="w-[18px] h-[18px]" />}
        <span
          aria-hidden="true"
          className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-[#C81D24] dark:bg-[#EF4444]"
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      data-testid="dark-mode-toggle"
      onClick={cycleTheme}
      title={`${t('header.theme')} : ${getLabel(theme)}`}
      aria-label={`${t('header.theme')} : ${getLabel(theme)}`}
      className={`${className.includes('w-') ? '' : 'w-8 h-8'} p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0 ${className}`.trim()}
    >
      {theme === 'light' && <Sun className="w-4 h-4 text-amber-500" />}
      {theme === 'dark' && <Moon className="w-4 h-4 text-indigo-400" />}
      {theme === 'system' && <Laptop className="w-4 h-4 text-sky-500 dark:text-sky-400" />}
    </button>
  );
};
