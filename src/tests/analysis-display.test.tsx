// @vitest-environment happy-dom
/**
 * Tests what keeps the evaluation display steady: reports too shallow to be shown on a
 * newly displayed position, intermediate reports left out once a value is shown, deeper
 * results that shallower reports must not overwrite, and completed analyses that are not
 * searched a second time. Also tests the reliable reports kept apart from the display for
 * what is computed from the analysis.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANALYSIS_DISPLAY_MAX_WAIT_MS,
  ANALYSIS_DISPLAY_MIN_DEPTH,
  ANALYSIS_DISPLAY_REFRESH_MS,
  isReliable,
  isWorthDisplaying,
  mayRefresh,
  mayReplace,
} from '../modules/engine/analysis-display';
import {
  COMPLETED_ANALYSIS_CAPACITY,
  EngineService,
  engineService,
  EVALUATION_DEBOUNCE_MS,
} from '../modules/engine/engine-service';
import type { EngineEvaluation } from '../modules/engine/types';
import {
  useEngineAnalysis,
  type EngineAnalysisSession,
} from '../modules/engine/useEngineAnalysis';
import {
  useXiangqiGameSession,
  type XiangqiGameSession,
} from '../modules/xiangqi-core/useXiangqiGameSession';
import { XiangqiGame } from '../modules/xiangqi-core/game';
import { INITIAL_XIANGQI_FEN } from '../modules/xiangqi-core/constants';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

class MockWorker {
  static instances: MockWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage = vi.fn<(message: { command: string }) => void>();
  terminate = vi.fn();

  constructor(_url: string) {
    MockWorker.instances.push(this);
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

  /** FENs handed to the engine so far, in order. */
  searchedFens(): string[] {
    return this.commands()
      .filter((command) => command.startsWith('position fen '))
      .map((command) => command.slice('position fen '.length));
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

const SHALLOW = ANALYSIS_DISPLAY_MIN_DEPTH - 6;
const DEEP = ANALYSIS_DISPLAY_MIN_DEPTH + 4;
const FULL_STRENGTH = 'setoption name Skill Level value 20';

const info = (depth: number, cp: number, pv: string): string =>
  `info depth ${depth} seldepth ${depth + 2} multipv 1 score cp ${cp} nodes 1000 nps 100000 time 10 pv ${pv}`;

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
}

