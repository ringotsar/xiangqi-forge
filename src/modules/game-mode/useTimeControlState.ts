/**
 * Time-control selection and clock-flag handling of the mode controller.
 *
 * @remarks
 * Extracted from `useGameModeController` for the 500-line cap. The selection
 * is validated by the core schema before it is stored (and mirrored into a
 * ref the scheduler can read in the same tick); the flag handling ends a live
 * match on the flagged colour's timeout, ignoring flags outside live play.
 *
 * @packageDocumentation
 */
import { useCallback, useRef, useState, type MutableRefObject } from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { GameMode } from '@xiangqi-forge/core/game-mode';
import { isLiveGame, timeoutResult } from '@xiangqi-forge/core/game-mode';
import {
  DEFAULT_TIME_CONTROL,
  TimeControlSchema,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';
import type { GameResult } from '../solo-game';

/** The selected time control, its same-tick mirror and its validated setter. */
export function useTimeControlState() {
  const [timeControl, setTimeControlState] = useState<TimeControl>({ ...DEFAULT_TIME_CONTROL });
  const timeControlRef = useRef(timeControl);
  const setTimeControl = useCallback((control: TimeControl) => {
    const validated = TimeControlSchema.parse(control);
    timeControlRef.current = validated;
    setTimeControlState(validated);
  }, []);

  return { timeControl, timeControlRef, setTimeControl };
}

/** Session state and callback the clock-flag handling reads and drives. */
export interface ClockFlagOptions {
  gameResultRef: MutableRefObject<GameResult | null>;
  modeRef: MutableRefObject<GameMode>;
  humanColorRef: MutableRefObject<PieceColor>;
  latestPlyRef: MutableRefObject<number>;
  handleGameOver: (result: GameResult, delayMs: number) => void;
}

/**
 * Ends the match when `color` flags, unless the match is not live.
 *
 * @remarks
 * Flags outside a live match (analysis, review, an already-ended game) are
 * ignored; a live flag ends the match at once with no modal delay. Kept a
 * pure function of the refs so the controller can invoke it from the clock
 * callback created before `handleGameOver` exists.
 */
export function handleClockFlag(options: ClockFlagOptions, color: PieceColor): void {
  const { gameResultRef, modeRef, humanColorRef, latestPlyRef, handleGameOver } = options;
  if (gameResultRef.current || !isLiveGame(modeRef.current)) return;
  handleGameOver(
    timeoutResult(
      { mode: modeRef.current, humanColor: humanColorRef.current, flagged: color },
      { totalPlies: latestPlyRef.current },
    ),
    0,
  );
}
