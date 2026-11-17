/**
 * Renders responsive navigation and configuration panels for the application.
 *
 * @remarks
 * Sidebar state and game actions are passed in by the application coordinator;
 * this component does not persist game state.
 *
 * @packageDocumentation
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Swords,
  Bot,
  BookOpen,
  Users,
  Upload,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
  Layers,
  FlaskConical,
  Scale,
} from 'lucide-react';
import { GameMode } from '../game-mode/types';
import { useI18n } from '../i18n';
import { LanguageSelector } from './LanguageSelector';
import { DarkModeToggle } from './DarkModeToggle';

function formatCommitTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  const offsetMinutes = -date.getTimezoneOffset();
  const offsetSign = offsetMinutes >= 0 ? '+' : '-';
  const absoluteOffsetMinutes = Math.abs(offsetMinutes);
  const timezoneOffset = `${offsetSign}${pad(Math.floor(absoluteOffsetMinutes / 60))}:${pad(absoluteOffsetMinutes % 60)}`;

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${timezoneOffset}`;
}

/** State and actions used by the application's responsive sidebar. */
export interface SidebarProps {
  currentMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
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
  const [collapsedPopoverMode, setCollapsedPopoverMode] = useState<boolean>(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  // Close popover on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setCollapsedPopoverMode(false);
      }
    }
    if (collapsedPopoverMode) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [collapsedPopoverMode]);

  // Mobile drawer: move focus inside, trap Tab, close on Escape and restore focus.
  useEffect(() => {
    if (!mobileOpen || typeof document === 'undefined') return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const aside = asideRef.current;
    const focusableSelector =
      'button:not([disabled]), a[href], select, input, [tabindex]:not([tabindex="-1"])';

    const closeButton = aside?.querySelector<HTMLElement>('[data-testid="btn-mobile-close"]');
    (closeButton ?? aside)?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseMobile?.();
        return;
      }
      if (event.key !== 'Tab' || !aside) return;

      const focusable = Array.from(aside.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => element.getClientRects().length > 0,
      );
      if (focusable.length === 0) return;

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus({ preventScroll: true });
    };
  }, [mobileOpen, onCloseMobile]);

  const modeDefinitions = [
    {
      id: 'humanVsBot' as GameMode,
      title: t('ui.sidebar.modeHumanVsBot'),
      subtitle: t('ui.sidebar.modeHumanVsBotSubtitle'),
      icon: Bot,
      activeColor: 'bg-amber-500 text-slate-950 ring-2 ring-amber-300 dark:ring-amber-400',
      activeText: 'text-amber-600 dark:text-amber-400',
      activeBg: 'bg-amber-500/10 border-amber-500/30',
      badge: t('ui.sidebar.modeHumanVsBotBadge'),
      badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
    },
    {
      id: 'analysis' as GameMode,
      title: t('ui.sidebar.modeAnalysis'),
      subtitle: t('ui.sidebar.modeAnalysisSubtitle'),
      icon: Sparkles,
      activeColor: 'bg-blue-600 text-white ring-2 ring-blue-300 dark:ring-blue-400',
      activeText: 'text-blue-600 dark:text-blue-400',
      activeBg: 'bg-blue-500/10 border-blue-500/30',
      badge: t('ui.sidebar.modeAnalysisBadge'),
      badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300',
    },
    {
      id: 'humanVsHumanLocal' as GameMode,
      title: t('ui.sidebar.modeHumanVsHumanLocal'),
      subtitle: t('ui.sidebar.modeHumanVsHumanLocalSubtitle'),
      icon: Users,
      activeColor: 'bg-emerald-600 text-white ring-2 ring-emerald-300 dark:ring-emerald-400',
      activeText: 'text-emerald-600 dark:text-emerald-400',
      activeBg: 'bg-emerald-500/10 border-emerald-500/30',
      badge: t('ui.sidebar.modeHumanVsHumanLocalBadge'),
      badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
    },
    {
      id: 'botVsBot' as GameMode,
      title: t('ui.sidebar.modeBotVsBot'),
      subtitle: t('ui.sidebar.modeBotVsBotSubtitle'),
      icon: Swords,
      activeColor: 'bg-purple-600 text-white ring-2 ring-purple-300 dark:ring-purple-400',
      activeText: 'text-purple-600 dark:text-purple-400',
      activeBg: 'bg-purple-500/10 border-purple-500/30',
      badge: t('ui.sidebar.modeBotVsBotBadge'),
      badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300',
    },
    {
      id: 'lab' as GameMode,
      title: t('ui.sidebar.modeLab'),
      subtitle: t('ui.sidebar.modeLabSubtitle'),
      icon: FlaskConical,
      activeColor: 'bg-teal-600 text-white ring-2 ring-teal-300 dark:ring-teal-400',
      activeText: 'text-teal-600 dark:text-teal-400',
      activeBg: 'bg-teal-500/10 border-teal-500/30',
      badge: t('ui.sidebar.modeLabBadge'),
      badgeColor: 'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300',
    },
  ];

  const handleSelectModeInternal = (mode: GameMode) => {
    onSelectMode(mode);
    setCollapsedPopoverMode(false);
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
        className={`fixed top-0 bottom-0 left-0 z-50 lg:sticky lg:top-0 lg:h-dvh lg:max-h-dvh lg:self-start flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 ease-in-out shrink-0 select-none pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] ${
          isCollapsed ? 'w-[68px]' : 'w-64 max-w-[85vw] lg:max-w-none'
        } ${mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Sidebar Header: Brand & Collapse Toggle */}
        <div className="h-16 px-3.5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* App Icon */}
            <picture className="shrink-0 flex items-center justify-center">
              <source type="image/svg+xml" srcSet="/logo_circle.svg" />
              <img
                src="/logo_circle.png"
                alt="Xiangqi Forge Logo"
                className="w-9 h-9 object-contain shadow-md shadow-slate-900/10 dark:shadow-black/40 rounded-full shrink-0"
              />
            </picture>

            {/* Brand Title (visible only when expanded) */}
            {!isCollapsed && (
              <div className="flex flex-col min-w-0 leading-tight">
                <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white truncate">
                  Xiangqi Forge
                </span>
                <span className="text-[11px] font-chinese font-semibold text-red-600 dark:text-red-400">
                  象棋分析器
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse / Expand Button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? t('ui.sidebar.expand') : t('ui.sidebar.collapse')}
            className="hidden lg:flex w-7 h-7 rounded-lg items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          {/* Mobile Close Button */}
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t('ui.common.close')}
              data-testid="btn-mobile-close"
              className="lg:hidden w-11 h-11 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Scrollable Nav Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-2.5 flex flex-col gap-5">
          {/* Section 1: Modes de jeu */}
          <div className="flex flex-col gap-1" ref={popoverRef}>
            {!isCollapsed ? (
              <div className="relative px-2 py-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>{t('ui.sidebar.gameModes')}</span>
                {/* Backwards compatibility toggle anchor for e2e tests */}
                <button
                  type="button"
                  data-testid="game-mode-toggle"
                  onClick={() => setCollapsedPopoverMode((prev) => !prev)}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  title={t('ui.sidebar.toggleMode')}
                >
                  <Layers className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="relative flex justify-center py-1">
                {/* Collapsed Mode Popover Trigger button (has data-testid="game-mode-toggle") */}
                <button
                  type="button"
                  data-testid="game-mode-toggle"
                  onClick={() => setCollapsedPopoverMode((prev) => !prev)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                    collapsedPopoverMode
                      ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title={t('ui.sidebar.gameModes')}
                >
                  <Layers className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Quick dropdown when data-testid="game-mode-toggle" is clicked */}
            {collapsedPopoverMode && (
              <div
                className={
                  isCollapsed
                    ? 'absolute left-full top-2 ml-3 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150'
                    : 'w-full rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-md p-1.5 my-1 z-30 animate-in fade-in duration-100'
                }
              >
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700/80 mb-1">
                  {t('ui.sidebar.selectMode')}
                </div>
                <div className="flex flex-col gap-1">
                  {modeDefinitions.map((mode) => {
                    const Icon = mode.icon;
                    const isSelected = mode.id === currentMode;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        data-testid={`game-mode-option-${mode.id}`}
                        onClick={() => handleSelectModeInternal(mode.id)}
                        className={`w-full p-2 rounded-xl text-left flex items-center gap-2.5 transition-colors ${
                          isSelected
                            ? 'bg-amber-500/10 text-amber-900 dark:text-amber-200 font-bold'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? mode.activeColor
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs truncate font-semibold">{mode.title}</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {mode.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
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
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {mode.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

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
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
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
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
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
                  title={t('ui.sidebar.engineSettings')}
                >
                  <Sliders className="w-5 h-5 shrink-0" />
                </button>
                <div className="hidden group-hover:flex absolute left-full ml-2.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-xl border border-slate-700/60 z-50 pointer-events-none">
                  {t('ui.sidebar.engineSettings')}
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
                  <div className="text-xs font-bold truncate">{t('ui.sidebar.engineSettings')}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {t('ui.sidebar.engineSettingsSubtitle')}
                  </div>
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
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {t('ui.sidebar.licenseSubtitle')}
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Footer: Preferences (Language & Theme) */}
        <div className="p-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col gap-2 shrink-0">
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-2">
              <div className="relative group">
                <LanguageSelector compact dropDirection="up" />
                <div className="hidden group-hover:flex absolute left-full ml-2.5 px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs shadow-lg whitespace-nowrap z-50 pointer-events-none">
                  {t('header.language')}
                </div>
              </div>
              <div className="relative group">
                <DarkModeToggle />
                <div className="hidden group-hover:flex absolute left-full ml-2.5 px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs shadow-lg whitespace-nowrap z-50 pointer-events-none">
                  {t('header.theme')}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <LanguageSelector dropDirection="up" className="w-full" />
              </div>
              <DarkModeToggle />
            </div>
          )}
          {import.meta.env.DEV && (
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
          )}
        </div>
      </aside>
    </>
  );
};
