// @vitest-environment happy-dom
/**
 * Tests the extracted pool, handshake and single-search queue independently of
 * EngineService's settings, FEN attribution and evaluation listeners.
 *
 * @packageDocumentation
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'bun:test';
import {
  LocalWorkerProvider,
  type LocalEngineType,
  type LocalSearchEnd,
  type LocalWorkerCallbacks,
} from '../modules/engine/providers/local-worker-provider';
import type { EngineStatus } from '@xiangqi-forge/core/engine';

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage = vi.fn<(message: { command: string }) => void>();
  terminate = vi.fn();

  constructor(readonly url: string) {
    FakeWorker.instances.push(this);
  }

  emit(type: 'ready' | 'error' | 'uci', line?: string): void {
    this.onmessage?.({ data: { type, line, error: 'WASM failed' } } as MessageEvent);
  }

  commands(): string[] {
    return this.postMessage.mock.calls.map(([message]) => message.command);
  }
}

let provider: LocalWorkerProvider;
let statuses: EngineStatus[];
let commands: Array<[LocalEngineType, string]>;
let output: Array<[LocalEngineType, string]>;
let handshakes: Array<[LocalEngineType, string]>;
let failures: LocalEngineType[];
let failedSearches: Array<LocalSearchEnd | null>;
let finishedSearches: boolean[];
let fallbackCount: number;
let readyCount: number;
let optionCount: number;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('Worker', FakeWorker);
  FakeWorker.instances = [];
  statuses = [];
  commands = [];
  output = [];
  handshakes = [];
  failures = [];
  failedSearches = [];
  finishedSearches = [];
  fallbackCount = 0;
  readyCount = 0;
  optionCount = 0;
  const callbacks: LocalWorkerCallbacks = {
    onStatus(status) {
      statuses.push(status);
    },
    onFallback() {
      fallbackCount++;
    },
    onReady() {
      readyCount++;
    },
    onApplyOptions() {
      optionCount++;
    },
    onUciLine(engine, line) {
      output.push([engine, line]);
      if (line.startsWith('bestmove ')) provider.completeSearch(engine);
    },
    onHandshakeLine(engine, line) {
      handshakes.push([engine, line]);
    },
    onFailure(engine, search) {
      failures.push(engine);
      failedSearches.push(search);
    },
    onCommand(engine, command) {
      commands.push([engine, command]);
    },
    onSearchCommand(command) {
      const worker = FakeWorker.instances.find((instance) =>
        instance.url.includes(`engine=${provider.activeEngine}`),
      );
      if (!worker) throw new Error('No selected worker for search command');
      worker.postMessage({ command });
    },
    onSearchFinished(superseded) {
      finishedSearches.push(superseded);
    },
    getStatus: () => statuses.at(-1) ?? 'uninitialized',
  };
  provider = new LocalWorkerProvider(callbacks);
});

afterEach(() => {
  provider.terminate();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function selectReady(engine: LocalEngineType): FakeWorker {
  provider.select(engine);
  const worker = FakeWorker.instances.at(-1)!;
  worker.emit('ready');
  worker.emit('uci', 'uciok');
  worker.emit('uci', 'readyok');
  expect(provider.isReady(engine)).toBe(true);
  return worker;
}

describe('local worker pool and UCI handshake', () => {
  it('sends the handshake in order and settles readiness only after readyok', async () => {
    provider.select('fairy-stockfish-hce');
    const hce = FakeWorker.instances[0]!;
    expect(hce.url).toBe('/engine/engine-worker.js?engine=fairy-stockfish-hce&role=analysis');
    const ready = provider.waitUntilReady();
    hce.emit('uci', 'readyok'); // out of phase
    expect(hce.commands()).toEqual([]);
    hce.emit('ready');
    expect(hce.commands()).toEqual(['uci']);
    hce.emit('uci', 'uciok');
    expect(hce.commands()).toEqual(['uci', 'setoption name UCI_Variant value xiangqi', 'isready']);
    expect(optionCount).toBe(1);
    expect(provider.canApplyOptions('fairy-stockfish-hce')).toBe(true);
    expect(provider.isReady('fairy-stockfish-hce')).toBe(false);

    hce.emit('uci', 'readyok');
    expect(await ready).toBe(true);
    expect(provider.isReady('fairy-stockfish-hce')).toBe(true);
    expect(statuses).toEqual(['loading', 'ready']);
    expect(readyCount).toBe(1);
    expect(commands).toEqual(
      hce.commands().map((command): [LocalEngineType, string] => ['fairy-stockfish-hce', command]),
    );
    expect(handshakes).toEqual(output);
  });

  it('keeps one worker per build and delays the handshake of an inactive worker', () => {
    provider.select('fairy-stockfish-hce');
    const hce = FakeWorker.instances[0]!;
    provider.select('fairy-stockfish-nnue');
    const nnue = FakeWorker.instances[1]!;
    hce.emit('ready');
    expect(hce.commands()).toEqual([]);
    nnue.emit('ready');
    expect(nnue.commands()).toEqual(['uci']);
    provider.select('fairy-stockfish-hce');
    expect(hce.commands()).toEqual(['uci']);
    expect(provider.poolSize).toBe(2);
    expect<unknown>(provider.worker).toBe(hce);
    provider.deactivate();
    expect(provider.activeEngine).toBeNull();
    expect<unknown>(provider.worker).toBe(hce); // cloud mode can reuse the local worker
    expect(FakeWorker.instances).toHaveLength(2);
  });

  it('retires failures, releases readiness waiters and rejects queued events from the old instance', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    provider.select('fairy-stockfish-hce');
    const old = FakeWorker.instances[0]!;
    const waiting = provider.waitUntilReady();
    const queuedMessage = old.onmessage;
    old.emit('error');
    expect(await waiting).toBe(false);
    expect(old.commands()).toEqual(['quit']);
    expect(old.terminate).toHaveBeenCalledTimes(1);
    expect(provider.poolSize).toBe(0);
    expect(failures).toEqual(['fairy-stockfish-hce']);

    provider.select('fairy-stockfish-hce');
    const replacement = FakeWorker.instances[1]!;
    queuedMessage?.({ data: { type: 'ready' } } as MessageEvent);
    queuedMessage?.({ data: { type: 'error' } } as MessageEvent);
    queuedMessage?.({ data: { type: 'uci', line: 'readyok' } } as MessageEvent);
    expect(replacement.commands()).toEqual([]);
    expect(replacement.terminate).not.toHaveBeenCalled();
    expect(failures).toEqual(['fairy-stockfish-hce']);
    expect(statuses.at(-1)).toBe('loading');
    expect(fallbackCount).toBe(0); // coordinator decides whether the failed engine was active
  });

  it('settles pending readiness and disconnects both pooled workers on termination', async () => {
    provider.select('fairy-stockfish-hce');
    const hce = FakeWorker.instances[0]!;
    const waiting = provider.waitUntilReady();
    provider.select('fairy-stockfish-nnue');
    const nnue = FakeWorker.instances[1]!;
    provider.terminate();
    expect(await waiting).toBe(false);
    expect(hce.commands()).toEqual(['quit']);
    expect(nnue.commands()).toEqual(['quit']);
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(nnue.terminate).toHaveBeenCalledTimes(1);
    expect(provider.activeEngine).toBeNull();
    expect(provider.poolSize).toBe(0);
  });
});

describe('retiring the previous build', () => {
  it('keeps the old worker alive until the new one is ready', () => {
    provider.select('fairy-stockfish-hce');
    const hce = FakeWorker.instances[0]!;
    hce.emit('ready');
    hce.emit('uci', 'uciok');
    hce.emit('uci', 'readyok');
    expect(provider.isReady('fairy-stockfish-hce')).toBe(true);

    provider.select('fairy-stockfish-nnue');
    const nnue = FakeWorker.instances[1]!;
    // Not ready yet: destroying HCE here would leave nothing able to analyse.
    expect(provider.poolSize).toBe(2);
    expect(hce.terminate).not.toHaveBeenCalled();

    nnue.emit('ready');
    nnue.emit('uci', 'uciok');
    nnue.emit('uci', 'readyok');

    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(hce.commands().at(-1)).toBe('quit');
    expect(provider.poolSize).toBe(1);
  });

  it('never retires the worker that owes the running search', () => {
    const hce = selectReady('fairy-stockfish-hce');
    provider.startSearch('fen-a', 'go depth 5');
    expect(provider.hasSearchInFlight()).toBe(true);

    // A switch to NNUE while HCE still owes its bestmove.
    provider.select('fairy-stockfish-nnue');
    const nnue = FakeWorker.instances.at(-1)!;
    nnue.emit('ready');
    nnue.emit('uci', 'uciok');
    nnue.emit('uci', 'readyok');

    expect(hce.terminate).not.toHaveBeenCalled();
    expect(provider.evict('fairy-stockfish-hce')).toBe(false);

    // Its bestmove brings the pool back to the single serving worker.
    hce.emit('uci', 'bestmove a9a8');
    expect(provider.hasSearchInFlight()).toBe(false);
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(provider.poolSize).toBe(1);
  });

  it('evicts the new build when a cancelled switch leaves it behind', async () => {
    const hce = selectReady('fairy-stockfish-hce');
    provider.select('fairy-stockfish-nnue');
    const nnue = FakeWorker.instances.at(-1)!;

    // Cancelling: the previous build serves again, the half-loaded one is retired.
    provider.select('fairy-stockfish-hce');
    provider.evictWhenIdle('fairy-stockfish-nnue');
    expect(provider.activeEngine).toBe('fairy-stockfish-hce');
    expect(provider.poolSize).toBe(1);
    expect(nnue.terminate).toHaveBeenCalledTimes(1);
    expect(hce.terminate).not.toHaveBeenCalled();
  });

  it('refuses to retire the selected build', () => {
    selectReady('fairy-stockfish-hce');
    expect(provider.evict('fairy-stockfish-hce')).toBe(false);
    expect(provider.poolSize).toBe(1);
  });

  it('reports the three observable steps of a load, and none after readyok', () => {
    const phases: Array<[LocalEngineType, string | null]> = [];
    provider = new LocalWorkerProvider({
      onStatus() {},
      onFallback() {},
      onReady() {},
      onApplyOptions() {},
      onUciLine() {},
      onHandshakeLine() {},
      onFailure() {},
      onCommand() {},
      onSearchCommand() {},
      onSearchFinished() {},
      onInitPhase: (engine, phase) => phases.push([engine, phase]),
      getStatus: () => 'loading',
    });

    provider.select('fairy-stockfish-hce');
    const hce = FakeWorker.instances.at(-1)!;
    hce.emit('ready');
    hce.emit('uci', 'uciok');
    hce.emit('uci', 'readyok');

    expect(phases).toEqual([
      ['fairy-stockfish-hce', 'preparing'],
      ['fairy-stockfish-hce', 'negotiating'],
      ['fairy-stockfish-hce', 'applying'],
      ['fairy-stockfish-hce', null],
    ]);
  });

  it('clears the step of a build that failed to load', () => {
    const phases: Array<string | null> = [];
    provider = new LocalWorkerProvider({
      onStatus() {},
      onFallback() {},
      onReady() {},
      onApplyOptions() {},
      onUciLine() {},
      onHandshakeLine() {},
      onFailure() {},
      onCommand() {},
      onSearchCommand() {},
      onSearchFinished() {},
      onInitPhase: (_engine, phase) => phases.push(phase),
      getStatus: () => 'loading',
    });

    provider.select('fairy-stockfish-hce');
    FakeWorker.instances.at(-1)!.emit('error');

    expect(phases).toEqual(['preparing', null]);
  });
});

describe('single local worker search queue', () => {
  it('waits for the owner bestmove while a different selected worker handshakes', async () => {
    const hce = selectReady('fairy-stockfish-hce');
    provider.startSearch('fen-a', 'go depth 5');
    expect(hce.commands().slice(-2)).toEqual(['position fen fen-a', 'go depth 5']);
    const waiting = provider.waitForSearchCompletion();

    const nnue = selectReady('fairy-stockfish-nnue');
    provider.supersedeSearch();
    expect(provider.stopSearch()).toBe(true);
    expect(hce.commands().at(-1)).toBe('stop');
    expect(nnue.commands().includes('stop')).toBe(false);
    expect(provider.isSearchSuperseded('fairy-stockfish-hce')).toBe(true);
    expect(() => provider.startSearch('fen-b', 'go depth 5')).toThrow(/idle selected worker/);

    let released = false;
    void waiting.then(() => {
      released = true;
    });
    nnue.emit('uci', 'bestmove a9a8'); // no NNUE go yet
    await Promise.resolve();
    expect(released).toBe(false);
    expect(output.some(([, line]) => line === 'bestmove a9a8')).toBe(false);

    expect(provider.completeSearch('fairy-stockfish-nnue')).toBeNull();
    hce.emit('uci', 'bestmove h2e2');
    await waiting;
    expect(released).toBe(true);
    expect(finishedSearches).toEqual([true]);
    provider.startSearch('fen-b', 'go depth 5');
    expect(nnue.commands().slice(-2)).toEqual(['position fen fen-b', 'go depth 5']);
  });

  it('releases a stopped search on failure without disabling the selected worker', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hce = selectReady('fairy-stockfish-hce');
    provider.startSearch('fen-a', 'go depth 5');
    const waiting = provider.waitForSearchCompletion();
    const nnue = selectReady('fairy-stockfish-nnue');
    provider.supersedeSearch();
    provider.stopSearch();
    hce.emit('error'); // it can no longer acknowledge stop
    await waiting;

    expect(failedSearches).toEqual([{ superseded: true }]);
    expect(finishedSearches).toEqual([true]);
    expect(provider.poolSize).toBe(1);
    expect(provider.activeEngine).toBe('fairy-stockfish-nnue');
    provider.startSearch('fen-b', 'go depth 5');
    expect(nnue.commands().slice(-2)).toEqual(['position fen fen-b', 'go depth 5']);
    expect(fallbackCount).toBe(0); // only the coordinator may select fallback
  });

  it('resolves the current search before terminating its worker', async () => {
    const hce = selectReady('fairy-stockfish-hce');
    provider.startSearch('fen-a', 'go depth 5');
    const waiting = provider.waitForSearchCompletion();
    provider.terminate();
    await waiting;
    expect(hce.commands().at(-1)).toBe('quit');
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(finishedSearches).toEqual([false]);
  });
});
