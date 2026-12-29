/**
 * Implements deterministic Fischer-clock state transitions and time-control formatting.
 *
 * @remarks
 * The clock is pure with respect to time: callers provide timestamps, and this
 * module does not create timers or access browser APIs.
 *
 * @packageDocumentation
 */
import { z } from 'zod';
import type { PieceColor } from '../xiangqi-core/types';

/** Validates the initial time and per-move increment of a match clock. */
export const TimeControlSchema = z
  .object({
    id: z.enum(['unlimited', 'bullet', 'blitz', 'rapid', 'classical', 'tournament', 'custom']),
    initialSeconds: z.number().int().min(0).max(10800),
    incrementSeconds: z.number().int().min(0).max(600),
  })
  .refine(
    (control) =>
      control.id === 'unlimited'
        ? control.initialSeconds === 0 && control.incrementSeconds === 0
        : control.initialSeconds >= 1,
    { message: 'Timed controls require at least 1 initial second; unlimited requires 0/0.' },
  );
/** Validated time-control preset shape. */
export type TimeControl = z.infer<typeof TimeControlSchema>;

/** Returns whether the given time control represents an untimed (unlimited) game. */
export function isUnlimitedTimeControl(control: TimeControl): boolean {
  return control.id === 'unlimited';
}

/** Frozen values for an active match; no wall-clock timestamp is persisted. */
export const ResumableClockSchema = z
  .object({
    control: TimeControlSchema,
    remainingMs: z.object({ red: z.number().min(0), black: z.number().min(0) }),
  })
  .refine(
    (saved) =>
      saved.control.id === 'unlimited'
        ? saved.remainingMs.red === 0 && saved.remainingMs.black === 0
        : saved.remainingMs.red > 0 && saved.remainingMs.black > 0,
    { message: 'Timed resumable clocks require positive remainingMs; unlimited requires 0/0.' },
  );
export type ResumableClock = z.infer<typeof ResumableClockSchema>;

/** Untimed preset (no clock limit, no increment). */
export const UNLIMITED_TIME_CONTROL: TimeControl = {
  id: 'unlimited',
  initialSeconds: 0,
  incrementSeconds: 0,
};

/** Built-in time-control presets (indices 0..4 keep historical timed order; index 5 is unlimited). */
export const TIME_CONTROLS: readonly TimeControl[] = [
  { id: 'bullet', initialSeconds: 60, incrementSeconds: 1 },
  { id: 'blitz', initialSeconds: 180, incrementSeconds: 2 },
  { id: 'rapid', initialSeconds: 600, incrementSeconds: 5 },
  { id: 'classical', initialSeconds: 1200, incrementSeconds: 10 },
  { id: 'tournament', initialSeconds: 2700, incrementSeconds: 15 },
  UNLIMITED_TIME_CONTROL,
];
/** Default clock preset used when a game has no explicit time control. */
export const DEFAULT_TIME_CONTROL: TimeControl = UNLIMITED_TIME_CONTROL;

/** Read-only snapshot of both clocks and their running state. */
export interface ClockSnapshot {
  remainingMs: Record<PieceColor, number>;
  activeColor: PieceColor | null;
  flaggedColor: PieceColor | null;
  control: TimeControl;
}

