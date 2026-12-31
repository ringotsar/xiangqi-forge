/**
 * Tests time-control validation, clock transitions, increments, undo, and timeout behavior.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import {
  MatchClock,
  TIME_CONTROLS,
  TimeControlSchema,
  UNLIMITED_TIME_CONTROL,
  describeLocalizedControl,
  formatClockTime,
  toPgnTimeControl,
} from '@xiangqi-forge/core/time-control';

const bullet = TIME_CONTROLS[0]!;

describe('Fischer time controls', () => {
  it('defines the six requested cadences in seconds', () => {
    expect(
      TIME_CONTROLS.map(({ id, initialSeconds, incrementSeconds }) => [
        id,
        initialSeconds,
        incrementSeconds,
      ]),
    ).toEqual([
      ['bullet', 60, 1],
      ['blitz', 180, 2],
      ['rapid', 600, 5],
      ['classical', 1200, 10],
      ['tournament', 2700, 15],
      ['unlimited', 0, 0],
    ]);
  });

  it('uses the localized preset name in the cadence description', () => {
    const description = describeLocalizedControl(TIME_CONTROLS[2]!, (path) =>
      path === 'ui.timeControl.presets.rapid' ? 'Schnellschach' : path,
    );

    expect(description).toBe('Schnellschach · 10 min + 5 s');
  });

  it.each([
    { initialSeconds: 0, incrementSeconds: 1 },
    { initialSeconds: -1, incrementSeconds: 1 },
    { initialSeconds: 1.5, incrementSeconds: 1 },
    { initialSeconds: 10801, incrementSeconds: 1 },
    { initialSeconds: 60, incrementSeconds: -1 },
    { initialSeconds: 60, incrementSeconds: 601 },
    { initialSeconds: Number.NaN, incrementSeconds: 1 },
  ])('rejects invalid custom controls: %o', (values) => {
    expect(TimeControlSchema.safeParse({ id: 'custom', ...values }).success).toBe(false);
  });

  it('accepts a one-second custom clock without increment', () => {
    expect(
      TimeControlSchema.parse({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 })
        .initialSeconds,
    ).toBe(1);
  });

  it('does not start counting until a match starts', () => {
    const clock = new MatchClock(bullet);
    expect(clock.snapshot(500000).remainingMs).toEqual({ red: 60000, black: 60000 });
    expect(clock.checkTimeout(500000)).toBeNull();
  });

  it('starts with Red and only charges the active camp', () => {
    const clock = new MatchClock();
    clock.start(bullet, 1000);
    expect(clock.snapshot(6000)).toMatchObject({
      activeColor: 'red',
      remainingMs: { red: 55000, black: 60000 },
    });
    expect(clock.completeMove('red', 6000)).toBe(true);
    expect(clock.snapshot(10000)).toMatchObject({
      activeColor: 'black',
      remainingMs: { red: 56000, black: 56000 },
    });
    expect(clock.completeMove('black', 10000)).toBe(true);
    expect(clock.snapshot(10000).remainingMs).toEqual({ red: 56000, black: 57000 });
  });

  it('credits each increment exactly once and rejects wrong-turn moves', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.completeMove('black', 100)).toBe(false);
    expect(clock.completeMove('red', 100)).toBe(true);
    expect(clock.completeMove('red', 100)).toBe(false);
    expect(clock.snapshot(100).remainingMs.red).toBe(60900);
  });

  it('flags at the exact deadline and never rescues a late move with increment', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.completeMove('red', 60000)).toBe(false);
    expect(clock.snapshot(60000)).toMatchObject({
      flaggedColor: 'red',
      activeColor: null,
      remainingMs: { red: 0, black: 60000 },
    });
    expect(clock.completeMove('red', 60001)).toBe(false);
  });

  it('accepts a move just before the deadline', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.completeMove('red', 59999)).toBe(true);
    expect(clock.snapshot(59999).remainingMs.red).toBe(1001);
  });

  it('recomputes expiration after a suspended tab without intermediate ticks', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    clock.completeMove('red', 1000);
    expect(clock.checkTimeout(500000)).toBe('black');
    expect(clock.snapshot(500000).remainingMs).toEqual({ red: 60000, black: 0 });
  });

  it('freezes both times after a result or a switch to analysis', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    clock.stop(2500);
    expect(clock.snapshot(900000)).toMatchObject({
      activeColor: null,
      remainingMs: { red: 57500, black: 60000 },
    });
    expect(clock.checkTimeout(900000)).toBeNull();
  });

  it('restores snapshots on undo without farming increments', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    clock.completeMove('red', 1000);
    clock.completeMove('black', 2000);
    expect(clock.undoToPly(1, 3000)).toBe(true);
    expect(clock.snapshot(3000)).toMatchObject({
      activeColor: 'black',
      remainingMs: { red: 60000, black: 60000 },
    });
    clock.completeMove('black', 4000);
    expect(clock.snapshot(4000).remainingMs.black).toBe(60000);
    expect(clock.undoToPly(0, 5000)).toBe(true);
    expect(clock.snapshot(5000).remainingMs).toEqual({ red: 60000, black: 60000 });
  });

  it('does not allow undo to revive a flagged player', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.undoToPly(0, 60000)).toBe(false);
    expect(clock.checkTimeout(60000)).toBe('red');
  });

  it('clears a finished match, flag included, without starting a new clock', () => {
    const clock = new MatchClock();
    clock.start({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 }, 0);
    expect(clock.checkTimeout(1_000)).toBe('red');
    expect(clock.snapshot(1_000).activeColor).toBeNull();

    clock.reset(TIME_CONTROLS[1]!);
    // An untimed session never calls `start`: only `reset` can clear the flag.
    expect(clock.checkTimeout(90_000)).toBeNull();
    expect(clock.snapshot(90_000)).toMatchObject({
      activeColor: null,
      flaggedColor: null,
      remainingMs: { red: 180_000, black: 180_000 },
    });
    expect(clock.snapshot(90_000).control).toEqual(TIME_CONTROLS[1]);
  });

  it('resets times, increment, history and flag for a new match', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    clock.checkTimeout(60000);
    clock.start(TIME_CONTROLS[1]!, 70000);
    expect(clock.snapshot(70000)).toMatchObject({
      activeColor: 'red',
      flaggedColor: null,
      remainingMs: { red: 180000, black: 180000 },
    });
    expect(clock.completeMove('red', 71000)).toBe(true);
    expect(clock.snapshot(71000).remainingMs.red).toBe(181000);
  });

  it.each([
    [0, '00:00'],
    [-1, '00:00'],
    [1, '00:01'],
    [999, '00:01'],
    [60000, '01:00'],
    [2700000, '45:00'],
  ])('formats %s ms as %s', (ms, expected) => {
    expect(formatClockTime(ms as number)).toBe(expected);
  });

  it('exports PGN TimeControl as seconds plus increment', () => {
    expect(toPgnTimeControl(bullet)).toBe('60+1');
  });
});

describe('suspended Fischer clocks', () => {
  it('resumes at the saved millisecond balances and restores only known undo checkpoints', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.completeMove('red', 2000)).toBe(true);
    const saved = clock.capture(3500)!;
    expect(saved.remainingMs).toEqual({ red: 59_000, black: 58_500 });

    const restored = new MatchClock();
    restored.resume(saved, 'black', 1, 120_000);
    expect(restored.snapshot(120_000).remainingMs).toEqual(saved.remainingMs);
    expect(restored.undoToPly(0, 120_000)).toBe(false);
    expect(restored.completeMove('black', 120_500)).toBe(true);
    expect(restored.snapshot(120_500).remainingMs).toEqual({ red: 59_000, black: 59_000 });
    expect(restored.undoToPly(1, 121_000)).toBe(true);
    expect(restored.snapshot(121_000).remainingMs).toEqual(saved.remainingMs);
    expect(restored.snapshot(121_000).activeColor).toBe('black');
    expect(restored.undoToPly(2, 121_000)).toBe(false);
  });

  it('does not capture an inactive or expired match and resets previous timeout state on resume', () => {
    const clock = new MatchClock();
    expect(clock.capture(0)).toBeNull();
    clock.start(bullet, 0);
    expect(clock.capture(60_000)).toBeNull();
    expect(clock.checkTimeout(60_000)).toBe('red');
    clock.resume({ control: bullet, remainingMs: { red: 10, black: 20 } }, 'black', 1, 90_000);
    expect(clock.snapshot(90_000).flaggedColor).toBeNull();
    expect(clock.checkTimeout(90_019)).toBeNull();
    expect(clock.checkTimeout(90_020)).toBe('black');
  });

  it('supports undo in unlimited games while keeping activeColor null and respecting resume ply', () => {
    const clock = new MatchClock();
    clock.start(UNLIMITED_TIME_CONTROL, 0);
    expect(clock.completeMove('red', 1000)).toBe(true);
    expect(clock.completeMove('black', 2000)).toBe(true);
    expect(clock.undoToPly(1, 3000)).toBe(true);
    expect(clock.snapshot(3000).activeColor).toBeNull();
    expect(clock.undoToPly(0, 3000)).toBe(true);
    expect(clock.snapshot(3000).activeColor).toBeNull();

    clock.resume(
      { control: UNLIMITED_TIME_CONTROL, remainingMs: { red: 0, black: 0 } },
      'black',
      3,
      5000,
    );
    expect(clock.undoToPly(2, 6000)).toBe(false);
    expect(clock.undoToPly(3, 6000)).toBe(true);
    expect(clock.snapshot(6000).activeColor).toBeNull();
  });

  it('captures and resumes an unlimited game end-to-end without activating a timed clock', () => {
    const clock = new MatchClock();
    clock.start(UNLIMITED_TIME_CONTROL, 0);
    expect(clock.completeMove('red', 1500)).toBe(true);
    const saved = clock.capture(2500);
    expect(saved).toEqual({
      control: UNLIMITED_TIME_CONTROL,
      remainingMs: { red: 0, black: 0 },
    });

    const restored = new MatchClock();
    restored.resume(saved!, 'black', 1, 90_000);
    expect(restored.snapshot(90_000).activeColor).toBeNull();
    expect(restored.checkTimeout(999_999)).toBeNull();
    expect(restored.completeMove('black', 91_000)).toBe(true);
    expect(restored.undoToPly(1, 92_000)).toBe(true);
    expect(restored.snapshot(92_000).activeColor).toBeNull();
  });
});

describe('frozen Fischer clocks (solo pause, PMB-06)', () => {
  it('settles elapsed time at freeze and deducts nothing while frozen', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.completeMove('red', 5000)).toBe(true);
    expect(clock.freeze(9000)).toBe(true);
    expect(clock.isFrozen()).toBe(true);
    expect(clock.freeze(20000)).toBe(false);
    expect(clock.snapshot(60000)).toMatchObject({
      activeColor: null,
      remainingMs: { red: 56000, black: 56000 },
    });
    expect(clock.checkTimeout(60000)).toBeNull();
    expect(clock.completeMove('black', 60000)).toBe(false);
  });

  it('answers capture() with the settled balances while frozen', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.freeze(7000)).toBe(true);
    expect(clock.capture(60000)).toEqual({
      control: bullet,
      remainingMs: { red: 53000, black: 60000 },
    });
  });

  it('keeps undo checkpoints from before the pause reachable after unfreeze', () => {
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.completeMove('red', 4000)).toBe(true);
    expect(clock.completeMove('black', 9000)).toBe(true);
    expect(clock.freeze(12000)).toBe(true);
    expect(clock.undoToPly(0, 13000)).toBe(false);
    expect(clock.unfreeze(60000)).toBe(true);
    expect(clock.isFrozen()).toBe(false);
    expect(clock.unfreeze(61000)).toBe(false);
    // Red to move again at 66s: the pre-pause checkpoint of ply 0 is intact.
    expect(clock.undoToPly(0, 66000)).toBe(true);
    expect(clock.snapshot(66000)).toMatchObject({
      activeColor: 'red',
      remainingMs: { red: 60000, black: 60000 },
    });
  });

  it('freezes and captures an unlimited clock without activating a timed side', () => {
    const clock = new MatchClock();
    clock.start(UNLIMITED_TIME_CONTROL, 0);
    expect(clock.freeze(5000)).toBe(true);
    expect(clock.completeMove('red', 6000)).toBe(false);
    expect(clock.capture(60000)).toEqual({
      control: UNLIMITED_TIME_CONTROL,
      remainingMs: { red: 0, black: 0 },
    });
    expect(clock.unfreeze(60000)).toBe(true);
    expect(clock.completeMove('red', 60000)).toBe(true);
  });

  it('refuses to freeze a clock that never started or has flagged', () => {
    const idle = new MatchClock(bullet);
    expect(idle.freeze(1000)).toBe(false);
    const clock = new MatchClock();
    clock.start(bullet, 0);
    expect(clock.checkTimeout(60000)).toBe('red');
    expect(clock.freeze(60000)).toBe(false);
    expect(clock.isFrozen()).toBe(false);
  });
});
