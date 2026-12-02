/**
 * Status/filter pill primitive (`comp-badge`).
 *
 * @packageDocumentation
 */
import React from 'react';

/** Semantic tone of a {@link Badge}. */
export type BadgeTone = 'neutral' | 'warm' | 'accent' | 'success' | 'danger';

/** Props accepted by {@link Badge}. */
export interface BadgeProps {
  /** Semantic tone. Defaults to `'neutral'`. */
  readonly tone?: BadgeTone;
  /** Badge label content. */
  readonly children: React.ReactNode;
  /** Optional `data-testid`. */
  readonly testId?: string;
  /** Optional extra class names. */
  readonly className?: string;
}

const BADGE_TONE_CLASSES: Readonly<Record<BadgeTone, string>> = {
  neutral:
    'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700',
  warm:
    'bg-surface-badge-warm text-text-primary border-border-badge-warm',
  accent:
    'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  success:
    'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  danger:
    'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
};

/**
 * Compact pill badge for status or filter labels.
 */
export const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  children,
  testId,
  className = '',
}) => (
  <span
    data-testid={testId}
    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight ${BADGE_TONE_CLASSES[tone]} ${className}`.trim()}
  >
    {children}
  </span>
);
