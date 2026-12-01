/**
 * Coordinates mount presence and open-state visibility for animated popovers.
 *
 * @packageDocumentation
 */
import { useEffect, useState } from 'react';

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
