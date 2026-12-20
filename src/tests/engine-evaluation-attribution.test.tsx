// @vitest-environment happy-dom
/**
 * Tests evaluation attribution when positions change mid-search and the debounce before
 * each engine search.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import {
  EngineService,
  engineService,
  EVALUATION_DEBOUNCE_MS,
} from '../modules/engine/engine-service';
import { opponentEngine } from '../modules/engine/opponent-engine';
import { BOT_DIFFICULTY_PRESETS } from '@xiangqi-forge/core/solo-game';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import { useEngineAnalysis, type EngineAnalysisSession } from '../modules/engine/useEngineAnalysis';
import {
  useGameModeController,
  type GameModeController,
} from '../modules/game-mode/useGameModeController';
import {
  useXiangqiGameSession,
  type XiangqiGameSession,
} from '../modules/xiangqi-core/useXiangqiGameSession';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import { audioService } from '../modules/audio';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

class MockWorker {
  static instances: MockWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage = vi.fn<(message: { command: string }) => void>();
  terminate = vi.fn();

  constructor(readonly url: string) {
    MockWorker.instances.push(this);
  }

  /** The worker of the opponent's engine instance, once the application created it. */
  static opponent(): MockWorker | undefined {
    return MockWorker.instances.find((instance) => instance.url.includes('role=opponent'));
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

  /** FENs handed to the engine so far, in order. */
  searchedFens(): string[] {
    return this.postMessage.mock.calls
      .map(([message]) => message.command)
      .filter((command) => command.startsWith('position fen '))
      .map((command) => command.slice('position fen '.length));
  }

  commands(): string[] {
    return this.postMessage.mock.calls.map(([message]) => message.command);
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

// FEN_A has Red to move, FEN_B Black, FEN_C Red again.
const [FEN_A, FEN_B, FEN_C] = buildPositions(3) as [string, string, string];
const UNRELATED_FEN = '4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1';

const info = (cp: number, pv: string): string =>
  `info depth 12 seldepth 14 multipv 1 score cp ${cp} nodes 1000 nps 100000 time 10 pv ${pv}`;

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
}

beforeEach(() => {
  vi.useFakeTimers();
  MockWorker.instances = [];
  vi.stubGlobal('Worker', MockWorker);
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('EngineService: debounce before a search', () => {
  it('hands a position to the engine only once the debounce delay has elapsed', async () => {
    const engine = new EngineService();
    await engine.init();
    const worker = MockWorker.instances[0]!;
    worker.becomeReady();

    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS - 1);
    expect(worker.searchedFens()).toEqual([]);

    await advance(1);
    expect(worker.searchedFens()).toEqual([FEN_A]);

    engine.terminate();
  });

  it('searches only the position the user settles on during rapid navigation', async () => {
    const engine = new EngineService();
    await engine.init();
    const worker = MockWorker.instances[0]!;
    worker.becomeReady();

    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS - 1);
    engine.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS - 1);
    engine.evaluate(FEN_C);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.searchedFens()).toEqual([FEN_C]);

    engine.terminate();
  });
});

