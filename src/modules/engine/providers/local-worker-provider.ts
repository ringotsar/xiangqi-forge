/**
 * Owns the two long-lived analysis workers and their UCI readiness handshake.
 * EngineService still owns search scheduling, output attribution, settings and
 * publication; this boundary only manages worker lifetimes and readiness.
 *
 * @packageDocumentation
 */
import type { EngineStatus } from '../types';

/** Identifies the local Fairy-Stockfish WASM worker variant. */
export type LocalEngineType = 'hce' | 'nnue';

/** Events that require the coordinator's settings, logging or search state. */
export interface LocalWorkerCallbacks {
  onStatus: (status: 'loading' | 'ready') => void;
  onFallback: () => void;
  onReady: () => void;
  onApplyOptions: () => void;
  onUciLine: (engine: LocalEngineType, line: string) => void;
  onHandshakeLine: (engine: LocalEngineType, line: string) => void;
  onFailure: (engine: LocalEngineType) => void;
  onCommand: (engine: LocalEngineType, command: string) => void;
  getStatus: () => EngineStatus;
}

export class LocalWorkerProvider {
  private workers = new Map<LocalEngineType, Worker>();
  private workerReady = new Map<LocalEngineType, boolean>();
  private uciReady = new Map<LocalEngineType, boolean>();
  private uciInitializationPhase = new Map<LocalEngineType, 'waiting-uciok' | 'waiting-readyok'>();
  private uciReadyWaiters = new Map<LocalEngineType, Array<(ready: boolean) => void>>();
  private selectedEngine: LocalEngineType | null = null;

  constructor(private readonly callbacks: LocalWorkerCallbacks) {}

  get activeEngine(): LocalEngineType | null {
    return this.selectedEngine;
  }

  /** The historical `EngineService.worker` getter also returns a pooled worker in cloud mode. */
  get worker(): Worker | null {
    if (this.selectedEngine) return this.workers.get(this.selectedEngine) ?? null;
    return this.workers.get('hce') ?? this.workers.get('nnue') ?? null;
  }

  get poolSize(): number {
    return this.workers.size;
  }

  has(engine: LocalEngineType): boolean {
    return this.workers.has(engine);
  }

  isReady(engine: LocalEngineType): boolean {
    return this.uciReady.get(engine) === true;
  }

  canApplyOptions(engine: LocalEngineType): boolean {
    return this.isReady(engine) || this.uciInitializationPhase.get(engine) === 'waiting-readyok';
  }

  /** Preserves the existing public worker injection used by callers and tests. */
  setWorker(worker: Worker | null): void {
    if (worker) {
      const engine = this.selectedEngine ?? 'hce';
      this.selectedEngine = engine;
      this.workers.set(engine, worker);
      this.workerReady.set(engine, true);
      this.uciReady.set(engine, true);
      this.resolveReadyWaiters(engine, true);
    } else if (this.selectedEngine) {
      this.workers.delete(this.selectedEngine);
      this.workerReady.delete(this.selectedEngine);
      this.uciReady.delete(this.selectedEngine);
    } else {
      this.workers.clear();
      this.workerReady.clear();
      this.uciReady.clear();
    }
  }

  deactivate(): void {
    this.selectedEngine = null;
  }

  /** Log and send a command to a specific worker, even if it is no longer selected. */
  sendTo(engine: LocalEngineType, command: string): void {
    const worker = this.workers.get(engine);
    if (!worker) return;
    this.callbacks.onCommand(engine, command);
    worker.postMessage({ command });
  }

  releaseReadyWaiters(): void {
    for (const engine of this.uciReadyWaiters.keys()) this.resolveReadyWaiters(engine, false);
  }

  waitUntilReady(): Promise<boolean> {
    const engine = this.selectedEngine;
    if (!engine || !this.workers.has(engine)) return Promise.resolve(false);
    if (this.isReady(engine)) return Promise.resolve(true);
    if (this.workerReady.get(engine)) this.startUciInitialization(engine);

    return new Promise<boolean>((resolve) => {
      const waiters = this.uciReadyWaiters.get(engine) ?? [];
      waiters.push(resolve);
      this.uciReadyWaiters.set(engine, waiters);
    });
  }

  /** Selects or spawns one worker per build, keeping inactive workers pooled. */
  select(engine: LocalEngineType): void {
    this.selectedEngine = engine;

    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      const anyMock = this.workers.get('hce') ?? this.workers.get('nnue');
      if (anyMock) {
        this.workers.set(engine, anyMock);
        this.workerReady.set(engine, true);
        this.uciReady.set(engine, true);
        this.callbacks.onApplyOptions();
      } else {
        this.callbacks.onFallback();
        this.callbacks.onStatus('ready');
      }
      return;
    }

