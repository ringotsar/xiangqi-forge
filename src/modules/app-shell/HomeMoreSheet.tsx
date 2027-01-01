/**
 * Accessible "More" sheet/dialog of the landing screen.
 *
 * @remarks
 * Groups the secondary modes (Local 2-Player, Bot vs Bot) and the PGN tools
 * (memorable games, import, settings, license). Extracted from
 * `HomeScreen.tsx` verbatim (issue #356, lot 9): activating an item closes
 * the sheet first, then runs the action.
 *
 * @packageDocumentation
 */
import React from 'react';
import {
  BookOpen,
  Scale,
  SlidersHorizontal,
  Swords,
  Upload,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { GameMode, HomeMoreMode } from '@xiangqi-forge/core/game-mode';
import { useI18n } from '../i18n';
import { Button, IconButton, ModalShell } from '@xiangqi-forge/ui';

interface MoreItemDescriptor {
  readonly id: HomeMoreMode | 'database' | 'import' | 'settings' | 'license';
  readonly testId: string;
  readonly title: string;
  readonly hint: string;
  readonly icon: LucideIcon;
  readonly iconBadgeClass: string;
  readonly onActivate: () => void;
}

/** Props of the landing screen "More" sheet. */
export interface HomeMoreSheetProps {
  /** Whether the sheet is visible. */
  readonly isOpen: boolean;
  /** Closes the sheet. */
  readonly onClose: () => void;
  /** Enters one of the supported game modes. */
  readonly onSelectMode: (mode: GameMode) => void;
  /** Opens the memorable-games library modal. */
  readonly onOpenDatabase: () => void;
  /** Opens the PGN / FEN import modal. */
  readonly onOpenImport: () => void;
  /** Opens the general settings modal. */
  readonly onOpenSettings: () => void;
  /** Opens the license and source-offer modal. */
  readonly onOpenLicense: () => void;
}

/** Secondary modes and tools sheet of the landing screen. */
export const HomeMoreSheet: React.FC<HomeMoreSheetProps> = ({
  isOpen,
  onClose,
  onSelectMode,
  onOpenDatabase,
  onOpenImport,
  onOpenSettings,
  onOpenLicense,
}) => {
  const { t } = useI18n();

  const activateAndCloseMore = (action: () => void) => {
    onClose();
    action();
  };

  const moreItems: readonly MoreItemDescriptor[] = [
    {
      id: 'humanVsHumanLocal',
      testId: 'home-more-humanVsHumanLocal',
      title: t('ui.home.playLocal'),
      hint: t('ui.home.playLocalHint'),
      icon: Users,
      iconBadgeClass: 'bg-surface-badge-warm text-slate-900 border border-border-badge-warm',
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
    <>
      {/* Secondary modes & PGN tools sheet/dialog */}
      <ModalShell
        isOpen={isOpen}
        onClose={onClose}
        testId="home-more-modal"
        labelledBy="home-more-title"
        describedBy="home-more-subtitle"
        align="responsive"
        panelClassName="home-more-sheet bg-gradient-to-b from-surface-paper to-surface-paper-end border border-border-warm rounded-t-3xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 shadow-2xl flex flex-col gap-3 text-text-primary max-h-[90dvh] overflow-y-auto modal-scroll"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="home-more-title"
              className="text-base font-extrabold tracking-tight text-text-primary"
            >
              {t('ui.home.moreTitle')}
            </h2>
            <p id="home-more-subtitle" className="text-xs text-text-secondary mt-0.5 leading-snug">
              {t('ui.home.moreSubtitle')}
            </p>
          </div>

          <IconButton
            variant="ghost"
            data-testid="home-more-close"
            onClick={onClose}
            aria-label={t('ui.common.close')}
            title={t('ui.common.close')}
            className="-mt-1 -mr-1 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="flex flex-col gap-2">
          {moreItems.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.id}
                variant="secondary"
                shape="card"
                data-testid={item.testId}
                onClick={item.onActivate}
                className="group"
              >
                <span
                  className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.iconBadgeClass}`}
                >
                  <Icon className="w-5 h-5" />
                </span>

                <span className="relative z-10 flex-1 min-w-0">
                  <span className="block text-lg leading-snug font-bold text-text-primary truncate">
                    {item.title}
                  </span>
                  {item.hint && (
                    <span className="home-action-hint block text-xs text-text-secondary truncate">
                      {item.hint}
                    </span>
                  )}
                </span>
              </Button>
            );
          })}
        </div>
      </ModalShell>
    </>
  );
};
