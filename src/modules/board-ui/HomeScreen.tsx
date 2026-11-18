/**
 * Renders the zero-scroll landing screen shared by mobile and desktop viewports.
 *
 * @remarks
 * Highlights the three primary entry points (Play vs Bot, Local 2-Player,
 * Analysis), groups secondary modes and PGN tools inside an accessible "More"
 * sheet/dialog, and exposes quick global preference triggers — all within a
 * locked `100dvh` frame that never scrolls on portrait, compact landscape, or
 * desktop screens (roadmap D11 / W-15).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  ChevronRight,
  Ellipsis,
  FlaskConical,
  Palette,
  Scale,
  Sliders,
  Sparkles,
  Swords,
  Upload,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { GameMode, HomeMoreMode, HomePrimaryMode } from '@xiangqi-forge/core/game-mode';
import { useI18n } from '../i18n';
import { DarkModeToggle } from './DarkModeToggle';
import { LanguageSelector } from './LanguageSelector';
import { ModalShell } from './ModalShell';

/** Actions invoked from the landing screen. */
export interface HomeScreenProps {
  /** Enters one of the five supported game modes. */
  readonly onSelectMode: (mode: GameMode) => void;
  /** Opens the memorable-games library modal. */
  readonly onOpenDatabase: () => void;
  /** Opens the PGN / FEN import modal. */
  readonly onOpenImport: () => void;
  /** Opens the board and piece theme selector modal. */
  readonly onOpenThemeSelector: () => void;
  /** Opens the engine settings modal. */
  readonly onOpenEngineSettings: () => void;
  /** Opens the license and source-offer modal. */
  readonly onOpenLicense: () => void;
}

interface PrimaryActionDescriptor {
  readonly mode: HomePrimaryMode;
  readonly title: string;
  readonly hint: string;
  readonly icon: LucideIcon;
  readonly emphasized: boolean;
  readonly iconBadgeClass: string;
}

interface MoreItemDescriptor {
  readonly id: HomeMoreMode | 'database' | 'import';
  readonly testId: string;
  readonly title: string;
  readonly hint: string;
  readonly icon: LucideIcon;
  readonly iconBadgeClass: string;
  readonly onActivate: () => void;
}

