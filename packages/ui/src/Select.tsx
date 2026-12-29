/**
 * Charter-compliant custom dropdown select (`comp-champ` / `comp-liste`) with a
 * rotating chevron, animated popover, keyboard navigation, and an adaptive
 * mobile bottom-sheet drawer below `640px` (`apps/design-system/`). The
 * popover is fixed-positioned from the trigger rect (flipping up near the
 * viewport bottom) so scroll containers neither clip it nor gain a
 * scrollbar when it opens (2026-12-29).
 *
 * @packageDocumentation
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { FOCUS_OUTLINE_CLASS } from './focus-outline';
import { isAdaptiveDrawerOptionCount, useAnimatedPresence } from './useAnimatedPresence';

const ChevronDownIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const CheckIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/** One selectable entry rendered inside {@link Select}. */
export interface SelectOption<T extends string = string> {
  /** Controlled value emitted when this option is selected. */
  readonly value: T;
  /** Visible text label shown in the trigger and listbox. */
  readonly label: string;
  /** Disables selecting or navigating onto this option. */
  readonly disabled?: boolean;
}

/** Props accepted by {@link Select}. */
export interface SelectProps<T extends string = string> {
  /** Ordered options presented in the dropdown menu. */
  readonly options: readonly SelectOption<T>[];
  /** Currently selected option value. */
  readonly value: T;
  /** Called when the user selects an enabled option via pointer or keyboard. */
  readonly onValueChange: (value: T) => void;
  /** Optional placeholder shown when no option matches `value`. */
  readonly placeholder?: string;
  /** Element id attached to the combobox trigger (for `<label htmlFor>`). */
  readonly id?: string;
  /** Accessible label override (`aria-label`). */
  readonly 'aria-label'?: string;
  /** ID of the element labelling this combobox (`aria-labelledby`). */
  readonly 'aria-labelledby'?: string;
  /** Linked description/error element ids (`aria-describedby`). */
  readonly 'aria-describedby'?: string;
  /** Marks the field as invalid (`aria-invalid`). */
  readonly 'aria-invalid'?: boolean;
  /** Disables opening or changing the select. */
  readonly disabled?: boolean;
  /** Preferred direction of the desktop popover. Defaults to `'down'`. */
  readonly dropDirection?: 'up' | 'down';
  /** Optional `data-testid` attached to the combobox trigger. */
  readonly 'data-testid'?: string;
  /** Extra utility classes appended to the outer container. */
  readonly className?: string;
}

/** Viewport anchor measured from the trigger when the popover opens. */
interface SelectAnchor {
  readonly left: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
  readonly viewportHeight: number;
  /** Mobile bottom-drawer presentation (CSS owns its placement). */
  readonly isDrawer: boolean;
}

const TRIGGER_BASE_CLASS = `w-full min-h-11 rounded-xl border border-slate-500 dark:border-slate-400/70 bg-surface-card hover:bg-surface-sheet-item-hover px-3 py-2 text-sm font-medium text-text-primary cursor-pointer transition-[color,background-color,border-color,box-shadow] flex items-center justify-between gap-3 text-left ${FOCUS_OUTLINE_CLASS} disabled:opacity-50 disabled:cursor-not-allowed`;

function getOptionClassName(
  isSelected: boolean,
  isFocused: boolean,
  isDisabled: boolean,
  isMobileDrawer: boolean,
): string {
  const mobileClass = isMobileDrawer ? 'max-sm:min-h-11 max-sm:px-4 max-sm:py-2.5 ' : '';
  if (isDisabled) {
    return `px-3 py-2.5 ${mobileClass}text-sm flex items-center justify-between gap-3 opacity-50 cursor-not-allowed text-text-secondary`;
  }
  let stateClass = 'text-text-primary hover:bg-surface-sheet-item-hover';
  if (isSelected) {
    stateClass = 'bg-red-50 dark:bg-red-950/45 text-red-900 dark:text-red-200 font-semibold';
  } else if (isFocused) {
    stateClass = 'bg-surface-sheet-item-hover text-text-primary';
  }
  return `px-3 py-2.5 ${mobileClass}text-sm flex items-center justify-between gap-3 cursor-pointer transition-colors ${stateClass}`;
}

