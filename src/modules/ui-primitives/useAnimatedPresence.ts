/**
 * Coordinates mount presence, open-state visibility, and mobile adaptive drawer rules
 * for animated dropdowns and popovers.
 *
 * @packageDocumentation
 */
import { useEffect, useState } from 'react';

/** Minimum number of options for a dropdown to adapt as a mobile bottom drawer. */
export const ADAPTIVE_DRAWER_MIN_OPTIONS = 3;

/** Maximum number of options for a dropdown to adapt as a mobile bottom drawer. */
export const ADAPTIVE_DRAWER_MAX_OPTIONS = 15;

/**
 * Returns `true` when an option count places the dropdown in the 3–15 option range
 * that switches to a bottom drawer on viewports narrower than `640 px`.
 *
 * @param optionCount - Number of selectable options rendered in the list.
 * @returns Whether mobile adaptive bottom-drawer presentation applies.
 */
export function isAdaptiveDrawerOptionCount(optionCount: number): boolean {
  return (
    Number.isInteger(optionCount) &&
    optionCount >= ADAPTIVE_DRAWER_MIN_OPTIONS &&
    optionCount <= ADAPTIVE_DRAWER_MAX_OPTIONS
  );
}

/**
 * Keeps a popover mounted long enough to play its exit transition before unmounting,
 * while collapsing transitions immediately when reduced motion is preferred.
 *
 * @param isOpen - Target open state of the popover.
 * @param exitDurationMs - Exit transition duration in milliseconds before unmount.
 * @returns `shouldRender` while mounted and `isShown` when transitioned open.
 */
export function useAnimatedPresence(
  isOpen: boolean,
  exitDurationMs = 280,
): { shouldRender: boolean; isShown: boolean } {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [isMounted, setIsMounted] = useState(isOpen);
  const [isShown, setIsShown] = useState(isOpen && prefersReducedMotion);

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
      if (prefersReducedMotion || typeof requestAnimationFrame !== 'function') {
        setIsShown(true);
        return undefined;
      }
      let frame2 = 0;
      const frame1 = requestAnimationFrame(() => {
        frame2 = requestAnimationFrame(() => {
          setIsShown(true);
        });
      });
      return () => {
        cancelAnimationFrame(frame1);
        if (frame2) cancelAnimationFrame(frame2);
      };
    }

    setIsShown(false);
    if (prefersReducedMotion || exitDurationMs <= 0) {
      setIsMounted(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setIsMounted(false);
    }, exitDurationMs);
    return () => clearTimeout(timer);
  }, [isOpen, exitDurationMs, prefersReducedMotion]);

  return {
    shouldRender: isOpen || isMounted,
    isShown: isOpen && (prefersReducedMotion || isShown),
  };
}
