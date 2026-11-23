/**
 * Owns the single analysis worker and its UCI readiness handshake.
 * Also owns the single worker-search slot: a stopped search stays with the worker
 * that received `go` until its `bestmove` (or failure). EngineService keeps the
 * debounce, FEN attribution, settings, evaluation cache and publication.
 *
 * @remarks
 * Only one build is instantiated at a time: the active one. A switch loads the new
 * worker, waits for it, and only then retires the previous one, so the two exist
 * together for the duration of a handshake and never afterwards.
 *
 * @packageDocumentation
 */
import type { EngineStatus } from '@xiangqi-forge/core/engine';

/** Identifies the local Fairy-Stockfish WASM worker variant. */
export type LocalEngineType = 'fairy-stockfish-hce' | 'fairy-stockfish-nnue';

/**
 * Observable steps of a worker becoming able to answer.
 *
 * @remarks
 * Fetching and compiling the WASM binary is not observable: the worker reports
 * nothing until it is loaded. `preparing` therefore covers both, and no finer
 * progress can be reported without inventing it.
 */
export type LocalInitPhase = 'preparing' | 'negotiating' | 'applying';

/** What the coordinator needs to know when a failed worker owned a search. */
export interface LocalSearchEnd {
  readonly superseded: boolean;
}

interface WorkerSearch extends LocalSearchEnd {
  readonly engine: LocalEngineType;
  readonly completion: Promise<void>;
  readonly resolve: () => void;
  superseded: boolean;
}

/** Events that require the coordinator's settings, logging or evaluation state. */
export interface LocalWorkerCallbacks {
  onStatus: (status: 'loading' | 'ready') => void;
  onFallback: () => void;
  onReady: () => void;
  onApplyOptions: () => void;
  onUciLine: (engine: LocalEngineType, line: string) => void;
  onHandshakeLine: (engine: LocalEngineType, line: string) => void;
  onFailure: (engine: LocalEngineType, failedSearch: LocalSearchEnd | null) => void;
  onCommand: (engine: LocalEngineType, command: string) => void;
  onSearchCommand: (command: string) => void;
  onSearchFinished: (superseded: boolean) => void;
  /** Progress of a worker becoming ready; `null` once it is, or when it failed. */
  onInitPhase?: (engine: LocalEngineType, phase: LocalInitPhase | null) => void;
  getStatus: () => EngineStatus;
}

export class LocalWorkerProvider {
  private workers = new Map<LocalEngineType, Worker>();
  private workerReady = new Map<LocalEngineType, boolean>();
  private uciReady = new Map<LocalEngineType, boolean>();
  private uciInitializationPhase = new Map<LocalEngineType, 'waiting-uciok' | 'waiting-readyok'>();
  private uciReadyWaiters = new Map<LocalEngineType, Array<(ready: boolean) => void>>();
  private selectedEngine: LocalEngineType | null = null;
  private search: WorkerSearch | null = null;

  constructor(private readonly callbacks: LocalWorkerCallbacks) {}

  get activeEngine(): LocalEngineType | null {
    return this.selectedEngine;
  }

  /** The historical `EngineService.worker` getter also returns a pooled worker in cloud mode. */
  get worker(): Worker | null {
    if (this.selectedEngine) return this.workers.get(this.selectedEngine) ?? null;
    return (
      this.workers.get('fairy-stockfish-hce') ?? this.workers.get('fairy-stockfish-nnue') ?? null
    );
  }

  /** Number of instantiated workers; one at rest, two only during a switch. */
  get poolSize(): number {
    return this.workers.size;
  }

  /** Whether a search the queue must wait for is still running. */
  hasSearchInFlight(): boolean {
    return this.search !== null;
  }