describe('EngineService: output of a search replaced by a newer request', () => {
  let engine: EngineService;
  let worker: MockWorker;
  let published: EngineEvaluation[];

  /** Starts a search on FEN_A that has reported +0.80 for Red. */
  beforeEach(async () => {
    engine = new EngineService();
    await engine.init();
    worker = MockWorker.instances[0]!;
    worker.becomeReady();

    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit(info(80, 'h2e2'));

    published = [];
    engine.onEvaluation((evaluation) => published.push(evaluation));
    published.length = 0; // discard the replay of the evaluation above
  });

  afterEach(() => {
    engine.terminate();
  });

  it('publishes evaluations stamped with the searched position while it is current', () => {
    worker.emit(info(90, 'h2e2'));

    expect(published).toHaveLength(1);
    expect(published[0]?.fen).toBe(FEN_A);
    expect(published[0]?.score?.scoreRed).toBe(0.9);
  });

  it('ignores progress lines still arriving from the replaced search', () => {
    engine.evaluate(FEN_B);
    worker.emit(info(55, 'h2e2'));

    expect(published).toEqual([]);
    expect(engine.getCurrentEvaluation()).toBeNull();
  });

  it('does not complete the new position with the best move of the replaced search', () => {
    engine.evaluate(FEN_B);
    worker.emit('bestmove h2e2');

    expect(published).toEqual([]);
    expect(engine.getCurrentEvaluation()).toBeNull();
  });

  it('starts the new search after the replaced one has ended and attributes its output correctly', async () => {
    engine.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    // The engine has not acknowledged `stop` yet: the new position must wait.
    expect(worker.searchedFens()).toEqual([FEN_A]);

    worker.emit('bestmove h2e2');
    await advance(0);
    expect(worker.searchedFens()).toEqual([FEN_A, FEN_B]);

    // Black is to move in FEN_B: +40 for the side to move is -0.40 for Red.
    worker.emit(info(40, 'a9a8'));
    worker.emit('bestmove a9a8');

    expect(published.map((evaluation) => evaluation.fen)).toEqual([FEN_B, FEN_B]);
    expect(published[0]?.score?.scoreRed).toBe(-0.4);
    expect(published[0]?.isSearching).toBe(true);
    expect(published[1]?.bestMove).toBe('a9a8');
    expect(published[1]?.isSearching).toBe(false);
  });

  it('keeps the last evaluation, still marked as searching, when the same position is requested again', () => {
    engine.evaluate(FEN_A);
    worker.emit('bestmove h2e2');

    // The replaced search ended, but a new one on the same position is about to start.
    expect(published).toEqual([]);
    expect(engine.getCurrentEvaluation()?.fen).toBe(FEN_A);
    expect(engine.getCurrentEvaluation()?.score?.scoreRed).toBe(0.8);
    expect(engine.getCurrentEvaluation()?.isSearching).toBe(true);
  });
});

describe('EngineService: remote answer for a position that is no longer requested', () => {
  it('ignores the late answer and publishes only the one for the requested position', async () => {
    const answers: Array<(body: unknown) => void> = [];
    // This fetch ignores the abort signal, like a response that was already received.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            answers.push((body) => resolve({ ok: true, json: async () => body }));
          }),
      ),
    );

    const engine = new EngineService();
    engine.updateSettings({
      engineMode: 'custom-api',
      remoteEndpointUrl: 'https://custom-engine.example.com',
    });
    const published: EngineEvaluation[] = [];
    engine.onEvaluation((evaluation) => published.push(evaluation));

    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    engine.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(answers).toHaveLength(2);

    answers[0]?.({ infoLines: [info(80, 'h2e2')], bestmove: 'h2e2' });
    await advance(0);
    expect(published).toEqual([]);

    answers[1]?.({ infoLines: [info(40, 'a9a8')], bestmove: 'a9a8' });
    await advance(0);
    expect(published.map((evaluation) => evaluation.fen)).toEqual([FEN_B, FEN_B]);
    expect(published.at(-1)?.score?.scoreRed).toBe(-0.4);
    expect(published.at(-1)?.bestMove).toBe('a9a8');

    engine.terminate();
  });
});

