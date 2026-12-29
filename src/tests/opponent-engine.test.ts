// @vitest-environment happy-dom
/**
 * Tests the engine instance that chooses the bot opponent's moves: its own
 * worker and handshake, the search limits of a request, the choice among the lines
 * the engine reports, one request at a time, the fallback when the engine fails, and its independence
 * from the analysis engine.
 *
 * @packageDocumentation
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { EngineService, EVALUATION_DEBOUNCE_MS } from '../modules/engine/engine-service';
import {
  OPPONENT_ENGINE_LOAD_TIMEOUT_MS,
  OPPONENT_SEARCH_GRACE_MS,
  OpponentEngine,
  opponentResourcesFrom,
  type OpponentMove,
  type OpponentMoveRequest,
} from '../modules/engine/opponent-engine';
import { DEFAULT_ENGINE_SETTINGS } from '@xiangqi-forge/core/engine';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';

class MockWorker {
  static instances: MockWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage = vi.fn<(message: { command: string }) => void>();
  terminate = vi.fn();
  readonly url: string;

  constructor(url: string) {
    this.url = url;
    MockWorker.instances.push(this);
  }

  /** Workers started for the opponent, in order of creation. */
  static opponents(): MockWorker[] {
    return MockWorker.instances.filter((worker) => worker.url.includes('role=opponent'));
  }

  /** The latest worker started for the opponent. */
  static opponent(): MockWorker {
    const worker = MockWorker.opponents().at(-1);
    if (!worker) throw new Error('no opponent worker was started');
    return worker;
  }

  /** The worker of the analysis engine. */
  static analysis(): MockWorker {
    const worker = MockWorker.instances.find((candidate) =>
      candidate.url.includes('role=analysis'),
    );
    if (!worker) throw new Error('no analysis worker was started');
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

  /** Delivers one line of engine output. */
  emit(line: string): void {
    this.message({ type: 'uci', line });
  }

  commands(): string[] {
    return this.postMessage.mock.calls.map(([message]) => message.command);
  }

  /** Commands sent since the handshake that start or stop a search. */
  searchCommands(): string[] {
    return this.commands().filter(
      (command) =>
        command.startsWith('position ') || command.startsWith('go ') || command === 'stop',
    );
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

/** One engine report: line `multipv` at `depth`, scored `cp` for the side to move. */
const line = (depth: number, multipv: number, cp: number, move: string): string =>
  `info depth ${depth} seldepth ${depth + 2} multipv ${multipv} score cp ${cp} nodes 1000 nps 100000 time 10 pv ${move} a10a9`;

/**
 * A request four plies deep, for 200 ms, without a node limit, choosing among
 * four lines at level 10, on the HCE build.
 */
function request(overrides: Partial<OpponentMoveRequest> = {}): OpponentMoveRequest {
  return {
    fen: FEN_A,
    engine: 'fairy-stockfish-hce',
    nodes: 0,
    depth: 4,
    movetimeMs: 200,
    multiPv: 4,
    level: 10,
    threads: 2,
    hashSizeMb: 64,
    ...overrides,
  };
}

/** Random source that returns the given values in turn, then repeats them. */
function sequence(...values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length] ?? 0;
    index += 1;
    return value;
  };
}

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
}

/** Asserts that `uci` can be played in `fen`. */
function expectLegalMove(uci: string, fen: string): void {
  expect(new XiangqiGame(fen).makeUciMove(uci), `${uci} is legal`).not.toBeNull();
}

let opponent: OpponentEngine;

/** Starts a request and brings the opponent's worker up to the `go` command. */
async function startSearch(
  overrides: Partial<OpponentMoveRequest> = {},
): Promise<{ worker: MockWorker; move: Promise<OpponentMove> }> {
  const move = opponent.requestMove(request(overrides));
  const worker = MockWorker.opponent();
  worker.becomeReady();
  await advance(0);
  return { worker, move };
}

beforeEach(() => {
  vi.useFakeTimers();
  MockWorker.instances = [];
  vi.stubGlobal('Worker', MockWorker);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  opponent = new OpponentEngine({ random: sequence(0) });
});

