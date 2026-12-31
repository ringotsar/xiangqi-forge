/**
 * Accessible icon-only button primitive with a guaranteed 44×44 px touch target
 * and mandatory `aria-label` (§6.6 / `comp-bouton`).
 *
 * @packageDocumentation
 */
import React from 'react';
import { FOCUS_OUTLINE_CLASS } from './focus-outline';

/** Visual variant of an {@link IconButton}. */
export type IconButtonVariant = 'neutral' | 'ghost' | 'danger' | 'accent';

/** Props accepted by {@link IconButton}. */
export interface IconButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label'
> {
  /** Mandatory accessible label for screen readers. */
  readonly 'aria-label': string;
  /** Visual variant. Defaults to `'neutral'`. */
  readonly variant?: IconButtonVariant;
}

const ICON_VARIANT_CLASSES: Readonly<Record<IconButtonVariant, string>> = {
  neutral:
    'bg-surface-card hover:bg-surface-card-hover text-text-secondary hover:text-text-primary border border-border-warm',
  ghost: 'bg-transparent hover:bg-surface-card-muted text-text-secondary hover:text-text-primary',
  danger:
    'bg-surface-danger hover:bg-surface-danger-hover text-text-danger border border-border-danger',
  accent: 'bg-brand-cinnabar hover:bg-brand-cinnabar-end text-white border border-transparent',
};

/**
 * Icon-only button with a minimum 44×44 px (`size-11` / `min-h-11 min-w-11`)
 * hit target and uniform `focus-visible` outline.
 */
export const IconButton: React.FC<IconButtonProps> = ({
  variant = 'neutral',
  type = 'button',
  className = '',
  children,
  ...rest
}) => {
  const classes = [
    'min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl cursor-pointer transition-[color,background-color,border-color,box-shadow,transform] active:scale-95 disabled:opacity-40 disabled:pointer-events-none disabled:cursor-not-allowed',
    FOCUS_OUTLINE_CLASS,
    ICON_VARIANT_CLASSES[variant],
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
