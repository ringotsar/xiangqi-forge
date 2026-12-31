/**
 * Pause flag of a live human-vs-bot match (PMB-06).
 *
 * @remarks
 * Extracted from `useGameModeController` on the patron of
 * `useSimulationPauseState`. The bot scheduler and the board input handlers
 * read the pause through the ref as early as their own setup, while
 * `useHumanVsBotPauseControls` drives the flag later; this hook owns the single
 * source of truth both use. The pause is a true clock freeze (see
 * `MatchClock.freeze`), never the simulation's `capture` + `stop` + `resume`
 * patron, which would reset the clock history and silently break undo to a
 * ply played before the pause. Starting a new match resets the pause.
 *
 * @packageDocumentation
 */
import { useCallback, useRef, useState, type MutableRefObject } from 'react';

/** Pause flag of the humanVsBot match, shared with the scheduler and move handlers. */
export interface HumanVsBotPauseState {
  isHumanVsBotPaused: boolean;
  isHumanVsBotPausedRef: MutableRefObject<boolean>;
  setHumanVsBotPaused: (paused: boolean) => void;
  resetHumanVsBotPause: () => void;
}

/** Owns the pause flag of the humanVsBot match. */
export function useHumanVsBotPauseState(): HumanVsBotPauseState {
  const [isHumanVsBotPaused, setIsHumanVsBotPaused] = useState(false);
  const isHumanVsBotPausedRef = useRef(false);
  const setHumanVsBotPaused = useCallback((paused: boolean) => {
    isHumanVsBotPausedRef.current = paused;
    setIsHumanVsBotPaused(paused);
  }, []);
  const resetHumanVsBotPause = useCallback(() => {
    setHumanVsBotPaused(false);
  }, [setHumanVsBotPaused]);

  return {
    isHumanVsBotPaused,
    isHumanVsBotPausedRef,
    setHumanVsBotPaused,
    resetHumanVsBotPause,
  };
}
