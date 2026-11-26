/**
 * Holds a value twice: once as state, for the interface, and once as a ref, for callbacks.
 *
 * @remarks
 * Some values must be readable by a handler *before* the render they trigger. A handler that
 * chooses the solo game's response pace, or raises the draw-offer notice, then starts the
 * match in the same tick: the scheduler and the clock read the mirror and must already see
 * the new value. An effect would fill it too late, so the setter writes the mirror first.
 *
 * Writing during render is not an option — an abandoned render would leave the ref pointing
 * at a value that was never displayed — hence the setter, which only runs on a user action.
 *
 * @packageDocumentation
 */
import { useCallback, useRef, useState, type MutableRefObject } from 'react';

/** A value, its mirror for callbacks, and the setter that keeps both in step. */
export interface MirroredState<T> {
  /** The value the interface renders. */
  readonly value: T;
  /** The same value, readable synchronously by callbacks. */
  readonly ref: MutableRefObject<T>;
  readonly set: (next: T) => void;
}

/**
 * Returns a mirrored piece of state.
 *
 * @param initial - Value used for both the state and the mirror.
 * @returns State, mirror and setter.
 */
export function useMirroredState<T>(initial: T): MirroredState<T> {
  const [value, setValue] = useState<T>(initial);
  const ref = useRef<T>(initial);
  const set = useCallback((next: T) => {
    ref.current = next;
    setValue(next);
  }, []);
  return { value, ref, set };
}
