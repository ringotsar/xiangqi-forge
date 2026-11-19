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
export const TimeControlSchema = z.object({
  id: z.enum(['bullet', 'blitz', 'rapid', 'classical', 'tournament', 'custom']),
  initialSeconds: z.number().int().min(1).max(10800),
  incrementSeconds: z.number().int().min(0).max(600),
});
/** Validated time-control preset shape. */
export type TimeControl = z.infer<typeof TimeControlSchema>;

/** Frozen values for an active match; no wall-clock timestamp is persisted. */
export const ResumableClockSchema = z.object({
  control: TimeControlSchema,
  remainingMs: z.object({ red: z.number().positive(), black: z.number().positive() }),
});
export type ResumableClock = z.infer<typeof ResumableClockSchema>;

/** Built-in time-control presets, from untimed to rapid play. */
export const TIME_CONTROLS: readonly TimeControl[] = [
  { id: 'bullet', initialSeconds: 60, incrementSeconds: 1 },
  { id: 'blitz', initialSeconds: 180, incrementSeconds: 2 },
  { id: 'rapid', initialSeconds: 600, incrementSeconds: 5 },
  { id: 'classical', initialSeconds: 1200, incrementSeconds: 5 },
  { id: 'tournament', initialSeconds: 2700, incrementSeconds: 10 },
];
/** Default clock preset used when a game has no explicit time control. */
export const DEFAULT_TIME_CONTROL: TimeControl = TIME_CONTROLS[2]!;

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
  private flaggedColor: PieceColor | null = null;
  private startedAt = 0;
  private firstHistoryPly = 0;
  private history: { remainingMs: Record<PieceColor, number>; turn: PieceColor }[] = [];

  constructor(control: TimeControl = DEFAULT_TIME_CONTROL) {
    this.control = TimeControlSchema.parse(control);
    this.remainingMs = { red: control.initialSeconds * 1000, black: control.initialSeconds * 1000 };
  }

  start(control: TimeControl, now: number): void {
    this.control = TimeControlSchema.parse(control);
    this.remainingMs = { red: control.initialSeconds * 1000, black: control.initialSeconds * 1000 };
    this.activeColor = 'red';
    this.flaggedColor = null;
    this.startedAt = now;
    this.firstHistoryPly = 0;
    this.history = [{ remainingMs: { ...this.remainingMs }, turn: 'red' }];
  }

  /** Start ticking from a frozen position. Earlier plies have no clock checkpoints. */
  resume(saved: ResumableClock, turn: PieceColor, ply: number, now: number): void {
    const { control, remainingMs } = ResumableClockSchema.parse(saved);
    this.control = control;
    this.remainingMs = remainingMs;
    this.activeColor = turn;
    this.flaggedColor = null;
    this.startedAt = now;
    this.firstHistoryPly = ply;
    this.history = [{ remainingMs: { ...remainingMs }, turn }];
  }

  /** Reads a fresh frozen state without altering the active clock. */
  capture(now: number): ResumableClock | null {
    const { activeColor, flaggedColor, control, remainingMs } = this.snapshot(now);
    if (!activeColor || flaggedColor || remainingMs.red <= 0 || remainingMs.black <= 0) return null;
    return { control, remainingMs };
  }

  snapshot(now: number): ClockSnapshot {
    const remainingMs = { ...this.remainingMs };
    if (this.activeColor) {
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
    if (this.activeColor && this.snapshot(now).remainingMs[this.activeColor] <= 0) {
      this.flaggedColor = this.activeColor;
      this.remainingMs[this.activeColor] = 0;
      this.activeColor = null;
    }
    return this.flaggedColor;
  }

  completeMove(color: PieceColor, now: number): boolean {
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
    this.flaggedColor = null;
    this.startedAt = 0;
    this.firstHistoryPly = 0;
    this.history = [];
  }

  /** Restore the clock at the beginning of the undone turn; increments cannot accumulate. */
  undoToPly(ply: number, now: number): boolean {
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
  return `${control.initialSeconds}+${control.incrementSeconds}`;
}

/** Translation keys for the built-in time-control presets. */
export const TIME_CONTROL_LABELS: Record<TimeControl['id'], string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapide',
  classical: 'Classique',
  tournament: 'Tournoi',
  custom: 'Personnalisé',
};

/** Returns a compact, language-independent description of a time control. */
export function describeControl(control: TimeControl): string {
  const minutes = Math.floor(control.initialSeconds / 60);
  const seconds = control.initialSeconds % 60;
  return `${TIME_CONTROL_LABELS[control.id]} · ${minutes ? `${minutes} min` : ''}${seconds ? ` ${seconds} s` : ''} + ${control.incrementSeconds} s`;
}

/** Formats a time-control description using the supplied translation callback. */
export function describeLocalizedControl(
  control: TimeControl,
  translate: (path: string) => string,
): string {
  const label = translate(`ui.timeControl.presets.${control.id}`);
  const minutes = Math.floor(control.initialSeconds / 60);
  const seconds = control.initialSeconds % 60;
  return `${label} · ${minutes ? `${minutes} min` : ''}${seconds ? ` ${seconds} s` : ''} + ${control.incrementSeconds} s`;
}
