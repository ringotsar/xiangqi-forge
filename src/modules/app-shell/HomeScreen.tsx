/**
 * Renders the zero-scroll landing screen shared by mobile and desktop viewports.
 *
 * @remarks
 * Highlights the three primary entry points (Play vs Bot, Laboratory, Analysis),
 * groups secondary modes (Local 2-Player, Bot vs Bot) and PGN tools inside an
 * accessible "More" sheet/dialog, and exposes quick global preference triggers —
 * all within a locked `100dvh` frame that never scrolls on portrait, compact
 * landscape, or desktop screens (roadmap D11 / W-15 and `apps/design-system/`).
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import {
  Bot,
  Ellipsis,
  FlaskConical,
  Laptop,
  Moon,
  Sparkles,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { GameMode, HomePrimaryMode } from '@xiangqi-forge/core/game-mode';
import { useI18n } from '../i18n';
import type { SuspendedHumanVsBotPersona } from '../solo-game/human-vs-bot-match-storage';
import { HomeWordmark } from '../board-ui/HomeWordmark';
import { HomeMoreSheet } from './HomeMoreSheet';
import { LanguageSelector } from '../board-ui/LanguageSelector';
import { THEME_OPTIONS, useTheme, type ThemeMode } from '../theme';
import { Button, FOCUS_OUTLINE_CLASS, LOGO_SVG_URL, SegmentedControl } from '@xiangqi-forge/ui';

const HOME_THEME_ICONS: Record<ThemeMode, LucideIcon> = {
  system: Laptop,
  light: Sun,
  dark: Moon,
};

/** Actions invoked from the landing screen. */
export interface HomeScreenProps {
  /** Enters one of the five supported game modes. */
  readonly onSelectMode: (mode: GameMode) => void;
  /** Opens the memorable-games library modal. */
  readonly onOpenDatabase: () => void;
  /** Opens the PGN / FEN import modal. */
  readonly onOpenImport: () => void;
  /** Persona whose just-saved match shows the saved toast, when any. */
  readonly savedNoticePersona?: SuspendedHumanVsBotPersona | null | undefined;
  /** Discards the just-saved match (toast Supprimer); the app stays home. */
  readonly onDiscardSavedNotice?: (() => void) | undefined;
  /** Dismisses the saved toast without resuming. */
  readonly onDismissSavedNotice?: (() => void) | undefined;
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
  savedNoticePersona,
  onDiscardSavedNotice,
  onDismissSavedNotice,
  onOpenSettings,
  onOpenLicense,
}) => {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  // The saved-match toast stays about five seconds, then leaves the save in place.
  useEffect(() => {
    if (!savedNoticePersona) return;
    const timer = globalThis.setTimeout(() => onDismissSavedNotice?.(), 5_000);
    return () => globalThis.clearTimeout(timer);
  }, [savedNoticePersona, onDismissSavedNotice]);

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

  return (
    <div
      data-testid="home-screen"
      className="home-screen relative w-full flex flex-col bg-gradient-to-b from-surface-paper to-surface-paper-end text-text-primary font-sans selection:bg-red-800 selection:text-white pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] select-none transition-colors duration-150"
    >
      <HomeBackdrop />

      <header className="relative z-20 shrink-0 px-3 sm:px-5 py-2.5 flex items-center justify-end gap-2 max-w-5xl w-full mx-auto">
        <SegmentedControl<ThemeMode>
          shape="pill"
          testId="dark-mode-toggle"
          ariaLabel={t('header.selectTheme')}
          value={theme}
          onValueChange={setTheme}
          className="shrink-0"
          options={THEME_OPTIONS.map((option) => {
            const OptionIcon = HOME_THEME_ICONS[option.mode];
            return {
              value: option.mode,
              label: t(option.labelKey),
              testId: `theme-option-${option.mode}`,
              icon: <OptionIcon className="w-4 h-4 shrink-0" aria-hidden="true" />,
            };
          })}
        />
        <LanguageSelector
          compact
          touchTarget
          showChevronInCompact
          dropDirection="down"
          dropdownAlign="right"
          triggerClassName="rounded-full bg-surface-card/95 hover:bg-surface-card-hover dark:bg-surface-card/90 text-text-primary border border-border-warm-strong shadow-[0_2px_10px_rgba(15,23,42,0.06)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
      </header>

      {/* Main hub: single-column stack in portrait/desktop, balanced two-column grid on short mobile landscape */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-4 sm:px-6 pb-4">
        <div className="home-hub w-full max-w-md flex flex-col items-center gap-4 sm:gap-5">
          {/* Brand identity block */}
          <div className="home-hero flex flex-col items-center text-center gap-2.5">
            <img
              src={LOGO_SVG_URL}
              alt="Xiangqi Forge"
              className="home-logo w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem] object-contain rounded-full shadow-[0_8px_24px_rgba(15,23,42,0.14)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.55)] ring-1 ring-border-warm dark:ring-white/10 shrink-0"
            />

            <div className="space-y-1">
              <h1 className="text-[1.75rem] sm:text-3xl leading-none font-extrabold tracking-tight text-text-primary">
                <span className="sr-only">Xiangqi Forge</span>
                <HomeWordmark />
              </h1>
              <p className="text-xs sm:text-sm text-text-accroche leading-snug min-h-[2.75em] max-w-xs">
                {t('ui.home.tagline')}
              </p>
            </div>

            {/* Ornamental cinnabar diamond divider */}
            <div
              aria-hidden="true"
              className="home-divider flex items-center justify-center gap-3 w-44 sm:w-52 pt-0.5"
            >
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-border-warm dark:to-slate-600" />
              <span className="w-2 h-2 rotate-45 bg-brand-accent shrink-0" />
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-border-warm dark:to-slate-600" />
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
                <Button
                  key={action.mode}
                  variant={action.emphasized ? 'primary' : 'secondary'}
                  shape="card"
                  data-testid={`home-action-${action.mode}`}
                  onClick={() => onSelectMode(action.mode)}
                  className="home-action-card group"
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
                        : 'bg-surface-badge-warm text-slate-900 border border-border-badge-warm'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>

                  <span className="relative z-10 flex-1 min-w-0">
                    <span className="block text-lg leading-snug font-bold tracking-tight truncate">
                      {action.title}
                    </span>
                    <span
                      className={`home-action-hint block text-xs truncate ${
                        action.emphasized ? 'text-red-50' : 'text-text-secondary'
                      }`}
                    >
                      {action.hint}
                    </span>
                  </span>
                </Button>
              );
            })}

            <Button
              variant="discreet"
              shape="pill"
              data-testid="home-btn-more"
              aria-haspopup="dialog"
              aria-expanded={isMoreOpen}
              onClick={() => setIsMoreOpen(true)}
              className="home-more-btn w-full"
            >
              <Ellipsis className="w-4 h-4 shrink-0" />
              <span>{t('ui.home.more')}</span>
            </Button>
          </div>
        </div>
      </main>

      <HomeMoreSheet
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        onSelectMode={onSelectMode}
        onOpenDatabase={onOpenDatabase}
        onOpenImport={onOpenImport}
        onOpenSettings={onOpenSettings}
        onOpenLicense={onOpenLicense}
      />

      {savedNoticePersona && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div
            role="status"
            data-testid="home-saved-toast"
            className="pointer-events-auto flex items-center gap-2 rounded-xl border border-border-warm-strong bg-surface-sheet py-1 pr-1 pl-4 shadow-xl"
          >
            <span className="text-sm font-bold text-text-primary">{t('ui.board.savedNotice')}</span>
            <button
              type="button"
              data-testid="home-saved-toast-discard"
              onClick={onDiscardSavedNotice}
              className={`min-h-11 px-2 text-sm font-bold text-brand-cinnabar ${FOCUS_OUTLINE_CLASS}`}
            >
              {t('ui.board.savedDiscard')}
            </button>
            <button
              type="button"
              aria-label={t('ui.common.close')}
              onClick={onDismissSavedNotice}
              className={`flex min-h-11 min-w-11 items-center justify-center text-text-secondary ${FOCUS_OUTLINE_CLASS}`}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