    const existing = this.workers.get(engine);
    if (existing && this.isReady(engine)) {
      this.callbacks.onStatus('ready');
      this.callbacks.onApplyOptions();
      return;
    }
    if (existing && this.workerReady.get(engine)) {
      this.callbacks.onStatus('loading');
      this.startUciInitialization(engine);
      return;
    }
    if (existing) {
      this.callbacks.onStatus('loading');
      return;
    }

    this.callbacks.onStatus('loading');
    try {
      const worker = new Worker(`/engine/engine-worker.js?engine=${engine}`);
      this.workers.set(engine, worker);
      this.workerReady.set(engine, false);
      this.uciReady.set(engine, false);
      this.uciReadyWaiters.set(engine, []);

      worker.onmessage = (event) => {
        // A queued event from a retired worker cannot affect a replacement of the same build.
        if (this.workers.get(engine) !== worker) return;
        const data = event.data;
        if (!data) return;

        if (data.type === 'ready') {
          this.workerReady.set(engine, true);
          if (this.selectedEngine === engine) this.startUciInitialization(engine);
        } else if (data.type === 'error') {
          console.warn(`[Xiangqi Forge Engine] Worker (${engine}) error, switching to heuristic fallback:`, data.error);
          this.fail(engine);
        } else if (data.type === 'uci') {
          if (this.selectedEngine === engine) {
            this.callbacks.onHandshakeLine(engine, data.line);
            this.handleUciHandshake(engine, data.line);
          }
          this.callbacks.onUciLine(engine, data.line);
        }
      };

      worker.onerror = (err) => {
        if (this.workers.get(engine) !== worker) return;
        err.preventDefault?.();
        console.warn(`[Xiangqi Forge Engine] Worker (${engine}) failed to load, switching to fallback:`, err);
        this.fail(engine);
      };

      setTimeout(() => {
        if (
          this.workers.get(engine) === worker &&
          this.callbacks.getStatus() === 'loading' &&
          this.selectedEngine === engine &&
          !this.isReady(engine)
        ) {
          console.warn(`[Xiangqi Forge Engine] Worker (${engine}) initialization timeout, switching to fallback`);
          this.resolveReadyWaiters(engine, false);
          this.callbacks.onFallback();
          this.callbacks.onStatus('ready');
        }
      }, 10000);
    } catch (err) {
      console.warn(`[Xiangqi Forge Engine] Exception creating worker (${engine}), fallback mode:`, err);
      this.resolveReadyWaiters(engine, false);
      this.callbacks.onFallback();
      this.callbacks.onStatus('ready');
    }
  }

  /** A failed worker cannot answer `stop` with `bestmove`; the coordinator releases its queue. */
  private fail(engine: LocalEngineType): void {
    this.terminateWorker(engine);
    this.callbacks.onFailure(engine);
  }

  private startUciInitialization(engine: LocalEngineType): void {
    if (this.isReady(engine) || this.uciInitializationPhase.has(engine)) return;
    this.uciInitializationPhase.set(engine, 'waiting-uciok');
    this.sendTo(engine, 'uci');
  }

  private handleUciHandshake(engine: LocalEngineType, line: string): void {
    const phase = this.uciInitializationPhase.get(engine);
    if (line === 'uciok' && phase === 'waiting-uciok') {
      this.uciInitializationPhase.set(engine, 'waiting-readyok');
      this.sendTo(engine, 'setoption name UCI_Variant value xiangqi');
      this.callbacks.onApplyOptions();
      this.sendTo(engine, 'isready');
      return;
    }

    if (line === 'readyok' && phase === 'waiting-readyok') {
      this.uciInitializationPhase.delete(engine);
      this.uciReady.set(engine, true);
      this.resolveReadyWaiters(engine, true);
      this.callbacks.onStatus('ready');
      this.callbacks.onReady();
    }
  }

  private resolveReadyWaiters(engine: LocalEngineType, ready: boolean): void {
    const waiters = this.uciReadyWaiters.get(engine) ?? [];
    this.uciReadyWaiters.set(engine, []);
    for (const resolve of waiters) resolve(ready);
  }

  private terminateWorker(engine: LocalEngineType): void {
    const worker = this.workers.get(engine);
    if (!worker) return;
    try {
      worker.postMessage({ command: 'quit' });
    } catch {
      // ignore
    }
    try {
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
    } catch {
      // ignore
    }
    this.workers.delete(engine);
    this.workerReady.delete(engine);
    this.uciReady.delete(engine);
    this.uciInitializationPhase.delete(engine);
    this.resolveReadyWaiters(engine, false);
  }

  terminate(): void {
    this.releaseReadyWaiters();
    for (const engine of Array.from(this.workers.keys())) this.terminateWorker(engine);
    this.selectedEngine = null;
  }
}