  /**
   * Resolves once the running search has answered `bestmove`, or at once when the
   * queue is idle. Never rejects: a failed worker releases its slot through
   * {@link LocalWorkerProvider.fail}.
   */
  waitForSearchEnd(): Promise<void> {
    return this.waitForSearchCompletion();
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
      const engine = this.selectedEngine ?? 'fairy-stockfish-hce';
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

  /** The coordinator waits here after its debounce, before starting another worker search. */
  waitForSearchCompletion(): Promise<void> {
    return this.search?.completion ?? Promise.resolve();
  }

  /** A new position owns the display; remaining output of this search is stale. */
  supersedeSearch(): void {
    if (this.search) this.search.superseded = true;
  }

  isSearchSuperseded(engine: LocalEngineType): boolean {
    return this.search?.engine === engine && this.search.superseded;
  }

  /** Record the worker that received `go` before sending the position and search commands. */
  startSearch(fen: string, goCommand: string): void {
    const engine = this.selectedEngine;
    if (!engine || !this.workers.has(engine) || !this.isReady(engine) || this.search) {
      throw new Error('A local search requires a ready, idle selected worker');
    }

    let resolveCompletion: () => void = () => {};
    const completion = new Promise<void>((resolve) => {
      resolveCompletion = resolve;
    });
    this.search = { engine, completion, resolve: resolveCompletion, superseded: false };
    // Use the facade's public sendCommand path for the existing readiness guard,
    // UCI debug events and callers that intercept commands there.
    this.callbacks.onSearchCommand(`position fen ${fen}`);
    this.callbacks.onSearchCommand(goCommand);
  }

  /** Always send stop to the worker that received go, even after switching or fallback. */
  stopSearch(): boolean {
    if (!this.search) return false;
    this.sendTo(this.search.engine, 'stop');
    return true;
  }

  /** Only that worker's bestmove can release the queue and wake the next request. */
  completeSearch(engine: LocalEngineType): LocalSearchEnd | null {
    return this.finishSearch(engine);
  }

  private finishSearch(engine?: LocalEngineType): LocalSearchEnd | null {
    const search = this.search;
    if (!search || (engine && search.engine !== engine)) return null;
    this.search = null;
    this.callbacks.onSearchFinished(search.superseded);
    search.resolve();
    // The build that just answered is no longer needed once another one serves:
    // this is the step that brings the pool back to a single worker.
    if (this.selectedEngine && this.selectedEngine !== search.engine) {
      this.retireOtherBuilds(this.selectedEngine);
    }
    return { superseded: search.superseded };
  }

  /**
   * Makes `engine` the build that answers, instantiating it when it is not alive.
   *
   * @param engine Build to serve the next search.
   * @remarks
   * A previous build is retired only once the new one is ready, so the application
   * is never left with no engine: if the new worker fails to load, the old one is
   * still there and still serving.
   */
  select(engine: LocalEngineType): void {
    this.selectedEngine = engine;

    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      const anyMock =
        this.workers.get('fairy-stockfish-hce') ?? this.workers.get('fairy-stockfish-nnue');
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
      this.retireOtherBuilds(engine);
      this.callbacks.onStatus('ready');
      this.callbacks.onApplyOptions();
      return;
    }
    if (existing && this.workerReady.get(engine)) {
      this.callbacks.onStatus('loading');
      this.reportInitPhase(engine, 'negotiating');
      this.startUciInitialization(engine);
      return;
    }
    if (existing) {
      this.callbacks.onStatus('loading');
      this.reportInitPhase(engine, 'preparing');
      return;
    }

    this.callbacks.onStatus('loading');
    this.reportInitPhase(engine, 'preparing');
    try {
      const worker = new Worker(`/engine/engine-worker.js?engine=${engine}&role=analysis`);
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
          console.warn(
            `[Xiangqi Forge Engine] Worker (${engine}) error, switching to heuristic fallback:`,
            data.error,
          );
          this.fail(engine);
        } else if (data.type === 'uci') {
          if (this.selectedEngine === engine) {
            this.callbacks.onHandshakeLine(engine, data.line);
            this.handleUciHandshake(engine, data.line);
          }
          this.routeUciLine(engine, data.line);
        }
      };

      worker.onerror = (err) => {
        if (this.workers.get(engine) !== worker) return;
        err.preventDefault?.();
        console.warn(
          `[Xiangqi Forge Engine] Worker (${engine}) failed to load, switching to fallback:`,
          err,
        );
        this.fail(engine);
      };

