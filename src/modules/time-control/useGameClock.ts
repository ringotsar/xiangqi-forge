/**
 * Connects the deterministic match clock to React updates and timeout callbacks.
 *
 * @remarks
 * Interval scheduling and callback delivery live here; clock calculations remain
 * in `MatchClock` and receive explicit timestamps.
 *
 * @packageDocumentation
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import {
  MatchClock,
  type ResumableClock,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';

/**
 * Manages both players' clocks and reports the side that runs out of time.
 *
 * @param onTimeout Called with the color whose clock reached zero.
 * @returns Clock state and controls for starting, pausing, and updating the match.
 */
export function useGameClock(onTimeout: (color: PieceColor) => void) {
  const clockRef = useRef(new MatchClock());
  // Read by the interval tick, never during render: filled in a layout effect.
  const onTimeoutRef = useRef(onTimeout);
  useLayoutEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);
  const notifiedRef = useRef(false);
  const [snapshot, setSnapshot] = useState(() => clockRef.current.snapshot(Date.now()));

  const refresh = useCallback(() => {
    const now = Date.now();
    const flagged = clockRef.current.checkTimeout(now);
    setSnapshot(clockRef.current.snapshot(now));
    if (flagged && !notifiedRef.current) {
      notifiedRef.current = true;
      onTimeoutRef.current(flagged);
    }
    return !flagged;
  }, []);

  const start = useCallback((control: TimeControl) => {
    notifiedRef.current = false;
    clockRef.current.start(control, Date.now());
    setSnapshot(clockRef.current.snapshot(Date.now()));
  }, []);

  const resume = useCallback((saved: ResumableClock, turn: PieceColor, ply: number) => {
    const now = Date.now();
    clockRef.current.resume(saved, turn, ply, now);
    notifiedRef.current = false;
    setSnapshot(clockRef.current.snapshot(now));
  }, []);

  const capture = useCallback(() => clockRef.current.capture(Date.now()), []);

  /** Clears a finished match, including its flag, before an untimed session. */
  const reset = useCallback((control: TimeControl) => {
    clockRef.current.reset(control);
    notifiedRef.current = false;
    setSnapshot(clockRef.current.snapshot(Date.now()));
  }, []);

  const stop = useCallback(() => {
    clockRef.current.stop(Date.now());
    setSnapshot(clockRef.current.snapshot(Date.now()));
  }, []);

  const completeMove = useCallback(
    (color: PieceColor) => {
      const accepted = clockRef.current.completeMove(color, Date.now());
      refresh();
      return accepted;
    },
    [refresh],
  );

  const undoToPly = useCallback(
    (ply: number) => {
      const accepted = clockRef.current.undoToPly(ply, Date.now());
      refresh();
      return accepted;
    },
    [refresh],
  );

  const getRemainingMs = useCallback(
    (color: PieceColor) => clockRef.current.snapshot(Date.now()).remainingMs[color],
    [],
  );

  useEffect(() => {
    if (!snapshot.activeColor) return;
    // Recompute from the deadline after throttled/background intervals, never subtract a fixed tick.
    const timer = setInterval(refresh, 100);
    const onVisibilityChange = () => {
      refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onVisibilityChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onVisibilityChange);
    };
  }, [snapshot.activeColor, refresh]);

  return {
    snapshot,
    start,
    resume,
    capture,
    reset,
    stop,
    refresh,
    completeMove,
    undoToPly,
    getRemainingMs,
  };
}