function report(depth: number, isSearching: boolean): EngineEvaluation {
  return {
    fen: FEN_A,
    depth,
    seldepth: depth,
    score: { type: 'cp', value: 10, scoreRed: 0.1, formatted: '+0.10' },
    nps: 0,
    nodes: 0,
    timeMs: 0,
    pvUci: [],
    pvMoves: [],
    isSearching,
  };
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

describe('isWorthDisplaying: reports shown on a newly displayed position', () => {
  it('withholds a report below the minimum depth while the wait is running', () => {
    expect(isWorthDisplaying(report(ANALYSIS_DISPLAY_MIN_DEPTH - 1, true), 0)).toBe(false);
    expect(
      isWorthDisplaying(report(1, true), ANALYSIS_DISPLAY_MAX_WAIT_MS - 1)
    ).toBe(false);
  });

  it('shows a report as soon as it reaches the minimum depth', () => {
    expect(isWorthDisplaying(report(ANALYSIS_DISPLAY_MIN_DEPTH, true), 0)).toBe(true);
  });

  it('shows any report once the maximum wait has elapsed', () => {
    expect(isWorthDisplaying(report(1, true), ANALYSIS_DISPLAY_MAX_WAIT_MS)).toBe(true);
  });

  it('shows the last report of a search whatever its depth', () => {
    expect(isWorthDisplaying(report(1, false), 0)).toBe(true);
  });
});

describe('isReliable: reports a computation may rely upon', () => {
  it('rejects a report below the minimum depth of a search still running', () => {
    expect(isReliable(report(ANALYSIS_DISPLAY_MIN_DEPTH - 1, true))).toBe(false);
  });

  it('accepts a report from the minimum depth', () => {
    expect(isReliable(report(ANALYSIS_DISPLAY_MIN_DEPTH, true))).toBe(true);
  });

  it('accepts the conclusion of a search whatever its depth', () => {
    expect(isReliable(report(1, false))).toBe(true);
  });
});

describe('mayRefresh: reports allowed to replace the evaluation already shown', () => {
  const shown = report(ANALYSIS_DISPLAY_MIN_DEPTH, true);

  it('leaves out a deeper report of a search still running', () => {
    expect(mayRefresh(report(DEEP, true), shown, 0)).toBe(false);
    expect(mayRefresh(report(DEEP, true), shown, ANALYSIS_DISPLAY_REFRESH_MS - 1)).toBe(false);
  });

  it('accepts the conclusion of the search at once', () => {
    expect(mayRefresh(report(DEEP, false), shown, 0)).toBe(true);
  });

  it('accepts any report once the refresh interval has elapsed', () => {
    expect(mayRefresh(report(DEEP, true), shown, ANALYSIS_DISPLAY_REFRESH_MS)).toBe(true);
  });

  it('accepts the first report reaching the minimum depth when the value shown is below it', () => {
    const shallow = report(SHALLOW, true);
    expect(mayRefresh(report(ANALYSIS_DISPLAY_MIN_DEPTH - 1, true), shallow, 0)).toBe(false);
    expect(mayRefresh(report(ANALYSIS_DISPLAY_MIN_DEPTH, true), shallow, 0)).toBe(true);
  });

  it('keeps the refresh interval longer than the default search time', () => {
    // With the default settings the reading moves twice: first value, conclusion.
    expect(ANALYSIS_DISPLAY_REFRESH_MS).toBeGreaterThan(
      new EngineService().getSettings().searchTimeSeconds * 1000
    );
  });
});

describe('mayReplace: reports allowed to overwrite the kept evaluation', () => {
  it('accepts the first report on a position', () => {
    expect(mayReplace(report(1, true), undefined, true)).toBe(true);
  });

  it('rejects an intermediate report shallower than the kept evaluation', () => {
    expect(mayReplace(report(SHALLOW, true), report(DEEP, true), true)).toBe(false);
  });

  it('accepts a report at least as deep as the kept evaluation', () => {
    expect(mayReplace(report(DEEP, true), report(DEEP, true), true)).toBe(true);
    expect(mayReplace(report(DEEP + 1, true), report(DEEP, false), true)).toBe(true);
  });

  it('accepts the last report of a search even when it is shallower', () => {
    expect(mayReplace(report(SHALLOW, false), report(DEEP, true), true)).toBe(true);
  });

  it('accepts a shallower report computed with other settings', () => {
    expect(mayReplace(report(SHALLOW, true), report(DEEP, false), false)).toBe(true);
  });
});

describe('EngineService: a completed analysis is not searched again', () => {
  let engine: EngineService;
  let worker: MockWorker;
  let published: EngineEvaluation[];

  /** Runs the analysis of `fen` until the engine ends it on its own. */
  async function completeAnalysis(fen: string, cp: number, pv: string): Promise<void> {
    engine.evaluate(fen);
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit(info(DEEP, cp, pv));
    worker.emit(`bestmove ${pv}`);
  }

  beforeEach(async () => {
    engine = new EngineService();
    await engine.init();
    worker = MockWorker.instances[0]!;
    worker.becomeReady();
    published = [];
    engine.onEvaluation((evaluation) => published.push(evaluation));
  });

  afterEach(() => {
    engine.terminate();
  });

  it('publishes the known result at once and leaves the engine idle', async () => {
    await completeAnalysis(FEN_A, 30, 'h2e2');
    await completeAnalysis(FEN_B, 40, 'a9a8');
    published.length = 0;
    worker.postMessage.mockClear();

    engine.evaluate(FEN_A);

    expect(published).toHaveLength(1);
    expect(published[0]).toMatchObject({
      fen: FEN_A,
      depth: DEEP,
      bestMove: 'h2e2',
      isSearching: false,
    });
    expect(published[0]?.score?.scoreRed).toBe(0.3);

    await advance(EVALUATION_DEBOUNCE_MS);
    expect(worker.commands()).toEqual([]);
  });

  it('stops the search of the position being left when the new one is already known', async () => {
    await completeAnalysis(FEN_A, 30, 'h2e2');
    engine.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit(info(DEEP, 40, 'a9a8'));
    worker.postMessage.mockClear();

    engine.evaluate(FEN_A);

    expect(worker.commands()).toEqual(['stop']);
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, isSearching: false });

    // The stopped search acknowledges: nothing may be attributed to FEN_A.
    worker.emit(info(DEEP + 1, 55, 'a9a8'));
    worker.emit('bestmove a9a8');
    expect(published.at(-1)?.score?.scoreRed).toBe(0.3);
    expect(published.at(-1)?.bestMove).toBe('h2e2');
  });

  it('searches again a position whose analysis was interrupted', async () => {
    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit(info(DEEP, 30, 'h2e2'));

    engine.evaluate(FEN_B);
    worker.emit('bestmove h2e2');
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit(info(DEEP, 40, 'a9a8'));

    engine.evaluate(FEN_A);
    worker.emit('bestmove a9a8');
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.searchedFens()).toEqual([FEN_A, FEN_B, FEN_A]);
  });

  it('searches again an analysis stopped without being replaced', async () => {
    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit(info(DEEP, 30, 'h2e2'));
    engine.stop();
    worker.emit('bestmove h2e2');

    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.searchedFens()).toEqual([FEN_A, FEN_A]);
  });

  it('searches again after the analysis settings have changed', async () => {
    await completeAnalysis(FEN_A, 30, 'h2e2');
    await completeAnalysis(FEN_B, 40, 'a9a8');

    engine.updateSettings({ depth: engine.getSettings().depth - 2 });
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit('bestmove a9a8');
    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.searchedFens()).toEqual([FEN_A, FEN_B, FEN_B, FEN_A]);
  });

  it('does not take the search of an AI move for a completed analysis', async () => {
    // The analysis of FEN_B is running when the AI is asked to move there.
    engine.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit(info(DEEP, 40, 'a9a8'));

    const request = engine.requestAiMove(FEN_B, { skillLevel: 20, depth: 4, movetimeMs: 1000 });
    worker.emit('bestmove a9a8');
    await advance(0);
    worker.emit(info(4, 45, 'a9a8'));
    worker.emit('bestmove a9a8');
    await expect(request).resolves.toMatchObject({ uci: 'a9a8' });

    engine.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.searchedFens()).toEqual([FEN_B, FEN_B, FEN_B]);
  });

  it('searches a position again when a custom depth is requested', async () => {
    await completeAnalysis(FEN_A, 30, 'h2e2');

    engine.evaluate(FEN_A, 6);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.searchedFens()).toEqual([FEN_A, FEN_A]);
  });

  it('forgets the oldest completed analysis beyond its capacity', async () => {
    const capacity = COMPLETED_ANALYSIS_CAPACITY;
    // Complete `capacity + 1` analyses on distinct positions: only the FEN text
    // matters to the service, so the move counter, its last field, is used to
    // tell them apart.
    const withoutMoveCounter = FEN_A.slice(0, FEN_A.lastIndexOf(' ') + 1);
    const distinct = (index: number): string => `${withoutMoveCounter}${index + 1}`;
    for (let index = 0; index <= capacity; index++) {
      engine.evaluate(distinct(index));
      await advance(EVALUATION_DEBOUNCE_MS);
      worker.emit(info(DEEP, 30, 'h2e2'));
      worker.emit('bestmove h2e2');
    }
    worker.postMessage.mockClear();

    engine.evaluate(distinct(capacity));
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(worker.searchedFens()).toEqual([]);

    engine.evaluate(distinct(0));
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(worker.searchedFens()).toEqual([distinct(0)]);
  });
});

