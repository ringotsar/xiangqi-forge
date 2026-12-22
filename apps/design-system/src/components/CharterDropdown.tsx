/**
 * Accessible custom dropdown matching the charter CSS/DOM contract (`.dropdown`,
 * `.dropdown-trigger`, `.dropdown-menu`, adaptive `< 640px` mobile drawer, and
 * full keyboard navigation).
 *
 * @packageDocumentation
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** Props accepted by {@link CharterDropdown}. */
export interface CharterDropdownProps {
  readonly id: string;
  readonly labelId: string;
  readonly options: readonly string[];
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly controlledOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}

/** Custom accessible dropdown used inside `#state-dropdown` and `#demo-component-choice`. */
export const CharterDropdown: React.FC<CharterDropdownProps> = ({
  id,
  labelId,
  options,
  value,
  onChange,
  controlledOpen,
  onOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const focusFrameRef = useRef<number | null>(null);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const isMobileDrawer = options.length >= 3 && options.length <= 15;
  const listboxId = `${id}-listbox`;

  const cancelPendingFocus = useCallback((): void => {
    if (focusFrameRef.current !== null) {
      cancelAnimationFrame(focusFrameRef.current);
      focusFrameRef.current = null;
    }
  }, []);

  const blurListIfFocused = useCallback((): void => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && listRef.current?.contains(active)) {
      active.blur();
    }
  }, []);

  useEffect(() => cancelPendingFocus, [cancelPendingFocus]);

  useEffect(() => {
    if (!open) {
      cancelPendingFocus();
      blurListIfFocused();
    }
  }, [open, cancelPendingFocus, blurListIfFocused]);

  const setOpen = (next: boolean, focusList: boolean, restoreFocus: boolean): void => {
    cancelPendingFocus();
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
    if (next) {
      const idx = Math.max(0, options.indexOf(value));
      setActiveIndex(idx);
      if (focusList) {
        focusFrameRef.current = requestAnimationFrame(() => {
          focusFrameRef.current = null;
          listRef.current?.focus();
        });
      }
    } else if (restoreFocus) {
      triggerRef.current?.focus();
    } else {
      blurListIfFocused();
    }
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent): void => {
      if (!(event.target instanceof Node)) return;
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        cancelPendingFocus();
        blurListIfFocused();
        if (!isControlled) setInternalOpen(false);
        onOpenChange?.(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open, isControlled, onOpenChange, cancelPendingFocus, blurListIfFocused]);

  const selectOption = (opt: string): void => {
    onChange(opt);
    setOpen(false, false, true);
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (options.length === 0) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % options.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (options[activeIndex] !== undefined) selectOption(options[activeIndex]);
        break;
      case 'Escape':
        event.preventDefault();
        setOpen(false, false, true);
        break;
      case 'Tab':
        if (isMobileDrawer && window.innerWidth < 640) {
          event.preventDefault();
        } else {
          // Return focus to the trigger before letting the browser advance Tab so focus
          // never stays trapped inside the closing `aria-hidden="true"` listbox.
          triggerRef.current?.focus();
          setOpen(false, false, false);
        }
        break;
      default:
        break;
    }
  };

  const swallowBackdrop = (event: React.MouseEvent | React.PointerEvent): void => {
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      ref={rootRef}
      className="dropdown"
      id={id}
      data-open={String(open)}
      data-mobile-drawer={String(isMobileDrawer)}
    >
      <button
        ref={triggerRef}
        type="button"
        className="field dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-labelledby={`${labelId} ${id}-value`}
        onClick={() => setOpen(!open, !open, open)}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setOpen(true, true, false);
          }
        }}
      >
        <span id={`${id}-value`}>{value}</span>
        <ChevronDown className="dropdown-chevron" aria-hidden="true" />
      </button>
      <div
        className="dropdown-backdrop"
        aria-hidden="true"
        onPointerDown={swallowBackdrop}
        onMouseDown={swallowBackdrop}
        onClick={(event) => {
          swallowBackdrop(event);
          setOpen(false, false, true);
        }}
      />
      <div className="dropdown-menu" aria-hidden={!open}>
        <div
          ref={listRef}
          className="dropdown-list"
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={labelId}
          aria-activedescendant={
            open && options.length > 0 ? `${id}-opt-${activeIndex}` : undefined
          }
          onKeyDown={handleListKeyDown}
        >
          {options.map((opt, idx) => {
            const selected = opt === value;
            return (
              <button
                key={opt}
                id={`${id}-opt-${idx}`}
                className="dropdown-option"
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={selected}
                data-active={open && idx === activeIndex ? 'true' : undefined}
                onClick={() => selectOption(opt)}
              >
                <span>{opt}</span>
                <span aria-hidden="true">{selected ? '✓' : ''}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
