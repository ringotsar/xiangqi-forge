// @vitest-environment happy-dom
/**
 * Proves that the two delays of a hidden tab reach real analysis and opponent
 * engine objects, not merely callbacks of a mocked hook.
 *
 * @remarks
 * Workers are simulated at the browser boundary. The engines, their UCI messages,
 * their worker pools and their searches are real. Time is simulated as well: no
 * test waits for a real minute or a real quarter of an hour.
 *
 * @packageDocumentation
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EngineService, EVALUATION_DEBOUNCE_MS } from '../modules/engine/engine-service';
import {
  ENGINE_IDLE_RELEASE_MS,
  ENGINE_IDLE_STOP_MS,
  useEngineIdleRelease,
} from '../modules/engine/useEngineIdleRelease';
import { OpponentEngine, type OpponentMove } from '../modules/engine/opponent-engine';
import { INITIAL_XIANGQI_FEN, XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

/**
 * Stands in for both kinds of worker and remembers which role it serves.
 *
 * @remarks
 * The role is read from the worker URL, the discriminator the production code
 * writes: `role=opponent` for the opponent's engine, anything else being the
 * analysis engine. A search answers `bestmove` when stopped, as a real engine does.
 */
class MockWorker {
  static instances: MockWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  answerStop = true;
  postMessage = vi.fn<(message: { command: string }) => void>((message) => {
    if (message.command === 'stop' && this.answerStop) this.emit('bestmove h2e2');
  });
  terminate = vi.fn();
  readonly role: 'analysis' | 'opponent';

  constructor(url: string) {
    this.role = url.includes('role=opponent') ? 'opponent' : 'analysis';
    MockWorker.instances.push(this);
  }

  /** The most recently created analysis worker. */
  static currentAnalysis(): MockWorker {
    const worker = MockWorker.instances.filter((entry) => entry.role === 'analysis').at(-1);
    if (!worker) throw new Error('no analysis worker was started');
    return worker;
  }

  /** The most recently created opponent worker. */
  static currentOpponent(): MockWorker {
    const worker = MockWorker.instances.filter((entry) => entry.role === 'opponent').at(-1);
    if (!worker) throw new Error('no opponent worker was started');
    return worker;
  }

  /** Completes the WASM load and the UCI handshake. */
  becomeReady(): void {
    this.message({ type: 'ready' });
    this.emit('uciok');
    this.emit('readyok');
  }

  message(data: unknown): void {
    this.onmessage?.({ data } as MessageEvent);
  }

  emit(line: string): void {
    this.message({ type: 'uci', line });
  }

  commands(): string[] {
    return this.postMessage.mock.calls.map(([message]) => message.command);
  }

  /** `position`, `go` and `stop` only: the three commands that describe a search. */
  searchCommands(): string[] {
    return this.commands().filter((command) => /^(position|go|stop)\b/.test(command));
  }
}

async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

let engine: EngineService;
let opponent: OpponentEngine;
let root: Root | null = null;
let host: HTMLDivElement;
let hidden = false;
let visibilityListeners: Array<() => void> = [];
let restart: () => void;
let analysisRelease: Promise<boolean> | null = null;

/** The game both engines are asked about, built once: its FEN is a constant. */
const game = new XiangqiGame(INITIAL_XIANGQI_FEN);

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

/** The shell of `App` for this test: the production hook, the two real engines. */
function Harness() {
  useEngineIdleRelease({
    isHidden: () => hidden,
    subscribeVisibility: subscribe,
    stopAnalysis: () => engine.stop(),
    releaseAnalysis: () => {
      analysisRelease = engine.release();
    },
    releaseOpponent: () => opponent.releaseIdle(),
    restartAnalysis: () => restart(),
  });
  return <div />;
}