describe('EngineService: analysis after a move played below full strength', () => {
  let engine: EngineService;
  let worker: MockWorker;

  async function playAiMove(skillLevel: number): Promise<void> {
    const request = engine.requestAiMove(FEN_B, { skillLevel, depth: 4, movetimeMs: 1000 });
    await advance(0);
    worker.emit(info(4, 40, 'a9a8'));
    worker.emit('bestmove a9a8');
    await request;
  }

  beforeEach(async () => {
    engine = new EngineService();
    await engine.init();
    worker = MockWorker.instances[0]!;
    worker.becomeReady();
  });

  afterEach(() => {
    engine.terminate();
  });

  it('gives the engine its full strength back before searching', async () => {
    await playAiMove(3);
    worker.postMessage.mockClear();

    engine.evaluate(FEN_C);
    await advance(EVALUATION_DEBOUNCE_MS);

    const commands = worker.commands();
    expect(commands[0]).toBe(FULL_STRENGTH);
    expect(commands[1]).toBe(`position fen ${FEN_C}`);
    expect(commands[2]).toMatch(/^go /);
  });

  it('sends the option once, not before every analysis', async () => {
    await playAiMove(3);
    engine.evaluate(FEN_C);
    await advance(EVALUATION_DEBOUNCE_MS);
    worker.emit('bestmove h2e2');
    worker.postMessage.mockClear();

    engine.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.commands()).not.toContain(FULL_STRENGTH);
    expect(worker.searchedFens()).toEqual([FEN_A]);
  });

  it('sends nothing when the move was played at full strength', async () => {
    await playAiMove(20);
    worker.postMessage.mockClear();

    engine.evaluate(FEN_C);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(worker.commands()).not.toContain(FULL_STRENGTH);
  });
});

