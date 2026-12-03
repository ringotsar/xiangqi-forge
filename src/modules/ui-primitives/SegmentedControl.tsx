/**
 * Shared segmented radio control (`default` `12 px` panel and `pill` `9999 px`
 * header switcher) with spring-animated sliding thumb and roving keyboard navigation.
 *
 * @packageDocumentation
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Tooltip } from './Tooltip';
import {
  hideSegmentedThumb,
  resolveSegmentedNextIndex,
  syncSegmentedThumb,
} from './segmented-control-behavior';

/** Visual shape of the segmented control track and thumb. */
export type SegmentedControlShape = 'default' | 'pill';

/** Option descriptor for a single radio segment inside {@link SegmentedControl}. */
export interface SegmentedControlOption<T extends string = string> {
  /** Controlled option value emitted when selected. */
  value: T;
  /** Human-readable option text; also used as tooltip text in `pill` mode. */
  label: string;
  /** Optional leading or standalone icon rendered inside the segment button. */
  icon?: React.ReactNode;
  /** Prevents selecting or navigating via keyboard onto this segment. */
  disabled?: boolean;
  /** Optional `data-testid` applied to the underlying `<button role="radio">`. */
  testId?: string;
  /** Optional accessible label override (`aria-label`). */
  ariaLabel?: string;
}

/** Props accepted by {@link SegmentedControl}. */
export interface SegmentedControlProps<T extends string = string> {
  /** Ordered segments presented inside the radiogroup. */
  options: readonly SegmentedControlOption<T>[];
  /** Currently selected option value. */
  value: T;
  /** Called when the user selects an enabled segment via click or keyboard. */
  onValueChange: (value: T) => void;
  /** Container silhouette: `default` (`12 px` radius) or `pill` (`9999 px` header bar). */
  shape?: SegmentedControlShape;
  /** Accessible name for the radiogroup (`aria-label`). */
  ariaLabel?: string;
  /** ID of the labelling element (`aria-labelledby`). */
  ariaLabelledBy?: string;
  /** Optional `data-testid` applied to the radiogroup container. */
  testId?: string;
  /** Extra utility classes appended to the container (never colour overrides). */
  className?: string;
}

const SHAPE_CLASSES: Record<SegmentedControlShape, string> = {
  default: 'ui-segmented ui-segmented-default',
  pill: 'ui-segmented ui-segmented-pill',
};

/**
 * Accessible horizontal radiogroup backed by CSS classes `.ui-segmented-*` and
 * the shared thumb/keyboard logic in `./segmented-control-behavior`.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onValueChange,
  shape = 'default',
  ariaLabel,
  ariaLabelledBy,
  testId,
  className = '',
}: SegmentedControlProps<T>): React.ReactElement {
  const groupRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const thumbInnerRef = useRef<HTMLSpanElement>(null);
  const prevValueRef = useRef<T | null>(null);

  const positionThumb = useCallback((animate: boolean) => {
    const group = groupRef.current;
    const thumb = thumbRef.current;
    const thumbInner = thumbInnerRef.current;
    if (!group || !thumb || !thumbInner) return;

    const activeButton = group.querySelector<HTMLButtonElement>(
      'button[role="radio"][aria-checked="true"]',
    );
    if (!activeButton) {
      hideSegmentedThumb(thumb, thumbInner);
      return;
    }

    syncSegmentedThumb(
      group,
      thumb,
      thumbInner,
      activeButton,
      '[data-segmented-slot], .demo-segmented-slot',
      animate,
    );
  }, []);

  const optionsSignature = options
    .map((option) => `${String(option.value)}:${option.label}:${Boolean(option.disabled)}`)
    .join('\0');

  useLayoutEffect(() => {
    const shouldAnimate = prevValueRef.current !== null && prevValueRef.current !== value;
    prevValueRef.current = value;
    positionThumb(shouldAnimate);
  }, [value, shape, optionsSignature, positionThumb]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => positionThumb(false));
      observer.observe(group);
    }

    let cancelled = false;
    void document.fonts?.ready?.then(() => {
      if (!cancelled) positionThumb(false);
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [positionThumb]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const group = groupRef.current;
    if (!group) return;

    const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));
    const activeEl =
      document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    const currentIndex =
      activeEl && buttons.includes(activeEl)
        ? buttons.indexOf(activeEl)
        : options.findIndex((option) => option.value === value);

    const nextIndex = resolveSegmentedNextIndex(buttons, currentIndex, event.key);
    if (nextIndex < 0) return;

    const nextOption = options[nextIndex];
    const nextButton = buttons[nextIndex];
    if (!nextOption || !nextButton) return;

    event.preventDefault();
    if (nextOption.value !== value) {
      onValueChange(nextOption.value);
    }
    nextButton.focus();
  };

  const hasEnabledSelectedOption = options.some(
    (option) => option.value === value && !option.disabled,
  );
  const firstEnabledIndex = options.findIndex((option) => !option.disabled);

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      tabIndex={-1}
      {...(ariaLabel !== undefined ? { 'aria-label': ariaLabel } : {})}
      {...(ariaLabelledBy !== undefined ? { 'aria-labelledby': ariaLabelledBy } : {})}
      {...(testId !== undefined ? { 'data-testid': testId } : {})}
      onKeyDown={handleKeyDown}
      className={`${SHAPE_CLASSES[shape]} ${className}`.trim()}
    >
      <span
        ref={thumbRef}
        className="ui-segmented-thumb"
        aria-hidden="true"
        onTransitionEnd={(event) => {
          if (event.target === thumbRef.current && event.propertyName === 'transform') {
            delete thumbRef.current.dataset.sliding;
          }
        }}
      >
        <span ref={thumbInnerRef} className="ui-segmented-thumb-inner" />
      </span>
      {options.map((option, index) => {
        const isSelected = option.value === value;
        const isTabbable =
          (isSelected && !option.disabled) ||
          (!hasEnabledSelectedOption && index === firstEnabledIndex);
        const buttonAriaLabel = option.ariaLabel ?? (shape === 'pill' ? option.label : undefined);

        const button = (
          <button
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isTabbable ? 0 : -1}
            disabled={option.disabled}
            {...(buttonAriaLabel !== undefined ? { 'aria-label': buttonAriaLabel } : {})}
            {...(option.testId !== undefined ? { 'data-testid': option.testId } : {})}
            onClick={() => {
              if (!option.disabled && option.value !== value) {
                onValueChange(option.value);
              }
            }}
            className="ui-segmented-btn"
          >
            {option.icon}
            {shape === 'pill' ? (option.icon ? null : option.label) : option.label}
          </button>
        );

        if (shape === 'pill') {
          return (
            <Tooltip
              key={option.value}
              content={option.label}
              placement="bottom"
              className="z-[1] hover:z-20 focus-within:z-20"
            >
              {button}
            </Tooltip>
          );
        }

        return <React.Fragment key={option.value}>{button}</React.Fragment>;
      })}
    </div>
  );
}
