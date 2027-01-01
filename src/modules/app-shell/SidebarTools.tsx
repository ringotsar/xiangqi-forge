/**
 * Tools section of the application sidebar: memorable games database, PGN
 * import, engine settings and licence, in collapsed and expanded layouts.
 *
 * @remarks
 * Extracted from `Sidebar.tsx` (issue #347, lot 9); markup unchanged. Every
 * action also closes the mobile drawer when it is open, as before.
 *
 * @packageDocumentation
 */
import { BookOpen, Scale, Sliders, Upload } from 'lucide-react';
import { useI18n } from '../i18n';

/** Props of the sidebar tools section. */
export interface SidebarToolsProps {
  readonly isCollapsed: boolean;
  readonly onOpenDatabase: () => void;
  readonly onOpenImport: () => void;
  readonly onOpenEngineSettings: () => void;
  readonly onOpenLicense: () => void;
  readonly onCloseMobile: (() => void) | undefined;
}

/** Database, import, settings and licence entries of the sidebar. */
export function SidebarTools({
  isCollapsed,
  onOpenDatabase,
  onOpenImport,
  onOpenEngineSettings,
  onOpenLicense,
  onCloseMobile,
}: SidebarToolsProps) {
  const { t } = useI18n();
  return (
    <>
      {/* Section 2: Données & Outils */}
      <div className="flex flex-col gap-1 border-t border-slate-100 dark:border-slate-800/80 pt-3">
        {!isCollapsed && (
          <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t('ui.sidebar.tools')}
          </div>
        )}

        {/* Bibliothèque */}
        {isCollapsed ? (
          <div className="relative group flex justify-center py-0.5">
            <button
              type="button"
              data-testid="btn-open-database"
              onClick={() => {
                onOpenDatabase();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              title={t('ui.sidebar.memorableGamesTooltip')}
            >
              <BookOpen className="w-5 h-5 shrink-0" />
            </button>
            <div className="hidden group-hover:flex absolute left-full ml-2.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-slate-700/60 z-50 pointer-events-none">
              {t('ui.sidebar.memorableGames')}
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="btn-open-database"
            onClick={() => {
              onOpenDatabase();
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:text-amber-700 dark:hover:text-amber-300 transition-colors group"
          >
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{t('ui.sidebar.memorableGames')}</div>
              <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                {t('ui.sidebar.memorableGames')}
              </div>
            </div>
          </button>
        )}

        {/* Charger PGN */}
        {isCollapsed ? (
          <div className="relative group flex justify-center py-0.5">
            <button
              type="button"
              data-testid="btn-open-import"
              onClick={() => {
                onOpenImport();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              title={t('ui.sidebar.loadPgnTooltip')}
            >
              <Upload className="w-5 h-5 shrink-0" />
            </button>
            <div className="hidden group-hover:flex absolute left-full ml-2.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-slate-700/60 z-50 pointer-events-none">
              {t('ui.sidebar.loadPgnTooltip')}
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="btn-open-import"
            onClick={() => {
              onOpenImport();
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 transition-colors group"
          >
            <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 group-hover:bg-red-600 group-hover:text-white transition-colors">
              <Upload className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{t('ui.sidebar.loadPgn')}</div>
              <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                {t('ui.sidebar.loadPgnTooltip')}
              </div>
            </div>
          </button>
        )}

        {/* Paramètres Moteur */}
        {isCollapsed ? (
          <div className="relative group flex justify-center py-0.5">
            <button
              type="button"
              data-testid="btn-open-engine-settings"
              onClick={() => {
                onOpenEngineSettings();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
              title={t('ui.sidebar.generalSettings')}
            >
              <Sliders className="w-5 h-5 shrink-0" />
            </button>
            <div className="hidden group-hover:flex absolute left-full ml-2.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-slate-700/60 z-50 pointer-events-none">
              {t('ui.sidebar.generalSettings')}
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="btn-open-engine-settings"
            onClick={() => {
              onOpenEngineSettings();
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white transition-colors group"
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 transition-colors">
              <Sliders className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{t('ui.sidebar.generalSettings')}</div>
            </div>
          </button>
        )}

        {/* Licence */}
        {isCollapsed ? (
          <div className="relative group flex justify-center py-0.5">
            <button
              type="button"
              data-testid="btn-open-license"
              onClick={() => {
                onOpenLicense();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
              title={t('ui.sidebar.license')}
            >
              <Scale className="w-5 h-5 shrink-0" />
            </button>
            <div className="hidden group-hover:flex absolute left-full ml-2.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-slate-700/60 z-50 pointer-events-none">
              {t('ui.sidebar.license')}
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="btn-open-license"
            onClick={() => {
              onOpenLicense();
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white transition-colors group"
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 transition-colors">
              <Scale className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{t('ui.sidebar.license')}</div>
              <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                {t('ui.sidebar.licenseSubtitle')}
              </div>
            </div>
          </button>
        )}
      </div>
    </>
  );
}
