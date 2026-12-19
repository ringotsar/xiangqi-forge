// @vitest-environment happy-dom
/**
 * Covers the two delays of a hidden tab: the analysis stops, then the engine's
 * workers are destroyed.
 *
 * @remarks
 * Every threshold is checked on both sides. A test that only asserts what happens
 * once the delay has elapsed would pass with a delay of zero, so the case just
 * below the threshold is what proves the delay is respected at all. Time is
 * simulated: no test here waits for a real minute.
 *
 * @packageDocumentation
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { engineService } from '../modules/engine/engine-service';
import {
  ENGINE_IDLE_RELEASE_MS,
  ENGINE_IDLE_STOP_MS,
  useEngineIdleRelease,
} from '../modules/engine/useEngineIdleRelease';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

interface HarnessProps {
  readonly restartAnalysis?: () => void;
  readonly releaseAnalysis?: () => void;
  readonly releaseOpponent?: () => void;
}

let root: Root;
let host: HTMLDivElement;

/** Visibility controlled from the test rather than by the simulated document. */
let hidden = false;
let visibilityListeners: Array<() => void> = [];

function subscribe(listener: () => void): () => void {
  visibilityListeners.push(listener);
  return () => {
    visibilityListeners = visibilityListeners.filter((entry) => entry !== listener);
  };
}

function setHidden(value: boolean): void {
  hidden = value;
  act(() => {
    for (const listener of [...visibilityListeners]) listener();
  });
}

function Harness(props: HarnessProps) {
  useEngineIdleRelease({
    isHidden: () => hidden,
    subscribeVisibility: subscribe,
    ...props,
  });
  return <div />;
}

async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

/** Stops the real singleton from running timers or workers during the test. */
let stopSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.useFakeTimers();
  hidden = false;
  visibilityListeners = [];
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  stopSpy = vi.spyOn(engineService, 'stop').mockImplementation(() => {});
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function mount(props: HarnessProps): void {
  act(() => root.render(<Harness {...props} />));
}

describe('useEngineIdleRelease: stopping the analysis (60 s)', () => {
  it('does not stop anything 59 s into a hidden period', async () => {
    mount({});
    setHidden(true);

    await advance(ENGINE_IDLE_STOP_MS - 1000);

    expect(stopSpy).not.toHaveBeenCalled();
  });

  it('stops the analysis at 60 s and destroys no worker', async () => {
    const releaseAnalysis = vi.fn();
    const releaseOpponent = vi.fn();
    mount({ releaseAnalysis, releaseOpponent });
    setHidden(true);

    await advance(ENGINE_IDLE_STOP_MS);

    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(releaseAnalysis).not.toHaveBeenCalled();
    expect(releaseOpponent).not.toHaveBeenCalled();
  });

  it('stops only once across two visibility changes inside the first minute', async () => {
    mount({});
    setHidden(true);
    await advance(ENGINE_IDLE_STOP_MS / 2);
    setHidden(false);
    setHidden(true);

    await advance(ENGINE_IDLE_STOP_MS);

    // The second hidden period restarts its own countdown: one stop, not two.
    expect(stopSpy).toHaveBeenCalledTimes(1);
  });

  it('restarts the analysis on return after the stop, without releasing either engine', async () => {
    const releaseAnalysis = vi.fn();
    const releaseOpponent = vi.fn();
    const restartAnalysis = vi.fn();
    mount({ releaseAnalysis, releaseOpponent, restartAnalysis });
    setHidden(true);

    await advance(ENGINE_IDLE_STOP_MS);
    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(restartAnalysis).not.toHaveBeenCalled();

    setHidden(false);

    expect(restartAnalysis).toHaveBeenCalledTimes(1);
    expect(releaseAnalysis).not.toHaveBeenCalled();
    expect(releaseOpponent).not.toHaveBeenCalled();
  });

  it('cancels the pending stop when the tab comes back before the delay', async () => {
    mount({});
    setHidden(true);
    await advance(ENGINE_IDLE_STOP_MS - 1000);

    setHidden(false);
    await advance(ENGINE_IDLE_STOP_MS * 2);

    expect(stopSpy).not.toHaveBeenCalled();
  });
});