afterEach(() => {
  opponent.terminate();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("OpponentEngine: the bot's own draw judgement", () => {
  it('reports the score of the line it played, from the point of view of Red', async () => {
    // Red to move and two pawns up: the answer carries that score as is.
    const { worker, move } = await startSearch();
    worker.emit(line(6, 1, 200, 'h3e3'));
    await advance(0);
    worker.emit('bestmove h3e3');

    expect(await move).toMatchObject({ uci: 'h3e3', scoreRed: 2 });
  });

  it('flips the score when Black is the side to move', async () => {
    // Black to move and three pawns up as Black: Red is three pawns down.
    const { worker, move } = await startSearch({ fen: FEN_B });
    worker.emit(line(6, 1, 300, 'h3e3'));
    await advance(0);
    worker.emit('bestmove h3e3');

    expect(await move).toMatchObject({ scoreRed: -3 });
  });

  it('maps a mate score far outside any centipawn range', async () => {
    const { worker, move } = await startSearch();
    worker.emit('info depth 8 multipv 1 score mate 3 nodes 1000 pv h3e3 a10a9');
    await advance(0);
    worker.emit('bestmove h3e3');

    const answer = await move;
    expect(answer.scoreRed).toBeGreaterThan(50);
  });

  it('judges the fallback move with the built-in evaluator', async () => {
    const { worker, move } = await startSearch();
    // Nothing usable is reported and the engine stops at once: the opponent
    // falls back to its own material judgement rather than to no score at all.
    worker.emit('bestmove (none)');
    await advance(30);

    const answer = await move;
    expect(answer.uci).not.toBe('');
    expect(typeof answer.scoreRed).toBe('number');
  });

  it('latches the fallback colour per camp after a failed worker and clears it when the next handshake succeeds', async () => {
    const latchEvents: string[] = [];
    opponent.onMoveEngineKindChange((color, kind) => latchEvents.push(`${color}:${kind}`));

    // First request (Red to move in the fixture): the worker never answers
    // the handshake, the load timeout discards it and the fallback plays.
    const firstMove = opponent.requestMove(request());
    await advance(10_000 + 30);
    const firstAnswer = await firstMove;
    expect(firstAnswer.uci).not.toBe('');
    expect(opponent.lastMoveEngineKind('red')).toBe('fallback');
    // The other camp is untouched: in botVsBot its badge stays green.
    expect(opponent.lastMoveEngineKind('black')).toBe('ok');

    // Next Red turn: a fresh worker is attempted (latch still red while it
    // loads), and completing `uciok` -> `readyok` clears it mid-turn,
    // before any move is played by the worker.
    const secondMove = opponent.requestMove(request());
    const secondWorker = MockWorker.opponents().at(-1)!;
    expect(opponent.lastMoveEngineKind('red')).toBe('fallback');
    secondWorker.becomeReady();
    expect(opponent.lastMoveEngineKind('red')).toBe('ok');

    await advance(0);
    secondWorker.emit(line(6, 1, 100, 'h3e3'));
    await advance(0);
    secondWorker.emit('bestmove h3e3');
    const secondAnswer = await secondMove;
    expect(secondAnswer.uci).toBe('h3e3');
    expect(opponent.lastMoveEngineKind('red')).toBe('ok');
    expect(latchEvents).toEqual(['red:fallback', 'red:ok']);
  });

  it('resets both camps to ok when the engine is released at match end', async () => {
    const latchEvents: string[] = [];
    opponent.onMoveEngineKindChange((color, kind) => latchEvents.push(`${color}:${kind}`));
    const move = opponent.requestMove(request());
    await advance(10_000 + 30);
    await move;
    expect(opponent.lastMoveEngineKind('red')).toBe('fallback');

    opponent.releaseIdle();
    expect(opponent.lastMoveEngineKind('red')).toBe('ok');
    expect(opponent.lastMoveEngineKind('black')).toBe('ok');
    expect(latchEvents).toEqual(['red:fallback', 'red:ok']);
  });

  it('reports no score when the answer is cancelled', async () => {
    const { move } = await startSearch();
    opponent.cancel();

    expect(await move).toMatchObject({ uci: '', scoreRed: null });
  });

  it('answers a judgement request with a score and no move to play', async () => {
    const judgement = opponent.evaluate(request());
    const worker = MockWorker.opponent();
    worker.becomeReady();
    await advance(0);
    worker.emit(line(6, 1, -150, 'h3e3'));
    worker.emit('bestmove h3e3');

    expect(await judgement).toBe(-1.5);
  });

  it('leaves its own worker idle after a judgement, ready for the next move', async () => {
    const judgement = opponent.evaluate(request());
    const worker = MockWorker.opponent();
    worker.becomeReady();
    await advance(0);
    worker.emit(line(6, 1, 40, 'h3e3'));
    worker.emit('bestmove h3e3');
    await judgement;

    // The same worker serves the next question: no second instance is started.
    const next = opponent.evaluate(request());
    await advance(0);
    worker.emit(line(6, 1, 40, 'h3e3'));
    worker.emit('bestmove h3e3');
    await next;

    expect(MockWorker.instances).toHaveLength(1);
  });
});

describe('OpponentEngine: its own engine instance', () => {
  it('starts no worker until a move is requested', () => {
    expect(MockWorker.instances).toEqual([]);
  });

  it("loads its own worker, marked as the opponent's", () => {
    void opponent.requestMove(request());

    expect(MockWorker.instances.map((worker) => worker.url)).toEqual([
      '/engine/engine-worker.js?engine=fairy-stockfish-hce&role=opponent',
    ]);
  });

  it('waits for the UCI variant configuration before starting a search', async () => {
    const move = opponent.requestMove(request());
    const worker = MockWorker.opponent();

    worker.message({ type: 'ready' });
    expect(worker.commands()).toEqual(['uci']);

    worker.emit('uciok');
    expect(worker.commands()).toEqual([
      'uci',
      'setoption name UCI_Variant value xiangqi',
      'setoption name Use NNUE value false',
      'isready',
    ]);

    worker.emit('readyok');
    await advance(0);
    expect(worker.commands().slice(4)).toEqual([
      'setoption name MultiPV value 4',
      'setoption name Threads value 2',
      'setoption name Hash value 64',
      `position fen ${FEN_A}`,
      'go depth 4 movetime 200',
    ]);

    worker.emit(line(4, 1, 30, 'h3e3'));
    worker.emit('bestmove h3e3');
    await expect(move).resolves.toMatchObject({ uci: 'h3e3' });
  });

  it('turns NNUE evaluation on for the NNUE build', async () => {
    const { worker } = await startSearch({ engine: 'fairy-stockfish-nnue' });

    expect(worker.url).toBe('/engine/engine-worker.js?engine=fairy-stockfish-nnue&role=opponent');
    expect(worker.commands()).toContain('setoption name Use NNUE value true');
  });

  it('never sends the engine its own Skill Level option', async () => {
    for (const level of [0, 3, 10, 15, 20]) {
      const { worker, move } = await startSearch({ level });
      worker.emit('bestmove h3e3');
      await move;
      expect(worker.commands().filter((command) => command.includes('Skill Level'))).toEqual([]);
    }
  });

  it('asks the engine for the number of lines of the request', async () => {
    const { worker, move } = await startSearch({ multiPv: 4, level: 20 });
    expect(worker.commands()).toContain('setoption name MultiPV value 4');
    worker.emit('bestmove h3e3');
    await move;
    worker.postMessage.mockClear();

    const next = opponent.requestMove(request({ multiPv: 1, level: 3 }));
    await advance(0);
    expect(worker.commands()).toEqual([
      'setoption name MultiPV value 1',
      `position fen ${FEN_A}`,
      'go depth 4 movetime 200',
    ]);
    worker.emit('bestmove h3e3');
    await next;
  });

  it.each([
    [0, 1],
    [2, 2],
    [50, 8],
  ])('keeps the number of lines within 1 to 8: %d becomes %d', async (requested, sent) => {
    const { worker } = await startSearch({ multiPv: requested });

    expect(worker.commands()).toContain(`setoption name MultiPV value ${sent}`);
  });

  it('sends an option again only when its value changes', async () => {
    const { worker, move } = await startSearch();
    worker.emit('bestmove h3e3');
    await move;
    worker.postMessage.mockClear();

    const same = opponent.requestMove(request({ fen: FEN_B }));
    await advance(0);
    expect(worker.commands()).toEqual([`position fen ${FEN_B}`, 'go depth 4 movetime 200']);
    worker.emit('bestmove a10a9');
    await same;
    worker.postMessage.mockClear();

    const other = opponent.requestMove(request({ threads: 4, hashSizeMb: 128 }));
    await advance(0);
    expect(worker.commands()).toEqual([
      'setoption name Threads value 4',
      'setoption name Hash value 128',
      `position fen ${FEN_A}`,
      'go depth 4 movetime 200',
    ]);
    worker.emit('bestmove h3e3');
    await other;
  });

  it.each([
    [{ depth: 8, movetimeMs: 1000 }, 'go depth 8 movetime 1000'],
    [{ depth: 8, movetimeMs: 0 }, 'go depth 8'],
    [{ depth: 0, movetimeMs: 1500 }, 'go movetime 1500'],
    [{ depth: 0, movetimeMs: 100 }, 'go movetime 500'],
    [{ depth: 8, nodes: 20_000, movetimeMs: 1000 }, 'go depth 8 nodes 20000 movetime 1000'],
    [{ depth: 0, nodes: 5000, movetimeMs: 300 }, 'go nodes 5000 movetime 300'],
    [{ depth: 0, nodes: 5000, movetimeMs: 0 }, 'go nodes 5000'],
    [{ depth: 0, nodes: 0, movetimeMs: 0 }, 'go movetime 500'],
  ])('limits the search as requested: %o', async (limits, expected) => {
    const { worker } = await startSearch(limits);

    expect(worker.commands().at(-1)).toBe(expected);
  });

  it('tells whether a request is pending', async () => {
    expect(opponent.isSearching()).toBe(false);
    const { worker, move } = await startSearch();
    expect(opponent.isSearching()).toBe(true);

    worker.emit('bestmove h3e3');
    await move;
    expect(opponent.isSearching()).toBe(false);
  });
});

describe('OpponentEngine: the move chosen among the lines the engine reports', () => {
  it("plays the engine's best move at level 20", async () => {
    // The draws that make level 3 choose the second line, below.
    opponent = new OpponentEngine({ random: sequence(0, 0.999, 0, 0) });
    const { worker, move } = await startSearch({ level: 20, multiPv: 4 });
    worker.emit(line(4, 1, 100, 'h3e3'));
    worker.emit(line(4, 2, 80, 'b1c3'));
    // The engine names a move that is in neither line: it is the one played.
    worker.emit('bestmove c4c5 ponder h8e8');

    await expect(move).resolves.toMatchObject({ uci: 'c4c5' });
  });

  it("plays the engine's best move when a single line is asked for, whatever the level", async () => {
    opponent = new OpponentEngine({ random: sequence(0, 0.999, 0, 0) });
    const { worker, move } = await startSearch({ level: 3, multiPv: 1 });
    worker.emit(line(4, 1, 100, 'h3e3'));
    worker.emit(line(4, 2, 80, 'b1c3'));
    worker.emit('bestmove c4c5');

    await expect(move).resolves.toMatchObject({ uci: 'c4c5' });
  });

  it("chooses among the lines the engine reported, not the engine's best move", async () => {
    // Level 3: with the second draw at its maximum, the second line wins.
    opponent = new OpponentEngine({ random: sequence(0, 0.999, 0, 0) });
    const { worker, move } = await startSearch({ level: 3, depth: 4 });
    worker.emit(line(4, 1, 100, 'h3e3'));
    worker.emit(line(4, 2, 80, 'b1c3'));
    worker.emit(line(4, 3, 60, 'h1g3'));
    worker.emit(line(4, 4, 0, 'a4a5'));
    worker.emit('bestmove h3e3');

    await expect(move).resolves.toMatchObject({ uci: 'b1c3' });
  });

  it('chooses among the lines of the deepest depth, not among earlier ones', async () => {
    opponent = new OpponentEngine({ random: sequence(0, 0.999, 0, 0) });
    const { worker, move } = await startSearch({ level: 3, depth: 6 });
    worker.emit(line(4, 1, 100, 'h3e3'));
    worker.emit(line(4, 2, 80, 'b1c3'));
    worker.emit(line(4, 3, 60, 'h1g3'));
    worker.emit(line(4, 4, 0, 'a4a5'));
    // Deeper, the engine changes its mind completely.
    for (const depth of [5, 6]) {
      worker.emit(line(depth, 1, 100, 'c4c5'));
      worker.emit(line(depth, 2, 80, 'g4g5'));
      worker.emit(line(depth, 3, 60, 'e4e5'));
      worker.emit(line(depth, 4, 0, 'i4i5'));
    }
    worker.emit('bestmove c4c5');

    await expect(move).resolves.toMatchObject({ uci: 'g4g5' });
  });

  it('chooses among as many lines as the engine reports', async () => {
    // Two lines, and draws that favour the second one.
    opponent = new OpponentEngine({ random: sequence(0, 0.999) });
    const { worker, move } = await startSearch({ level: 15, depth: 3, multiPv: 2 });
    for (const depth of [1, 2, 3]) {
      worker.emit(line(depth, 1, 30 + depth, 'h3e3'));
      worker.emit(line(depth, 2, 28 + depth, depth === 3 ? 'b1c3' : 'h1g3'));
    }
    worker.emit('bestmove h3e3');

    await expect(move).resolves.toMatchObject({ uci: 'b1c3' });
  });

  it('chooses among the lines of the last depth completed when a limit cuts the next one short', async () => {
    opponent = new OpponentEngine({ random: sequence(0, 0.999, 0, 0) });
    const { worker, move } = await startSearch({ level: 3, depth: 6, nodes: 5000 });
    worker.emit(line(4, 1, 100, 'h3e3'));
    worker.emit(line(4, 2, 80, 'b1c3'));
    worker.emit(line(4, 3, 60, 'h1g3'));
    worker.emit(line(4, 4, 0, 'a4a5'));
    // The node limit is reached during depth 5: only two lines were searched
    // again, and the engine reports them next to the two older ones.
    worker.emit(line(5, 1, 100, 'c4c5'));
    worker.emit(line(5, 2, 80, 'g4g5'));
    worker.emit(line(4, 3, 60, 'h1g3'));
    worker.emit(line(4, 4, 0, 'a4a5'));
    worker.emit('bestmove c4c5');

    // The second line of depth 4, not the second line of the mixed report.
    await expect(move).resolves.toMatchObject({ uci: 'b1c3' });
  });

  it('chooses among the exact lines when a bound hides one of them', async () => {
    opponent = new OpponentEngine({ random: sequence(0, 0.999) });
    const { worker, move } = await startSearch({ level: 3, depth: 6, multiPv: 2 });
    // A bound hides the first line: the only exact report is the second line.
    worker.emit(line(1, 1, 100, 'h3e3').replace(' nodes', ' upperbound nodes'));
    worker.emit(line(1, 2, 80, 'b1c3'));
    worker.emit('bestmove h3e3');

    await expect(move).resolves.toMatchObject({ uci: 'b1c3' });
  });

  it('does not take a bound for a score', async () => {
    opponent = new OpponentEngine({ random: sequence(0, 0.999) });
    const { worker, move } = await startSearch({ level: 15, depth: 3 });
    worker.emit(line(3, 1, 30, 'h3e3'));
    worker.emit(line(3, 2, 28, 'b1c3'));
    // Would make the second line look far ahead of the first.
    worker.emit(`${line(3, 2, 900, 'h1g3').replace(' nodes', ' lowerbound nodes')}`);
    worker.emit('bestmove h3e3');

    await expect(move).resolves.toMatchObject({ uci: 'b1c3' });
  });

  it("plays the engine's move when the engine reported no line", async () => {
    const { worker, move } = await startSearch({ level: 3 });
    worker.emit('bestmove h3e3');

    await expect(move).resolves.toMatchObject({ uci: 'h3e3' });
  });

  it('forgets the lines of the previous search', async () => {
    opponent = new OpponentEngine({ random: sequence(0, 0.999, 0, 0) });
    const { worker, move } = await startSearch({ level: 3, depth: 4 });
    worker.emit(line(4, 1, 100, 'h3e3'));
    worker.emit(line(4, 2, 80, 'b1c3'));
    worker.emit('bestmove h3e3');
    await move;

    const next = opponent.requestMove(request({ fen: FEN_B, level: 3, depth: 4 }));
    await advance(0);
    worker.emit(line(4, 1, 20, 'a10a9'));
    worker.emit('bestmove a10a9');

    await expect(next).resolves.toMatchObject({ uci: 'a10a9' });
  });
});

describe('OpponentEngine: one request at a time', () => {
  it('settles a cancelled request with an empty move and tells the engine to stop', async () => {
    const { worker, move } = await startSearch();
    worker.postMessage.mockClear();

    opponent.cancel();

    await expect(move).resolves.toMatchObject({ uci: '' });
    expect(worker.commands()).toEqual(['stop']);
    expect(opponent.isSearching()).toBe(false);
  });

  it('does nothing when there is no request to cancel', async () => {
    const { worker, move } = await startSearch();
    worker.emit('bestmove h3e3');
    await move;
    worker.postMessage.mockClear();

    opponent.cancel();

    expect(worker.commands()).toEqual([]);
  });

  it('replaces the pending request, and waits for the engine to end the previous search', async () => {
    const { worker, move: first } = await startSearch({ fen: FEN_A });
    worker.postMessage.mockClear();

    const second = opponent.requestMove(request({ fen: FEN_B }));
    await advance(0);
    await expect(first).resolves.toMatchObject({ uci: '' });
    // Nothing but `stop` until the engine has answered the first `go`.
    expect(worker.searchCommands()).toEqual(['stop']);

    // The stopped search still talks: none of it belongs to the second request.
    worker.emit(line(4, 1, 30, 'h3e3'));
    worker.emit('bestmove h3e3');
    await advance(0);
    expect(worker.searchCommands()).toEqual([
      'stop',
      `position fen ${FEN_B}`,
      'go depth 4 movetime 200',
    ]);

    worker.emit(line(4, 1, 20, 'a10a9'));
    worker.emit('bestmove a10a9');
    await expect(second).resolves.toMatchObject({ uci: 'a10a9' });
  });

  it('serves only the last of several requests made in a row', async () => {
    const { worker, move: first } = await startSearch({ fen: FEN_A });
    const second = opponent.requestMove(request({ fen: FEN_B }));
    const third = opponent.requestMove(request({ fen: FEN_A, depth: 6 }));
    worker.postMessage.mockClear();

    worker.emit('bestmove h3e3');
    await advance(0);

    await expect(first).resolves.toMatchObject({ uci: '' });
    await expect(second).resolves.toMatchObject({ uci: '' });
    expect(worker.searchCommands()).toEqual([`position fen ${FEN_A}`, 'go depth 6 movetime 200']);

    worker.emit('bestmove b1c3');
    await expect(third).resolves.toMatchObject({ uci: 'b1c3' });
  });
});

describe('OpponentEngine: engine builds', () => {
  it('loads the build a request names and discards the worker of the other build', async () => {
    const { worker: hce, move } = await startSearch({ engine: 'fairy-stockfish-hce' });
    hce.emit('bestmove h3e3');
    await move;

    const next = opponent.requestMove(request({ engine: 'fairy-stockfish-nnue', fen: FEN_B }));
    const nnue = MockWorker.opponent();
    expect(nnue).not.toBe(hce);
    expect(hce.terminate).toHaveBeenCalledTimes(1);
    nnue.becomeReady();
    await advance(0);
    expect(nnue.searchCommands()).toEqual([`position fen ${FEN_B}`, 'go depth 4 movetime 200']);

    nnue.emit('bestmove a10a9');
    await expect(next).resolves.toMatchObject({ uci: 'a10a9' });
  });

  it('serves with the new build a request made while the other build was still searching', async () => {
    const { worker: hce, move: first } = await startSearch({ engine: 'fairy-stockfish-hce' });

    const second = opponent.requestMove(request({ engine: 'fairy-stockfish-nnue', fen: FEN_B }));
    await expect(first).resolves.toMatchObject({ uci: '' });
    expect(hce.terminate).toHaveBeenCalledTimes(1);

    const nnue = MockWorker.opponent();
    nnue.becomeReady();
    await advance(0);
    nnue.emit('bestmove a10a9');
    await expect(second).resolves.toMatchObject({ uci: 'a10a9' });
  });

  it('keeps the same worker from one move to the next', async () => {
    const { worker, move } = await startSearch();
    worker.emit('bestmove h3e3');
    await move;

    const next = opponent.requestMove(request({ fen: FEN_B }));
    await advance(0);
    worker.emit('bestmove a10a9');
    await next;

    expect(MockWorker.opponents()).toHaveLength(1);
  });

  it('can load the engine ahead of the first request', async () => {
    opponent.prepare('fairy-stockfish-hce');
    const worker = MockWorker.opponent();
    worker.becomeReady();
    expect(worker.searchCommands()).toEqual([]);

    const move = opponent.requestMove(request());
    await advance(0);
    expect(MockWorker.opponents()).toHaveLength(1);
    expect(worker.searchCommands()).toEqual([`position fen ${FEN_A}`, 'go depth 4 movetime 200']);
    worker.emit('bestmove h3e3');
    await move;
  });

  it('does not replace the worker under a pending request when asked to prepare another build', async () => {
    const { worker, move } = await startSearch({ engine: 'fairy-stockfish-hce' });

    opponent.prepare('fairy-stockfish-nnue');

    expect(MockWorker.opponents()).toHaveLength(1);
    worker.emit('bestmove h3e3');
    await expect(move).resolves.toMatchObject({ uci: 'h3e3' });
  });

  it('releases an idle worker at once when asked to release it, without a search to settle', async () => {
    const { worker } = await startSearch();
    worker.emit('bestmove h3e3');
    await advance(0);

    opponent.releaseIdle();

    expect(worker.terminate).toHaveBeenCalledTimes(1);
    expect(opponent.isSearching()).toBe(false);
  });

  it('cancels the pending request and discards its worker when released mid-search', async () => {
    const { worker, move } = await startSearch();

    opponent.releaseIdle();

    await expect(move).resolves.toMatchObject({ uci: '' });
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('starts a new worker for the next match after a release, and adopts no late message from the old one', async () => {
    const { worker } = await startSearch();
    worker.emit('bestmove h3e3');
    await advance(0);
    opponent.releaseIdle();

    const next = opponent.requestMove(request());
    const replacement = MockWorker.opponent();
    expect(replacement).not.toBe(worker);
    replacement.becomeReady();
    await advance(0);
    worker.emit('bestmove a10a9');
    replacement.emit('bestmove h3e3');

    await expect(next).resolves.toMatchObject({ uci: 'h3e3' });
    expect(replacement.terminate).not.toHaveBeenCalled();
  });

  it('does nothing when asked to release an engine that never started', () => {
    opponent.releaseIdle();

    expect(MockWorker.opponents()).toHaveLength(0);
  });

  it('releases the worker when terminated, and starts a new one on the next request', async () => {
    const { worker, move } = await startSearch();

    opponent.terminate();

    await expect(move).resolves.toMatchObject({ uci: '' });
    expect(worker.terminate).toHaveBeenCalledTimes(1);

    void opponent.requestMove(request());
    expect(MockWorker.opponents()).toHaveLength(2);
  });
});

describe('OpponentEngine: falls back to the built-in evaluator', () => {
  it('when Web Workers are not available', async () => {
    vi.stubGlobal('Worker', undefined);

    const move = opponent.requestMove(request());
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
    expect(MockWorker.instances).toEqual([]);
  });

  it('when the worker cannot be created', async () => {
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('blocked');
        }
      },
    );

    const move = opponent.requestMove(request());
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
  });

  it('when the engine fails to load', async () => {
    const move = opponent.requestMove(request());
    const worker = MockWorker.opponent();

    worker.message({ type: 'error', error: 'WASM init failure' });
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('when the worker script raises an error', async () => {
    const move = opponent.requestMove(request());
    const worker = MockWorker.opponent();

    worker.onerror?.({ preventDefault: () => {} } as ErrorEvent);
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
  });

  it('when the engine has not loaded within the time allowed', async () => {
    const move = opponent.requestMove(request());
    const worker = MockWorker.opponent();
    worker.message({ type: 'ready' });

    await advance(OPPONENT_ENGINE_LOAD_TIMEOUT_MS - 1);
    expect(opponent.isSearching()).toBe(true);
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('when the engine fails in the middle of a search', async () => {
    const { worker, move } = await startSearch();

    worker.message({ type: 'error', error: 'out of memory' });
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
  });

  it('when the engine stays silent beyond its thinking time', async () => {
    const { worker, move } = await startSearch({ movetimeMs: 1000 });

    await advance(1000 + OPPONENT_SEARCH_GRACE_MS - 1);
    expect(opponent.isSearching()).toBe(true);
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('when the engine finds no move', async () => {
    const { worker, move } = await startSearch();

    worker.emit('bestmove (none)');
    await advance(100);

    expectLegalMove((await move).uci, FEN_A);
  });

  it('and loads the engine again for the next move', async () => {
    const move = opponent.requestMove(request());
    MockWorker.opponent().message({ type: 'error', error: 'WASM init failure' });
    await advance(100);
    await move;

    const next = opponent.requestMove(request({ fen: FEN_B }));
    const worker = MockWorker.opponent();
    expect(MockWorker.opponents()).toHaveLength(2);
    worker.becomeReady();
    await advance(0);
    worker.emit('bestmove a10a9');

    await expect(next).resolves.toMatchObject({ uci: 'a10a9' });
  });

  it('does not answer a request that was cancelled meanwhile', async () => {
    vi.stubGlobal('Worker', undefined);
    const move = opponent.requestMove(request());

    opponent.cancel();
    await advance(100);

    await expect(move).resolves.toMatchObject({ uci: '' });
  });
});

describe('OpponentEngine and EngineService: two independent engines', () => {
  let analysis: EngineService;
  let published: EngineEvaluation[];

  const analysisLine = (depth: number, cp: number, move: string): string =>
    `info depth ${depth} seldepth ${depth + 2} multipv 1 score cp ${cp} nodes 1000 nps 100000 time 10 pv ${move}`;

  beforeEach(async () => {
    analysis = new EngineService();
    await analysis.init();
    MockWorker.analysis().becomeReady();
    published = [];
    analysis.onEvaluation((evaluation) => published.push(evaluation));
  });

  afterEach(() => {
    analysis.terminate();
  });

  it('gives each engine its own worker', async () => {
    await startSearch();

    expect(MockWorker.instances.map((worker) => worker.url)).toEqual([
      '/engine/engine-worker.js?engine=fairy-stockfish-hce&role=analysis',
      '/engine/engine-worker.js?engine=fairy-stockfish-hce&role=opponent',
    ]);
  });

  it("chooses the opponent's move without a word to the analysis engine", async () => {
    analysis.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    const analysisWorker = MockWorker.analysis();
    analysisWorker.emit(analysisLine(12, 30, 'h3e3'));
    analysisWorker.postMessage.mockClear();
    published.length = 0;

    const { worker, move } = await startSearch({ fen: FEN_B, level: 3 });
    worker.emit(line(4, 1, 20, 'a10a9'));
    worker.emit('bestmove a10a9');
    await move;

    // No `stop`, no option, no position: the analysis goes on undisturbed.
    expect(analysisWorker.commands()).toEqual([]);
    // What the opponent's engine reported is not an evaluation of the analysis.
    expect(published).toEqual([]);
  });

  it("lets the analysis that was running during the opponent's move run to its end", async () => {
    analysis.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    const analysisWorker = MockWorker.analysis();

    const { worker, move } = await startSearch({ fen: FEN_B });
    worker.emit('bestmove a10a9');
    await move;

    analysisWorker.emit(analysisLine(18, 30, 'h3e3'));
    analysisWorker.emit('bestmove h3e3');
    expect(published.at(-1)).toMatchObject({ fen: FEN_A, bestMove: 'h3e3', isSearching: false });

    // It counts as completed: the position is not searched a second time.
    analysisWorker.postMessage.mockClear();
    analysis.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);
    expect(analysisWorker.commands()).toEqual([]);
  });

  it('analyses a position while the opponent is choosing its move on it', async () => {
    const { worker, move } = await startSearch({ fen: FEN_B });
    worker.postMessage.mockClear();

    analysis.evaluate(FEN_B);
    await advance(EVALUATION_DEBOUNCE_MS);
    const analysisWorker = MockWorker.analysis();
    expect(analysisWorker.searchCommands().slice(0, 1)).toEqual([`position fen ${FEN_B}`]);
    analysisWorker.emit(analysisLine(12, -40, 'a10a9'));
    expect(published.at(-1)).toMatchObject({ fen: FEN_B, depth: 12 });

    // Neither the request nor the stop of an analysis reaches the opponent.
    analysis.stop();
    expect(worker.commands()).toEqual([]);
    worker.emit('bestmove a10a9');
    await expect(move).resolves.toMatchObject({ uci: 'a10a9' });
  });

  it("leaves the opponent's search alone when the analysis settings change", async () => {
    const { worker, move } = await startSearch({ fen: FEN_B });
    worker.postMessage.mockClear();

    analysis.updateSettings({ multiPv: 3, threads: 4, depth: 12 });
    analysis.updateSettings({ engineMode: 'fairy-stockfish-nnue' });

    expect(worker.commands()).toEqual([]);
    expect(MockWorker.opponents()).toHaveLength(1);
    worker.emit('bestmove a10a9');
    await expect(move).resolves.toMatchObject({ uci: 'a10a9' });
  });

  it('never sends the analysis engine a strength option', async () => {
    const analysisWorker = MockWorker.analysis();
    const { worker, move } = await startSearch({ fen: FEN_B, level: 0 });
    worker.emit('bestmove a10a9');
    await move;
    analysis.evaluate(FEN_A);
    await advance(EVALUATION_DEBOUNCE_MS);

    expect(analysisWorker.commands().filter((command) => command.includes('Skill Level'))).toEqual(
      [],
    );
    expect(analysisWorker.commands()).toContain('setoption name MultiPV value 1');
    expect(analysisWorker.commands()).not.toContain('setoption name MultiPV value 4');
  });
});

describe('opponentResourcesFrom: what the opponent takes from the analysis settings', () => {
  it('plays with the local build selected for analysis', () => {
    expect(
      opponentResourcesFrom({ ...DEFAULT_ENGINE_SETTINGS, engineMode: 'fairy-stockfish-hce' })
        .engine,
    ).toBe('fairy-stockfish-hce');
    expect(
      opponentResourcesFrom({ ...DEFAULT_ENGINE_SETTINGS, engineMode: 'fairy-stockfish-nnue' })
        .engine,
    ).toBe('fairy-stockfish-nnue');
  });

  it('plays with the HCE build when analysis runs on a cloud provider', () => {
    expect(
      opponentResourcesFrom({ ...DEFAULT_ENGINE_SETTINGS, engineMode: 'chessdb' }).engine,
    ).toBe('fairy-stockfish-hce');
    expect(
      opponentResourcesFrom({ ...DEFAULT_ENGINE_SETTINGS, engineMode: 'custom-api' }).engine,
    ).toBe('fairy-stockfish-hce');
  });

  it('uses the same number of threads and the same hash size', () => {
    expect(
      opponentResourcesFrom({ ...DEFAULT_ENGINE_SETTINGS, threads: 3, hashSizeMb: 128 }),
    ).toMatchObject({
      threads: 3,
      hashSizeMb: 128,
    });
  });
});

describe('OpponentEngine: development record of the UCI traffic', () => {
  it('prints the traffic, with the stopped search flagged, once an invalid move is reported', async () => {
    vi.stubGlobal('window', { location: { search: '?debugUci=1' } });
    const debugSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

    {
      const { worker, move: first } = await startSearch({ fen: INITIAL_XIANGQI_FEN });
      const second = opponent.requestMove(request({ fen: INITIAL_XIANGQI_FEN }));
      worker.emit('bestmove b3e3');
      await advance(0);
      worker.emit('bestmove b3e3');
      await Promise.all([first, second]);
      expect(debugSpy).not.toHaveBeenCalled();

      opponent.reportInvalidMove('b3e3', INITIAL_XIANGQI_FEN);
      await advance(0);

      expect(debugSpy).toHaveBeenCalledTimes(1);
      expect(debugSpy).toHaveBeenCalledWith(
        '[Xiangqi Forge UCI debug dump]',
        expect.stringContaining(`"command":"position fen ${INITIAL_XIANGQI_FEN}"`),
      );
      const dump = String(debugSpy.mock.calls[0]?.[1]);
      const events = (JSON.parse(dump) as { events: Array<Record<string, unknown>> }).events;
      expect(
        events.filter((event) => event.direction === 'sent').map((event) => event.command),
      ).toEqual([
        'uci',
        'setoption name UCI_Variant value xiangqi',
        'setoption name Use NNUE value false',
        'isready',
        'setoption name MultiPV value 4',
        'setoption name Threads value 2',
        'setoption name Hash value 64',
        `position fen ${INITIAL_XIANGQI_FEN}`,
        'go depth 4 movetime 200',
        'stop',
        `position fen ${INITIAL_XIANGQI_FEN}`,
        'go depth 4 movetime 200',
      ]);
      expect(
        events.every(
          (event) =>
            event.direction === 'application' || event.engine === 'Fairy-Stockfish HCE (opponent)',
        ),
      ).toBe(true);

      const answers = events.filter((event) => event.response === 'bestmove b3e3');
      expect(answers).toHaveLength(2);
      // The first answer ends the search that was stopped and that nobody waits for.
      expect(answers[0]).toMatchObject({ stoppedSearch: true, possiblyStale: true });
      expect(answers[1]).toMatchObject({ stoppedSearch: false, possiblyStale: false });
      expect(events.at(-1)).toMatchObject({
        direction: 'application',
        move: 'b3e3',
        fen: INITIAL_XIANGQI_FEN,
      });
    }
  });

  it('records nothing without the debug parameter', async () => {
    const debugSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { worker, move } = await startSearch();
    worker.emit('bestmove h3e3');
    await move;

    opponent.reportInvalidMove('h3e3', FEN_A);
    await advance(0);

    expect(debugSpy).not.toHaveBeenCalled();
  });
});