function findNextEnabledIndex<T extends string>(
  options: readonly SelectOption<T>[],
  startIndex: number,
  direction: 1 | -1,
): number {
  const count = options.length;
  if (count === 0) return -1;
  for (let offset = 1; offset <= count; offset += 1) {
    const candidateIndex = (startIndex + direction * offset + count) % count;
    const candidate = options[candidateIndex];
    if (candidate && !candidate.disabled) {
      return candidateIndex;
    }
  }
  return -1;
}

interface SelectMenuKeyContext<T extends string> {
  readonly event: React.KeyboardEvent;
  readonly options: readonly SelectOption<T>[];
  readonly focusedIndex: number;
  readonly isMobileDrawer: boolean;
  readonly triggerRef: React.RefObject<HTMLButtonElement | null>;
  readonly setFocusedIndex: React.Dispatch<React.SetStateAction<number>>;
  readonly commitOption: (option: SelectOption<T> | undefined) => void;
  readonly closeMenu: (returnFocus?: boolean) => void;
}

function handleOpenSelectKey<T extends string>({
  event,
  options,
  focusedIndex,
  isMobileDrawer,
  triggerRef,
  setFocusedIndex,
  commitOption,
  closeMenu,
}: SelectMenuKeyContext<T>): void {
  switch (event.key) {
    case 'Escape':
      event.preventDefault();
      closeMenu(true);
      break;
    case 'ArrowDown':
      event.preventDefault();
      setFocusedIndex((prev) => findNextEnabledIndex(options, Math.max(-1, prev), 1));
      break;
    case 'ArrowUp':
      event.preventDefault();
      setFocusedIndex((prev) => findNextEnabledIndex(options, Math.max(0, prev), -1));
      break;
    case 'Home':
      event.preventDefault();
      setFocusedIndex(options.findIndex((opt) => !opt.disabled));
      break;
    case 'End':
      event.preventDefault();
      setFocusedIndex(findNextEnabledIndex(options, 0, -1));
      break;
    case 'Enter':
    case ' ':
      event.preventDefault();
      commitOption(options[focusedIndex]);
      break;
    case 'Tab':
      if (isMobileDrawer && typeof window !== 'undefined' && window.innerWidth < 640) {
        event.preventDefault();
      } else {
        // Move focus back to the trigger before the default Tab / Shift+Tab leaves the
        // control: the listbox holds focus while open, and closing it would otherwise
        // blur to `<body>` instead of landing on the element after the trigger.
        triggerRef.current?.focus();
        closeMenu(false);
      }
      break;
    default:
      break;
  }
}

interface SelectOptionRowProps<T extends string> {
  readonly option: SelectOption<T>;
  readonly optionId: string;
  readonly isSelected: boolean;
  readonly isFocused: boolean;
  readonly isMobileDrawer: boolean;
  readonly onFocusOption: () => void;
  readonly onSelectOption: (option: SelectOption<T>) => void;
}

function SelectOptionRow<T extends string>({
  option,
  optionId,
  isSelected,
  isFocused,
  isMobileDrawer,
  onFocusOption,
  onSelectOption,
}: SelectOptionRowProps<T>): React.ReactElement {
  const isDisabled = Boolean(option.disabled);
  return (
    <li
      id={optionId}
      role="option"
      aria-selected={isSelected}
      {...(isDisabled ? { 'aria-disabled': true } : {})}
      data-value={option.value}
      data-active={isFocused ? 'true' : undefined}
      onMouseEnter={() => {
        if (!isDisabled) onFocusOption();
      }}
      onClick={() => onSelectOption(option)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelectOption(option);
        }
      }}
      className={getOptionClassName(isSelected, isFocused, isDisabled, isMobileDrawer)}
    >
      <span className="min-w-0 truncate">{option.label}</span>
      <CheckIcon
        className={`w-4 h-4 shrink-0 text-red-700 dark:text-red-400 ${
          isSelected ? '' : 'invisible'
        }`}
      />
    </li>
  );
}