describe('useEngineIdleRelease: giving the memory back (15 min)', () => {
  it('releases nothing at 14 min 59 s', async () => {
    const releaseAnalysis = vi.fn();
    mount({ releaseAnalysis });
    setHidden(true);

    await advance(ENGINE_IDLE_RELEASE_MS - 1000);

    expect(releaseAnalysis).not.toHaveBeenCalled();
    expect(stopSpy).toHaveBeenCalledTimes(1);
  });

  it('releases both engines at 15 min and restarts the analysis only on return', async () => {
    const order: string[] = [];
    const releaseAnalysis = vi.fn(() => void order.push('analysis'));
    const releaseOpponent = vi.fn(() => void order.push('opponent'));
    const restartAnalysis = vi.fn(() => void order.push('restart'));
    stopSpy.mockImplementation(() => void order.push('stop'));
    mount({ releaseAnalysis, releaseOpponent, restartAnalysis });
    setHidden(true);

    await advance(ENGINE_IDLE_RELEASE_MS);

    expect(releaseAnalysis).toHaveBeenCalledTimes(1);
    expect(releaseOpponent).toHaveBeenCalledTimes(1);
    expect(restartAnalysis).not.toHaveBeenCalled();
    // The stop precedes both releases: no worker is destroyed without first being
    // told to stop. No replacement is loaded while the tab remains hidden.
    expect(order.slice(-3)).toEqual(['stop', 'opponent', 'analysis']);

    setHidden(false);

    expect(restartAnalysis).toHaveBeenCalledTimes(1);
    expect(order.at(-1)).toBe('restart');
  });

  it('releases the engines of the two roles independently', async () => {
    const releaseAnalysis = vi.fn();
    mount({ releaseAnalysis, releaseOpponent: vi.fn() });
    setHidden(true);

    await advance(ENGINE_IDLE_RELEASE_MS);

    // A separate call each, so a search held by one role cannot cancel the other's
    // release; `engineService.release()` is never reachable through `terminate()`.
    expect(releaseAnalysis).toHaveBeenCalledTimes(1);
  });

  it('cancels the release when the tab comes back between the two delays', async () => {
    const releaseAnalysis = vi.fn();
    mount({ releaseAnalysis });
    setHidden(true);
    await advance(ENGINE_IDLE_STOP_MS);

    setHidden(false);
    await advance(ENGINE_IDLE_RELEASE_MS);

    expect(releaseAnalysis).not.toHaveBeenCalled();
  });

  it('restarts the 15 minutes from zero on a second hidden period', async () => {
    const releaseAnalysis = vi.fn();
    mount({ releaseAnalysis });
    setHidden(true);
    await advance(ENGINE_IDLE_STOP_MS);
    setHidden(false);
    // Back for a while, then away again: the new deadline is a full one.
    await advance(ENGINE_IDLE_RELEASE_MS - 5000);
    setHidden(true);

    await advance(ENGINE_IDLE_RELEASE_MS - 1000);
    expect(releaseAnalysis).not.toHaveBeenCalled();

    await advance(1000);
    expect(releaseAnalysis).toHaveBeenCalledTimes(1);
  });
});

describe('useEngineIdleRelease: mount and unmount', () => {
  it('arms the countdown when the tab is already hidden at mount', async () => {
    hidden = true;
    const releaseAnalysis = vi.fn();
    mount({ releaseAnalysis });

    await advance(ENGINE_IDLE_RELEASE_MS);

    expect(releaseAnalysis).toHaveBeenCalledTimes(1);
  });

  it('clears both timers on unmount and calls nothing afterwards', async () => {
    const releaseAnalysis = vi.fn();
    const restartAnalysis = vi.fn();
    mount({ releaseAnalysis, restartAnalysis });
    setHidden(true);

    act(() => root.unmount());
    await advance(ENGINE_IDLE_RELEASE_MS * 2);

    expect(stopSpy).not.toHaveBeenCalled();
    expect(releaseAnalysis).not.toHaveBeenCalled();
    expect(restartAnalysis).not.toHaveBeenCalled();
    // Re-mounted so the shared `afterEach` unmount does not fail on a dead root.
    root = createRoot(host);
  });
});
