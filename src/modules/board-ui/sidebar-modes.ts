/**
 * Builds the game-mode entries displayed by the sidebar navigation.
 *
 * @remarks
 * Pure presentation data — labels resolved through the translate function,
 * icon and Tailwind classes as literals. No React state lives here; the
 * sidebar owns selection and rendering.
 *
 * @packageDocumentation
 */
import { Bot, FlaskConical, Sparkles, Swords, Users, type LucideIcon } from 'lucide-react';
import type { GameMode } from '@xiangqi-forge/core/game-mode';

/** One selectable game-mode row of the sidebar. */
export interface SidebarModeDefinition {
  id: GameMode;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  activeColor: string;
  activeText: string;
  activeBg: string;
  badge: string;
  badgeColor: string;
}

/**
 * Resolves the five sidebar mode entries through the given translate function.
 *
 * @param t - Translates an i18n key path into display copy.
 * @returns The mode rows in sidebar display order.
 */
export function buildModeDefinitions(t: (path: string) => string): SidebarModeDefinition[] {
  return [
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
}
