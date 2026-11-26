/**
 * Renders the zero-scroll landing screen shared by mobile and desktop viewports.
 *
 * @remarks
 * Highlights the three primary entry points (Play vs Bot, Laboratory, Analysis),
 * groups secondary modes (Local 2-Player, Bot vs Bot) and PGN tools inside an
 * accessible "More" sheet/dialog, and exposes quick global preference triggers —
 * all within a locked `100dvh` frame that never scrolls on portrait, compact
 * landscape, or desktop screens (roadmap D11 / W-15 and `docs/reference/design-system.html`).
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
import { DarkModeToggle } from '../board-ui/DarkModeToggle';
import { HomeWordmark } from '../board-ui/HomeWordmark';
import { LanguageSelector } from '../board-ui/LanguageSelector';
import { ModalShell } from '../ui-primitives';

/** Actions invoked from the landing screen. */
export interface HomeScreenProps {
  /** Enters one of the five supported game modes. */
  readonly onSelectMode: (mode: GameMode) => void;
  /** Opens the memorable-games library modal. */
  readonly onOpenDatabase: () => void;
  /** Opens the PGN / FEN import modal. */
  readonly onOpenImport: () => void;
  /** Opens the general settings dialog. */
  readonly onResumeSolo?: (() => boolean) | undefined;
  readonly onOpenSettings: () => void;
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
  readonly id: HomeMoreMode | 'database' | 'import' | 'settings' | 'license';
  readonly testId: string;
  readonly title: string;
  readonly hint: string;
  readonly icon: LucideIcon;
  readonly iconBadgeClass: string;
  readonly onActivate: () => void;
}

/**
 * Full-bleed painted backdrop: a portrait image on small screens and a landscape
 * image from the `lg` breakpoint, each with a light and a dark variant.
 *
 * @remarks
 * Light and dark images share the same composition, so the pagoda keeps its
 * position when the theme changes. `cover` with a centred position keeps that
 * composition on every viewport. Only the background of the matching variant is
 * requested by the browser. The served files live in `public/images/home-backdrop/`; their PNG
 * sources and provenance record sit outside `public/`, in `assets-src/home-backdrop/`, so that they
 * are never published.
 */
const HOME_BACKDROP_CLASS = [
  'bg-cover bg-center bg-no-repeat',
  "bg-[url('/images/home-backdrop/xiangqi_forge_fond_clair_mobile_1080x1920.webp')]",
  "dark:bg-[url('/images/home-backdrop/xiangqi_forge_fond_sombre_mobile_1080x1920.webp')]",
  "lg:bg-[url('/images/home-backdrop/xiangqi_forge_fond_clair_1920x1080.webp')]",
  "lg:dark:bg-[url('/images/home-backdrop/xiangqi_forge_fond_sombre_1920x1080.webp')]",
].join(' ');

const HomeBackdrop: React.FC = () => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute inset-0 overflow-hidden ${HOME_BACKDROP_CLASS}`}
  />
);

/** Dedicated zero-scroll application home screen (mobile portrait/landscape and desktop). */
export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectMode,
  onOpenDatabase,
  onOpenImport,
  onResumeSolo,
  onOpenSettings,
  onOpenLicense,
}) => {
  const { t } = useI18n();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [resumeFailed, setResumeFailed] = useState(false);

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
    {
      id: 'settings',
      testId: 'home-more-settings',
      title: t('ui.sidebar.generalSettings'),
      hint: '',
      icon: SlidersHorizontal,
      iconBadgeClass: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100',
      onActivate: () => activateAndCloseMore(onOpenSettings),
    },
    {
      id: 'license',
      testId: 'home-more-license',
      title: t('ui.sidebar.license'),
      hint: '',
      icon: Scale,
      iconBadgeClass: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100',
      onActivate: () => activateAndCloseMore(onOpenLicense),
    },
  ];

  return (
    <div
      data-testid="home-screen"
      className="home-screen relative w-full flex flex-col bg-gradient-to-b from-[#FAF6EE] to-[#F4EDE0] dark:from-[#0B111E] dark:to-[#070B14] text-[#0F172A] dark:text-slate-100 font-sans selection:bg-red-800 selection:text-white pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] select-none transition-colors duration-150"
    >
      <HomeBackdrop />

      <header className="relative z-20 shrink-0 px-3 sm:px-5 py-2.5 flex items-center justify-end gap-2 max-w-5xl w-full mx-auto">
        <DarkModeToggle
          variant="homeSegmented"
          className="rounded-full border border-[#E6DDD0] bg-[#FFFDF9]/95 dark:border-[#2A3548] dark:bg-[#141C2B]/90"
        />
        <LanguageSelector
          compact
          touchTarget
          showChevronInCompact
          dropDirection="down"
          dropdownAlign="right"
          triggerClassName="rounded-full bg-[#FFFDF9]/95 hover:bg-white dark:bg-[#141C2B]/90 dark:hover:bg-[#1A2436] text-[#0F172A] dark:text-slate-100 border border-[#E6DDD0] dark:border-[#2A3548] shadow-[0_2px_10px_rgba(15,23,42,0.06)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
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
              <h1 className="text-[1.75rem] sm:text-3xl leading-none font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                <span className="sr-only">Xiangqi Forge</span>
                <HomeWordmark />
              </h1>
              <p className="text-xs sm:text-sm text-[#3F4652] dark:text-slate-300 leading-snug min-h-[2.75em] max-w-xs">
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
          {onResumeSolo && (
            <button
              type="button"
              data-testid="home-resume-solo"
              className="min-h-11 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white focus-visible:ring-2 focus-visible:ring-emerald-500"
              onClick={() => {
                if (onResumeSolo()) setIsMoreOpen(false);
                else setResumeFailed(true);
              }}
            >
              {t('ui.home.resumeSolo')}
            </button>
          )}
          {resumeFailed && <p role="alert">{t('ui.home.resumeSoloError')}</p>}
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
                  {item.hint && (
                    <span className="block text-xs text-[#475569] dark:text-slate-300 truncate">
                      {item.hint}
                    </span>
                  )}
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
