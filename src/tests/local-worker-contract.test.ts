// @vitest-environment happy-dom
/**
 * Characterizes the public EngineService/worker boundary across the local
 * provider extraction. Fake workers make delayed handshakes, stop acknowledgements,
 * failures and the observable UCI command order deterministic.
 *
 * @packageDocumentation
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { EngineService, EVALUATION_DEBOUNCE_MS } from '../modules/engine/engine-service';
import { uciDebugLog } from '../modules/engine/uci-debug-log';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage = vi.fn<(message: { command: string }) => void>();
  terminate = vi.fn();

  constructor(readonly url: string) {
    FakeWorker.instances.push(this);
  }

  static for(build: 'fairy-stockfish-hce' | 'fairy-stockfish-nnue'): FakeWorker {
    const worker = FakeWorker.instances.find(
      (instance) => new URL(instance.url, 'http://localhost').searchParams.get('engine') === build,
    );
    if (!worker) throw new Error(`No ${build} analysis worker`);
    return worker;
  }

  ready(): void {
    this.onmessage?.({ data: { type: 'ready' } } as MessageEvent);
  }

  emit(line: string): void {
    this.onmessage?.({ data: { type: 'uci', line } } as MessageEvent);
  }

  becomeReady(): void {
    this.ready();
    this.emit('uciok');
    this.emit('readyok');
  }

  fail(kind: 'message' | 'onerror'): void {
    if (kind === 'message') {
      this.onmessage?.({ data: { type: 'error', error: 'WASM failed' } } as MessageEvent);
    } else {
      this.onerror?.({ preventDefault: vi.fn() } as unknown as ErrorEvent);
    }
  }

  commands(): string[] {
    return this.postMessage.mock.calls.map(([message]) => message.command);
  }

  searchCommands(): string[] {
    return this.commands().filter((command) => /^(position|go|stop)\b/.test(command));
  }

  searchedFens(): string[] {
    return this.commands()
      .filter((command) => command.startsWith('position fen '))
      .map((command) => command.slice('position fen '.length));
  }
}

const game = new XiangqiGame(INITIAL_XIANGQI_FEN);
const positions = [game.getFen()];
while (positions.length < 3) {
  const move = game.getLegalMoves()[0]!;
  game.makeMove(move.from, move.to);
  positions.push(game.getFen());
}
const [FEN_A, FEN_B, FEN_C] = positions as [string, string, string];
const GO = 'go depth 18 movetime 4000';
const info = (cp: number, move: string): string =>
  `info depth 12 seldepth 14 multipv 1 score cp ${cp} nodes 1000 nps 100000 time 10 pv ${move}`;

let service: EngineService;
let published: EngineEvaluation[];

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
}

async function startHceSearch(): Promise<FakeWorker> {
  await service.init();
  const hce = FakeWorker.for('fairy-stockfish-hce');
  hce.becomeReady();
  service.evaluate(FEN_A);
  await advance(EVALUATION_DEBOUNCE_MS);
  expect(hce.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);
  return hce;
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  FakeWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
  service = new EngineService();
  published = [];
  service.onEvaluation((evaluation) => published.push(evaluation));
});

afterEach(() => {
  service.terminate();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('local analysis worker contract', () => {
  it('waits for ready, uciok and readyok in that order before sending position/go', async () => {
    const statuses: string[] = [];
    service.onStatusChange((status) => statuses.push(status));
    await service.init();
    const hce = FakeWorker.for('fairy-stockfish-hce');
    service.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(hce.commands()).toEqual([]);

    hce.ready();
    expect(hce.commands()).toEqual(['uci']);
    hce.emit('readyok'); // out of phase: cannot start a search
    expect(hce.commands()).toEqual(['uci']);
    hce.emit('uciok');
    expect(hce.commands()).toEqual([
      'uci',
      'setoption name UCI_Variant value xiangqi',
      'setoption name MultiPV value 1',
      'setoption name Threads value 2',
      'setoption name Hash value 64',
      'setoption name Use NNUE value false',
      'isready',
    ]);
    await advance(0);
    expect(hce.searchCommands()).toEqual([]);

    hce.emit('readyok');
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(hce.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);
    expect(statuses.at(-1)).toBe('ready');
  });

  it('retires the previous build once the new one is ready, leaving one worker at rest', async () => {
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    hce.emit('bestmove h2e2');

    service.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = FakeWorker.for('fairy-stockfish-nnue');
    // Until the replacement answers `readyok`, the old worker is still the only
    // one able to serve: it must not be destroyed yet.
    expect(hce.terminate).not.toHaveBeenCalled();
    nnue.becomeReady();
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_A}`, GO]);
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(service.getWorkerPoolSize()).toBe(1);
    nnue.emit(info(40, 'h2e2'));
    nnue.emit('bestmove h2e2');

    // Coming back costs a fresh load of HCE: the previous instance is gone.
    service.updateSettings({ engineMode: 'fairy-stockfish-hce' });
    const reloaded = FakeWorker.instances.at(-1)!;
    expect(reloaded).not.toBe(hce);
    expect(reloaded.url).toContain('engine=fairy-stockfish-hce');
    reloaded.becomeReady();
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(reloaded.searchedFens()).toEqual([FEN_A]);
    expect(nnue.terminate).toHaveBeenCalledTimes(1);
    expect(service.getWorkerPoolSize()).toBe(1);

    service.terminate();
    expect(service.getWorkerPoolSize()).toBe(0);
    expect(reloaded.commands().filter((command) => command === 'quit')).toHaveLength(1);
    expect(reloaded.terminate).toHaveBeenCalledTimes(1);
  });

  it('stops the worker that owns go, not the newly active one, and waits for its bestmove', async () => {
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    published.length = 0;
    const bestMoves: string[] = [];
    service.onBestMove((move) => bestMoves.push(move));

    service.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = FakeWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    service.evaluate(FEN_B); // replaces the same-FEN request scheduled by the switch
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(hce.searchCommands()).toContain('stop');
    expect(nnue.searchCommands()).toEqual([]);

    hce.emit(info(999, 'h2e2'));
    expect(published).toEqual([]);
    hce.emit('bestmove h2e2');
    await advance(0);
    expect(bestMoves).toEqual(['h2e2']); // legacy best-move listener is still notified
    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_B}`, GO]);

    nnue.emit(info(40, 'a9a8'));
    nnue.emit('bestmove a9a8');
    expect(published.map((evaluation) => evaluation.fen)).toEqual([FEN_B, FEN_B]);
    expect(published[0]?.score.scoreRed).toBe(-0.4); // Black's +40 is -0.40 for Red
    expect(published[1]?.bestMove).toBe('a9a8');
    expect(hce.searchedFens()).toEqual([FEN_A]);
  });

  it('preserves the owning worker and FEN in the UCI trace after a switch', async () => {
    vi.spyOn(uciDebugLog, 'isEnabled').mockReturnValue(true);
    const record = vi.spyOn(uciDebugLog, 'record').mockImplementation(() => {});
    const hce = await startHceSearch();
    service.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = FakeWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    service.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        direction: 'sent',
        engine: 'Fairy-Stockfish HCE',
        command: 'stop',
        searchId: 1,
      }),
    );
    hce.emit('bestmove h2e2');
    await advance(0);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        direction: 'received',
        engine: 'Fairy-Stockfish HCE',
        response: 'bestmove h2e2',
        fen: FEN_A,
        searchId: 1,
        stoppedSearch: true,
      }),
    );
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        direction: 'sent',
        engine: 'Fairy-Stockfish NNUE',
        command: `position fen ${FEN_B}`,
        searchId: 2,
      }),
    );
  });

  it('ignores bestmove from the selected worker until the worker that received go has answered', async () => {
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    published.length = 0;
    const bestMoves: string[] = [];
    service.onBestMove((move) => bestMoves.push(move));

    service.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = FakeWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    service.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(nnue.searchCommands()).toEqual([]);

    // No `go` was sent to NNUE yet. This unsolicited output cannot finish HCE's search.
    nnue.emit('bestmove a9a8');
    await advance(0);
    expect(nnue.searchCommands()).toEqual([]);
    expect(bestMoves).toEqual([]);
    expect(published).toEqual([]);

    hce.emit('bestmove h2e2');
    await advance(0);
    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_B}`, GO]);
  });

  it('retries the same FEN only after stop is acknowledged and caches only the new finish', async () => {
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    published.length = 0;

    service.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(hce.searchedFens()).toEqual([FEN_A]);
    expect(hce.searchCommands()).toContain('stop');
    hce.emit(info(900, 'h2e2'));
    hce.emit('bestmove h2e2');
    await advance(0);
    expect(published).toEqual([]);
    expect(hce.searchedFens()).toEqual([FEN_A, FEN_A]);

    hce.emit(info(60, 'b2e2'));
    hce.emit('bestmove b2e2');
    expect(published.map((evaluation) => evaluation.score.scoreRed)).toEqual([0.6, 0.6]);
    service.evaluate(FEN_A);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, bestMove: 'b2e2', isSearching: false });
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(hce.searchedFens()).toEqual([FEN_A, FEN_A]);
  });

  it('still sends stop to the worker that received go after enabling fallback', async () => {
    const hce = await startHceSearch();
    service.setFallback(true);
    service.evaluate(FEN_B);
    expect(hce.searchCommands()).toContain('stop');
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(published.at(-1)).toMatchObject({ fen: FEN_B, isSearching: false });

    const last = service.getCurrentEvaluation();
    hce.emit(info(999, 'h2e2'));
    hce.emit('bestmove h2e2');
    expect(service.getCurrentEvaluation()).toBe(last);
  });

  it('starts only the last of several requested positions after the old bestmove', async () => {
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    published.length = 0;

    service.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS); // B is waiting for A to finish
    service.evaluate(FEN_C);
    await advance(EVALUATION_DEBOUNCE_MS);
    hce.emit(info(999, 'h2e2'));
    expect(published).toEqual([]);
    expect(hce.searchedFens()).toEqual([FEN_A]);

    hce.emit('bestmove h2e2');
    await advance(0);
    expect(hce.searchedFens()).toEqual([FEN_A, FEN_C]);
    hce.emit(info(45, 'b2e2'));
    expect(published.at(-1)).toMatchObject({ fen: FEN_C, isSearching: true });
    expect(published.at(-1)?.score.scoreRed).toBe(0.45);
  });

  it('waits for the stopped local search before using a fallback after ChessDB fails', async () => {
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    published.length = 0;
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);

    service.updateSettings({ engineMode: 'chessdb' });
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(published).toEqual([]);
    hce.emit(info(999, 'h2e2'));
    expect(published).toEqual([]);
    expect(hce.searchedFens()).toEqual([FEN_A]);

    hce.emit('bestmove h2e2');
    await advance(0);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
    expect(hce.searchedFens()).toEqual([FEN_A]);
    await advance(EVALUATION_DEBOUNCE_MS);
    service.evaluate(FEN_A); // the local substitute was not cached
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('falls back when the worker fails before readiness and settles its waiters', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await service.init();
    const hce = FakeWorker.for('fairy-stockfish-hce');
    service.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    hce.fail('message');
    await advance(0);

    expect(service.getStatus()).toBe('ready');
    expect(service.isFallbackMode()).toBe(true);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
    expect(hce.searchCommands()).toEqual([]);
  });

  it('falls back after the ten-second initialization timeout, without sending go', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await service.init();
    const hce = FakeWorker.for('fairy-stockfish-hce');
    service.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    hce.ready(); // WASM loaded, but the UCI handshake never completes
    await advance(10_000 - EVALUATION_DEBOUNCE_MS);

    expect(service.getStatus()).toBe('ready');
    expect(service.isFallbackMode()).toBe(true);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
    expect(hce.searchedFens()).toEqual([]);
  });

  it.each(['message', 'onerror'] as const)(
    'releases a stopped search on %s failure without attributing late output to the replacement',
    async (kind) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const hce = await startHceSearch();
      hce.emit(info(30, 'h2e2'));
      published.length = 0;
      service.evaluate(FEN_B);
      await advance(EVALUATION_DEBOUNCE_MS);
      expect(hce.searchedFens()).toEqual([FEN_A]);

      hce.fail(kind); // no bestmove can ever arrive from a failed worker
      await advance(0);
      expect(service.getStatus()).toBe('ready');
      expect(service.isFallbackMode()).toBe(true);
      expect(published.at(-1)).toMatchObject({ fen: FEN_B, isSearching: false });
      expect(hce.searchedFens()).toEqual([FEN_A]);

      const last = service.getCurrentEvaluation();
      hce.emit(info(999, 'h2e2'));
      hce.emit('bestmove h2e2');
      expect(service.getCurrentEvaluation()).toBe(last);
    },
  );

  it('releases a failed old search without disabling a healthy newly selected worker', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hce = await startHceSearch();
    service.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    const nnue = FakeWorker.for('fairy-stockfish-nnue');
    nnue.becomeReady();
    service.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(nnue.searchCommands()).toEqual([]);

    hce.fail('onerror'); // no bestmove can arrive from the stopped HCE worker
    await advance(0);
    expect(service.isFallbackMode()).toBe(false);
    expect(service.getStatus()).toBe('ready');
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_B}`, GO]);
    nnue.emit(info(40, 'a9a8'));
    expect(published.at(-1)).toMatchObject({ fen: FEN_B, isSearching: true });
  });

  it('retries the current position with the heuristic fallback after a mid-search failure', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    published.length = 0;

    hce.fail('message');
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(service.getStatus()).toBe('ready');
    expect(service.isFallbackMode()).toBe(true);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
    expect(hce.searchedFens()).toEqual([FEN_A]);
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    const last = service.getCurrentEvaluation();
    hce.emit('bestmove h2e2');
    expect(service.getCurrentEvaluation()).toBe(last);
  });

  it('does not override a newer position requested by a fallback listener during failure', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hce = await startHceSearch();
    service.onFallbackChange((isFallback) => {
      if (isFallback) service.evaluate(FEN_B);
    });

    hce.fail('message');
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(published.at(-1)).toMatchObject({ fen: FEN_B, isSearching: false });
    expect(published.every((evaluation) => evaluation.fen !== FEN_A)).toBe(true);
    expect(hce.searchedFens()).toEqual([FEN_A]);
  });

  it('does not restart an analysis that was explicitly stopped when its worker fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hce = await startHceSearch();
    hce.emit(info(30, 'h2e2'));
    published.length = 0;

    service.stop();
    hce.fail('onerror');
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(service.getStatus()).toBe('ready');
    expect(service.isFallbackMode()).toBe(true);
    expect(hce.searchedFens()).toEqual([FEN_A]);
    expect(published).toEqual([]);
  });

  it('ignores queued messages from a retired worker after spawning a replacement of the same build', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await service.init();
    const oldHce = FakeWorker.for('fairy-stockfish-hce');
    const queuedMessage = oldHce.onmessage;
    oldHce.fail('message');
    service.updateSettings({ engineMode: 'fairy-stockfish-hce' });
    const replacement = FakeWorker.instances.at(-1)!;
    expect(replacement).not.toBe(oldHce);
    expect(service.getWorkerPoolSize()).toBe(1);

    queuedMessage?.({ data: { type: 'error', error: 'late error' } } as MessageEvent);
    queuedMessage?.({ data: { type: 'ready' } } as MessageEvent);
    queuedMessage?.({ data: { type: 'uci', line: 'bestmove h2e2' } } as MessageEvent);
    expect(replacement.terminate).not.toHaveBeenCalled();
    expect(replacement.commands()).toEqual([]);
    expect(service.getWorkerPoolSize()).toBe(1);
    expect(service.getStatus()).toBe('loading');
  });

  it('ignores the initialization timeout of a retired worker while its replacement loads', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await service.init(); // first worker's timeout is scheduled at t = 10s
    const oldHce = FakeWorker.for('fairy-stockfish-hce');
    await advance(5000);
    oldHce.fail('message');
    service.updateSettings({ engineMode: 'fairy-stockfish-hce' }); // replacement's timeout is at t = 15s
    const replacement = FakeWorker.instances.at(-1)!;

    await advance(5000);
    expect(service.getStatus()).toBe('loading');
    expect(service.getWorkerPoolSize()).toBe(1);
    expect(replacement.terminate).not.toHaveBeenCalled();
  });

  it('terminates a worker waiting for the handshake without starting the queued search', async () => {
    await service.init();
    const hce = FakeWorker.for('fairy-stockfish-hce');
    service.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    service.terminate();
    hce.becomeReady(); // disconnected events cannot restart a terminated service
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(hce.commands()).toEqual(['quit']);
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    expect(service.getWorkerPoolSize()).toBe(0);
    expect(service.getStatus()).toBe('uninitialized');
    expect(published).toEqual([]);
  });

  it('releases the worker search slot when bestmove arrives while paused', async () => {
    const bestMoves: string[] = [];
    service.onBestMove((bestMove) => bestMoves.push(bestMove));
    const hce = await startHceSearch();
    published.length = 0;

    service.pause();
    hce.emit(info(25, 'h2e2'));
    hce.emit('bestmove h2e2');

    expect(published).toEqual([]);
    expect(bestMoves).toEqual([]);

    // Next evaluate must not deadlock waiting for the bestmove received during pause.
    service.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(hce.searchedFens()).toEqual([FEN_A, FEN_B]);

    hce.emit(info(40, 'h9g7'));
    hce.emit('bestmove h9g7');
    expect(published.at(-1)).toMatchObject({ fen: FEN_B, bestMove: 'h9g7', isSearching: false });
    expect(bestMoves).toEqual(['h9g7']);

    // The interrupted FEN_A search must not have been cached as completed.
    service.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(hce.searchedFens()).toEqual([FEN_A, FEN_B, FEN_A]);
  });
});
