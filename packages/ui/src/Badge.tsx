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
  neutral: 'bg-surface-card-muted text-text-secondary border-border-warm',
  warm: 'bg-surface-badge-warm text-text-badge-warm border-border-badge-warm',
  accent: 'bg-surface-badge-warm text-brand-cinnabar border-border-badge-warm',
  success: 'bg-surface-success text-text-success border-border-success',
  danger: 'bg-surface-danger text-text-danger border-border-danger',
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
