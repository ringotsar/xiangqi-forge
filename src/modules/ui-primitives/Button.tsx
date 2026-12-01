/**
 * Shared button primitive implementing the design charter variants and
 * interaction states (§6.5.1 / §6.5.2).
 *
 * @packageDocumentation
 */
import React from 'react';

/** Visual hierarchy of a design-system button. */
export type ButtonVariant = 'primary' | 'secondary' | 'discreet';

/** Geometry preset matching standard buttons (§6.5.1), home capsules, and action cards (§6.5.2). */
export type ButtonShape = 'default' | 'card' | 'pill';

/** Props accepted by {@link Button}. */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual variant (`'primary'`, `'secondary'`, or `'discreet'`). Defaults to `'secondary'`. */
  readonly variant?: ButtonVariant;
  /** Geometry preset (`'default'`, `'card'`, or `'pill'`). Defaults to `'default'`. */
  readonly shape?: ButtonShape;
}

const VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = {
  primary:
    'ui-btn-primary bg-gradient-to-r from-brand-cinnabar-start via-brand-cinnabar to-brand-cinnabar-end hover:from-brand-highlight hover:to-brand-cinnabar text-white shadow-[0_10px_24px_-6px_rgba(185,28,28,0.38)] dark:shadow-[0_12px_28px_-6px_rgba(185,28,28,0.48)] border border-transparent focus-visible:ring-red-600 dark:focus-visible:ring-offset-surface-paper',
  secondary:
    'ui-btn-secondary bg-surface-card/95 hover:bg-surface-card-hover dark:bg-surface-card/90 text-text-primary border border-border-warm shadow-[0_4px_14px_rgba(15,23,42,0.05)] hover:shadow-[0_6px_18px_rgba(15,23,42,0.08)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.35)] focus-visible:ring-red-600 dark:focus-visible:ring-offset-surface-paper',
  discreet:
    'ui-btn-discreet bg-surface-card-muted/90 hover:bg-surface-card-muted-hover dark:bg-surface-card/85 text-text-primary border border-border-warm-muted focus-visible:ring-red-600',
};

const SHAPE_CLASSES: Readonly<Record<ButtonShape, string>> = {
  default:
    'min-h-11 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2',
  card: 'w-full min-h-14 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl flex items-center gap-3 text-left',
  pill: 'min-h-11 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2',
};

/**
 * Design-system button supporting primary, secondary, and discreet appearances
 * across light and dark themes.
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  shape = 'default',
  type = 'button',
  className = '',
  children,
  ...rest
}) => {
  const classes = [
    'ui-btn relative overflow-hidden transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
    SHAPE_CLASSES[shape],
    VARIANT_CLASSES[variant],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
};
