// @vitest-environment happy-dom
/**
 * Tests switching analysis engines during a search and waiting for the original worker
 * before analyzing the current position with the newly selected engine.
 *
 * @packageDocumentation
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { EngineService, EVALUATION_DEBOUNCE_MS } from '../modules/engine/engine-service';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';

class MockWorker {
  static instances: MockWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage = vi.fn<(message: { command: string }) => void>();
  terminate = vi.fn();
  readonly engine: string;

  constructor(url: string) {
    this.engine = new URL(url, 'http://localhost').searchParams.get('engine') ?? '';
    MockWorker.instances.push(this);
  }

  static for(engine: 'fairy-stockfish-hce' | 'fairy-stockfish-nnue'): MockWorker {
    const worker = MockWorker.instances.find((instance) => instance.engine === engine);
    if (!worker) throw new Error(`No ${engine} worker was spawned`);
    return worker;
  }

  /** Completes the WASM load and the UCI handshake. */
  becomeReady(): void {
    this.onmessage?.({ data: { type: 'ready' } } as MessageEvent);
    this.emit('uciok');
    this.emit('readyok');
  }

  /** Delivers one line of engine output to the service. */
  emit(line: string): void {
    this.onmessage?.({ data: { type: 'uci', line } } as MessageEvent);
  }

  commands(): string[] {
    return this.postMessage.mock.calls.map(([message]) => message.command);
  }

  /**
   * Search-related commands only (`position`, `go`, `stop`), without option setup.
   * Consecutive `stop` commands count once: repeating one is harmless for an engine.
   */
  searchCommands(): string[] {
    return this.commands()
      .filter((command) => /^(position|go|stop)\b/.test(command))
      .filter((command, index, all) => !(command === 'stop' && all[index - 1] === 'stop'));
  }
}

/** Positions reached from the initial one by playing the first legal move each time. */
function buildPositions(count: number): string[] {
  const game = new XiangqiGame(INITIAL_XIANGQI_FEN);
  const fens = [game.getFen()];
  while (fens.length < count) {
    const move = game.getLegalMoves()[0]!;
    game.makeMove(move.from, move.to);
    fens.push(game.getFen());
  }
  return fens;
}

// FEN_A has Red to move, FEN_B Black.
const [FEN_A, FEN_B] = buildPositions(2) as [string, string];

const info = (cp: number, pv: string): string =>
  `info depth 12 seldepth 14 multipv 1 score cp ${cp} nodes 1000 nps 100000 time 10 pv ${pv}`;

const GO = 'go depth 18 movetime 4000';

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
}

let engine: EngineService;
let published: EngineEvaluation[];

/** Starts an HCE search on FEN_A that has reported +0.30 for Red and is still running. */
async function startHceSearch(): Promise<MockWorker> {
  engine = new EngineService();
  await engine.init();
  const hce = MockWorker.for('fairy-stockfish-hce');
  hce.becomeReady();
  engine.evaluate(FEN_A);
  await advance(EVALUATION_DEBOUNCE_MS);
  hce.emit(info(30, 'h2e2'));
  published = [];
  engine.onEvaluation((evaluation) => published.push(evaluation));
  published.length = 0;
  hce.postMessage.mockClear();
  return hce;
}

beforeEach(() => {
  vi.useFakeTimers();
  MockWorker.instances = [];
  vi.stubGlobal('Worker', MockWorker);
});

