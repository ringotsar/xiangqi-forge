/**
 * Accessible tooltip primitive (`comp-infobulle`): visible on hover and keyboard
 * focus, dismissible with `Escape`, and hidden on blur or scroll.
 *
 * @packageDocumentation
 */
import React, { useEffect, useId, useState } from 'react';

/** Placement of the tooltip bubble relative to its trigger. */
export type TooltipPlacement = 'top' | 'bottom';

/** Props accepted by {@link Tooltip}. */
export interface TooltipProps {
  /** Text content displayed inside the tooltip. */
  readonly content: string;
  /** Trigger element; receives `aria-describedby` when the tooltip is open. */
  readonly children: React.ReactElement<{ 'aria-describedby'?: string }>;
  /** Placement relative to the trigger. Defaults to `'top'`. */
  readonly placement?: TooltipPlacement;
  /** Optional extra class names for the wrapper. */
  readonly className?: string;
}

/**
 * Wraps a single interactive trigger element and renders an accessible
 * `role="tooltip"` bubble on hover or keyboard focus.
 */
export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  placement = 'top',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    const onScroll = () => setOpen(false);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  const positionClass =
    placement === 'bottom'
      ? 'top-full mt-1.5 left-1/2 -translate-x-1/2'
      : 'bottom-full mb-1.5 left-1/2 -translate-x-1/2';

  const trigger = open ? React.cloneElement(children, { 'aria-describedby': tooltipId }) : children;

  return (
    <span
      className={`relative inline-flex ${className}`.trim()}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {trigger}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md dark:bg-slate-800 motion-reduce:transition-none ${positionClass}`}
        >
          {content}
        </span>
      )}
    </span>
  );
};
