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
import { IconButton, LOGO_SVG_URL } from '@xiangqi-forge/ui';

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
          className="lg:hidden bg-surface-card border-b border-border-warm sticky top-0 z-30 shrink-0 pt-[var(--safe-top)] pl-[var(--safe-left)] pr-[var(--safe-right)]"
        >
          <div
            className={`${isLandscapeMobile ? 'h-11' : 'h-12'} px-2.5 flex items-center justify-between gap-2 min-w-0`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <IconButton
                variant="neutral"
                onClick={onOpenMenu}
                data-testid="btn-mobile-menu"
                aria-label={t('ui.common.openMenu')}
                className="shrink-0"
                title={t('ui.common.openMenu')}
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </IconButton>
              <div className="flex items-center gap-1.5 min-w-0">
                <img
                  src={LOGO_SVG_URL}
                  alt="Xiangqi Forge Logo"
                  className="w-7 h-7 object-contain shadow-sm rounded-full shrink-0"
                />
                <div className="flex flex-col min-w-0">
                  <span className="font-extrabold text-xs text-text-primary leading-tight truncate">
                    Xiangqi Forge
                  </span>
                  <span className="hidden min-[360px]:inline text-[9px] font-chinese text-brand-cinnabar leading-tight truncate">
                    象棋分析器
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span className="hidden min-[400px]:inline-block max-w-[7rem] truncate text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface-card-muted text-text-secondary border border-border-warm">
                {GAME_MODES[gameMode]?.badgeLabel ?? ''}
              </span>
              {canFlipBoard && (
                <button
                  type="button"
                  data-testid="btn-flip-board"
                  data-view={isFlipped ? 'black' : 'red'}
                  data-flipped={isFlipped ? 'true' : 'false'}
                  onClick={onFlip}
                  className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-card-muted hover:text-text-primary border border-border-warm transition-colors"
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
                className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-card-muted hover:text-text-primary border border-border-warm transition-colors"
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
