/**
 * Types, constants, and pure helpers for the opponent engine.
 *
 * @remarks
 * Extracted from `opponent-engine.ts` to keep the runtime class focused on
 * worker lifecycle and search orchestration. This module has no worker or DOM
 * side effects beyond type-level imports.
 *
 * @packageDocumentation
 */
import { parseFen, XiangqiGame, type PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import {
  choosesAmongLines,
  clampCandidateLines,
  pickMoveForLevel,
  resolveEffectiveEngineResources,
  evaluateXiangqiStatic,
  type CandidateMove,
  type EngineSettings,
} from '@xiangqi-forge/core/engine';
import type { LocalEngineType } from './providers/local-worker-provider';
import { resolveLocalEngineTarget } from './local-engine-target';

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
export const FALLBACK_START_DELAY_MS = 30;

/**
 * Which motor actually supplied the bot's moves, as an extensible status
 * rather than a boolean: `ok` is a standard Fairy-Stockfish worker,
 * `fallback` the built-in degraded evaluator, and `rust` is reserved for
 * the future Rust engine (orange in the UI, not produced yet). Worker
 * moves map to their kind where the handshake lands and where a worker
 * move settles (`opponent-engine.ts`); every current build is `ok`.
 */
export type OpponentEngineKind = 'ok' | 'fallback' | 'rust';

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

/** Optional dependencies of an {@link OpponentEngine}, for tests. */
export interface OpponentEngineOptions {
  /** Source of random numbers in `[0, 1)` for the choice among the engine's lines. */
  readonly random?: (() => number) | undefined;
}

export type SlotPhase = 'loading' | 'waiting-uciok' | 'waiting-readyok' | 'ready';

/** One engine line: its first move, its score and the depth it was reported at. */
export interface SearchLine extends CandidateMove {
  readonly depth: number;
}

export interface Search {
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

export interface WorkerSlot {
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
export function canUseWorkers(): boolean {
  return typeof window !== 'undefined' && typeof Worker !== 'undefined';
}

/** Side to move in `fen`; Red when the FEN cannot be read. */
export function turnOf(fen: string): PieceColor {
  try {
    return parseFen(fen).turn;
  } catch {
    return 'red';
  }
}

/**
 * Converts a line score to pawns from Red's point of view.
 *
 * @remarks
 * UCI scores are relative to the side to move, so the sign flips for Black. A
 * mate is mapped far outside any centipawn range, which keeps a won or lost game
 * unambiguous whatever threshold the bot compares it with.
 */
export function scoreRedOfScore(score: CandidateMove['score'], turn: PieceColor): number {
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
export function scoreRedOf(search: Search, turn: PieceColor): number | null {
  const line = search.lines.values().next().value;
  return line ? scoreRedOfScore(line.score, turn) : null;
}

/**
 * Material judgement of a position by the built-in evaluator, in pawns from
 * Red's point of view.
 */
export function staticScoreRed(fen: string): number | null {
  try {
    return evaluateXiangqiStatic(new XiangqiGame(fen)) / 100;
  } catch {
    return null;
  }
}

/**
 * Builds the `go` command for the limits of a request. The engine stops at the
 * first limit it reaches. A request without a depth or node limit always gets a
 * time limit, so that the search ends.
 */
export function goCommand(request: OpponentMoveRequest): string {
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
export function engineName(engine: LocalEngineType): string {
  return engine === 'fairy-stockfish-nnue'
    ? 'Fairy-Stockfish NNUE (opponent)'
    : 'Fairy-Stockfish HCE (opponent)';
}

export { choosesAmongLines, clampCandidateLines, pickMoveForLevel };
