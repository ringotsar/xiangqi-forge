/**
 * Accessible tooltip primitive (`comp-infobulle`): visible on hover and keyboard
 * focus, hoverable (WCAG 1.4.13), dismissible with `Escape`, and hidden on blur or scroll.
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
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = hovered || focused;
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setHovered(false);
      setFocused(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', close, { passive: true, capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  const positionClass =
    placement === 'bottom'
      ? 'top-full pt-1.5 left-1/2 -translate-x-1/2'
      : 'bottom-full pb-1.5 left-1/2 -translate-x-1/2';

  const existingDescribedBy = children.props['aria-describedby'];
  const describedBy = open
    ? [existingDescribedBy, tooltipId].filter(Boolean).join(' ')
    : existingDescribedBy;

  const trigger = describedBy
    ? React.cloneElement(children, { 'aria-describedby': describedBy })
    : children;

  return (
    <span
      className={`relative inline-flex ${className}`.trim()}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {trigger}
      {open && (
        <span className={`absolute z-50 left-1/2 -translate-x-1/2 ${positionClass}`}>
          <span
            id={tooltipId}
            role="tooltip"
            className="block whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md dark:bg-slate-800 motion-reduce:transition-none"
          >
            {content}
          </span>
        </span>
      )}
    </span>
  );
};
