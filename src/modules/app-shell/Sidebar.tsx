/**
 * Renders responsive navigation and configuration panels for the application.
 *
 * @remarks
 * Sidebar state and game actions are passed in by the application coordinator;
 * this component does not persist game state.
 *
 * @packageDocumentation
 */
import React, { useRef } from 'react';
import { Home } from 'lucide-react';
import { GameMode } from '@xiangqi-forge/core/game-mode';
import { useI18n } from '../i18n';
import { formatCommitTimestamp } from '../board-ui/format-commit-timestamp';
import { buildModeDefinitions } from '../board-ui/sidebar-modes';
import { useSidebarMobileDrawer } from './useSidebarMobileDrawer';
import { SidebarHeader } from './SidebarHeader';
import { SidebarTools } from './SidebarTools';

/** State and actions used by the application's responsive sidebar. */
export interface SidebarProps {
  currentMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onGoHome?: (() => void) | undefined;
  onOpenDatabase: () => void;
  onOpenImport: () => void;
  onOpenEngineSettings: () => void;
  onOpenLicense: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

/** Provides navigation and game configuration panels in the application sidebar. */
export const Sidebar: React.FC<SidebarProps> = ({
  currentMode,
  onSelectMode,
  onGoHome,
  onOpenDatabase,
  onOpenImport,
  onOpenEngineSettings,
  onOpenLicense,
  isCollapsed,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { t } = useI18n();
  const asideRef = useRef<HTMLElement>(null);

  useSidebarMobileDrawer(asideRef, mobileOpen, onCloseMobile);

  const modeDefinitions = buildModeDefinitions(t);

  const handleSelectModeInternal = (mode: GameMode) => {
    onSelectMode(mode);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          data-testid="sidebar-backdrop"
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Aside Container */}
      <aside
        ref={asideRef}
        tabIndex={-1}
        className={`fixed top-0 bottom-0 left-0 z-50 lg:sticky lg:top-0 lg:h-dvh lg:max-h-dvh lg:self-start flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform lg:transition-[transform,width] duration-200 ease-in-out shrink-0 select-none pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] ${
          isCollapsed ? 'w-[68px]' : 'w-64 max-w-[85vw] lg:max-w-none'
        } ${mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}`}
      >
        <SidebarHeader
          isCollapsed={isCollapsed}
          mobileOpen={mobileOpen}
          onToggleCollapse={onToggleCollapse}
          onCloseMobile={onCloseMobile}
        />

        {/* Scrollable Nav Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-2.5 flex flex-col gap-5">
          {/* Return to Home */}
          {onGoHome &&
            (isCollapsed ? (
              <div className="relative group flex justify-center pb-2 border-b border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  data-testid="sidebar-go-home"
                  onClick={() => {
                    onGoHome();
                    if (onCloseMobile) onCloseMobile();
                  }}
                  aria-label={t('ui.home.returnToHome')}
                  title={t('ui.home.returnToHome')}
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                >
                  <Home className="w-5 h-5 shrink-0" />
                </button>
                <div className="hidden group-hover:flex absolute left-full ml-2.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-slate-700/60 z-50 pointer-events-none">
                  {t('ui.home.returnToHome')}
                </div>
              </div>
            ) : (
              <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  data-testid="sidebar-go-home"
                  onClick={() => {
                    onGoHome();
                    if (onCloseMobile) onCloseMobile();
                  }}
                  className="w-full min-h-11 px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 transition-colors group"
                >
                  <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-700 dark:text-red-400 flex items-center justify-center shrink-0 group-hover:bg-red-700 group-hover:text-white transition-colors">
                    <Home className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold truncate">{t('ui.home.navLabel')}</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                      {t('ui.home.returnToHome')}
                    </div>
                  </div>
                </button>
              </div>
            ))}

          {/* Section 1: Modes de jeu */}
          <div className="flex flex-col gap-1">
            {!isCollapsed && (
              <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>{t('ui.sidebar.gameModes')}</span>
              </div>
            )}

            {/* Mode items */}
            {modeDefinitions.map((mode) => {
              const Icon = mode.icon;
              const isSelected = mode.id === currentMode;

              if (isCollapsed) {
                return (
                  <div key={mode.id} className="relative group flex justify-center py-0.5">
                    <button
                      type="button"
                      data-testid={`sidebar-mode-${mode.id}`}
                      onClick={() => handleSelectModeInternal(mode.id)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                        isSelected
                          ? `${mode.activeColor} shadow-md`
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title={mode.title}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                    </button>

                    {/* Floating Tooltip */}
                    <div className="hidden group-hover:flex absolute left-full ml-2.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-slate-700/60 z-50 pointer-events-none items-center gap-1.5">
                      <span>{mode.title}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded font-normal ${mode.badgeColor}`}
                      >
                        {mode.badge}
                      </span>
                    </div>
                  </div>
                );
              }

              // Expanded mode button
              return (
                <button
                  key={mode.id}
                  type="button"
                  data-testid={`sidebar-mode-${mode.id}`}
                  onClick={() => handleSelectModeInternal(mode.id)}
                  className={`w-full p-2 rounded-xl text-left flex items-center gap-2.5 transition-all border ${
                    isSelected
                      ? `${mode.activeBg} ${mode.activeText} shadow-2xs font-semibold`
                      : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform ${
                      isSelected
                        ? mode.activeColor
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs truncate flex items-center justify-between">
                      <span className="font-bold">{mode.title}</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-medium ${mode.badgeColor}`}
                      >
                        {mode.badge}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                      {mode.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <SidebarTools
            isCollapsed={isCollapsed}
            onOpenDatabase={onOpenDatabase}
            onOpenImport={onOpenImport}
            onOpenEngineSettings={onOpenEngineSettings}
            onOpenLicense={onOpenLicense}
            onCloseMobile={onCloseMobile}
          />
        </div>

        {import.meta.env.DEV && (
          <div className="p-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
            <div
              data-testid="dev-version"
              className="text-center text-[9px] leading-tight text-slate-400 dark:text-slate-500"
            >
              <span>{t('ui.sidebar.devVersion')}</span>
              <span className="ml-1 font-mono">{__APP_COMMIT__}</span>
              {__APP_HAS_UNCOMMITTED_CHANGES__ && (
                <span data-testid="dev-version-changes" className="ml-1">
                  {t('ui.sidebar.devChanges')}
                </span>
              )}
              <span data-testid="dev-commit-timestamp" className="block font-mono">
                {formatCommitTimestamp(__APP_COMMIT_TIMESTAMP__)}
              </span>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