describe('useEngineAnalysis: a steady reading on the displayed position', () => {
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
      gameMode: 'analysis',
      isAiThinking: false,
      currentTurn: session.currentTurn,
      actualHumanColor: 'red',
    });
    return <div />;
  }

  const emit = (line: string) => act(() => worker.emit(line));
  const step = (action: () => void) => act(action);
  const wait = (ms: number) => act(async () => { await advance(ms); });

  /** Displays ply 1 while the search of ply 0 is still running, and lets the new search start. */
  async function moveToPlyOne(): Promise<void> {
    step(() => session.goToNext());
    emit('bestmove h2e2');
    await wait(EVALUATION_DEBOUNCE_MS);
  }

  /** Mounts on ply 0 (Red to move) with a running search that reported +0.80 for Red. */
  beforeEach(async () => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    act(() => root.render(<Harness />));
    worker = MockWorker.instances[0]!;
    act(() => worker.becomeReady());
    await wait(EVALUATION_DEBOUNCE_MS);
    emit(info(DEEP, 80, 'h2e2'));
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    // The engine singleton outlives the component: restore its settings and make
    // it forget its last evaluation so the next test starts from a clean state.
    engineService.resetToDefaults();
    engineService.evaluate(UNRELATED_FEN);
    engineService.terminate();
  });

  it('withholds shallow reports and keeps showing the previous reading', async () => {
    await moveToPlyOne();

    emit(info(1, 300, 'a9a8'));
    emit(info(SHALLOW, -150, 'a9a8'));
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH - 1, 90, 'a9a8'));

    expect(analysis.positionEvaluation).toBeNull();
    expect(analysis.displayedEvaluation?.fen).toBe(session.positionFens[0]);
    expect(analysis.displayedEvaluation?.score?.scoreRed).toBe(0.8);
    expect(analysis.evalHistory.slice(0, 2)).toEqual([0.8, null]);
  });

  it('shows the first report that reaches the minimum depth, then the conclusion of the search', async () => {
    await moveToPlyOne();
    emit(info(SHALLOW, 300, 'a9a8'));

    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, 40, 'a9a8'));
    expect(analysis.positionEvaluation?.fen).toBe(session.positionFens[1]);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.4);
    expect(analysis.displayedEvaluation).toBe(analysis.positionEvaluation);

    // The reports of the following depths are left out.
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 1, 45, 'a9a8'));
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 2, 30, 'b9c7'));
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 3, 55, 'b9c7'));
    expect(analysis.displayedEvaluation?.depth).toBe(ANALYSIS_DISPLAY_MIN_DEPTH);
    expect(analysis.displayedEvaluation?.score?.scoreRed).toBe(-0.4);
    expect(analysis.evalHistory.slice(0, 2)).toEqual([0.8, -0.4]);

    emit('bestmove b9c7');
    expect(analysis.displayedEvaluation).toMatchObject({
      depth: ANALYSIS_DISPLAY_MIN_DEPTH + 3,
      bestMove: 'b9c7',
      isSearching: false,
    });
    expect(analysis.evalHistory.slice(0, 2)).toEqual([0.8, -0.55]);
  });

  it('refreshes the reading of a search that lasts longer than the refresh interval', async () => {
    await moveToPlyOne();
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, 40, 'a9a8'));

    await wait(ANALYSIS_DISPLAY_REFRESH_MS - 1);
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 5, 30, 'a9a8'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.4);

    await wait(1);
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 6, 20, 'a9a8'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.2);

    // The interval starts again from the value just shown.
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 7, 10, 'a9a8'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.2);
  });

  it('makes the latest reliable report the evaluation of a position when it is left', async () => {
    await moveToPlyOne();
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, 40, 'a9a8'));
    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 3, 55, 'b9c7'));
    expect(analysis.evalHistory[1]).toBe(-0.4);

    step(() => session.goToPrev());

    expect(analysis.evalHistory[1]).toBe(-0.55);
    expect(analysis.evalCache[1]?.depth).toBe(ANALYSIS_DISPLAY_MIN_DEPTH + 3);
    // The reading of the position now displayed is its own, untouched.
    expect(analysis.displayedEvaluation?.fen).toBe(session.positionFens[0]);
    expect(analysis.displayedEvaluation?.score?.scoreRed).toBe(0.8);
  });

  it('shows the latest shallow report once the maximum wait is over', async () => {
    await moveToPlyOne();
    emit(info(1, 300, 'a9a8'));
    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS / 2);
    emit(info(SHALLOW, 60, 'a9a8'));

    // The wait is counted from the first report, not from the latest one.
    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS / 2 - 1);
    expect(analysis.positionEvaluation).toBeNull();

    await wait(1);
    expect(analysis.positionEvaluation?.depth).toBe(SHALLOW);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.6);

    // Shown for want of a better one, the shallow value stays until the engine
    // reaches the minimum depth, and that report stays until the conclusion.
    emit(info(SHALLOW + 1, 50, 'a9a8'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.6);

    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, 45, 'a9a8'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.45);

    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 1, 40, 'a9a8'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.45);
  });

  it('does not count the time the engine takes to send its first report', async () => {
    await moveToPlyOne();
    // An engine still loading, or still ending its previous search, stays silent.
    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS * 10);
    expect(analysis.positionEvaluation).toBeNull();

    emit(info(1, 70, 'a9a8'));
    emit(info(SHALLOW, 65, 'a9a8'));
    expect(analysis.positionEvaluation).toBeNull();
    expect(analysis.displayedEvaluation?.fen).toBe(session.positionFens[0]);

    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.65);
  });

  it('starts a new wait when the engine settings change', async () => {
    emit('bestmove h2e2');
    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS * 10);

    step(() => {
      engineService.updateSettings({ depth: engineService.getSettings().depth - 2 });
    });
    await wait(EVALUATION_DEBOUNCE_MS);
    emit(info(SHALLOW, 10, 'b0c2'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);

    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.1);
  });

  it('shows the conclusion of a search that ends below the minimum depth', async () => {
    await moveToPlyOne();

    emit(info(SHALLOW, 60, 'a9a8'));
    expect(analysis.positionEvaluation).toBeNull();
    emit('bestmove a9a8');

    expect(analysis.positionEvaluation).toMatchObject({
      fen: session.positionFens[1],
      depth: SHALLOW,
      bestMove: 'a9a8',
      isSearching: false,
    });
  });

  it('drops a withheld report when its position is left before the wait is over', async () => {
    await moveToPlyOne();
    emit(info(SHALLOW, 300, 'a9a8'));

    step(() => session.goToNext());
    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS);

    expect(analysis.evalCache[1]).toBeUndefined();
    expect(analysis.displayedEvaluation?.fen).toBe(session.positionFens[0]);
  });

  it('shows a completed analysis at once on return, without a new search', async () => {
    emit('bestmove h2e2');
    step(() => session.goToNext());
    await wait(EVALUATION_DEBOUNCE_MS);
    emit(info(DEEP, 40, 'a9a8'));

    step(() => session.goToPrev());

    expect(analysis.positionEvaluation).toMatchObject({
      fen: session.positionFens[0],
      depth: DEEP,
      bestMove: 'h2e2',
      isSearching: false,
    });
    expect(analysis.displayedEvaluation).toBe(analysis.positionEvaluation);

    emit('bestmove a9a8');
    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS);
    expect(worker.searchedFens()).toEqual([session.positionFens[0], session.positionFens[1]]);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    expect(analysis.positionEvaluation?.isSearching).toBe(false);
  });

  it('keeps the deeper result of an interrupted analysis while it is searched again', async () => {
    await moveToPlyOne();
    emit(info(DEEP, 40, 'a9a8'));

    // Back on ply 0, whose analysis was interrupted at depth DEEP.
    step(() => session.goToPrev());
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    expect(analysis.positionEvaluation?.isSearching).toBe(true);

    emit('bestmove a9a8');
    await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS);
    expect(worker.searchedFens()).toEqual([
      session.positionFens[0],
      session.positionFens[1],
      session.positionFens[0],
    ]);

    // The new search starts over from depth 1: nothing shallower may be shown.
    emit(info(1, -500, 'b0c2'));
    emit(info(DEEP - 1, 20, 'b0c2'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    expect(analysis.positionEvaluation?.depth).toBe(DEEP);
    expect(analysis.positionEvaluation?.isSearching).toBe(true);
    expect(analysis.evalHistory[0]).toBe(0.8);

    // As deep as the result shown, but that result was shown too recently.
    emit(info(DEEP, 75, 'h2e2'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);

    // Once it has been on display long enough, a report at least as deep replaces
    // it; a shallower one still does not.
    await wait(ANALYSIS_DISPLAY_REFRESH_MS);
    emit(info(DEEP - 1, 20, 'b0c2'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    emit(info(DEEP, 72, 'h2e2'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.72);

    emit(info(DEEP + 1, 70, 'h2e2'));
    emit('bestmove h2e2');
    expect(analysis.positionEvaluation).toMatchObject({
      depth: DEEP + 1,
      bestMove: 'h2e2',
      isSearching: false,
    });
  });

  it('shows the conclusion of a new search even when it ends shallower than before', async () => {
    await moveToPlyOne();
    step(() => session.goToPrev());
    emit('bestmove a9a8');
    await wait(EVALUATION_DEBOUNCE_MS);

    emit(info(DEEP - 1, 65, 'h2e2'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    emit('bestmove h2e2');

    expect(analysis.positionEvaluation).toMatchObject({ depth: DEEP - 1, isSearching: false });
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.65);
  });

  it('replaces a deeper result once the engine settings have changed', async () => {
    emit('bestmove h2e2');
    expect(analysis.positionEvaluation?.isSearching).toBe(false);

    step(() => {
      engineService.updateSettings({ depth: engineService.getSettings().depth - 2 });
    });
    await wait(EVALUATION_DEBOUNCE_MS);
    expect(worker.searchedFens()).toEqual([session.positionFens[0], session.positionFens[0]]);

    // Too shallow to be shown yet: the reading stays, marked as being recomputed.
    emit(info(SHALLOW, 10, 'b0c2'));
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.8);
    expect(analysis.positionEvaluation?.isSearching).toBe(true);

    emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, 35, 'b0c2'));
    expect(analysis.positionEvaluation?.depth).toBe(ANALYSIS_DISPLAY_MIN_DEPTH);
    expect(analysis.positionEvaluation?.score?.scoreRed).toBe(0.35);
  });

  it('tells whether the engine is working on the displayed position, not on the held one', async () => {
    emit('bestmove h2e2');
    expect(analysis.displayedEvaluation?.isSearching).toBe(false);

    step(() => session.goToNext());

    // The reading still describes ply 0, but the engine is now busy with ply 1.
    expect(analysis.displayedEvaluation?.fen).toBe(session.positionFens[0]);
    expect(analysis.displayedEvaluation?.isSearching).toBe(true);
    expect(analysis.evalCache[0]?.isSearching).toBe(false);
  });

  describe('reliable reports, read by what is computed from the analysis', () => {
    it('gives the latest reliable report, including the ones the indicators left out', async () => {
      await moveToPlyOne();
      emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, 40, 'a9a8'));
      emit(info(ANALYSIS_DISPLAY_MIN_DEPTH + 3, 55, 'b9c7'));
      expect(analysis.positionEvaluation?.score?.scoreRed).toBe(-0.4);

      const evaluations = analysis.getReliableEvaluations();
      expect(evaluations[0]?.score?.scoreRed).toBe(0.8);
      expect(evaluations[1]?.depth).toBe(ANALYSIS_DISPLAY_MIN_DEPTH + 3);
      expect(evaluations[1]?.score?.scoreRed).toBe(-0.55);
      expect(analysis.getReliableEvaluationUpTo(1)).toBe(evaluations[1]);
    });

    it('ignores a shallow report, even when the indicators show it for want of a better one', async () => {
      await moveToPlyOne();
      emit(info(SHALLOW, 60, 'a9a8'));
      await wait(ANALYSIS_DISPLAY_MAX_WAIT_MS);
      expect(analysis.positionEvaluation?.depth).toBe(SHALLOW);

      expect(analysis.getReliableEvaluations()[1]).toBeUndefined();
      // The closest earlier position with a reliable report answers instead.
      const fallback = analysis.getReliableEvaluationUpTo(1);
      expect(fallback?.fen).toBe(session.positionFens[0]);
      expect(fallback?.score?.scoreRed).toBe(0.8);
    });

    it('takes the conclusion of a search that ends below the minimum depth', async () => {
      await moveToPlyOne();
      emit(info(SHALLOW, 60, 'a9a8'));
      emit('bestmove a9a8');

      expect(analysis.getReliableEvaluations()[1]).toMatchObject({ depth: SHALLOW, isSearching: false });
    });

    it('does not let the first reports of a restarted search replace a deeper one', async () => {
      await moveToPlyOne();
      step(() => session.goToPrev());
      emit('bestmove a9a8');
      await wait(EVALUATION_DEBOUNCE_MS);

      emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, -300, 'b0c2'));
      expect(analysis.getReliableEvaluationUpTo(0)?.depth).toBe(DEEP);
      expect(analysis.getReliableEvaluationUpTo(0)?.score?.scoreRed).toBe(0.8);
    });

    it('answers for the ply asked, whichever position is displayed', async () => {
      await moveToPlyOne();
      emit(info(ANALYSIS_DISPLAY_MIN_DEPTH, 40, 'a9a8'));

      expect(analysis.getReliableEvaluationUpTo(0)?.fen).toBe(session.positionFens[0]);
      // A ply beyond the end of the game is answered with the last position.
      expect(analysis.getReliableEvaluationUpTo(99)?.fen).toBe(session.positionFens[1]);
    });

    it('answers nothing once the evaluations have been cleared', async () => {
      step(() => analysis.clearEvalCache());

      expect(analysis.getReliableEvaluations()).toEqual({});
      expect(analysis.getReliableEvaluationUpTo(0)).toBeNull();
    });
  });
});
