/**
 * Runs the engine instance that chooses the bot opponent's moves.
 *
 * @remarks
 * The opponent has an engine of its own, in its own Web Worker, separate from the
 * one {@link EngineService} uses to analyse positions. Nothing set here reaches
 * the analysis engine and nothing set there reaches this one, so the two jobs can
 * run at the same time: choosing the bot's move, and computing what the
 * evaluation bar shows.
 *
 * A bot's strength is set by the limits of each request: nodes, depth, thinking
 * time and number of lines (`MultiPV`). When more than one line is asked for, the
 * move is chosen among them by the first-party rule in `opponent-level.ts`;
 * otherwise the engine's own best move is played.
 *
 * @packageDocumentation
 */
import { parseFen, XiangqiGame, type PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import {
  choosesAmongLines,
  clampCandidateLines,
  parseBestmoveLine,
  parseUciInfoLine,
  pickMoveForLevel,
  resolveEffectiveEngineResources,
  evaluateXiangqiStatic,
  runFallbackSearch,
  type CandidateMove,
  type EngineSettings,
} from '@xiangqi-forge/core/engine';
import { resolveLocalEngineTarget, type LocalEngineType } from './engine-service';
import { uciDebugLog } from './uci-debug-log';

/**
 * Time, in milliseconds, the opponent's engine is given to load and complete its
 * UCI handshake.
 *
 * @remarks
 * Same allowance as the analysis engine. Past it the worker is discarded and the
 * move is chosen by the built-in fallback evaluator; the next request tries to
 * load the engine again. Lowering it makes slow connections fall back while the
 * 13 MB NNUE build is still downloading; raising it lengthens the wait before the
 * bot's first move when the engine cannot load at all.
 */
export const OPPONENT_ENGINE_LOAD_TIMEOUT_MS = 10_000;

/**
 * Time, in milliseconds, the engine is allowed beyond the thinking time of the
 * request before it is considered stuck.
 *
 * @remarks
 * A search is given `movetimeMs` plus this margin, and never less than
 * {@link OPPONENT_SEARCH_MIN_TIMEOUT_MS}. The margin covers the wait for the
 * previous, cancelled search to end and the transfer of the answer. Past it the
 * worker is discarded and the fallback evaluator chooses the move, so that a
 * game never stalls on a silent engine.
 */
export const OPPONENT_SEARCH_GRACE_MS = 4000;

/** Shortest time a search is given before it is considered stuck, in milliseconds. */
export const OPPONENT_SEARCH_MIN_TIMEOUT_MS = 2500;

/**
 * Delay, in milliseconds, before the fallback evaluator starts: it computes on
 * the main thread, and this leaves the interface one frame to show that the
 * bot is thinking.
 */
const FALLBACK_START_DELAY_MS = 30;

/** What the bot opponent needs to know to choose a move. */
export interface OpponentMoveRequest {
  /** Position to play from. */
  readonly fen: string;
  /** Local engine build that searches. */
  readonly engine: LocalEngineType;
  /**
   * Maximum number of nodes (positions) the engine examines; 0 for no node
   * limit. Unlike a time limit, it gives the same strength on a slow and on a
   * fast device.
   */
  readonly nodes: number;
  /** Maximum search depth, in plies; 0 for no depth limit. */
  readonly depth: number;
  /** Maximum thinking time, in milliseconds; 0 for no time limit. */
  readonly movetimeMs: number;
  /**
   * Number of lines the engine reports (`MultiPV`), 1 to
   * `MAX_CANDIDATE_LINES`. With 1 the engine's best move is played. With more,
   * the move is chosen among the lines according to `level`, and the same number
   * of nodes reaches a smaller depth.
   */
  readonly multiPv: number;
  /**
   * Choice level, 0 to 20: how often and how far the move played departs from
   * the best of the reported lines. At 20, or when `multiPv` is 1, the engine's
   * best move is played.
   */
  readonly level: number;
  /** Number of search threads. */
  readonly threads: number;
  /** Size of the engine's hash table, in megabytes. */
  readonly hashSizeMb: number;
}

/**
 * Engine build and resources the opponent searches with, given the analysis
 * settings.
 *
 * @remarks
 * The opponent has no settings of its own for these three: it plays with the
 * local engine build selected for analysis, the same number of threads and the
 * same hash size. When analysis runs on a cloud provider, which cannot choose a
 * move within a time limit, the opponent plays with the HCE build. The values
 * are read when a move is requested; the two engine instances share nothing.
 *
 * @param settings Current analysis settings.
 * @returns The `engine`, `threads` and `hashSizeMb` fields of a move request.
 */
export function opponentResourcesFrom(
  settings: EngineSettings,
): Pick<OpponentMoveRequest, 'engine' | 'threads' | 'hashSizeMb'> {
  const resources = resolveEffectiveEngineResources(settings.threads, settings.hashSizeMb);
  return {
    engine: resolveLocalEngineTarget(settings.engineMode, settings.model) ?? 'fairy-stockfish-hce',
    threads: resources.threads,
    hashSizeMb: resources.hashSizeMb,
  };
}

/** Answer to an {@link OpponentMoveRequest}. */
export interface OpponentMove {
  /**
   * Move to play, in UCI notation. Empty when the request was cancelled or
   * replaced by another one, or when no move could be found.
   */
  readonly uci: string;
  /**
   * The engine's judgement of the position it played from, in pawns from Red's
   * point of view; `null` when the request was cancelled and the engine said
   * nothing.
   *
   * @remarks
   * This is the bot's own appraisal of the game, which its draw decisions read.
   * It never comes from the analysis engine: the two instances share nothing
   * (`AGENTS.md` §5.2).
   */
  readonly scoreRed?: number | null;
}

/**
 * Converts a line score to pawns from Red's point of view.
 *
 * @remarks
 * UCI scores are relative to the side to move, so the sign flips for Black. A
 * mate is mapped far outside any centipawn range, which keeps a won or lost game
 * unambiguous whatever threshold the bot compares it with.
 */
function scoreRedOfScore(score: CandidateMove['score'], turn: PieceColor): number {
  const sign = turn === 'red' ? 1 : -1;
  if (score.type === 'mate') {
    const winningForSideToMove = score.value > 0;
    const winningForRed = winningForSideToMove === (turn === 'red');
    return winningForRed ? 100 - Math.abs(score.value) : -100 + Math.abs(score.value);
  }
  return (score.value * sign) / 100;
}

/**
 * Score in pawns from Red's view of the line the engine rates best, if any.
 *
 * @remarks
 * `Search.lines` is keyed by `MultiPV` index, so its first value is the engine's
 * own first line. Reading it directly avoids iterating a map that is only ever
 * consulted for that entry.
 */
function scoreRedOf(search: Search, turn: PieceColor): number | null {
  const line = search.lines.values().next().value;
  return line ? scoreRedOfScore(line.score, turn) : null;
}

/**
 * Material judgement of a position by the built-in evaluator, in pawns from
 * Red's point of view.
 */
function staticScoreRed(fen: string): number | null {
  try {
    return evaluateXiangqiStatic(new XiangqiGame(fen)) / 100;
  } catch {
    return null;
  }
}

/** Optional dependencies of an {@link OpponentEngine}, for tests. */
export interface OpponentEngineOptions {
  /** Source of random numbers in `[0, 1)` for the choice among the engine's lines. */
  readonly random?: (() => number) | undefined;
}

type SlotPhase = 'loading' | 'waiting-uciok' | 'waiting-readyok' | 'ready';

/** One engine line: its first move, its score and the depth it was reported at. */
interface SearchLine extends CandidateMove {
  readonly depth: number;
}

interface Search {
  readonly id: number;
  readonly request: OpponentMoveRequest;
  readonly turn: PieceColor;
  readonly resolve: (move: OpponentMove) => void;
  /** Latest line reported for each `MultiPV` index. */
  readonly lines: Map<number, SearchLine>;
  /** Lines of the last depth the engine completed for every line, if any. */
  choice: CandidateMove[] | null;
  /** True once `stop` was sent for this search. */
  stopped: boolean;
  safetyTimer: ReturnType<typeof setTimeout> | null;
}

interface WorkerSlot {
  readonly engine: LocalEngineType;
  readonly worker: Worker;
  phase: SlotPhase;
  readyWaiters: Array<(ready: boolean) => void>;
  /** Search whose `go` was sent and whose `bestmove` has not arrived. */
  inFlight: Search | null;
  idleWaiters: Array<() => void>;
  /** Value last sent for each UCI option, to avoid resending it. */
  readonly applied: Map<string, string>;
  loadTimer: ReturnType<typeof setTimeout> | null;
}

/** Tells whether the environment can run the engine in a Web Worker. */
function canUseWorkers(): boolean {
  return typeof window !== 'undefined' && typeof Worker !== 'undefined';
}

/** Side to move in `fen`; Red when the FEN cannot be read. */
function turnOf(fen: string): PieceColor {
  try {
    return parseFen(fen).turn;
  } catch {
    return 'red';
  }
}

/**
 * Engine instance dedicated to the bot opponent.
 *
 * @remarks
 * At most one worker is kept, for the engine build of the latest request, and
 * one request is served at a time: a new request cancels the previous one. The
 * engine is sent a new `go` only after it has answered the previous one with
 * `bestmove`, so every line it emits belongs to the search in flight.
 *
 * Failures degrade and never reject: when the engine cannot load, stays silent,
 * or returns no move, the move comes from the fallback evaluator, which plays at
 * its own strength whatever the level.
 */
export class OpponentEngine {
  private slot: WorkerSlot | null = null;
  private current: Search | null = null;
  private nextSearchId = 0;
  private readonly random: () => number;

  /**
   * Creates an opponent engine. No worker is started until a move is requested
   * or {@link OpponentEngine.prepare} is called.
   *
   * @param options Optional random source for the choice among the engine's lines.
   */
  constructor(options?: OpponentEngineOptions) {
    this.random = options?.random ?? Math.random;
  }

  /**
   * Tells whether a move request is waiting for its answer.
   *
   * @returns `true` between a call to {@link OpponentEngine.requestMove} and the
   * moment its promise settles.
   */
  public isSearching(): boolean {
    return this.current !== null;
  }

  /**
   * Starts loading an engine build ahead of the first move request, so that the
   * bot's first move does not wait for the download.
   *
   * @param engine Engine build the next requests will use. A worker loaded for
   * another build is discarded.
   */
  public prepare(engine: LocalEngineType): void {
    // A pending request owns the worker: it is not replaced under it.
    if (!canUseWorkers() || this.current) return;
    this.acquireSlot(engine);
  }

  /**
   * Asks the opponent for its move in a position.
   *
   * @remarks
   * Any request still pending is cancelled first and settles with an empty move.
   * The engine searches within the node, depth and time limits of the request,
   * whichever is reached first, and reports `multiPv` lines. With one line, or
   * at level 20, the engine's own best move is played; otherwise the move is
   * chosen by `pickMoveForLevel` among the lines of the last depth the engine
   * completed.
   *
   * @param request Position, limits, choice level and engine resources.
   * @returns The move to play. The promise never rejects.
   */
  public requestMove(request: OpponentMoveRequest): Promise<OpponentMove> {
    this.cancel();
    return new Promise<OpponentMove>((resolve) => {
      const search: Search = {
        id: ++this.nextSearchId,
        request,
        turn: turnOf(request.fen),
        resolve,
        lines: new Map(),
        choice: null,
        stopped: false,
        safetyTimer: null,
      };
      this.current = search;
      void this.run(search);
    });
  }

  /**
   * Cancels the pending move request, if any: its promise settles with an empty
   * move and the engine is told to stop searching.
   */
  public cancel(): void {
    const search = this.current;
    if (!search) return;
    this.settle(search, { uci: '', scoreRed: null });

    const slot = this.slot;
    if (slot && slot.inFlight === search && !search.stopped) {
      search.stopped = true;
      this.send(slot, 'stop', search);
    }
  }

  /**
   * Notes a move the application could not play, and prints the recent UCI
   * traffic when the development record is on (see `uci-debug-log.ts`).
   *
   * @param move Move received, in UCI notation.
   * @param fen Position it was received for.
   */
  public reportInvalidMove(move: string, fen: string): void {
    if (!uciDebugLog.isEnabled()) return;
    uciDebugLog.record({ direction: 'application', engine: 'Xiangqi Forge', fen, move });
    uciDebugLog.flushSoon();
  }

  /** Cancels the pending request and releases the worker and its memory. */
  public terminate(): void {
    this.cancel();
    if (this.slot) this.discardSlot(this.slot);
  }

  /**
   * Releases the worker and its memory once no move request depends on it.
   *
   * @remarks
   * A request in flight has already been answered when the match ends, so the
   * usual path is immediate: the pending search is cancelled and the worker is
   * discarded at once, without pausing to acknowledge `stop` — nothing waits for
   * its `bestmove` any more, and a destroyed worker cannot answer anything late.
   *
   * A search owned by the worker is awaited only when it still belongs to a
   * request someone awaits: destroying the worker under it would resolve that
   * request without a worker. The event handlers are detached and `quit` is sent
   * to the destroyed instance before {@link OpponentEngine.requestMove} creates
   * the next one, so no late message can reach a replacement.
   */
  public releaseIdle(): void {
    if (this.current) {
      this.terminate();
      return;
    }
    const slot = this.slot;
    if (!slot) return;
    if (!slot.inFlight) {
      this.discardSlot(slot);
      return;
    }
    void this.whenIdle(slot).then(() => {
      if (this.slot === slot) this.discardSlot(slot);
    });
  }

  private async run(search: Search): Promise<void> {
    const slot = canUseWorkers() ? this.acquireSlot(search.request.engine) : null;
    if (!slot) {
      this.playFallback(search);
      return;
    }

    const ready = await this.whenReady(slot);
    if (this.current !== search) return;
    if (!ready || this.slot !== slot) {
      this.playFallback(search);
      return;
    }

    search.safetyTimer = setTimeout(
      () => {
        search.safetyTimer = null;
        if (this.current !== search) return;
        console.warn(
          '[Xiangqi Forge Opponent] Engine did not answer in time, using the fallback evaluator',
        );
        this.discardSlot(slot);
        this.playFallback(search);
      },
      Math.max(
        OPPONENT_SEARCH_MIN_TIMEOUT_MS,
        search.request.movetimeMs + OPPONENT_SEARCH_GRACE_MS,
      ),
    );

    await this.whenIdle(slot);
    if (this.current !== search) return;
    if (this.slot !== slot) {
      // The worker failed while the previous search was ending.
      this.playFallback(search);
      return;
    }

    const { request } = search;
    this.setOption(slot, 'MultiPV', String(clampCandidateLines(request.multiPv)), search);
    this.setOption(slot, 'Threads', String(request.threads), search);
    this.setOption(slot, 'Hash', String(request.hashSizeMb), search);

    slot.inFlight = search;
    this.send(slot, `position fen ${request.fen}`, search);
    this.send(slot, goCommand(request), search);
  }

  /** Settles `search` unless it was already settled or replaced. */
  private settle(search: Search, move: OpponentMove): void {
    if (this.current !== search) return;
    this.current = null;
    if (search.safetyTimer !== null) {
      clearTimeout(search.safetyTimer);
      search.safetyTimer = null;
    }
    search.resolve(move);
  }

  private playFallback(search: Search): void {
    setTimeout(() => {
      if (this.current !== search) return;
      runFallbackSearch(
        search.request.fen,
        () => {},
        (bestLine) => {
          const parsed = parseBestmoveLine(bestLine);
          this.settle(search, {
            uci: parsed?.bestMove ?? '',
            // The built-in evaluator judges material: a bot that loses the
            // engine still answers a draw offer with something it computed.
            scoreRed: staticScoreRed(search.request.fen),
          });
        },
      );
    }, FALLBACK_START_DELAY_MS);
  }

  /**
   * Evaluates a position with the opponent's own engine, without playing a move.
   *
   * @param request Position, limits and engine resources; only the search
   * settings and the engine build are used.
   * @returns The engine's judgement in pawns from Red's point of view, or `null`
   * when the request was cancelled or the engine could not answer.
   */
  public async evaluate(request: OpponentMoveRequest): Promise<number | null> {
    const move = await this.requestMove({ ...request, multiPv: 1 });
    return move.scoreRed ?? null;
  }

  /** Returns the worker for `engine`, starting it or replacing another build's. */
  private acquireSlot(engine: LocalEngineType): WorkerSlot | null {
    if (this.slot && this.slot.engine !== engine) {
      this.discardSlot(this.slot);
    }
    if (this.slot) return this.slot;

    try {
      const worker = new Worker(`/engine/engine-worker.js?engine=${engine}&role=opponent`);
      const slot: WorkerSlot = {
        engine,
        worker,
        phase: 'loading',
        readyWaiters: [],
        inFlight: null,
        idleWaiters: [],
        applied: new Map(),
        loadTimer: null,
      };
      this.slot = slot;

      worker.onmessage = (event: MessageEvent) => {
        const data = event.data as { type?: string; line?: string; error?: unknown } | null;
        if (!data) return;
        if (data.type === 'ready') {
          if (slot.phase !== 'loading') return;
          slot.phase = 'waiting-uciok';
          this.send(slot, 'uci', null);
        } else if (data.type === 'error') {
          console.warn(
            `[Xiangqi Forge Opponent] Worker (${engine}) error, using the fallback evaluator:`,
            data.error,
          );
          this.failSlot(slot);
        } else if (data.type === 'uci' && typeof data.line === 'string') {
          this.handleLine(slot, data.line);
        }
      };
      worker.onerror = (err) => {
        err.preventDefault?.();
        console.warn(
          `[Xiangqi Forge Opponent] Worker (${engine}) failed, using the fallback evaluator:`,
          err,
        );
        this.failSlot(slot);
      };

      slot.loadTimer = setTimeout(() => {
        slot.loadTimer = null;
        if (slot.phase === 'ready') return;
        console.warn(
          `[Xiangqi Forge Opponent] Worker (${engine}) initialization timeout, using the fallback evaluator`,
        );
        this.failSlot(slot);
      }, OPPONENT_ENGINE_LOAD_TIMEOUT_MS);

      return slot;
    } catch (err) {
      console.warn(
        `[Xiangqi Forge Opponent] Exception creating worker (${engine}), using the fallback evaluator:`,
        err,
      );
      return null;
    }
  }

  /** Discards a worker that failed and lets the pending request fall back. */
  private failSlot(slot: WorkerSlot): void {
    const search = this.current;
    const wasSearching = search !== null && slot.inFlight === search;
    this.discardSlot(slot);
    // A request still waiting for the engine falls back from `run`; one whose
    // search had started is no longer watched by anything else.
    if (search && wasSearching) this.playFallback(search);
  }

  private discardSlot(slot: WorkerSlot): void {
    if (slot.loadTimer !== null) {
      clearTimeout(slot.loadTimer);
      slot.loadTimer = null;
    }
    try {
      slot.worker.postMessage({ command: 'quit' });
    } catch {
      // The worker is already gone.
    }
    try {
      slot.worker.onmessage = null;
      slot.worker.onerror = null;
      slot.worker.terminate();
    } catch {
      // The worker is already gone.
    }
    if (this.slot === slot) this.slot = null;
    slot.inFlight = null;

    const readyWaiters = slot.readyWaiters;
    slot.readyWaiters = [];
    for (const resolve of readyWaiters) resolve(false);
    const idleWaiters = slot.idleWaiters;
    slot.idleWaiters = [];
    for (const resolve of idleWaiters) resolve();
  }

  private whenReady(slot: WorkerSlot): Promise<boolean> {
    if (this.slot !== slot) return Promise.resolve(false);
    if (slot.phase === 'ready') return Promise.resolve(true);
    return new Promise<boolean>((resolve) => {
      slot.readyWaiters.push(resolve);
    });
  }

  private whenIdle(slot: WorkerSlot): Promise<void> {
    if (!slot.inFlight) return Promise.resolve();
    return new Promise<void>((resolve) => {
      slot.idleWaiters.push(resolve);
    });
  }

  private handleLine(slot: WorkerSlot, line: string): void {
    if (slot.phase === 'waiting-uciok' || slot.phase === 'waiting-readyok') {
      this.handleHandshake(slot, line);
      return;
    }

    const search = slot.inFlight;
    if (!search) return;

    if (line.startsWith('info ')) {
      // Lines of a cancelled search describe a position nobody waits for.
      if (search === this.current) this.recordLine(search, line);
      return;
    }

    if (line.startsWith('bestmove ')) {
      slot.inFlight = null;
      uciDebugLog.record({
        direction: 'received',
        engine: engineName(slot.engine),
        searchId: search.id,
        activeSearchId: this.current?.id ?? null,
        stoppedSearch: search.stopped,
        possiblyStale: search !== this.current,
        fen: search.request.fen,
        response: line,
      });
      const idleWaiters = slot.idleWaiters;
      slot.idleWaiters = [];
      for (const resolve of idleWaiters) resolve();

      if (search === this.current) this.conclude(search, line);
    }
  }

  private handleHandshake(slot: WorkerSlot, line: string): void {
    if (
      line === 'uciok' ||
      line === 'readyok' ||
      line.startsWith('id name ') ||
      line.startsWith('option name UCI_Variant ')
    ) {
      uciDebugLog.record({
        direction: 'received',
        engine: engineName(slot.engine),
        handshake: line,
      });
    }

    if (line === 'uciok' && slot.phase === 'waiting-uciok') {
      slot.phase = 'waiting-readyok';
      this.send(slot, 'setoption name UCI_Variant value xiangqi', null);
      this.send(
        slot,
        `setoption name Use NNUE value ${slot.engine === 'fairy-stockfish-nnue' ? 'true' : 'false'}`,
        null,
      );
      this.send(slot, 'isready', null);
      return;
    }

    if (line === 'readyok' && slot.phase === 'waiting-readyok') {
      slot.phase = 'ready';
      if (slot.loadTimer !== null) {
        clearTimeout(slot.loadTimer);
        slot.loadTimer = null;
      }
      const readyWaiters = slot.readyWaiters;
      slot.readyWaiters = [];
      for (const resolve of readyWaiters) resolve(true);
    }
  }

  /** Keeps the latest line of each `MultiPV` index, and the lines to choose from. */
  private recordLine(search: Search, line: string): void {
    // A bound is not a score: the engine reports the exact value afterwards.
    if (line.includes(' lowerbound') || line.includes(' upperbound')) return;

    const parsed = parseUciInfoLine(line, search.request.fen, search.turn);
    const uci = parsed?.pvUci?.[0];
    if (!parsed?.score || !uci) return;

    search.lines.set(parsed.multipv ?? 1, {
      uci,
      score: { type: parsed.score.type, value: parsed.score.value },
      depth: parsed.depth ?? 0,
    });

    // When the engine's own best move is played, the line is kept for its
    // score only and no choice is made among the lines.
    if (!choosesAmongLines(search.request.level, search.request.multiPv)) return;

    // A search cut short by a limit leaves lines of two depths: the choice is
    // made among lines that were all searched to the same depth.
    const lines = Array.from(search.lines.values());
    const depth = lines[0]?.depth;
    if (lines.every((candidate) => candidate.depth === depth)) {
      search.choice = lines;
    }
  }

  /** Chooses the move once the engine has answered `bestmove`. */
  private conclude(search: Search, bestmoveLine: string): void {
    const engineMove = parseBestmoveLine(bestmoveLine)?.bestMove ?? '';
    if (!engineMove || engineMove === '(none)') {
      this.playFallback(search);
      return;
    }

    const scoreRed = scoreRedOf(search, search.turn);
    const { level, multiPv } = search.request;
    if (!choosesAmongLines(level, multiPv)) {
      this.settle(search, { uci: engineMove, scoreRed });
      return;
    }

    // No line at all: `pickMoveForLevel` returns `null` and the engine's move is played.
    const candidates = search.choice ?? [];
    this.settle(search, {
      uci: pickMoveForLevel(candidates, level, this.random) ?? engineMove,
      scoreRed,
    });
  }

  private setOption(slot: WorkerSlot, name: string, value: string, search: Search): void {
    if (slot.applied.get(name) === value) return;
    slot.applied.set(name, value);
    this.send(slot, `setoption name ${name} value ${value}`, search);
  }

  private send(slot: WorkerSlot, command: string, search: Search | null): void {
    uciDebugLog.record({
      direction: 'sent',
      engine: engineName(slot.engine),
      searchId: search?.id ?? null,
      command,
    });
    slot.worker.postMessage({ command });
  }
}

/**
 * Builds the `go` command for the limits of a request. The engine stops at the
 * first limit it reaches. A request without a depth or node limit always gets a
 * time limit, so that the search ends.
 */
function goCommand(request: OpponentMoveRequest): string {
  const limits: string[] = [];
  if (request.depth > 0) limits.push(`depth ${request.depth}`);
  if (request.nodes > 0) limits.push(`nodes ${Math.round(request.nodes)}`);
  if (limits.length === 0) {
    return `go movetime ${Math.max(500, request.movetimeMs)}`;
  }
  if (request.movetimeMs > 0) limits.push(`movetime ${request.movetimeMs}`);
  return `go ${limits.join(' ')}`;
}

/** Name of the opponent's engine in the development record. */
function engineName(engine: LocalEngineType): string {
  return engine === 'fairy-stockfish-nnue'
    ? 'Fairy-Stockfish NNUE (opponent)'
    : 'Fairy-Stockfish HCE (opponent)';
}

/** The application's opponent engine. */
export const opponentEngine = new OpponentEngine();