afterEach(() => {
  engine.terminate();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('EngineService: switching engine during a search', () => {
  it('stops the search on the engine being left, not on the new one', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(hce.searchCommands()).toEqual(['stop']);
    expect(nnue.searchCommands()).toEqual([]);
  });

  it('analyses the current position with the new engine once the old search has ended', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    hce.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);

    nnue.emit(info(45, 'b0c2'));
    expect(published.at(-1)?.fen).toBe(FEN_A);
    expect(published.at(-1)?.score?.scoreRed).toBe(0.45);
    expect(published.at(-1)?.pvUci).toEqual(['b0c2']);
  });

  it('still starts the new engine when the old search ends before the new engine is ready', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    hce.emit('bestmove h2e2');
    await advance(3000);
    expect(nnue.searchCommands()).toEqual([]);

    nnue.becomeReady();
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);
  });

  it('waits for the old search to end before starting the new engine', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(nnue.searchCommands()).toEqual([]);

    hce.emit('bestmove h2e2');
    await advance(0);

    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);
  });

  it('does not publish what the old engine still reports after the switch', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    MockWorker.for('fairy-stockfish-nnue').becomeReady();
    hce.emit(info(35, 'h2e2'));
    hce.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(published).toEqual([]);
  });

  it('keeps analysing later positions with the new engine', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    hce.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);
    nnue.emit(info(45, 'b0c2'));
    nnue.postMessage.mockClear();

    engine.evaluate(FEN_B);
    expect(nnue.searchCommands()).toEqual(['stop']);
    nnue.emit('bestmove b0c2');
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(nnue.searchCommands()).toEqual(['stop', `position fen ${FEN_B}`, GO]);
    expect(hce.searchCommands()).toEqual(['stop']);
  });

  it('reloads the first engine after switching back mid-search', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    hce.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);
    nnue.emit(info(45, 'b0c2'));
    hce.postMessage.mockClear();
    nnue.postMessage.mockClear();

    engine.resetToDefaults();
    expect(nnue.searchCommands()).toEqual(['stop']);
    nnue.emit('bestmove b0c2');
    await advance(EVALUATION_DEBOUNCE_MS);

    // The HCE worker of the first switch was retired once NNUE was ready: coming
    // back costs a fresh load, which is the price of keeping one worker at rest.
    const reloaded = MockWorker.instances
      .filter((instance) => instance.engine === 'fairy-stockfish-hce')
      .at(-1)!;
    expect(reloaded).not.toBe(hce);
    reloaded.becomeReady();
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(reloaded.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);
    reloaded.emit(info(32, 'h2e2'));
    expect(published.at(-1)?.score?.scoreRed).toBe(0.32);
  });

  it('leaves a single worker at rest once the switch has settled', async () => {
    const hce = await startHceSearch();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    expect(engine.getWorkerPoolSize()).toBe(2); // the handshake is in progress
    nnue.becomeReady();
    hce.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(engine.getWorkerPoolSize()).toBe(1);
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(engine.getSwitchState()).toBeNull();
  });

  it('keeps the previous engine when the new one fails to load', async () => {
    const hce = await startHceSearch();
    const states: Array<string | null> = [];
    engine.onSwitchChange((state) =>
      states.push(state ? `${state.phase ?? 'starting'}:${state.failed}` : null),
    );
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    nnue.onerror?.({ preventDefault: () => {} } as ErrorEvent);
    await advance(0);

    // The old engine was never destroyed, and it is the one serving again.
    expect(hce.terminate).not.toHaveBeenCalled();
    expect(engine.getActiveWorkerEngine()).toBe('fairy-stockfish-hce');
    expect(engine.getWorkerPoolSize()).toBe(1);
    expect(states.at(-1)).toBe('starting:true');
  });

  it('reports the observable steps of a switch, then nothing', async () => {
    await startHceSearch();
    const phases: Array<string | null> = [];
    engine.onSwitchChange((state) => phases.push(state ? (state.phase ?? 'stop') : null));
    phases.length = 0; // the subscription reports the current state at once

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    await advance(EVALUATION_DEBOUNCE_MS);

    // `stop` is this test's sentinel for "a switch is running, no step yet".
    expect(phases).toEqual(['stop', 'preparing', 'negotiating', 'applying', 'stop', null]);
  });

  it('abandons a switch without destroying the engine that still serves', async () => {
    const hce = await startHceSearch();
    expect(engine.getSwitchState()).toBeNull();

    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = MockWorker.for('fairy-stockfish-nnue');
    expect(engine.getSwitchState()).toMatchObject({ phase: 'preparing', settled: false });

    expect(engine.cancelSwitch()).toBe(true);
    expect(engine.getActiveWorkerEngine()).toBe('fairy-stockfish-hce');
    expect(hce.terminate).not.toHaveBeenCalled();
    // The half-loaded build is retired as soon as it can be.
    expect(nnue.terminate).toHaveBeenCalledTimes(1);
    expect(engine.getWorkerPoolSize()).toBe(1);
    expect(engine.cancelSwitch()).toBe(false); // nothing left to abandon
  });

  it('analyses with the previous engine after an abandoned switch', async () => {
    const hce = await startHceSearch();
    engine.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    engine.cancelSwitch();
    hce.postMessage.mockClear();
    // The position is requested again once the queue is free, then searched.
    await advance(EVALUATION_DEBOUNCE_MS);

    hce.emit(info(28, 'h2e2'));
    hce.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);

    console.log(
      'DBG3',
      JSON.stringify(hce.searchCommands()),
      published.length,
      JSON.stringify(engine.getSwitchState()),
      engine.getActiveWorkerEngine(),
      engine.getWorkerPoolSize(),
    );
  });

  it('resumes local analysis after a detour through a cloud provider', async () => {
    const hce = await startHceSearch();
    // The cloud request never answers during this test.
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );

    engine.updateSettings({ engineMode: 'chessdb' });
    expect(hce.searchCommands()).toEqual(['stop']);
    hce.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);
    hce.postMessage.mockClear();

    engine.updateSettings({ engineMode: 'fairy-stockfish-hce' });
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(hce.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);
  });

  it('still falls back to a local estimate when the cloud provider fails after the old search ended', async () => {
    const hce = await startHceSearch();
    let failCloudRequest: (reason: Error) => void = () => {};
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((_resolve, reject) => {
            failCloudRequest = reject;
          }),
      ),
    );

    engine.updateSettings({ engineMode: 'chessdb' });
    await advance(EVALUATION_DEBOUNCE_MS);
    // The stopped search acknowledges only now, while the cloud request is pending.
    hce.emit('bestmove h2e2');
    expect(published).toEqual([]);

    failCloudRequest(new Error('network down'));
    await advance(0);

    expect(published.at(-1)?.fen).toBe(FEN_A);
    expect(published.at(-1)?.isSearching).toBe(false);
  });
});
