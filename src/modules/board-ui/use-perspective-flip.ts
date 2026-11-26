/**
 * Perspective flip animation of the board.
 *
 * @remarks
 * Tracks `isFlipped` changes and reports the animation state; the board keeps
 * rendering from the returned flags. The animation is active on single-move
 * plies or when flipping perspective ("Vue Rouge" / "Vue Noir").
 *
 * @packageDocumentation
 */
import { useEffect, useRef, useState } from 'react';
import { PERSPECTIVE_FLIP_DURATION_MS } from './constants';

/** What the board needs to know about the flip animation. */
export interface PerspectiveFlipState {
  isFlipping: boolean;
  isFlippingActive: boolean;
  canAnimate: boolean;
}

/** Tracks perspective flips and reports their animation state. */
export function usePerspectiveFlip(isFlipped: boolean, animated: boolean): PerspectiveFlipState {
  const hasMountedRef = useRef<boolean>(false);
  const prevFlippedRef = useRef<boolean>(isFlipped);
  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Detect flip change during render
  const flipJustHappened = hasMountedRef.current && prevFlippedRef.current !== isFlipped;
  const isFlippingActive = flipJustHappened || isFlipping;

  useEffect(() => {
    if (hasMountedRef.current && prevFlippedRef.current !== isFlipped) {
      prevFlippedRef.current = isFlipped;
      setIsFlipping(true);
      if (flipTimerRef.current) {
        clearTimeout(flipTimerRef.current);
      }
      flipTimerRef.current = setTimeout(() => {
        setIsFlipping(false);
      }, PERSPECTIVE_FLIP_DURATION_MS + 20);
    }
  }, [isFlipped]);

  useEffect(() => {
    hasMountedRef.current = true;
    return () => {
      if (flipTimerRef.current) {
        clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  // Animation is active on single-move plies or when flipping perspective ("Vue Rouge" / "Vue Noir")
  const canAnimate = (hasMountedRef.current && animated) || isFlippingActive;

  return { isFlipping, isFlippingActive, canAnimate };
}