      setTimeout(() => {
        if (
          this.workers.get(engine) === worker &&
          this.callbacks.getStatus() === 'loading' &&
          this.selectedEngine === engine &&
          !this.isReady(engine)
        ) {
          console.warn(
            `[Xiangqi Forge Engine] Worker (${engine}) initialization timeout, switching to fallback`,
          );
          this.resolveReadyWaiters(engine, false);
          this.callbacks.onFallback();
          this.callbacks.onStatus('ready');
        }
      }, 10000);
    } catch (err) {
      console.warn(
        `[Xiangqi Forge Engine] Exception creating worker (${engine}), fallback mode:`,
        err,
      );
      this.resolveReadyWaiters(engine, false);
      this.callbacks.onFallback();
      this.callbacks.onStatus('ready');
    }
  }

  /** The selected worker may handshake, but only the search owner may answer `go`. */
  private routeUciLine(engine: LocalEngineType, line: string): void {
    if (this.search && this.search.engine !== engine) return;
    if (this.selectedEngine === engine || this.search?.engine === engine) {
      this.callbacks.onUciLine(engine, line);
    }
  }

  /** A failed worker cannot acknowledge `stop`; release its slot after retiring it. */
  private fail(engine: LocalEngineType): void {
    this.terminateWorker(engine);
    const failedSearch = this.finishSearch(engine);
    this.callbacks.onFailure(engine, failedSearch);
  }

  private startUciInitialization(engine: LocalEngineType): void {
    if (this.isReady(engine) || this.uciInitializationPhase.has(engine)) return;
    this.uciInitializationPhase.set(engine, 'waiting-uciok');
    this.reportInitPhase(engine, 'negotiating');
    this.sendTo(engine, 'uci');
  }

  private handleUciHandshake(engine: LocalEngineType, line: string): void {
    const phase = this.uciInitializationPhase.get(engine);
    if (line === 'uciok' && phase === 'waiting-uciok') {
      this.uciInitializationPhase.set(engine, 'waiting-readyok');
      this.reportInitPhase(engine, 'applying');
      this.sendTo(engine, 'setoption name UCI_Variant value xiangqi');
      this.callbacks.onApplyOptions();
      this.sendTo(engine, 'isready');
      return;
    }

    if (line === 'readyok' && phase === 'waiting-readyok') {
      this.uciInitializationPhase.delete(engine);
      this.uciReady.set(engine, true);
      // The new build answered: the previous one can now be destroyed, unless it
      // still owes the `bestmove` of a stopped search.
      this.retireOtherBuilds(engine);
      this.reportInitPhase(engine, null);
      this.resolveReadyWaiters(engine, true);
      this.callbacks.onStatus('ready');
      this.callbacks.onReady();
    }
  }

  /** Publishes a worker's initialization step, when anything listens to it. */
  private reportInitPhase(engine: LocalEngineType, phase: LocalInitPhase | null): void {
    this.callbacks.onInitPhase?.(engine, phase);
  }

  /** Destroys every build other than `engine` that no running search depends on. */
  private retireOtherBuilds(engine: LocalEngineType): void {
    for (const other of Array.from(this.workers.keys())) {
      if (other !== engine) this.evict(other);
    }
  }

  private resolveReadyWaiters(engine: LocalEngineType, ready: boolean): void {
    const waiters = this.uciReadyWaiters.get(engine) ?? [];
    this.uciReadyWaiters.set(engine, []);
    for (const resolve of waiters) resolve(ready);
  }

  private terminateWorker(engine: LocalEngineType): void {
    if (this.workers.has(engine) && !this.isReady(engine)) this.reportInitPhase(engine, null);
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

  /**
   * Retires the worker of another build, now that the selected one serves the
   * application.
   *
   * @param engine Build to retire. A worker that owns the running search is never
   * retired: its `bestmove` would be lost and the queue would wait forever.
   * @returns Whether a worker was retired.
   * @remarks
   * This is the guarantee that keeps a switch from destroying the instance that
   * still owes an answer (see `docs/explanation/pool-workers-concurrence.md`). Call it
   * after the new worker is ready, never before.
   */
  evict(engine: LocalEngineType): boolean {
    if (engine === this.selectedEngine) return false;
    if (!this.workers.has(engine)) return false;
    if (this.search?.engine === engine) return false;
    this.terminateWorker(engine);
    return true;
  }

  /** Retires every build other than `engine` that no running search depends on. */
  evictOtherThan(engine: LocalEngineType): void {
    for (const other of Array.from(this.workers.keys())) {
      if (other !== engine) this.evict(other);
    }
  }

  /**
   * Retires `engine` as soon as it stops owing the running search.
   *
   * @param engine Build to retire, typically the one a cancelled switch had loaded.
   * @remarks
   * A worker that received `go` must answer before it disappears, otherwise the
   * queue waits forever. When it is idle, this is an immediate
   * {@link LocalWorkerProvider.evict}.
   */
  evictWhenIdle(engine: LocalEngineType): void {
    if (this.evict(engine)) return;
    if (!this.workers.has(engine) || engine === this.selectedEngine) return;
    void this.waitForSearchEnd().then(() => {
      this.evict(engine);
    });
  }

  terminate(): void {
    this.finishSearch();
    this.releaseReadyWaiters();
    for (const engine of Array.from(this.workers.keys())) this.terminateWorker(engine);
    this.selectedEngine = null;
  }
}