function mount(): void {
  act(() => {
    root = createRoot(host);
    root.render(<Harness />);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  MockWorker.instances = [];
  hidden = false;
  visibilityListeners = [];
  vi.stubGlobal('Worker', MockWorker);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  engine = new EngineService();
  opponent = new OpponentEngine({ random: () => 0 });
  // What `useEngineAnalysis.restart` does in the application: ask for the displayed
  // position again. The call occurs on return, after the service was uninitialized.
  restart = () => engine.evaluate(game.getFen());
  analysisRelease = null;
  host = document.createElement('div');
  document.body.append(host);
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  engine.terminate();
  opponent.terminate();
  MockWorker.instances = [];
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

/** Starts a ready analysis search and returns the worker serving it. */
async function startAnalysis(): Promise<MockWorker> {
  await engine.init();
  const worker = MockWorker.currentAnalysis();
  worker.becomeReady();
  engine.evaluate(game.getFen());
  await advance(EVALUATION_DEBOUNCE_MS);
  worker.emit(
    'info depth 20 seldepth 24 multipv 1 score cp 30 nodes 1000 nps 100000 time 10 pv h2e2',
  );
  return worker;
}

/** Starts an opponent search and leaves it unanswered. */
async function startOpponentSearch(
  movetimeMs = 4000,
): Promise<{ worker: MockWorker; move: Promise<OpponentMove> }> {
  const move = opponent.requestMove({
    fen: game.getFen(),
    engine: 'fairy-stockfish-hce',
    nodes: 0,
    depth: 4,
    movetimeMs,
    multiPv: 1,
    level: 10,
    threads: 2,
    hashSizeMb: 64,
  });
  const worker = MockWorker.currentOpponent();
  worker.becomeReady();
  await advance(0);
  return { worker, move };
}

describe('hidden tab: an analysis and an opponent worker on the same page', () => {
  it('stops analysis at 60 s while both workers remain alive', async () => {
    const analysis = await startAnalysis();
    const { worker: opponentWorker, move } = await startOpponentSearch();
    opponentWorker.emit('bestmove h2e2');
    await expect(move).resolves.toMatchObject({ uci: 'h2e2' });
    mount();

    setHidden(true);
    await advance(ENGINE_IDLE_STOP_MS - 1000);
    expect(analysis.searchCommands()).not.toContain('stop');
    expect(engine.getWorkerPoolSize()).toBe(1);

    await advance(1000);
    expect(analysis.searchCommands()).toContain('stop');
    expect(analysis.commands()).not.toContain('quit');
    expect(analysis.terminate).not.toHaveBeenCalled();
    expect(opponentWorker.commands()).not.toContain('quit');
    expect(opponentWorker.terminate).not.toHaveBeenCalled();
    expect(engine.getWorkerPoolSize()).toBe(1);

    // Returning after the stop starts a fresh search on the same analysis worker.
    setHidden(false);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(MockWorker.currentAnalysis()).toBe(analysis);
    expect(engine.getWorkerPoolSize()).toBe(1);
    expect(analysis.searchCommands().filter((command) => command.startsWith('go '))).toHaveLength(
      2,
    );
  });

  it('destroys both idle workers at 15 min and leaves no search pending', async () => {
    const analysis = await startAnalysis();
    const { worker: opponentWorker, move } = await startOpponentSearch();
    opponentWorker.emit('bestmove h2e2');
    await expect(move).resolves.toMatchObject({ uci: 'h2e2' });
    mount();

    setHidden(true);
    await advance(ENGINE_IDLE_RELEASE_MS - 1000);
    expect(analysis.terminate).not.toHaveBeenCalled();
    expect(opponentWorker.terminate).not.toHaveBeenCalled();

    await advance(1000);

    // Both engines were told to stop before quit, then each worker was terminated.
    expect(analysis.searchCommands()).toContain('stop');
    expect(analysis.commands().indexOf('stop')).toBeLessThan(analysis.commands().indexOf('quit'));
    expect(analysis.terminate).toHaveBeenCalledTimes(1);
    expect(opponentWorker.commands()).toContain('quit');
    expect(opponentWorker.terminate).toHaveBeenCalledTimes(1);
    const release = analysisRelease;
    expect(release).not.toBeNull();
    await expect(release!).resolves.toBe(true);
    expect(engine.getWorkerPoolSize()).toBe(0);
    // The released analysis is not recreated until the tab becomes visible again.
    expect(MockWorker.instances.filter((worker) => worker.role === 'analysis')).toHaveLength(1);
  });

  it('waits for an analysis stop to finish before destroying its worker', async () => {
    const analysis = await startAnalysis();
    analysis.answerStop = false;
    mount();
    setHidden(true);

    await advance(ENGINE_IDLE_RELEASE_MS);

    expect(analysis.searchCommands()).toContain('stop');
    expect(analysis.commands()).not.toContain('quit');
    expect(analysis.terminate).not.toHaveBeenCalled();
    expect(engine.getWorkerPoolSize()).toBe(1);
    const release = analysisRelease;
    expect(release).not.toBeNull();

    act(() => analysis.emit('bestmove h2e2'));
    await expect(release!).resolves.toBe(true);

    expect(analysis.commands().indexOf('stop')).toBeLessThan(analysis.commands().indexOf('quit'));
    expect(analysis.terminate).toHaveBeenCalledTimes(1);
    expect(engine.getWorkerPoolSize()).toBe(0);
  });

  it('starts a new analysis worker on return and replays its settings and position', async () => {
    const first = await startAnalysis();
    const settingsAtLoad = first.commands().filter((command) => command.startsWith('setoption '));
    expect(settingsAtLoad.length).toBeGreaterThan(0);
    mount();

    setHidden(true);
    await advance(ENGINE_IDLE_RELEASE_MS);
    expect(engine.getWorkerPoolSize()).toBe(0);
    expect(first.terminate).toHaveBeenCalledTimes(1);
    expect(MockWorker.instances.filter((worker) => worker.role === 'analysis')).toHaveLength(1);

    setHidden(false);
    await advance(EVALUATION_DEBOUNCE_MS);

    // `restart` asks for the displayed position again; `init()` now loads a worker.
    const second = MockWorker.currentAnalysis();
    expect(second).not.toBe(first);
    expect(engine.getWorkerPoolSize()).toBe(1);
    expect(engine.getStatus()).toBe('loading');

    second.becomeReady();
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    // The worker's ready callback issues one more evaluation for the displayed FEN.
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(second.commands().filter((command) => command.startsWith('setoption '))).toEqual(
      settingsAtLoad,
    );
    expect(second.searchCommands()).toContain(`position fen ${game.getFen()}`);
    expect(second.searchCommands().some((command) => command.startsWith('go '))).toBe(true);
  });

  it('leaves the analysis worker alone while the tab stays visible', async () => {
    const analysis = await startAnalysis();
    mount();

    await advance(ENGINE_IDLE_RELEASE_MS * 2);

    expect(analysis.searchCommands()).not.toContain('stop');
    expect(analysis.terminate).not.toHaveBeenCalled();
    expect(engine.getWorkerPoolSize()).toBe(1);
  });

  it('recreates the opponent worker for a new move after the tab returns', async () => {
    await startAnalysis();
    const { worker: first, move: firstMove } = await startOpponentSearch(1_000_000);
    mount();
    setHidden(true);
    await advance(ENGINE_IDLE_RELEASE_MS);
    expect(first.commands()).toContain('stop');
    expect(first.commands().indexOf('stop')).toBeLessThan(first.commands().indexOf('quit'));
    expect(first.terminate).toHaveBeenCalledTimes(1);

    // Releasing an outstanding opponent request settles it as an empty move.
    await expect(firstMove).resolves.toEqual({ uci: '', scoreRed: null });
    setHidden(false);

    const next = opponent.requestMove({
      fen: game.getFen(),
      engine: 'fairy-stockfish-hce',
      nodes: 0,
      depth: 4,
      movetimeMs: 4000,
      multiPv: 1,
      level: 10,
      threads: 2,
      hashSizeMb: 64,
    });
    const second = MockWorker.currentOpponent();
    expect(second).not.toBe(first);
    second.becomeReady();
    await advance(0);
    expect(second.searchCommands().some((command) => command.startsWith('go '))).toBe(true);
    opponent.cancel();
    await expect(next).resolves.toMatchObject({ uci: '' });
  });
});
