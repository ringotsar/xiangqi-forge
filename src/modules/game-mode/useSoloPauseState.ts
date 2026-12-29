/**
 * Pause flag of a live human-vs-bot match (PMB-06).
 *
 * @remarks
 * Extracted from `useGameModeController` on the patron of
 * `useSimulationPauseState`. The bot scheduler and the board input handlers
 * read the pause through the ref as early as their own setup, while
 * `useSoloPauseControls` drives the flag later; this hook owns the single
 * source of truth both use. The pause is a true clock freeze (see
 * `MatchClock.freeze`), never the simulation's `capture` + `stop` + `resume`
 * patron, which would reset the clock history and silently break undo to a
 * ply played before the pause. Starting a new match resets the pause.
 *
 * @packageDocumentation
 */
import { useCallback, useRef, useState, type MutableRefObject } from 'react';

/** Pause flag of the solo match, shared with the scheduler and move handlers. */
export interface SoloPauseState {
  isSoloPaused: boolean;
  isSoloPausedRef: MutableRefObject<boolean>;
  setSoloPaused: (paused: boolean) => void;
  resetSoloPause: () => void;
}

/** Owns the pause flag of the solo (human-vs-bot) match. */
export function useSoloPauseState(): SoloPauseState {
  const [isSoloPaused, setIsSoloPaused] = useState(false);
  const isSoloPausedRef = useRef(false);
  const setSoloPaused = useCallback((paused: boolean) => {
    isSoloPausedRef.current = paused;
    setIsSoloPaused(paused);
  }, []);
  const resetSoloPause = useCallback(() => {
    setSoloPaused(false);
  }, [setSoloPaused]);

  return {
    isSoloPaused,
    isSoloPausedRef,
    setSoloPaused,
    resetSoloPause,
  };
}
