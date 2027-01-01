/**
 * Focus management of the mobile sidebar drawer.
 *
 * @remarks
 * Extracted from `Sidebar.tsx` (issue #347, lot 9). When the drawer opens,
 * focus moves inside it, Tab is trapped between its focusable elements, and
 * Escape closes it; focus returns to whatever opened it on close.
 *
 * @packageDocumentation
 */
import { useEffect, type RefObject } from 'react';

/**
 * Traps keyboard focus inside the opened mobile drawer.
 *
 * @param asideRef Ref to the sidebar element hosting the drawer content.
 * @param mobileOpen Whether the drawer is open.
 * @param onCloseMobile Closes the drawer (Escape key).
 */
export function useSidebarMobileDrawer(
  asideRef: RefObject<HTMLElement | null>,
  mobileOpen: boolean,
  onCloseMobile: (() => void) | undefined,
): void {
  useEffect(() => {
    if (!mobileOpen || typeof document === 'undefined') return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const aside = asideRef.current;
    const focusableSelector =
      'button:not([disabled]), a[href], select, input, [tabindex]:not([tabindex="-1"])';

    const closeButton = aside?.querySelector<HTMLElement>('[data-testid="btn-mobile-close"]');
    (closeButton ?? aside)?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseMobile?.();
        return;
      }
      if (event.key !== 'Tab' || !aside) return;

      const focusable = Array.from(aside.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => element.getClientRects().length > 0,
      );
      if (focusable.length === 0) return;

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus({ preventScroll: true });
    };
  }, [asideRef, mobileOpen, onCloseMobile]);
}
