/**
 * Renders the zero-scroll landing screen shared by mobile and desktop viewports.
 *
 * @remarks
 * Highlights the three primary entry points (Play vs Bot, Laboratory, Analysis),
 * groups secondary modes (Local 2-Player, Bot vs Bot) and PGN tools inside an
 * accessible "More" sheet/dialog, and exposes quick global preference triggers —
 * all within a locked `100dvh` frame that never scrolls on portrait, compact
 * landscape, or desktop screens (roadmap D11 / W-15 and `docs/design/design-system.md`).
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
  SlidersHorizontal,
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

/**
 * Pure vector calligraphic backdrop (cinnabar brush sweeps, misty Shan Shui
 * mountains & pagoda, and bottom ink-ribbon wave) with zero SVG filters.
 */
const HomeBackdrop: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    {/* Soft central paper / night-sky halo behind medallion & title */}
    <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-[36rem] h-[28rem] rounded-full bg-[radial-gradient(circle,rgba(255,253,249,0.92)_0%,rgba(250,246,238,0)_72%)] dark:bg-[radial-gradient(circle,rgba(30,41,59,0.45)_0%,rgba(11,17,30,0)_72%)]" />

    {/* Top-left cinnabar calligraphic brush sweep */}
    <svg
      viewBox="0 0 360 360"
      className="absolute -top-6 -left-6 w-56 h-56 sm:w-72 sm:h-72 opacity-90 dark:opacity-85"
      fill="none"
    >
      <defs>
        <linearGradient id="xf-brush-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="55%" stopColor="#C81D24" />
          <stop offset="100%" stopColor="#991B1B" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <path
        d="M-12,-10 L215,-10 C150,42 96,104 54,184 C32,226 16,274 2,326 L-12,326 Z"
        fill="url(#xf-brush-top)"
      />
      <path
        d="M206,-8 C142,46 88,112 46,192 C32,218 22,246 14,274"
        stroke="#B91C1C"
        strokeWidth="4"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
      <path
        d="M234,-4 C172,44 124,98 84,162"
        stroke="#DC2626"
        strokeWidth="2"
        strokeOpacity="0.35"
        strokeLinecap="round"
      />
    </svg>

    {/* Misty Shan Shui mountains & pagoda behind the hero */}
    <svg
      viewBox="0 0 800 420"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-x-0 top-10 sm:top-8 w-full h-[22rem] sm:h-[26rem]"
      fill="none"
    >
      <defs>
        <linearGradient id="xf-mtn-far-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CFC7BA" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#FAF6EE" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="xf-mtn-mid-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BEB5A6" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FAF6EE" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="xf-mtn-far-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E293B" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0B111E" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="xf-mtn-mid-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#27354D" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#0B111E" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Light mode mountain layers */}
      <g className="dark:hidden">
        <path
          d="M0,185 Q75,115 155,152 T315,120 T485,158 T650,118 T800,165 L800,360 L0,360 Z"
          fill="url(#xf-mtn-far-light)"
        />
        <path
          d="M0,240 Q95,180 188,215 T360,205 T545,222 T710,165 L800,205 L800,390 L0,390 Z"
          fill="url(#xf-mtn-mid-light)"
        />
        {/* Pagoda silhouette on right slope */}
        <g transform="translate(612, 128)" fill="#8F887D" opacity="0.65">
          <path d="M22,0 L24,10 L20,10 Z" />
          <path d="M9,14 Q22,18 35,14 L30,22 L14,22 Z" />
          <rect x="15" y="22" width="14" height="10" />
          <path d="M5,32 Q22,37 39,32 L33,41 L11,41 Z" />
          <rect x="13" y="41" width="18" height="12" />
          <path d="M1,53 Q22,59 43,53 L36,63 L8,63 Z" />
          <rect x="10" y="63" width="24" height="18" />
        </g>
      </g>

      {/* Dark mode mountain layers + warmly lit pagoda */}
      <g className="hidden dark:inline">
        <path
          d="M0,185 Q75,115 155,152 T315,120 T485,158 T650,118 T800,165 L800,360 L0,360 Z"
          fill="url(#xf-mtn-far-dark)"
        />
        <path
          d="M0,240 Q95,180 188,215 T360,205 T545,222 T710,165 L800,205 L800,390 L0,390 Z"
          fill="url(#xf-mtn-mid-dark)"
        />
        <g transform="translate(612, 128)">
          <g fill="#0F172A">
            <path d="M22,0 L24,10 L20,10 Z" />
            <path d="M9,14 Q22,18 35,14 L30,22 L14,22 Z" />
            <rect x="15" y="22" width="14" height="10" />
            <path d="M5,32 Q22,37 39,32 L33,41 L11,41 Z" />
            <rect x="13" y="41" width="18" height="12" />
            <path d="M1,53 Q22,59 43,53 L36,63 L8,63 Z" />
            <rect x="10" y="63" width="24" height="18" />
          </g>
          {/* Tiny warm lantern windows */}
          <g fill="#F59E0B" opacity="0.88">
            <rect x="19" y="25" width="2" height="4" rx="0.5" />
            <rect x="23" y="25" width="2" height="4" rx="0.5" />
            <rect x="17" y="45" width="2.5" height="4.5" rx="0.5" />
            <rect x="21" y="45" width="2.5" height="4.5" rx="0.5" />
            <rect x="25" y="45" width="2.5" height="4.5" rx="0.5" />
            <rect x="15" y="67" width="3" height="5" rx="0.5" />
            <rect x="20.5" y="67" width="3" height="5" rx="0.5" />
            <rect x="26" y="67" width="3" height="5" rx="0.5" />
          </g>
        </g>
      </g>
    </svg>

    {/* Bottom decorative ink wave + cinnabar ribbon */}
    <svg
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
      className="absolute inset-x-0 bottom-0 w-full h-12 sm:h-16"
      fill="none"
    >
      <defs>
        <linearGradient id="xf-wave-red" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B91C1C" />
          <stop offset="55%" stopColor="#C81D24" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>
      {/* Subtle misty base curve */}
      <path
        d="M0,76 C280,104 540,94 820,66 C980,50 1100,48 1200,56 L1200,120 L0,120 Z"
        className="fill-[#E9E2D5]/75 dark:fill-[#11192A]/85"
      />
      {/* Cinnabar red brush ribbon */}
      <path
        d="M360,120 C620,96 860,64 1200,42 L1200,72 C900,88 680,108 470,120 Z"
        fill="url(#xf-wave-red)"
      />
      {/* Deep ink foreground wave */}
      <path
        d="M0,84 C230,96 420,108 660,108 C880,108 1040,92 1200,72 L1200,120 L0,120 Z"
        className="fill-[#0F172A] dark:fill-[#070B14]"
      />
    </svg>
  </div>
);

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
    },
    {
      mode: 'lab',
      title: t('ui.sidebar.modeLab'),
      hint: t('ui.sidebar.modeLabSubtitle'),
      icon: FlaskConical,
      emphasized: false,
    },
    {
      mode: 'analysis',
      title: t('ui.home.analysis'),
      hint: t('ui.home.analysisHint'),
      icon: Sparkles,
      emphasized: false,
    },
  ];

  const activateAndCloseMore = (action: () => void) => {
    setIsMoreOpen(false);
    action();
  };

  const moreItems: readonly MoreItemDescriptor[] = [
    {
      id: 'humanVsHumanLocal',
      testId: 'home-more-humanVsHumanLocal',
      title: t('ui.home.playLocal'),
      hint: t('ui.home.playLocalHint'),
      icon: Users,
      iconBadgeClass:
        'bg-[#FDF0DA] text-[#0F172A] border border-[#F3DFBE] dark:bg-[#FDE6C4] dark:text-[#0F172A] dark:border-[#F5D6A7]',
      onActivate: () => activateAndCloseMore(() => onSelectMode('humanVsHumanLocal')),
    },
    {
      id: 'botVsBot',
      testId: 'home-more-botVsBot',
      title: t('ui.sidebar.modeBotVsBot'),
      hint: t('ui.sidebar.modeBotVsBotSubtitle'),
      icon: Swords,
      iconBadgeClass:
        'bg-violet-100 text-violet-900 border border-violet-200 dark:bg-violet-950/80 dark:text-violet-200 dark:border-violet-800/60',
      onActivate: () => activateAndCloseMore(() => onSelectMode('botVsBot')),
    },
    {
      id: 'database',
      testId: 'home-more-database',
      title: t('ui.sidebar.memorableGames'),
      hint: t('ui.home.databaseHint'),
      icon: BookOpen,
      iconBadgeClass:
        'bg-amber-100 text-amber-900 border border-amber-200 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800/60',
      onActivate: () => activateAndCloseMore(onOpenDatabase),
    },
    {
      id: 'import',
      testId: 'home-more-import',
      title: t('ui.sidebar.loadPgn'),
      hint: t('ui.home.importHint'),
      icon: Upload,
      iconBadgeClass:
        'bg-emerald-100 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-800/60',
      onActivate: () => activateAndCloseMore(onOpenImport),
    },
  ];

  const segmentedBtnClass =
    'w-11 h-11 flex items-center justify-center shrink-0 text-[#0F172A] dark:text-slate-100 hover:bg-[#F5EFE4] dark:hover:bg-[#1E293B] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-600';

  return (
    <div
      data-testid="home-screen"
      className="home-screen relative w-full flex flex-col bg-gradient-to-b from-[#FAF6EE] to-[#F4EDE0] dark:from-[#0B111E] dark:to-[#070B14] text-[#0F172A] dark:text-slate-100 font-sans selection:bg-red-800 selection:text-white pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] select-none transition-colors duration-150"
    >
      <HomeBackdrop />

      {/* Top quick-preferences bar: pill language trigger + unified segmented utility bar */}
      <header className="relative z-20 shrink-0 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <LanguageSelector
          compact
          touchTarget
          showChevronInCompact
          dropDirection="down"
          triggerClassName="rounded-full bg-[#FFFDF9]/95 hover:bg-white dark:bg-[#141C2B]/90 dark:hover:bg-[#1A2436] text-[#0F172A] dark:text-slate-100 border border-[#E6DDD0] dark:border-[#2A3548] shadow-[0_2px_10px_rgba(15,23,42,0.06)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />

        <nav
          aria-label={t('ui.home.utilitiesLabel')}
          className="flex items-center rounded-full overflow-hidden bg-[#FFFDF9]/95 dark:bg-[#141C2B]/90 border border-[#E6DDD0] dark:border-[#2A3548] divide-x divide-[#E6DDD0] dark:divide-[#2A3548] shadow-[0_2px_10px_rgba(15,23,42,0.06)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        >
          <DarkModeToggle variant="homeSegmented" />

          <button
            type="button"
            data-testid="home-btn-theme"
            onClick={onOpenThemeSelector}
            aria-label={t('ui.home.boardTheme')}
            title={t('ui.home.boardTheme')}
            className={segmentedBtnClass}
          >
            <Palette className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            data-testid="home-btn-engine-settings"
            onClick={onOpenEngineSettings}
            aria-label={t('ui.sidebar.engineSettings')}
            title={t('ui.sidebar.engineSettings')}
            className={segmentedBtnClass}
          >
            <SlidersHorizontal className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            data-testid="home-btn-license"
            onClick={onOpenLicense}
            aria-label={t('ui.sidebar.license')}
            title={t('ui.sidebar.license')}
            className={segmentedBtnClass}
          >
            <Scale className="w-[18px] h-[18px]" />
          </button>
        </nav>
      </header>

      {/* Main hub: single-column stack in portrait/desktop, balanced two-column grid on short mobile landscape */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-4 sm:px-6 pb-4">
        <div className="home-hub w-full max-w-md flex flex-col items-center gap-4 sm:gap-5">
          {/* Brand identity block */}
          <div className="home-hero flex flex-col items-center text-center gap-2.5">
            <picture className="shrink-0 flex items-center justify-center">
              <source type="image/svg+xml" srcSet="/logo_circle.svg" />
              <img
                src="/logo_circle.png"
                alt="Xiangqi Forge"
                className="home-logo w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem] object-contain rounded-full shadow-[0_8px_24px_rgba(15,23,42,0.14)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.55)] ring-1 ring-[#E8DFD1] dark:ring-white/10"
              />
            </picture>

            <div className="space-y-1">
              <h1 className="text-[1.75rem] sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white leading-tight">
                Xiangqi Forge
              </h1>
              <p className="text-xs sm:text-sm text-[#3F4652] dark:text-slate-300 leading-snug max-w-xs">
                {t('ui.home.tagline')}
              </p>
            </div>

            {/* Ornamental cinnabar diamond divider */}
            <div
              aria-hidden="true"
              className="home-divider flex items-center justify-center gap-3 w-44 sm:w-52 pt-0.5"
            >
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#CFC6B8] dark:to-slate-600" />
              <span className="w-2 h-2 rotate-45 bg-[#C81D24] dark:bg-[#EF4444] shrink-0" />
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#CFC6B8] dark:to-slate-600" />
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
                  className={`home-action-card group relative overflow-hidden w-full min-h-14 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl flex items-center gap-3 text-left transition-all active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-600 dark:focus-visible:ring-offset-[#0B111E] ${
                    action.emphasized
                      ? 'bg-gradient-to-r from-[#DC2626] via-[#C81D24] to-[#B80D14] hover:from-[#EF4444] hover:to-[#C81D24] text-white shadow-[0_10px_24px_-6px_rgba(185,28,28,0.38)] dark:shadow-[0_12px_28px_-6px_rgba(185,28,28,0.48)] border border-[#B91C1C]/40 dark:border-red-400/25'
                      : 'bg-[#FFFDF9]/95 hover:bg-white dark:bg-[#141C2B]/90 dark:hover:bg-[#1A2436] text-[#0F172A] dark:text-white border border-[#E6DDD0] dark:border-[#263145] shadow-[0_4px_14px_rgba(15,23,42,0.05)] hover:shadow-[0_6px_18px_rgba(15,23,42,0.08)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.35)]'
                  }`}
                >
                  {action.emphasized && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[linear-gradient(125deg,transparent_20%,rgba(255,255,255,0.08)_50%,transparent_80%)]"
                    />
                  )}

                  <span
                    className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      action.emphasized
                        ? 'bg-black/15 text-white border border-white/15'
                        : 'bg-[#FDF0DA] text-[#0F172A] border border-[#F3DFBE] dark:bg-[#FDE6C4] dark:text-[#0F172A] dark:border-[#F5D6A7]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>

                  {action.emphasized && (
                    <span
                      aria-hidden="true"
                      className="relative z-10 w-px h-8 bg-white/25 shrink-0"
                    />
                  )}

                  <span className="relative z-10 flex-1 min-w-0">
                    <span className="block text-sm sm:text-base font-bold tracking-tight truncate">
                      {action.title}
                    </span>
                    <span
                      className={`home-action-hint block text-xs truncate ${
                        action.emphasized ? 'text-red-50' : 'text-[#475569] dark:text-slate-300'
                      }`}
                    >
                      {action.hint}
                    </span>
                  </span>

                  <ChevronRight
                    aria-hidden="true"
                    className={`relative z-10 w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                      action.emphasized ? 'text-white/90' : 'text-[#475569] dark:text-slate-400'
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
              className="home-more-btn w-full min-h-11 px-4 py-2.5 rounded-2xl bg-[#EDE6DA]/90 hover:bg-[#E5DDD0] dark:bg-[#141C2B]/85 dark:hover:bg-[#1B2538] text-[#0F172A] dark:text-slate-100 border border-[#DDD3C3] dark:border-[#283449] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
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
        panelClassName="bg-[#FFFDF9] dark:bg-[#0F172A] border border-[#E6DDD0] dark:border-[#263145] rounded-t-3xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 shadow-2xl flex flex-col gap-3 text-[#0F172A] dark:text-slate-100 max-h-[90dvh] overflow-y-auto modal-scroll"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="home-more-title"
              className="text-base font-extrabold tracking-tight text-[#0F172A] dark:text-white"
            >
              {t('ui.home.moreTitle')}
            </h2>
            <p
              id="home-more-subtitle"
              className="text-xs text-[#475569] dark:text-slate-300 mt-0.5 leading-snug"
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
            className="w-11 h-11 -mt-1 -mr-1 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-[#F4EDE0] dark:hover:bg-slate-800 transition-colors shrink-0"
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
                className="group w-full min-h-14 px-3.5 py-2.5 rounded-2xl bg-[#FAF6EE] hover:bg-[#F4EDE0] dark:bg-[#141C2B]/80 dark:hover:bg-[#1C273B] border border-[#E6DDD0] dark:border-[#263145] flex items-center gap-3 text-left transition-colors active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.iconBadgeClass}`}
                >
                  <Icon className="w-5 h-5" />
                </span>

                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold text-[#0F172A] dark:text-white truncate">
                    {item.title}
                  </span>
                  <span className="block text-xs text-[#475569] dark:text-slate-300 truncate">
                    {item.hint}
                  </span>
                </span>

                <ChevronRight
                  aria-hidden="true"
                  className="w-4 h-4 text-[#475569] dark:text-slate-400 shrink-0 transition-transform group-hover:translate-x-0.5"
                />
              </button>
            );
          })}
        </div>
      </ModalShell>
    </div>
  );
};
