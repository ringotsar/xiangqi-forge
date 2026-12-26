/**
 * Mobile top navbar of the shell: menu, logo, mode badge, flip and options.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged. It mounts exclusively on
 * viewports below `lg` so the testids stay unique per viewport.
 *
 * @packageDocumentation
 */
import { Menu, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useI18n } from '../i18n';
import { GAME_MODES, type GameMode } from '../game-mode';

/** Props of {@link MobileAppHeader}. */
export interface MobileAppHeaderProps {
  isDesktopViewport: boolean;
  isLandscapeMobile: boolean;
  gameMode: GameMode;
  canFlipBoard: boolean;
  isFlipped: boolean;
  onFlip: () => void;
  onOpenMenu: () => void;
  onOpenOptions: () => void;
}

/** The mobile-only top navbar. */
export function MobileAppHeader({
  isDesktopViewport,
  isLandscapeMobile,
  gameMode,
  canFlipBoard,
  isFlipped,
  onFlip,
  onOpenMenu,
  onOpenOptions,
}: MobileAppHeaderProps) {
  const { t } = useI18n();
  if (!isDesktopViewport) {
    return (
      <>
        {/* Mobile Top Navbar (mounted exclusively on viewports < lg to avoid duplicate testids) */}
        <header
          data-testid="mobile-header"
          className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shrink-0 pt-[var(--safe-top)] pl-[var(--safe-left)] pr-[var(--safe-right)]"
        >
          <div
            className={`${isLandscapeMobile ? 'h-11' : 'h-12'} px-2.5 flex items-center justify-between gap-2 min-w-0`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onOpenMenu}
                data-testid="btn-mobile-menu"
                aria-label={t('ui.common.openMenu')}
                className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
                title={t('ui.common.openMenu')}
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-1.5 min-w-0">
                <picture className="shrink-0 flex items-center justify-center">
                  <source type="image/svg+xml" srcSet="/logo_circle.svg?v=20261226" />
                  <img
                    src="/logo_circle.png?v=20261226"
                    alt="Xiangqi Forge Logo"
                    className="w-7 h-7 object-contain shadow-sm rounded-full shrink-0"
                  />
                </picture>
                <div className="flex flex-col min-w-0">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight truncate">
                    Xiangqi Forge
                  </span>
                  <span className="hidden min-[360px]:inline text-[9px] font-chinese text-red-600 dark:text-red-400 leading-tight truncate">
                    象棋分析器
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span className="hidden min-[400px]:inline-block max-w-[7rem] truncate text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {GAME_MODES[gameMode]?.badgeLabel ?? ''}
              </span>
              {canFlipBoard && (
                <button
                  type="button"
                  data-testid="btn-flip-board"
                  data-view={isFlipped ? 'black' : 'red'}
                  data-flipped={isFlipped ? 'true' : 'false'}
                  onClick={onFlip}
                  className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition-colors"
                  aria-label={t('gameControls.flipBoard')}
                  title={t('gameControls.flipBoard')}
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                data-testid="btn-mobile-sheet-options"
                onClick={onOpenOptions}
                className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition-colors"
                aria-label={t('ui.board.displayOptions')}
                title={t('ui.board.displayOptions')}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
      </>
    );
  }
  return null;
}
