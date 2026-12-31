/**
 * Provides the shared mobile-safe shell for application dialogs.
 *
 * @remarks
 * The shell owns the viewport-level concerns of a dialog: backdrop, `dvh`
 * height, on-screen keyboard inset, body scroll lock, Escape handling and a
 * minimal focus trap. Dialog content and its business actions remain in the
 * calling component.
 *
 * @packageDocumentation
 */
import React, { useEffect, useRef, useState } from 'react';

/** Selector matching the elements a keyboard user can move focus to. */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Stack of open shells, in mount order. Only the topmost shell answers
 * keyboard events: with two dialogs stacked (e.g. settings opened from
 * the pause dialog), the lower shell's handlers would otherwise steal
 * focus on every Tab/Shift+Tab and both would close on Escape.
 */
const modalStack: symbol[] = [];

/** Keeps the body locked while at least one shell is open. */
let scrollLockCount = 0;
let savedScrollY = 0;
let savedBodyStyles: {
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  overflow: string;
} | null = null;

function lockBodyScroll(): void {
  if (typeof document === 'undefined') return;

  if (scrollLockCount === 0) {
    savedScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    savedBodyStyles = {
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
    };
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
  }

  scrollLockCount += 1;
}

function unlockBodyScroll(): void {
  if (typeof document === 'undefined' || scrollLockCount === 0) return;

  scrollLockCount -= 1;
  if (scrollLockCount > 0 || !savedBodyStyles) return;

  Object.assign(document.body.style, savedBodyStyles);
  savedBodyStyles = null;
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo(0, savedScrollY);
  }
}

/**
 * Measures how much of the visual viewport is hidden by the virtual keyboard.
 * Returns zero when `visualViewport` is unavailable (desktop, tests).
 */
function useKeyboardInset(isOpen: boolean): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setInset(0);
      return;
    }
    if (typeof window === 'undefined' || !window.visualViewport) return;

    const viewport = window.visualViewport;
    const update = () => {
      setInset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    };

    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [isOpen]);

  return inset;
}

/** Properties shared by every dialog rendered through {@link ModalShell}. */
export interface ModalShellProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /** `data-testid` of the backdrop, preserved from the previous markup. */
  readonly testId: string;
  readonly children: React.ReactNode;
  readonly labelledBy?: string | undefined;
  readonly describedBy?: string | undefined;
  readonly ariaLabel?: string | undefined;
  /** Classes of the dialog panel (background, radius, padding, width). */
  readonly panelClassName?: string | undefined;
  readonly backdropClassName?: string | undefined;
  /** Extra `data-*` attributes kept on the backdrop for tests and styling. */
  readonly dataAttributes?: Record<string, string | number | boolean | undefined> | undefined;
  readonly closeOnBackdrop?: boolean | undefined;
  /**
   * `center` always centers; `responsive` uses a bottom sheet on phones and
   * a centered dialog above `sm`; `bottom` anchors a drawer at the bottom
   * edge at every width (mobile-only presentations such as
   * {@link BottomSheetDialog}).
   */
  readonly align?: 'center' | 'responsive' | 'bottom' | undefined;
}

/**
 * Renders a dialog with mobile-safe sizing and dismissal behaviour.
 *
 * The panel starts below the notch, stays inside the dynamic viewport and
 * shrinks when the virtual keyboard opens. Content remains the caller's
 * responsibility.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  onClose,
  testId,
  children,
  labelledBy,
  describedBy,
  ariaLabel,
  panelClassName = '',
  backdropClassName = 'bg-slate-950/75 backdrop-blur-sm',
  dataAttributes,
  closeOnBackdrop = true,
  align = 'responsive',
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [stackId] = useState(() => Symbol('modal-shell'));
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const pointerDownInsideRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    modalStack.push(stackId);
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const panel = panelRef.current;
    if (panel && typeof panel.focus === 'function') {
      // Child content may have autofocused a control on mount; only fall
      // back to the panel itself when focus is not already inside it.
      const active = document.activeElement;
      if (!(active instanceof Node) || !panel.contains(active)) {
        panel.focus({ preventScroll: true });
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      // A shell opened above this one owns the keyboard until it closes.
      if (modalStack[modalStack.length - 1] !== stackId) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !panel) return;

      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.getClientRects().length > 0,
      );

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    lockBodyScroll();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      const stackIndex = modalStack.indexOf(stackId);
      if (stackIndex >= 0) modalStack.splice(stackIndex, 1);
      unlockBodyScroll();
      const previous = previouslyFocusedRef.current;
      if (previous && typeof previous.focus === 'function') {
        previous.focus({ preventScroll: true });
      }
    };
  }, [isOpen, stackId]);

  const keyboardInset = useKeyboardInset(isOpen);

  if (!isOpen) return null;

  const alignmentClass =
    align === 'center'
      ? 'items-center'
      : align === 'bottom'
        ? 'items-end'
        : 'items-end sm:items-center';
  const paddingClass = align === 'bottom' ? 'p-0' : 'p-0 sm:p-4';

  return (
    <div
      role="dialog"
      aria-modal="true"
      {...(labelledBy ? { 'aria-labelledby': labelledBy } : {})}
      {...(describedBy ? { 'aria-describedby': describedBy } : {})}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
      data-testid={testId}
      {...dataAttributes}
      className={`fixed inset-0 z-50 flex ${alignmentClass} justify-center ${paddingClass} ${backdropClassName}`}
      onPointerDown={(event) => {
        pointerDownInsideRef.current = event.target !== event.currentTarget;
      }}
      onClick={(event) => {
        const startedInside = pointerDownInsideRef.current;
        pointerDownInsideRef.current = false;
        if (closeOnBackdrop && !startedInside && event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`outline-none ${panelClassName}`}
        style={keyboardInset > 0 ? { maxHeight: `calc(100dvh - ${keyboardInset}px)` } : undefined}
      >
        {children}
      </div>
    </div>
  );
};
