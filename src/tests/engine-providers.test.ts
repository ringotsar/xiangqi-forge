// @vitest-environment happy-dom
/**
 * Exercises remote provider behaviour through EngineService's public API: progressive
 * MultiPV, completion caching, local substitution, and late responses after cancellation.
 *
 * @packageDocumentation
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EngineService, EVALUATION_DEBOUNCE_MS } from '../modules/engine/engine-service';
import { ChessDbProvider } from '../modules/engine/providers/chess-db-provider';
import { RemoteApiProvider } from '../modules/engine/providers/remote-api-provider';
import {
  ProviderCancelledError,
  type AnalysisOptions,
  type AnalysisProvider,
} from '../modules/engine/providers/analysis-provider';
import { DEFAULT_ENGINE_SETTINGS } from '../modules/engine/settings';
import type { EngineEvaluation } from '../modules/engine/types';
import { uciDebugLog } from '../modules/engine/uci-debug-log';
import { INITIAL_XIANGQI_FEN } from '../modules/xiangqi-core/constants';
import { XiangqiGame } from '../modules/xiangqi-core/game';

const FEN_A = INITIAL_XIANGQI_FEN;
const game = new XiangqiGame(FEN_A);
const firstMove = game.getLegalMoves()[0]!;
game.makeMove(firstMove.from, firstMove.to);
const FEN_B = game.getFen(); // Black to move; engine cp scores must be negated for Red.

const info = (mpv: number, cp: number, move: string): string =>
  `info depth 22 seldepth 26 multipv ${mpv} score cp ${cp} nodes 120000 nps 450000 time 260 pv ${move}`;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

let engine: EngineService;
let published: EngineEvaluation[];

async function search(fen: string): Promise<void> {
  engine.evaluate(fen);
  await vi.advanceTimersByTimeAsync(EVALUATION_DEBOUNCE_MS);
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  engine = new EngineService();
  published = [];
  engine.onEvaluation((evaluation) => published.push(evaluation));
});

afterEach(() => {
  engine.terminate();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('remote analysis providers', () => {
  it('streams ChessDB MultiPV for the searched FEN, then caches only the completed result', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () =>
        'move:a9a8,score:40,depth:22|move:h9g7,score:12,depth:18|move:b9c7,score:8,depth:17',
    });
    vi.stubGlobal('fetch', fetchMock);
    const bestMoves: string[] = [];
    engine.onBestMove((move) => bestMoves.push(move));
    engine.updateSettings({ engineMode: 'chessdb', multiPv: 2 });

    await search(FEN_B);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new URL(fetchMock.mock.calls[0]?.[0] as string).searchParams.get('board')).toBe(FEN_B);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'GET' });
    expect(
      published.map((evaluation) => ({
        fen: evaluation.fen,
        lines: evaluation.lines?.map((line) => line.multipv),
        isSearching: evaluation.isSearching,
      })),
    ).toEqual([
      { fen: FEN_B, lines: [1], isSearching: true },
      { fen: FEN_B, lines: [1, 2], isSearching: true },
      { fen: FEN_B, lines: [1, 2], isSearching: false },
    ]);
    expect(published[0]?.score.scoreRed).toBe(-0.4);
    expect(published.at(-1)).toMatchObject({ bestMove: 'a9a8', pvUci: ['a9a8'] });
    expect(bestMoves).toEqual(['a9a8']);

    engine.evaluate(FEN_B);
    expect(published).toHaveLength(4); // synchronous cache hit; no new request
    expect(published.at(-1)?.isSearching).toBe(false);
    await vi.advanceTimersByTimeAsync(EVALUATION_DEBOUNCE_MS);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the ChessDB bestmove in the UCI debug record with its search identity', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => 'move:b2e2,score:40,depth:22',
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(uciDebugLog, 'isEnabled').mockReturnValue(true);
    const record = vi.spyOn(uciDebugLog, 'record').mockImplementation(() => {});
    engine.updateSettings({ engineMode: 'chessdb' });

    await search(FEN_A);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        direction: 'received',
        engine: 'ChessDB',
        fen: FEN_A,
        searchId: 1,
        activeSearchId: 1,
        response: 'bestmove b2e2',
        stoppedSearch: false,
        possiblyStale: false,
      }),
    );
  });

  it('sends the existing POST payload and preserves each Custom API info line and ponder move', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        infoLines: [info(1, 210, 'b2e2'), info(2, 120, 'h2e2')],
        bestmove: 'b2e2 ponder a9a8',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const bestMoves: Array<[string, string | undefined]> = [];
    engine.onBestMove((move, ponder) => bestMoves.push([move, ponder]));
    engine.updateSettings({
      engineMode: 'custom-api',
      remoteEndpointUrl: 'https://custom-engine.example.com/engine/v1',
      multiPv: 2,
      threads: 4,
    });

    await search(FEN_A);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://custom-engine.example.com/engine/v1/evaluate',
    );
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(request.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(request.body as string)).toEqual({
      fen: FEN_A,
      depth: 18,
      movetime: 4000,
      multiPv: 2,
      model: 'stockfish-classic-hce',
      threads: 4,
    });
    expect(published.map((evaluation) => evaluation.lines?.length)).toEqual([1, 2, 2]);
    expect(published.map((evaluation) => evaluation.isSearching)).toEqual([true, true, false]);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, bestMove: 'b2e2', ponderMove: 'a9a8' });
    expect(published.at(-1)?.score.scoreRed).toBe(2.1);
    expect(bestMoves).toEqual([['b2e2', 'a9a8']]);
  });

  it('does not publish a ChessDB body that arrives after stop, even for the same FEN', async () => {
    const body = deferred<string>();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, text: () => body.promise });
    vi.stubGlobal('fetch', fetchMock);
    engine.updateSettings({ engineMode: 'chessdb' });

    await search(FEN_A);
    const signal = (fetchMock.mock.calls[0]?.[1] as RequestInit).signal;
    engine.stop();
    expect(signal?.aborted).toBe(true);
    body.resolve('move:b2e2,score:100,depth:20');
    await vi.advanceTimersByTimeAsync(0);

    expect(published).toEqual([]);
    expect(engine.getCurrentEvaluation()).toBeNull();
  });

  it('ignores a stopped Custom API response when a new request asks for the same FEN', async () => {
    const bodies = [deferred<unknown>(), deferred<unknown>()];
    let requests = 0;
    const fetchMock = vi.fn((_url: string, _init: RequestInit) => {
      const body = bodies[requests++]!;
      return Promise.resolve({ ok: true, json: () => body.promise });
    });
    vi.stubGlobal('fetch', fetchMock);
    engine.updateSettings({ engineMode: 'custom-api' });

    await search(FEN_A);
    await search(FEN_A);
    expect(requests).toBe(2);
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).signal?.aborted).toBe(true);

    bodies[0]!.resolve({ infoLines: [info(1, 900, 'h2e2')], bestmove: 'h2e2' });
    await vi.advanceTimersByTimeAsync(0);
    expect(published).toEqual([]);

    bodies[1]!.resolve({ infoLines: [info(1, 50, 'b2e2')], bestmove: 'b2e2' });
    await vi.advanceTimersByTimeAsync(0);
    expect(published.map((evaluation) => evaluation.isSearching)).toEqual([true, false]);
    expect(published.at(-1)?.score.scoreRed).toBe(0.5);
    expect(published.at(-1)?.bestMove).toBe('b2e2');
  });

  it('discards a ChessDB response after switching providers for the same position', async () => {
    const chessDbBody = deferred<string>();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, text: () => chessDbBody.promise })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ infoLines: [info(1, 60, 'b2e2')], bestmove: 'b2e2' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    engine.updateSettings({ engineMode: 'chessdb' });

    await search(FEN_A);
    engine.updateSettings({ engineMode: 'custom-api' }); // automatically re-evaluates current FEN
    await vi.advanceTimersByTimeAsync(EVALUATION_DEBOUNCE_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    chessDbBody.resolve('move:b2e2,score:999,depth:25');
    await vi.advanceTimersByTimeAsync(0);

    expect(published.map((evaluation) => evaluation.score.scoreRed)).toEqual([0.6, 0.6]);
    expect(published.at(-1)?.bestMove).toBe('b2e2');
  });

  it('does not cache a partial API response without bestmove when the old FEN had a completed result', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ infoLines: [info(1, 30, 'b2e2')], bestmove: 'b2e2' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ infoLines: [info(2, 20, 'h2e2')] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ infoLines: [info(1, 40, 'b2e2')], bestmove: 'b2e2' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    engine.updateSettings({ engineMode: 'custom-api', multiPv: 2 });

    await search(FEN_A);
    engine.updateSettings({ depth: 19 }); // clears cache; automatically revisits the same FEN
    await vi.advanceTimersByTimeAsync(EVALUATION_DEBOUNCE_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(published.at(-1)?.lines?.map((line) => line.multipv)).toEqual([2]);

    await search(FEN_A);
    expect(fetchMock).toHaveBeenCalledTimes(3); // incomplete response was not cached
  });

  it('treats an empty but schema-valid API response as a non-result, even with a prior evaluation', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ infoLines: [info(1, 30, 'b2e2')], bestmove: 'b2e2' }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ infoLines: ['info depth 22'] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ infoLines: [info(1, 40, 'b2e2')], bestmove: 'b2e2' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    engine.updateSettings({ engineMode: 'custom-api' });

    await search(FEN_A);
    expect(published).toHaveLength(2);
    engine.updateSettings({ depth: 19 });
    await vi.advanceTimersByTimeAsync(EVALUATION_DEBOUNCE_MS);
    expect(published).toHaveLength(2); // no fake progress or completion

    await search(FEN_A);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('still notifies best-move listeners for an API response with no scored info', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ bestmove: 'b2e2' }) });
    vi.stubGlobal('fetch', fetchMock);
    engine.updateSettings({ engineMode: 'custom-api' });
    const bestMoves: string[] = [];
    engine.onBestMove((move) => bestMoves.push(move));

    await search(FEN_A);
    expect(bestMoves).toEqual(['b2e2']);
    expect(published).toEqual([]);
    await search(FEN_A);
    expect(fetchMock).toHaveBeenCalledTimes(2); // no score: never cached
  });

  it('ignores a fetch that rejects after stop instead of starting a local fallback', async () => {
    const pending = deferred<Response>();
    const fetchMock = vi.fn(() => pending.promise);
    vi.stubGlobal('fetch', fetchMock);
    engine.setFallback(true);
    engine.updateSettings({ engineMode: 'custom-api' });

    await search(FEN_A);
    engine.stop();
    pending.reject(new Error('offline after abort'));
    await vi.advanceTimersByTimeAsync(0);
    expect(published).toEqual([]);
  });

  it('uses the local fallback for unknown ChessDB positions without caching the substitute', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, text: async () => 'unknown' });
    vi.stubGlobal('fetch', fetchMock);
    engine.setFallback(true);
    engine.updateSettings({ engineMode: 'chessdb' });

    await search(FEN_A);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
    expect(published.at(-1)?.bestMove).toBeTruthy();
    await search(FEN_A);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('uses the local fallback on Custom API network failure without caching the substitute', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    engine.setFallback(true);
    engine.updateSettings({ engineMode: 'custom-api' });

    await search(FEN_A);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
    await search(FEN_A);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not publish or fallback on a schema-invalid Custom API response', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ infoLines: 23 }) });
    vi.stubGlobal('fetch', fetchMock);
    engine.setFallback(true);
    engine.updateSettings({ engineMode: 'custom-api' });

    await search(FEN_A);
    expect(published).toEqual([]);
    expect(engine.getCurrentEvaluation()).toBeNull();
  });

  it('blocks a non-allowlisted ChessDB endpoint before fetch and falls back locally', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    engine.setFallback(true);
    engine.updateSettings({
      engineMode: 'chessdb',
      chessDbEndpointUrl: 'https://evil.example/chessdb.php',
    });

    await search(FEN_A);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
  });

  it('blocks a Custom API URL that fails the strict /evaluate pattern before fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    engine.setFallback(true);
    engine.updateSettings({
      engineMode: 'custom-api',
      remoteEndpointUrl: 'https://custom-engine.example.com/v1?token=abc',
    });

    await search(FEN_A);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });
  });

  it('keeps the POST depth and movetime defaults when both limits are disabled', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ infoLines: [info(1, 30, 'b2e2')], bestmove: 'b2e2' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    engine.updateSettings({ engineMode: 'custom-api', depth: 0, searchTimeSeconds: 0 });

    await search(FEN_A);
    const request = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
    expect(request.depth).toBe(26);
    expect(request).not.toHaveProperty('movetime');
  });
});

describe('AnalysisProvider contract', () => {
  const options = (onProgress = vi.fn(), onBestMove = vi.fn()): AnalysisOptions => ({
    turn: 'red',
    settings: DEFAULT_ENGINE_SETTINGS,
    depth: 18,
    timeLimitMs: 4000,
    onProgress,
    onBestMove,
  });

  it.each(['chessdb', 'custom-api'] as const)(
    '%s owns its AbortController and rejects a cancelled body without emitting anything',
    async (name) => {
      const provider: AnalysisProvider =
        name === 'chessdb' ? new ChessDbProvider() : new RemoteApiProvider();
      const body = deferred<string | object>();
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        text: () => body.promise,
        json: () => body.promise,
      });
      vi.stubGlobal('fetch', fetchMock);
      const onProgress = vi.fn();
      const onBestMove = vi.fn();

      expect(provider.name).toBe(name);
      const pending = provider.evaluate(FEN_A, options(onProgress, onBestMove));
      await Promise.resolve();
      const signal = (fetchMock.mock.calls[0]?.[1] as RequestInit).signal;
      expect(signal?.aborted).toBe(false);
      provider.cancel();
      expect(signal?.aborted).toBe(true);
      body.resolve(
        name === 'chessdb'
          ? 'move:b2e2,score:40,depth:22'
          : { infoLines: [info(1, 40, 'b2e2')], bestmove: 'b2e2' },
      );

      await expect(pending).rejects.toBeInstanceOf(ProviderCancelledError);
      expect(onProgress).not.toHaveBeenCalled();
      expect(onBestMove).not.toHaveBeenCalled();
    },
  );

  it('rejects an injected ChessDB FEN before opening a network request', async () => {
    const provider: AnalysisProvider = new ChessDbProvider();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(provider.evaluate('bad?fen&action=delete', options())).rejects.toThrow(
      'Unsafe ChessDB FEN',
    );
    await expect(provider.evaluate('a'.repeat(201), options())).rejects.toThrow(
      'Unsafe ChessDB FEN',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
