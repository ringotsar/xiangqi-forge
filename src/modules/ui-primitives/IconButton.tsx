/**
 * Accessible icon-only button primitive with a guaranteed 44×44 px touch target
 * and mandatory `aria-label` (§6.5.1 / `comp-bouton`).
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
    'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700',
  ghost:
    'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300',
  danger:
    'bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900',
  accent: 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-transparent',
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
