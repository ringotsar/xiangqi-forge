/**
 * Keyboard navigation of the open {@link Select} listbox: finding the next
 * enabled option and dispatching one key press.
 *
 * @remarks
 * Extracted from `Select.tsx` (issue #347, lot 10). The trigger handler
 * stays in `Select`; once the menu is open it delegates here. Disabled
 * options are skipped by every movement key, Home/End included.
 *
 * @packageDocumentation
 */
import type { Dispatch, KeyboardEvent, RefObject, SetStateAction } from 'react';
import type { SelectOption } from './Select';

export function findNextEnabledIndex<T extends string>(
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

export interface SelectMenuKeyContext<T extends string> {
  readonly event: KeyboardEvent;
  readonly options: readonly SelectOption<T>[];
  readonly focusedIndex: number;
  readonly isMobileDrawer: boolean;
  readonly triggerRef: RefObject<HTMLButtonElement | null>;
  readonly setFocusedIndex: Dispatch<SetStateAction<number>>;
  readonly commitOption: (option: SelectOption<T> | undefined) => void;
  readonly closeMenu: (returnFocus?: boolean) => void;
}

export function handleOpenSelectKey<T extends string>({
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