describe('useEngineAnalysis: evaluations follow their position', () => {
  let session: XiangqiGameSession;
  let analysis: EngineAnalysisSession;
  let root: Root;
  let host: HTMLDivElement;
  let worker: MockWorker;

  function Harness() {
    session = useXiangqiGameSession();
    analysis = useEngineAnalysis({
      currentGame: session.currentGame,
      positionFens: session.positionFens,
    });
    return <div />;
  }

  const emit = (line: string) => act(() => worker.emit(line));
  const step = (action: () => void) => act(action);
  const wait = (ms: number) =>
    act(async () => {
      await advance(ms);
    });

  /** Mounts on ply 0 (Red to move) with a running search that reported +0.80 for Red. */
  beforeEach(async () => {
    vi.spyOn(audioService, 'playMoveOutcome').mockImplementation(() => {});
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    act(() => root.render(<Harness />));
    worker = MockWorker.instances[0]!;
    act(() => worker.becomeReady());
    await wait(EVALUATION_DEBOUNCE_MS);
    emit(info(80, 'h2e2'));
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    // The engine singleton outlives the component: make it forget its last
    // evaluation so the next test does not receive it on subscription.
    engineService.evaluate(UNRELATED_FEN);
    engineService.terminate();
  });

  it('searches the displayed position and files its evaluation under its ply', () => {
    expect(worker.searchedFens()).toEqual([session.positionFens[0]]);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    expect(analysis.displayedEvaluation).toBe(analysis.positionEvaluation);
    expect(analysis.evalCache[0]?.fen).toBe(session.positionFens[0]);
    expect(analysis.evalHistory[0]).toBe(0.8);
  });

  it('keeps a newly displayed position unevaluated until the engine reports on it', async () => {
    step(() => session.goToNext());

    // Nothing is known about ply 1 yet; indicators hold the previous reading.
    expect(analysis.positionEvaluation).toBeNull();
    expect(analysis.displayedEvaluation?.fen).toBe(session.positionFens[0]);
    expect(analysis.evalCache[1]).toBeUndefined();

    // The replaced search talks a little longer, then acknowledges `stop`.
    emit(info(55, 'h2e2'));
    emit('bestmove h2e2');
    expect(analysis.positionEvaluation).toBeNull();
    expect(analysis.evalCache[1]).toBeUndefined();
    expect(analysis.evalCache[0]?.score?.scoreRed).toBe(0.8);
    expect(analysis.evalCache[0]?.bestMove).toBeUndefined();

    // First real report on ply 1, where Black is to move.
    await wait(EVALUATION_DEBOUNCE_MS);
    expect(worker.searchedFens()).toEqual([session.positionFens[0], session.positionFens[1]]);
    emit(info(40, 'a9a8'));

    expect(analysis.positionEvaluation?.fen).toBe(session.positionFens[1]);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.4);
    expect(analysis.displayedEvaluation).toBe(analysis.positionEvaluation);
    expect(analysis.evalHistory.slice(0, 2)).toEqual([0.8, -0.4]);
  });

  it('leaves positions skipped during fast navigation without an evaluation', async () => {
    step(() => session.goToNext());
    emit('bestmove h2e2');
    await wait(EVALUATION_DEBOUNCE_MS - 1);
    step(() => session.goToNext());
    await wait(EVALUATION_DEBOUNCE_MS - 1);
    step(() => session.goToNext());

    expect(session.currentPly).toBe(3);
    expect(worker.searchedFens()).toEqual([session.positionFens[0]]);
    expect(analysis.evalHistory.slice(0, 4)).toEqual([0.8, null, null, null]);
  });

  it('restores the evaluation of a position when it is displayed again', async () => {
    step(() => session.goToNext());
    emit('bestmove h2e2');
    await wait(EVALUATION_DEBOUNCE_MS);
    emit(info(40, 'a9a8'));

    step(() => session.goToPrev());

    expect(analysis.positionEvaluation?.fen).toBe(session.positionFens[0]);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    expect(analysis.evalCache[1]?.score?.scoreRed).toBe(-0.4);
  });

  it('forgets every evaluation, including the held one, when the cache is cleared', () => {
    step(() => session.goToNext());
    expect(analysis.displayedEvaluation).not.toBeNull();

    step(() => analysis.clearEvalCache());

    expect(analysis.positionEvaluation).toBeNull();
    expect(analysis.displayedEvaluation).toBeNull();
    expect(analysis.evalHistory.every((score) => score === null)).toBe(true);
  });
});