/** Dedicated zero-scroll application home screen (mobile portrait/landscape and desktop). */
export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectMode,
  onOpenDatabase,
  onOpenImport,
  onOpenThemeSelector,
  onOpenEngineSettings,
  onOpenLicense,
}) => {
  const { t } = useI18n();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const primaryActions: readonly PrimaryActionDescriptor[] = [
    {
      mode: 'humanVsBot',
      title: t('ui.home.playBot'),
      hint: t('ui.home.playBotHint'),
      icon: Bot,
      emphasized: true,
      iconBadgeClass: 'bg-white/20 text-white border border-white/25',
    },
    {
      mode: 'humanVsHumanLocal',
      title: t('ui.home.playLocal'),
      hint: t('ui.home.playLocalHint'),
      icon: Users,
      emphasized: false,
      iconBadgeClass:
        'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
    },
    {
      mode: 'analysis',
      title: t('ui.home.analysis'),
      hint: t('ui.home.analysisHint'),
      icon: Sparkles,
      emphasized: false,
      iconBadgeClass:
        'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/60',
    },
  ];

  const activateAndCloseMore = (action: () => void) => {
    setIsMoreOpen(false);
    action();
  };

  const moreItems: readonly MoreItemDescriptor[] = [
    {
      id: 'lab',
      testId: 'home-more-lab',
      title: t('ui.sidebar.modeLab'),
      hint: t('ui.sidebar.modeLabSubtitle'),
      icon: FlaskConical,
      iconBadgeClass:
        'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60',
      onActivate: () => activateAndCloseMore(() => onSelectMode('lab')),
    },
    {
      id: 'botVsBot',
      testId: 'home-more-botVsBot',
      title: t('ui.sidebar.modeBotVsBot'),
      hint: t('ui.sidebar.modeBotVsBotSubtitle'),
      icon: Swords,
      iconBadgeClass:
        'bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/60',
      onActivate: () => activateAndCloseMore(() => onSelectMode('botVsBot')),
    },
    {
      id: 'database',
      testId: 'home-more-database',
      title: t('ui.sidebar.memorableGames'),
      hint: t('ui.home.databaseHint'),
      icon: BookOpen,
      iconBadgeClass:
        'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
      onActivate: () => activateAndCloseMore(onOpenDatabase),
    },
    {
      id: 'import',
      testId: 'home-more-import',
      title: t('ui.sidebar.loadPgn'),
      hint: t('ui.home.importHint'),
      icon: Upload,
      iconBadgeClass:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60',
      onActivate: () => activateAndCloseMore(onOpenImport),
    },
  ];

  const utilityBtnClass =
    'w-11 h-11 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700/90 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors shadow-sm flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60';

  return (
    <div
      data-testid="home-screen"
      className="home-screen relative w-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans selection:bg-red-800 selection:text-white pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] select-none transition-colors duration-150"
    >
      {/* Subtle decorative radial warmth — pure CSS, zero SVG filters */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[34rem] h-[22rem] rounded-full bg-red-500/[0.06] dark:bg-red-500/[0.09] blur-3xl" />
      </div>

      {/* Top quick-preferences bar: every control is a 44×44 px touch target and fits within 320 px */}
      <header className="relative z-20 shrink-0 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <LanguageSelector compact touchTarget dropDirection="down" />

        <nav aria-label={t('ui.home.utilitiesLabel')} className="flex items-center gap-1.5">
          <DarkModeToggle className="w-11 h-11" />

          <button
            type="button"
            data-testid="home-btn-theme"
            onClick={onOpenThemeSelector}
            aria-label={t('ui.home.boardTheme')}
            title={t('ui.home.boardTheme')}
            className={utilityBtnClass}
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            type="button"
            data-testid="home-btn-engine-settings"
            onClick={onOpenEngineSettings}
            aria-label={t('ui.sidebar.engineSettings')}
            title={t('ui.sidebar.engineSettings')}
            className={utilityBtnClass}
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button
            type="button"
            data-testid="home-btn-license"
            onClick={onOpenLicense}
            aria-label={t('ui.sidebar.license')}
            title={t('ui.sidebar.license')}
            className={utilityBtnClass}
          >
            <Scale className="w-4 h-4" />
          </button>
        </nav>
      </header>

      {/* Main hub: single-column stack in portrait/desktop, balanced two-column grid on short mobile landscape */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-4 sm:px-6 pb-3">
        <div className="home-hub w-full max-w-md flex flex-col items-center gap-5 sm:gap-6">
          {/* Brand identity block */}
          <div className="home-hero flex flex-col items-center text-center gap-2">
            <picture className="shrink-0 flex items-center justify-center">
              <source type="image/svg+xml" srcSet="/logo_circle.svg" />
              <img
                src="/logo_circle.png"
                alt="Xiangqi Forge"
                className="home-logo w-14 h-14 sm:w-16 sm:h-16 object-contain rounded-full shadow-lg shadow-slate-900/15 dark:shadow-black/50 ring-1 ring-slate-200/80 dark:ring-slate-800"
              />
            </picture>

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                Xiangqi Forge
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug max-w-xs">
                {t('ui.home.tagline')}
              </p>
            </div>
          </div>

          {/* Primary 3-mode launcher + secondary "More" trigger */}
          <div
            role="group"
            aria-label={t('ui.home.primaryActionsLabel')}
            className="home-actions w-full flex flex-col gap-2.5 sm:gap-3"
          >
            {primaryActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.mode}
                  type="button"
                  data-testid={`home-action-${action.mode}`}
                  onClick={() => onSelectMode(action.mode)}
                  className={`home-action-card group w-full min-h-14 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl flex items-center gap-3 text-left transition-all active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-600 dark:focus-visible:ring-offset-slate-950 ${
                    action.emphasized
                      ? 'bg-red-700 hover:bg-red-800 dark:bg-red-700 dark:hover:bg-red-600 text-white shadow-lg shadow-red-900/20 dark:shadow-black/40 border border-red-800/40 dark:border-red-500/40'
                      : 'bg-white hover:bg-slate-100/90 dark:bg-slate-900 dark:hover:bg-slate-800/90 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md dark:shadow-black/30'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${action.iconBadgeClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>

                  <span className="flex-1 min-w-0">
                    <span className="block text-sm sm:text-base font-extrabold tracking-tight truncate">
                      {action.title}
                    </span>
                    <span
                      className={`home-action-hint block text-xs truncate ${
                        action.emphasized ? 'text-red-50' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {action.hint}
                    </span>
                  </span>

                  <ChevronRight
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                      action.emphasized ? 'text-red-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                </button>
              );
            })}

            <button
              type="button"
              data-testid="home-btn-more"
              aria-haspopup="dialog"
              aria-expanded={isMoreOpen}
              onClick={() => setIsMoreOpen(true)}
              className="home-more-btn w-full min-h-11 px-4 py-2 rounded-xl bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-900/80 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300/80 dark:border-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <Ellipsis className="w-4 h-4 shrink-0" />
              <span>{t('ui.home.more')}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Secondary modes & PGN tools sheet/dialog */}
      <ModalShell
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        testId="home-more-modal"
        labelledBy="home-more-title"
        describedBy="home-more-subtitle"
        align="responsive"
        panelClassName="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 shadow-2xl flex flex-col gap-3 text-slate-800 dark:text-slate-100 max-h-[90dvh] overflow-y-auto modal-scroll"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="home-more-title"
              className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              {t('ui.home.moreTitle')}
            </h2>
            <p
              id="home-more-subtitle"
              className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug"
            >
              {t('ui.home.moreSubtitle')}
            </p>
          </div>

          <button
            type="button"
            data-testid="home-more-close"
            onClick={() => setIsMoreOpen(false)}
            aria-label={t('ui.common.close')}
            title={t('ui.common.close')}
            className="w-11 h-11 -mt-1 -mr-1 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {moreItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={item.testId}
                onClick={item.onActivate}
                className="group w-full min-h-14 px-3.5 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-950/70 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-left transition-colors active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconBadgeClass}`}
                >
                  <Icon className="w-5 h-5" />
                </span>

                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </span>
                  <span className="block text-xs text-slate-600 dark:text-slate-300 truncate">
                    {item.hint}
                  </span>
                </span>

                <ChevronRight
                  aria-hidden="true"
                  className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform group-hover:translate-x-0.5"
                />
              </button>
            );
          })}
        </div>
      </ModalShell>
    </div>
  );
};
