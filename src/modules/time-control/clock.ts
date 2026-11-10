import { z } from 'zod';
import type { PieceColor } from '../xiangqi-core/types';

export const TimeControlSchema = z.object({
  id: z.enum(['bullet', 'blitz', 'rapid', 'classical', 'tournament', 'custom']),
  initialSeconds: z.number().int().min(1).max(10800),
  incrementSeconds: z.number().int().min(0).max(600),
});
export type TimeControl = z.infer<typeof TimeControlSchema>;

export const TIME_CONTROLS: readonly TimeControl[] = [
  { id: 'bullet', initialSeconds: 60, incrementSeconds: 1 },
  { id: 'blitz', initialSeconds: 180, incrementSeconds: 2 },
  { id: 'rapid', initialSeconds: 600, incrementSeconds: 5 },
  { id: 'classical', initialSeconds: 1200, incrementSeconds: 5 },
  { id: 'tournament', initialSeconds: 2700, incrementSeconds: 10 },
];
export const DEFAULT_TIME_CONTROL: TimeControl = TIME_CONTROLS[2]!;

export interface ClockSnapshot {
  remainingMs: Record<PieceColor, number>;
  activeColor: PieceColor | null;
  flaggedColor: PieceColor | null;
  control: TimeControl;
}

export function formatClockTime(milliseconds: number): string {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

/** Pure Fischer clock. Timestamps are supplied by the caller, never by a timer tick count. */
export class MatchClock {
  private control: TimeControl;
  private remainingMs: Record<PieceColor, number>;
  private activeColor: PieceColor | null = null;
  private flaggedColor: PieceColor | null = null;
  private startedAt = 0;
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
    this.history = [{ remainingMs: { ...this.remainingMs }, turn: 'red' }];
  }

  snapshot(now: number): ClockSnapshot {
    const remainingMs = { ...this.remainingMs };
    if (this.activeColor) {
      remainingMs[this.activeColor] = Math.max(0, remainingMs[this.activeColor] - Math.max(0, now - this.startedAt));
    }
    return { remainingMs, activeColor: this.activeColor, flaggedColor: this.flaggedColor, control: { ...this.control } };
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

  /** Restore the clock at the beginning of the undone turn; increments cannot accumulate. */
  undoToPly(ply: number, now: number): boolean {
    if (this.flaggedColor || this.checkTimeout(now)) return false;
    const entry = this.history[ply];
    if (!entry) return false;
    this.remainingMs = { ...entry.remainingMs };
    this.activeColor = entry.turn;
    this.startedAt = now;
    this.history = this.history.slice(0, ply + 1);
    return true;
  }
}

export function toPgnTimeControl(control: TimeControl): string {
  return `${control.initialSeconds}+${control.incrementSeconds}`;
}

export const TIME_CONTROL_LABELS: Record<TimeControl['id'], string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapide',
  classical: 'Classique',
  tournament: 'Tournoi',
  custom: 'Personnalisé',
};

export function describeControl(control: TimeControl): string {
  const minutes = Math.floor(control.initialSeconds / 60);
  const seconds = control.initialSeconds % 60;
  return `${TIME_CONTROL_LABELS[control.id]} · ${minutes ? `${minutes} min` : ''}${seconds ? ` ${seconds} s` : ''} + ${control.incrementSeconds} s`;
}

export function describeLocalizedControl(
  control: TimeControl,
  translate: (path: string, fallback?: string) => string
): string {
  const label = translate(
    `ui.timeControl.presets.${control.id}`,
    TIME_CONTROL_LABELS[control.id]
  );
  const minutes = Math.floor(control.initialSeconds / 60);
  const seconds = control.initialSeconds % 60;
  return `${label} · ${minutes ? `${minutes} min` : ''}${seconds ? ` ${seconds} s` : ''} + ${control.incrementSeconds} s`;
}