describe('useEngineAnalysis: live game against the bot', () => {
  let session: XiangqiGameSession;
  let controller: GameModeController;
  let analysis: EngineAnalysisSession;
  let root: Root;
  let host: HTMLDivElement;
  let worker: MockWorker;

  function Harness() {
    session = useXiangqiGameSession({ initialPgnString: '' });
    controller = useGameModeController({
      ...session,
      onResetAuxiliaryState: () => analysis.clearEvalCache(),
    });
    analysis = useEngineAnalysis({
      currentGame: session.currentGame,
      positionFens: session.positionFens,
    });
    return <div />;
  }

  const emit = (line: string) => act(() => worker.emit(line));
  const wait = (ms: number) =>
    act(async () => {
      await advance(ms);
    });

  beforeEach(() => {
    vi.spyOn(audioService, 'play').mockImplementation(() => {});
    vi.spyOn(audioService, 'playMoveOutcome').mockImplementation(() => {});
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    act(() => root.render(<Harness />));
    // Verify the persona's own minMoveDelayMs (override 1 s UI default).
    act(() => controller.setSoloResponsePaceMs(null));
    worker = MockWorker.instances[0]!;
    act(() => worker.becomeReady());
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    engineService.evaluate(UNRELATED_FEN);
    engineService.terminate();
    opponentEngine.terminate();
  });

  it("keeps the search of the bot's move out of the evaluation of the displayed position", async () => {
    // The human plays Red: the analysis engine searches ply 0.
    act(() => controller.startSoloGame('red', 'medium'));
    await wait(EVALUATION_DEBOUNCE_MS);
    emit(info(30, 'h2e2'));
    expect(analysis.evalHistory).toEqual([0.3]);
    expect(MockWorker.opponent()).toBeUndefined();

    // The human moves the cannon to the centre; the bot starts thinking on ply 1.
    act(() => controller.handleSquareClick({ col: 1, row: 2 }));
    act(() => controller.handleSquareClick({ col: 4, row: 2 }));
    expect(session.currentPly).toBe(1);
    expect(analysis.positionEvaluation).toBeNull();

    // The move is searched on a worker of its own, which the analysis never uses.
    const opponent = MockWorker.opponent();
    expect(opponent).toBeDefined();
    expect(opponent).not.toBe(worker);
    act(() => opponent?.becomeReady());
    await wait(0);
    expect(opponent?.searchedFens()).toEqual([session.positionFens[1]]);

    // The analysis of ply 0 reports once more, then acknowledges `stop`: the
    // analysis engine moves on to ply 1 while the bot is still thinking.
    emit(info(35, 'h2e2'));
    emit('bestmove h2e2');
    await wait(EVALUATION_DEBOUNCE_MS);
    expect(worker.searchedFens()).toEqual([session.positionFens[0], session.positionFens[1]]);
    expect(analysis.evalHistory).toEqual([0.3, null]);

    // What the opponent's engine reports about ply 1 never reaches the display.
    act(() => opponent?.emit(info(-900, 'h9g7')));
    await wait(0);
    expect(analysis.positionEvaluation).toBeNull();
    expect(analysis.evalHistory).toEqual([0.3, null]);

    // The analysis engine reports on ply 1, where Black is to move.
    emit(info(-20, 'h9g7'));
    expect(analysis.positionEvaluation?.fen).toBe(session.positionFens[1]);
    expect(analysis.evalHistory).toEqual([0.3, 0.2]);

    // The bot plays once its minimum delay has passed: ply 2 is displayed
    // and has no evaluation yet.
    act(() => opponent?.emit('bestmove h9g7'));
    await wait(BOT_DIFFICULTY_PRESETS.medium.minMoveDelayMs);
    expect(session.currentPly).toBe(2);
    expect(analysis.positionEvaluation).toBeNull();
    expect(analysis.evalHistory).toEqual([0.3, 0.2, null]);

    // Neither engine was handed the other's settings or position.
    expect(worker.commands().some((command) => command.includes('Skill Level'))).toBe(false);
    expect(opponent?.searchedFens()).toEqual([session.positionFens[1]]);
  });
});
