/**
 * Brand header of the application sidebar: logo, app name, desktop
 * collapse toggle and mobile close button.
 *
 * @remarks
 * Extracted from `Sidebar.tsx` (issue #347, lot 9); markup unchanged.
 *
 * @packageDocumentation
 */
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { LOGO_SVG_URL } from '@xiangqi-forge/ui';
import { useI18n } from '../i18n';

/** Props of the sidebar brand header. */
export interface SidebarHeaderProps {
  readonly isCollapsed: boolean;
  readonly mobileOpen: boolean;
  readonly onToggleCollapse: () => void;
  readonly onCloseMobile: (() => void) | undefined;
}

/** Brand, collapse toggle and (on mobile) close button of the sidebar. */
export function SidebarHeader({
  isCollapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarHeaderProps) {
  const { t } = useI18n();
  return (
    <>
      {/* Sidebar Header: Brand & Collapse Toggle */}
      <div className="h-16 px-3.5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* App Icon */}
          <img
            src={LOGO_SVG_URL}
            alt="Xiangqi Forge Logo"
            className="w-9 h-9 object-contain shadow-md shadow-slate-900/10 dark:shadow-black/40 rounded-full shrink-0"
          />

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
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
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
    </>
  );
}
