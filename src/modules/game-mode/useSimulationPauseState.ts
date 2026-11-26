/**
 * Pause flag of an autonomous bot-vs-bot match.
 *
 * @remarks
 * Extracted from `useGameModeController`. The bot scheduler reads the pause
 * through the ref as early as its own setup, while `useSimulationControls`
 * drives the flag later; this hook owns the single source of truth both use,
 * plus the frozen clock the resume restores. Starting a new match resets the
 * pause: a finished simulation must not carry its pause into the next one.
 *
 * @packageDocumentation
 */
import { useCallback, useRef, useState, type MutableRefObject } from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { useGameClock } from '../time-control/useGameClock';

type ClockControls = ReturnType<typeof useGameClock>;

/** Pause flag of the autonomous match, shared with the bot scheduler. */
export interface SimulationPauseState {
  isBotVsBotPaused: boolean;
  isBotVsBotPausedRef: MutableRefObject<boolean>;
  setSimulationPaused: (paused: boolean) => void;
  resetSimulationPause: () => void;
  pausedSimulationClock: MutableRefObject<{
    saved: NonNullable<ReturnType<ClockControls['capture']>>;
    turn: PieceColor;
    ply: number;
  } | null>;
}

/** Owns the pause flag of an autonomous match and its frozen clock. */
export function useSimulationPauseState(): SimulationPauseState {
  const [isBotVsBotPaused, setIsBotVsBotPaused] = useState(false);
  const isBotVsBotPausedRef = useRef(false);
  const setSimulationPaused = useCallback((paused: boolean) => {
    isBotVsBotPausedRef.current = paused;
    setIsBotVsBotPaused(paused);
  }, []);
  const pausedSimulationClock = useRef<{
    saved: NonNullable<ReturnType<ClockControls['capture']>>;
    turn: PieceColor;
    ply: number;
  } | null>(null);
  const resetSimulationPause = useCallback(() => {
    pausedSimulationClock.current = null;
    setSimulationPaused(false);
  }, [setSimulationPaused]);

  return {
    isBotVsBotPaused,
    isBotVsBotPausedRef,
    setSimulationPaused,
    resetSimulationPause,
    pausedSimulationClock,
  };
}