/** Formats a non-negative duration as a clock display string. */
export function formatClockTime(milliseconds: number): string {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

/**
 * Tracks elapsed time and increments for both sides of one match.
 *
 * @remarks
 * Timestamps are supplied by the caller, so timer accuracy does not depend on tick counts.
 */
export class MatchClock {
  private control: TimeControl;
  private remainingMs: Record<PieceColor, number>;
  private activeColor: PieceColor | null = null;
  private unlimitedActive = false;
  private flaggedColor: PieceColor | null = null;
  private startedAt = 0;
  private firstHistoryPly = 0;
  private history: { remainingMs: Record<PieceColor, number>; turn: PieceColor }[] = [];
  private frozen = false;
  private frozenActiveColor: PieceColor | null = null;

  constructor(control: TimeControl = DEFAULT_TIME_CONTROL) {
    this.control = TimeControlSchema.parse(control);
    this.remainingMs = { red: control.initialSeconds * 1000, black: control.initialSeconds * 1000 };
  }

  start(control: TimeControl, now: number): void {
    this.control = TimeControlSchema.parse(control);
    this.remainingMs = { red: control.initialSeconds * 1000, black: control.initialSeconds * 1000 };
    if (isUnlimitedTimeControl(this.control)) {
      this.activeColor = null;
      this.unlimitedActive = true;
    } else {
      this.activeColor = 'red';
      this.unlimitedActive = false;
    }
    this.flaggedColor = null;
    this.startedAt = now;
    this.firstHistoryPly = 0;
    this.history = [{ remainingMs: { ...this.remainingMs }, turn: 'red' }];
    this.frozen = false;
    this.frozenActiveColor = null;
  }

  /** Start ticking from a frozen position. Earlier plies have no clock checkpoints. */
  resume(saved: ResumableClock, turn: PieceColor, ply: number, now: number): void {
    const { control, remainingMs } = ResumableClockSchema.parse(saved);
    this.control = control;
    this.remainingMs = remainingMs;
    if (isUnlimitedTimeControl(control)) {
      this.activeColor = null;
      this.unlimitedActive = true;
    } else {
      this.activeColor = turn;
      this.unlimitedActive = false;
    }
    this.flaggedColor = null;
    this.startedAt = now;
    this.firstHistoryPly = ply;
    this.history = [{ remainingMs: { ...remainingMs }, turn }];
    this.frozen = false;
    this.frozenActiveColor = null;
  }

  /** Reads a fresh frozen state without altering the active clock. */
  capture(now: number): ResumableClock | null {
    const snapshot = this.snapshot(now);
    const { flaggedColor, control, remainingMs } = snapshot;
    // A frozen clock has no running side, but its settled balances are still
    // capturable: the side remembered at the freeze is the active one here.
    const activeColor = this.frozen ? this.frozenActiveColor : snapshot.activeColor;
    if (isUnlimitedTimeControl(control)) {
      return this.unlimitedActive && !flaggedColor
        ? { control, remainingMs: { red: 0, black: 0 } }
        : null;
    }
    if (!activeColor || flaggedColor || remainingMs.red <= 0 || remainingMs.black <= 0) {
      return null;
    }
    return { control, remainingMs };
  }

  snapshot(now: number): ClockSnapshot {
    const remainingMs = { ...this.remainingMs };
    if (this.activeColor && !isUnlimitedTimeControl(this.control)) {
      remainingMs[this.activeColor] = Math.max(
        0,
        remainingMs[this.activeColor] - Math.max(0, now - this.startedAt),
      );
    }
    return {
      remainingMs,
      activeColor: this.activeColor,
      flaggedColor: this.flaggedColor,
      control: { ...this.control },
    };
  }

  /** Settles the deadline before accepting a move, including when browser timers were suspended. */
  checkTimeout(now: number): PieceColor | null {
    if (isUnlimitedTimeControl(this.control)) {
      return null;
    }
    if (this.frozen) {
      return this.flaggedColor;
    }
    if (this.activeColor && this.snapshot(now).remainingMs[this.activeColor] <= 0) {
      this.flaggedColor = this.activeColor;
      this.remainingMs[this.activeColor] = 0;
      this.activeColor = null;
    }
    return this.flaggedColor;
  }

  completeMove(color: PieceColor, now: number): boolean {
    if (this.frozen) return false;
    if (isUnlimitedTimeControl(this.control)) {
      return this.unlimitedActive;
    }
    if (this.checkTimeout(now) || this.activeColor !== color) return false;
    this.remainingMs = this.snapshot(now).remainingMs;
    this.remainingMs[color] += this.control.incrementSeconds * 1000;
    this.activeColor = color === 'red' ? 'black' : 'red';
    this.startedAt = now;
    this.history.push({ remainingMs: { ...this.remainingMs }, turn: this.activeColor });
    return true;
  }

  stop(now: number): void {
    this.remainingMs = this.snapshot(now).remainingMs;
    this.activeColor = null;
    this.unlimitedActive = false;
    this.frozen = false;
    this.frozenActiveColor = null;
  }

  /**
   * Freezes the running clock without touching its history (humanVsBot pause, PMB-06).
   *
   * @remarks
   * Elapsed time is settled, the active colour is remembered, and no deduction
   * accrues while frozen. Unlike `stop()` + `resume()`, the undo checkpoints
   * and `firstHistoryPly` survive, so `undoToPly` keeps reaching plies played
   * before the pause once unfrozen. `capture()` still answers on the settled
   * balances. Returns `false` when there is nothing running to freeze.
   */
  freeze(now: number): boolean {
    if (this.frozen) return false;
    if (isUnlimitedTimeControl(this.control)) {
      if (!this.unlimitedActive || this.flaggedColor) return false;
      this.frozen = true;
      this.frozenActiveColor = null;
      return true;
    }
    if (!this.activeColor || this.checkTimeout(now)) return false;
    this.remainingMs = this.snapshot(now).remainingMs;
    this.frozenActiveColor = this.activeColor;
    this.activeColor = null;
    this.frozen = true;
    return true;
  }

  /**
   * Resumes a clock frozen by {@link freeze}, keeping every undo checkpoint.
   *
   * @remarks
   * Only the running side and its start timestamp change; history,
   * `firstHistoryPly` and balances are exactly as frozen. Returns `false`
   * when the clock is not frozen.
   */
  unfreeze(now: number): boolean {
    if (!this.frozen) return false;
    this.frozen = false;
    if (!isUnlimitedTimeControl(this.control)) {
      this.activeColor = this.frozenActiveColor;
      this.startedAt = now;
    }
    this.frozenActiveColor = null;
    return true;
  }

  /** True while the clock is frozen by {@link freeze} (humanVsBot pause). */
  isFrozen(): boolean {
    return this.frozen;
  }

  /**
   * Clears a previous match, including its flag, without starting the clock.
   *
   * @remarks
   * An untimed match never calls `start`, so a flag left by an earlier timed
   * match would otherwise keep `checkTimeout` returning that colour for ever.
   *
   * @param control The control whose initial time is shown until a timed match starts.
   */
  reset(control: TimeControl = this.control): void {
    this.control = TimeControlSchema.parse(control);
    this.remainingMs = {
      red: this.control.initialSeconds * 1000,
      black: this.control.initialSeconds * 1000,
    };
    this.activeColor = null;
    this.unlimitedActive = false;
    this.flaggedColor = null;
    this.startedAt = 0;
    this.firstHistoryPly = 0;
    this.history = [];
    this.frozen = false;
    this.frozenActiveColor = null;
  }

  /** Restore the clock at the beginning of the undone turn; increments cannot accumulate. */
  undoToPly(ply: number, now: number): boolean {
    if (this.frozen) return false;
    if (isUnlimitedTimeControl(this.control)) {
      if (!this.unlimitedActive || ply < this.firstHistoryPly) return false;
      this.activeColor = null;
      return true;
    }
    if (this.flaggedColor || this.checkTimeout(now)) return false;
    const index = ply - this.firstHistoryPly;
    const entry = this.history[index];
    if (!entry) return false;
    this.remainingMs = { ...entry.remainingMs };
    this.activeColor = entry.turn;
    this.startedAt = now;
    this.history = this.history.slice(0, index + 1);
    return true;
  }
}

/** Converts a time-control preset to the PGN `TimeControl` header format. */
export function toPgnTimeControl(control: TimeControl): string {
  if (isUnlimitedTimeControl(control)) {
    return '-';
  }
  return `${control.initialSeconds}+${control.incrementSeconds}`;
}

/** Translation keys for the built-in time-control presets. */
export const TIME_CONTROL_LABELS: Record<TimeControl['id'], string> = {
  unlimited: 'Temps illimité',
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapide',
  classical: 'Classique',
  tournament: 'Tournoi',
  custom: 'Personnalisé',
};

function formatControlDuration(control: TimeControl): string {
  const minutes = Math.floor(control.initialSeconds / 60);
  const seconds = control.initialSeconds % 60;
  const parts: string[] = [];
  if (minutes > 0) parts.push(`${minutes} min`);
  if (seconds > 0) parts.push(`${seconds} s`);
  const base = parts.length > 0 ? `${parts.join(' ')} ` : '';
  return `${base}+ ${control.incrementSeconds} s`;
}

/** Returns a compact, language-independent description of a time control. */
export function describeControl(control: TimeControl): string {
  if (isUnlimitedTimeControl(control)) {
    return TIME_CONTROL_LABELS.unlimited;
  }
  return `${TIME_CONTROL_LABELS[control.id]} · ${formatControlDuration(control)}`;
}

/** Formats a time-control description using the supplied translation callback. */
export function describeLocalizedControl(
  control: TimeControl,
  translate: (path: string) => string,
): string {
  const label = translate(`ui.timeControl.presets.${control.id}`);
  if (isUnlimitedTimeControl(control)) {
    return label;
  }
  return `${label} · ${formatControlDuration(control)}`;
}
