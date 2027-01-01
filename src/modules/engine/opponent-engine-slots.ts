/**
 * Worker slot lifecycle of the opponent engine: creation, failure,
 * teardown and readiness waiters.
 *
 * @remarks
 * Extracted from `opponent-engine.ts` (issue #356, lot 8, second slice).
 * The manager owns the current slot; `OpponentEngine` keeps the search
 * state and delegates slot creation, failure and teardown here. The
 * callbacks wire the manager back to the engine's protocol handling
 * (`send`, `handleLine`) and fallback search without a circular import.
 *
 * @packageDocumentation
 */
import type { LocalEngineType } from './engine-service';
import {
  OPPONENT_ENGINE_LOAD_TIMEOUT_MS,
  type Search,
  type WorkerSlot,
} from './opponent-engine.shared';

/** Callbacks wiring the slot manager back to the opponent engine. */
export interface OpponentEngineSlotsCallbacks {
  /** Sends a UCI command to the worker. */
  send: (slot: WorkerSlot, command: string, search: Search | null) => void;
  /** Dispatches one line received from the worker. */
  handleLine: (slot: WorkerSlot, line: string) => void;
  /** Runs the fallback search for a request whose worker failed. */
  playFallback: (search: Search) => void;
  /** Returns the pending search, if any. */
  getCurrent: () => Search | null;
}

/**
 * Owns the current worker slot: starts it, discards it on failure or
 * release, and resolves the readiness and idleness waiters.
 */
export class OpponentEngineSlots {
  /** The current worker slot, if any. */
  public slot: WorkerSlot | null = null;

  public constructor(private readonly callbacks: OpponentEngineSlotsCallbacks) {}

  /** Returns the worker for `engine`, starting it or replacing another build's. */
  public acquire(engine: LocalEngineType): WorkerSlot | null {
    if (this.slot && this.slot.engine !== engine) {
      this.discard(this.slot);
    }
    if (this.slot) return this.slot;

    try {
      const worker = new Worker(`/engine/engine-worker.js?engine=${engine}&role=opponent`);
      const slot: WorkerSlot = {
        engine,
        worker,
        phase: 'loading',
        readyWaiters: [],
        inFlight: null,
        idleWaiters: [],
        applied: new Map(),
        loadTimer: null,
      };
      this.slot = slot;

      worker.onmessage = (event: MessageEvent) => {
        const data = event.data as { type?: string; line?: string; error?: unknown } | null;
        if (!data) return;
        if (data.type === 'ready') {
          if (slot.phase !== 'loading') return;
          slot.phase = 'waiting-uciok';
          this.callbacks.send(slot, 'uci', null);
        } else if (data.type === 'error') {
          console.warn(
            `[Xiangqi Forge Opponent] Worker (${engine}) error, using the fallback evaluator:`,
            data.error,
          );
          this.fail(slot);
        } else if (data.type === 'uci' && typeof data.line === 'string') {
          this.callbacks.handleLine(slot, data.line);
        }
      };
      worker.onerror = (err) => {
        err.preventDefault?.();
        console.warn(
          `[Xiangqi Forge Opponent] Worker (${engine}) failed, using the fallback evaluator:`,
          err,
        );
        this.fail(slot);
      };

      slot.loadTimer = setTimeout(() => {
        slot.loadTimer = null;
        if (slot.phase === 'ready') return;
        console.warn(
          `[Xiangqi Forge Opponent] Worker (${engine}) initialization timeout, using the fallback evaluator`,
        );
        this.fail(slot);
      }, OPPONENT_ENGINE_LOAD_TIMEOUT_MS);

      return slot;
    } catch (err) {
      console.warn(
        `[Xiangqi Forge Opponent] Exception creating worker (${engine}), using the fallback evaluator:`,
        err,
      );
      return null;
    }
  }

  /** Discards a worker that failed and lets the pending request fall back. */
  public fail(slot: WorkerSlot): void {
    const search = this.callbacks.getCurrent();
    const wasSearching = search !== null && slot.inFlight === search;
    this.discard(slot);
    // A request still waiting for the engine falls back from `run`; one whose
    // search had started is no longer watched by anything else.
    if (search && wasSearching) this.callbacks.playFallback(search);
  }

  public discard(slot: WorkerSlot): void {
    if (slot.loadTimer !== null) {
      clearTimeout(slot.loadTimer);
      slot.loadTimer = null;
    }
    try {
      slot.worker.postMessage({ command: 'quit' });
    } catch {
      // The worker is already gone.
    }
    try {
      slot.worker.onmessage = null;
      slot.worker.onerror = null;
      slot.worker.terminate();
    } catch {
      // The worker is already gone.
    }
    if (this.slot === slot) this.slot = null;
    slot.inFlight = null;

    const readyWaiters = slot.readyWaiters;
    slot.readyWaiters = [];
    for (const resolve of readyWaiters) resolve(false);
    const idleWaiters = slot.idleWaiters;
    slot.idleWaiters = [];
    for (const resolve of idleWaiters) resolve();
  }

  public whenReady(slot: WorkerSlot): Promise<boolean> {
    if (this.slot !== slot) return Promise.resolve(false);
    if (slot.phase === 'ready') return Promise.resolve(true);
    return new Promise<boolean>((resolve) => {
      slot.readyWaiters.push(resolve);
    });
  }

  public whenIdle(slot: WorkerSlot): Promise<void> {
    if (!slot.inFlight) return Promise.resolve();
    return new Promise<void>((resolve) => {
      slot.idleWaiters.push(resolve);
    });
  }
}