interface SelectBackdropProps {
  readonly isMobileDrawer: boolean;
  readonly onClose: () => void;
}

function SelectBackdrop({ isMobileDrawer, onClose }: SelectBackdropProps): React.ReactElement {
  const backdropTone = isMobileDrawer ? 'bg-transparent max-sm:bg-slate-950/45' : 'bg-transparent';
  return (
    <div
      aria-hidden="true"
      data-select-backdrop="true"
      className={`fixed inset-0 z-40 ${backdropTone} cursor-default select-none`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    />
  );
}

function resolveZIndexClass(shouldRender: boolean, isMobileDrawer: boolean): string {
  if (!shouldRender) return '';
  return isMobileDrawer ? 'sm:z-[45]' : 'z-[45]';
}

function buildTriggerAriaProps(
  id: string | undefined,
  ariaLabel: string | undefined,
  ariaLabelledBy: string | undefined,
  ariaDescribedBy: string | undefined,
  ariaInvalid: boolean | undefined,
  testId: string | undefined,
): Record<string, string | boolean> {
  return {
    ...(id !== undefined ? { id } : {}),
    ...(ariaLabel !== undefined ? { 'aria-label': ariaLabel } : {}),
    ...(ariaLabelledBy !== undefined ? { 'aria-labelledby': ariaLabelledBy } : {}),
    ...(ariaDescribedBy !== undefined ? { 'aria-describedby': ariaDescribedBy } : {}),
    ...(ariaInvalid !== undefined ? { 'aria-invalid': ariaInvalid } : {}),
    ...(testId !== undefined ? { 'data-testid': testId } : {}),
  };
}

/** Accessible custom dropdown select matching the Xiangqi Forge graphic charter. */
export function Select<T extends string = string>({
  options,
  value,
  onValueChange,
  placeholder = '',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  disabled = false,
  dropDirection = 'down',
  'data-testid': testId,
  className = '',
}: SelectProps<T>): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [anchor, setAnchor] = useState<SelectAnchor | null>(null);
  const { shouldRender, isShown } = useAnimatedPresence(isOpen);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const listId = useId();
  const isMobileDrawer = isAdaptiveDrawerOptionCount(options.length);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (isOpen) {
      listRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || focusedIndex < 0) return;
    document.getElementById(`${listId}-${focusedIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [isOpen, focusedIndex, listId]);

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    } else if (document.activeElement === listRef.current) {
      // Avoid aria-hidden warning when closing while the listbox still holds focus.
      listRef.current?.blur();
    }
  }, []);

  const measureAnchor = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === 'undefined') return;
    const rect = trigger.getBoundingClientRect();
    setAnchor({
      left: rect.left,
      width: rect.width,
      top: rect.top,
      bottom: rect.bottom,
      viewportHeight: window.innerHeight,
      isDrawer: isMobileDrawer && window.innerWidth < 640,
    });
  }, [isMobileDrawer]);

  const openMenu = useCallback(() => {
    if (disabled) return;
    measureAnchor();
    const currentIndex = options.findIndex((opt) => opt.value === value && !opt.disabled);
    const fallbackIndex = options.findIndex((opt) => !opt.disabled);
    setFocusedIndex(currentIndex >= 0 ? currentIndex : fallbackIndex);
    setIsOpen(true);
  }, [disabled, measureAnchor, options, value]);

  // Keep the fixed popover glued to its trigger while any ancestor scrolls
  // (scrolling the popover list itself is exempted), and on viewport resize.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && listRef.current?.contains(target)) return;
      measureAnchor();
    };
    const onResize = () => measureAnchor();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [isOpen, measureAnchor]);

  const commitOption = useCallback(
    (option: SelectOption<T> | undefined) => {
      if (!option || option.disabled) return;
      onValueChange(option.value);
      closeMenu(true);
    },
    [closeMenu, onValueChange],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (disabled) return;

      if (!isOpen) {
        if (
          event.key === 'ArrowDown' ||
          event.key === 'ArrowUp' ||
          event.key === 'Enter' ||
          event.key === ' '
        ) {
          event.preventDefault();
          openMenu();
        }
        return;
      }

      handleOpenSelectKey({
        event,
        options,
        focusedIndex,
        isMobileDrawer,
        triggerRef,
        setFocusedIndex,
        commitOption,
        closeMenu,
      });
    },
    [closeMenu, commitOption, disabled, focusedIndex, isMobileDrawer, isOpen, openMenu, options],
  );

  // Auto-flip upward when the estimated popover height does not fit below
  // the trigger (callers may still force 'up' via dropDirection).
  const estimatedHeight = Math.min(options.length * 41 + 10, 266);
  const effectiveDirection =
    dropDirection === 'up' ||
    (anchor !== null &&
      !anchor.isDrawer &&
      anchor.bottom + 6 + estimatedHeight > anchor.viewportHeight - 8 &&
      anchor.top - 6 - estimatedHeight >= 8)
      ? 'up'
      : 'down';
  const popoverStyle: React.CSSProperties | undefined =
    anchor !== null && !anchor.isDrawer
      ? {
          left: anchor.left,
          width: anchor.width,
          ...(effectiveDirection === 'up'
            ? { bottom: anchor.viewportHeight - anchor.top + 6 }
            : { top: anchor.bottom + 6 }),
        }
      : undefined;
  const zIndexClass = resolveZIndexClass(shouldRender, isMobileDrawer);
  const triggerAriaProps = buildTriggerAriaProps(
    id,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    ariaInvalid,
    testId,
  );
  const popoverStateClass = isOpen ? '' : 'pointer-events-none';
  const listHeightClass = isMobileDrawer ? 'max-sm:max-h-[60dvh] sm:max-h-64' : 'max-h-64';
  const activeDescendantProps =
    isOpen && focusedIndex >= 0 ? { 'aria-activedescendant': `${listId}-${focusedIndex}` } : {};

  return (
    <>
      {isOpen && <SelectBackdrop isMobileDrawer={isMobileDrawer} onClose={() => closeMenu(true)} />}

      <div
        ref={containerRef}
        className={`relative w-full min-w-0 ${zIndexClass} ${className}`.trim()}
      >
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listId}
          {...triggerAriaProps}
          onClick={() => (isOpen ? closeMenu(false) : openMenu())}
          onKeyDown={handleKeyDown}
          className={TRIGGER_BASE_CLASS}
        >
          <span className="min-w-0 truncate">{selectedOption?.label ?? placeholder}</span>
          <ChevronDownIcon
            className={`w-4 h-4 shrink-0 text-text-secondary transition-transform duration-200 ease-out ${
              isOpen ? 'rotate-180 text-red-700 dark:text-red-400' : ''
            }`}
          />
        </button>

        {shouldRender && (
          <div
            data-open={isShown ? 'true' : 'false'}
            data-drop-direction={effectiveDirection}
            {...(isMobileDrawer ? { 'data-mobile-drawer': 'true' } : {})}
            aria-hidden={!isOpen || undefined}
            className={`dropdown-popover fixed z-[60] rounded-xl border border-slate-500 dark:border-slate-400/70 bg-surface-card shadow-xl dark:shadow-2xl overflow-hidden ${popoverStateClass}`.trim()}
            style={popoverStyle}
          >
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              {...(ariaLabel !== undefined ? { 'aria-label': ariaLabel } : {})}
              {...(ariaLabelledBy !== undefined ? { 'aria-labelledby': ariaLabelledBy } : {})}
              {...activeDescendantProps}
              onKeyDown={handleKeyDown}
              className={`py-1 focus:outline-none overflow-y-auto modal-scroll ${listHeightClass}`}
            >
              {options.map((option, index) => (
                <SelectOptionRow
                  key={option.value}
                  option={option}
                  optionId={`${listId}-${index}`}
                  isSelected={option.value === value}
                  isFocused={index === focusedIndex}
                  isMobileDrawer={isMobileDrawer}
                  onFocusOption={() => setFocusedIndex(index)}
                  onSelectOption={commitOption}
                />
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
