/**
 * Guards shared by the application's global keyboard shortcuts.
 *
 * @remarks
 * A shortcut is a page-level affordance: it must never fire while the user is
 * typing, while a dialog owns the keyboard, or when a modifier is held (those
 * combinations belong to the browser and the OS). Every listener asks these
 * guards instead of re-implementing the check, so the shortcuts behave the same
 * wherever they are mounted.
 *
 * @packageDocumentation
 */

/** True when the event starts on a field that legitimately owns the keyboard. */
export function isTextEntryTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element || typeof element !== 'object') return false;
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element.tagName === 'SELECT' ||
    element.isContentEditable === true
  );
}

/** True when a modal is open: the dialog owns the keyboard, not the page. */
export function hasOpenDialog(): boolean {
  return typeof document !== 'undefined' && document.querySelector('[role="dialog"]') !== null;
}

/**
 * True when a shortcut must be ignored for this event.
 *
 * @remarks
 * A listener that already handled the event calls `preventDefault()`, so the
 * `defaultPrevented` check keeps two shortcuts from acting on the same key.
 */
export function isShortcutUnavailable(event: KeyboardEvent): boolean {
  return event.defaultPrevented || isTextEntryTarget(event.target) || hasOpenDialog();
}
