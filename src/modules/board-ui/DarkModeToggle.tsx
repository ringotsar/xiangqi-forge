import React from 'react';
import { Sun, Moon, Laptop } from 'lucide-react';
import { useTheme, ThemeMode } from '../theme';
import { useI18n } from '../i18n';

export const DarkModeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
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
        return t('header.themeLight', 'Clair');
      case 'dark':
        return t('header.themeDark', 'Sombre');
      case 'system':
      default:
        return t('header.themeSystem', 'Système');
    }
  };

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={`${t('header.theme', 'Mode d’affichage')} : ${getLabel(theme)}`}
      aria-label={`${t('header.theme', 'Mode d’affichage')} : ${getLabel(theme)}`}
      className={`w-8 h-8 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0 ${className}`}
    >
      {theme === 'light' && <Sun className="w-4 h-4 text-amber-500" />}
      {theme === 'dark' && <Moon className="w-4 h-4 text-indigo-400" />}
      {theme === 'system' && <Laptop className="w-4 h-4 text-sky-500 dark:text-sky-400" />}
    </button>
  );
};
