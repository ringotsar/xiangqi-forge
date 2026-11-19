/**
 * Captures real engine-worker messages so end-to-end tests can verify displayed analysis.
 *
 * @packageDocumentation
 */

import type { Page } from '@playwright/test';

/**
 * Records, without altering it, every message exchanged between the page and the
 * engine Web Workers. The real engine keeps running: the recording is what lets a
 * test know what the engine actually said about which position, so that what the
 * interface displays can be checked against it.
 *
 * The application runs two engine instances, each in its own worker: one analyses
 * the displayed position, the other chooses the bot's moves. Every entry and
 * every search says which of the two it belongs to.
 */

export type EngineName = 'fairy-stockfish-hce' | 'fairy-stockfish-nnue';

/**
 * Which engine instance a worker serves: `analysis` feeds the evaluation bar, the
 * best-move arrow and the evaluation graph; `opponent` chooses the bot's
 * moves and feeds nothing that is displayed.
 */
export type EngineRole = 'analysis' | 'opponent';

export interface TrafficEntry {
  engine: EngineName;
  role: EngineRole;
  direction: 'sent' | 'received';
  text: string;
  /** Instant of the message, in milliseconds since the page was loaded. */
  atMs: number;
}

/** One `go` handed to an engine, with everything it answered until `bestmove`. */
export interface EngineSearch {
  engine: EngineName;
  role: EngineRole;
  fen: string;
  go: string;
  /** Instant the `go` was sent. */
  startedAtMs: number;
  /** Instant of the `bestmove`; `null` while the search is still running. */
  endedAtMs: number | null;
  /** Scores of the `info` lines, converted to Red's perspective, in pawns. */
  scoresRed: number[];
  /** Search depth of each of those `info` lines, in the same order as `scoresRed`. */
  depths: number[];
  /** Instant of the first of those `info` lines; `null` while the engine has sent none. */
  firstReportAtMs: number | null;
  /** First move of each principal variation reported, in UCI notation. */
  firstMoves: string[];
  /** `null` while the search is still running. */
  bestMove: string | null;
  /** True when `stop` was sent before the engine answered `bestmove`. */
  stopped: boolean;
}

/**
 * One change of what the board or the evaluation bar shows, with the instant it
 * happened (milliseconds since the page was loaded, the clock of
 * `TrafficEntry.atMs`). See `recordDisplayChanges`.
 */
export type DisplayChange =
  | { atMs: number; kind: 'position'; fen: string }
  | { atMs: number; kind: 'bar'; fen: string; scoreRed: number };

declare global {
  interface Window {
    __engineTraffic?: TrafficEntry[];
    __displayChanges?: DisplayChange[];
  }
}

/** Must be called before `page.goto`. */
export async function recordEngineTraffic(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const traffic: TrafficEntry[] = [];
    window.__engineTraffic = traffic;
    const NativeWorker = window.Worker;

    window.Worker = class RecordedWorker extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        const parameters = new URL(String(url), window.location.href).searchParams;
        const engine = parameters.get('engine');
        if (engine !== 'fairy-stockfish-hce' && engine !== 'fairy-stockfish-nnue') return;
        const role = parameters.get('role') === 'opponent' ? 'opponent' : 'analysis';

        const post = this.postMessage.bind(this) as (message: unknown) => void;
        this.postMessage = (message: unknown) => {
          const command = (message as { command?: unknown } | null)?.command;
          if (typeof command === 'string') {
            traffic.push({
              engine,
              role,
              direction: 'sent',
              text: command,
              atMs: performance.now(),
            });
          }
          post(message);
        };
        // Registered before the application's own handler, so entries are logged
        // in the order the application processes them. Only what a test needs is
        // kept: scored `info` lines, cut after the first move of their variation,
        // and `bestmove`.
        this.addEventListener('message', (event: MessageEvent) => {
          const data = event.data as { type?: string; line?: string } | null;
          if (data?.type !== 'uci' || typeof data.line !== 'string') return;
          const line = data.line;
          if (line.startsWith('bestmove ')) {
            traffic.push({
              engine,
              role,
              direction: 'received',
              text: line,
              atMs: performance.now(),
            });
          } else if (line.startsWith('info ') && line.includes(' score ')) {
            const pvMarker = ' pv ';
            const pvIndex = line.indexOf(pvMarker);
            const text =
              pvIndex === -1
                ? line
                : `${line.slice(0, pvIndex + pvMarker.length)}${
                    line.slice(pvIndex + pvMarker.length).split(' ', 1)[0] ?? ''
                  }`;
            traffic.push({ engine, role, direction: 'received', text, atMs: performance.now() });
          }
        });
      }
    };
  });
}

/**
 * Records, from the very first rendering, every change of the displayed position
 * and of the evaluation bar. Must be called before `page.goto`; read the recording
 * with `XiangqiPage.displayChanges`.
 */
export async function recordDisplayChanges(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const changes: DisplayChange[] = [];
    window.__displayChanges = changes;
    let lastFen = '';
    let lastBar = '';

    // Elements appear and disappear with the game mode: look at the whole
    // document and read the two elements again after each relevant mutation.
    new MutationObserver(() => {
      const atMs = performance.now();
      const fen =
        document.querySelector('[data-testid="board-area"]')?.getAttribute('data-fen') ?? '';
      if (fen && fen !== lastFen) {
        lastFen = fen;
        changes.push({ atMs, kind: 'position', fen });
      }

      const bar = document.querySelector('[data-testid="evaluation-bar"]');
      const barFen = bar?.getAttribute('data-evaluated-fen') ?? '';
      const barScore = bar?.getAttribute('data-score-red') ?? '';
      const shown = barFen && barScore ? `${barFen}|${barScore}` : '';
      if (shown !== lastBar) {
        lastBar = shown;
        if (shown) changes.push({ atMs, kind: 'bar', fen: barFen, scoreRed: Number(barScore) });
      }
    }).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-fen', 'data-evaluated-fen', 'data-score-red'],
    });
  });
}

/**
 * What the interface shows about the analysis at one instant, together with the
 * engine traffic recorded up to that same instant.
 */
export interface AnalysisCapture {
  /** Position on the board, and its index in the game (0 = starting position). */
  fen: string;
  ply: number;
  /** Evaluation bar: the score it shows and the position that score was computed for. */
  bar: { fen: string; scoreRed: number } | null;
  /** Move drawn by the best-move arrow, in UCI notation. */
  arrow: string | null;
  /** Evaluation graph: one value per position of the game, `null` when it has none. */
  graph: (number | null)[];
  /** True while the header announces a calculation in progress. */
  searching: boolean;
  traffic: TrafficEntry[];
}

/** Converts a UCI score, which is relative to the side to move, to Red's perspective. */
function scoreForRed(line: string, fen: string): number | null {
  const redToMove = fen.split(' ')[1] === 'w';
  const cp = /\bscore cp (-?\d+)/.exec(line);
  if (cp) {
    const pawns = Number(cp[1]) / 100;
    // `+ 0` turns the -0 of a level score seen from Black's side into 0.
    return (redToMove ? pawns : -pawns) + 0;
  }
  const mate = /\bscore mate (-?\d+)/.exec(line);
  if (mate) {
    const moves = Number(mate[1]);
    const redWins = moves > 0 === redToMove;
    return redWins ? 10000 - Math.abs(moves) * 100 : -10000 + Math.abs(moves) * 100;
  }
  return null;
}

/**
 * Rebuilds the list of searches from the recorded traffic.
 *
 * UCI output carries no position identifier: a line belongs to the search opened by
 * the last `go` sent to that worker, until its `bestmove`. This only holds if no
 * `go` is sent while a search is open, which is checked here. The analysis and the
 * opponent's instance each have their own worker, so a search of one may run while
 * a search of the other is open.
 *
 * The list holds the searches of both instances; `searchesOf` and
 * `opponentSearchesOf` separate them.
 */
export function reconstructSearches(traffic: TrafficEntry[]): EngineSearch[] {
  const searches: EngineSearch[] = [];
  const open = new Map<string, EngineSearch>();
  const position = new Map<string, string>();

  for (const entry of traffic) {
    const worker = `${entry.role} ${entry.engine}`;
    const current = open.get(worker);

    if (entry.direction === 'sent') {
      if (entry.text.startsWith('position fen ')) {
        position.set(worker, entry.text.slice('position fen '.length));
      } else if (entry.text.startsWith('go')) {
        if (current) {
          throw new Error(
            `"${entry.text}" was sent to ${worker} while its search of ${current.fen} was still running`,
          );
        }
        const fen = position.get(worker);
        if (!fen) throw new Error(`"${entry.text}" was sent to ${worker} without a position`);
        const search: EngineSearch = {
          engine: entry.engine,
          role: entry.role,
          fen,
          go: entry.text,
          startedAtMs: entry.atMs,
          endedAtMs: null,
          scoresRed: [],
          depths: [],
          firstReportAtMs: null,
          firstMoves: [],
          bestMove: null,
          stopped: false,
        };
        searches.push(search);
        open.set(worker, search);
      } else if (entry.text === 'stop' && current) {
        current.stopped = true;
      }
      continue;
    }

    if (!current) continue;
    if (entry.text.startsWith('info ')) {
      const score = scoreForRed(entry.text, current.fen);
      if (score !== null) {
        current.scoresRed.push(score);
        current.firstReportAtMs ??= entry.atMs;
        current.depths.push(Number(/\bdepth (\d+)/.exec(entry.text)?.[1] ?? 0));
      }
      const pv = /\spv (\S+)/.exec(entry.text);
      if (pv?.[1]) current.firstMoves.push(pv[1]);
    } else if (entry.text.startsWith('bestmove ')) {
      current.bestMove = entry.text.split(/\s+/)[1] ?? '';
      current.endedAtMs = entry.atMs;
      open.delete(worker);
    }
  }

  return searches;
}

/**
 * Lists everything in a capture that the engine did not say about the position it
 * is displayed for. An empty list means every number and every arrow on screen can
 * be traced back to an analysis of the right position. Only the analysis instance
 * counts: a value that only the opponent's instance reported is an error.
 *
 * @param fens Position of each ply of the game, as returned by
 * `XiangqiPage.collectPositionFens`.
 */
export function attributionErrors(capture: AnalysisCapture, fens: string[]): string[] {
  const searches = reconstructSearches(capture.traffic);
  const errors: string[] = [];
  const reported = (fen: string | undefined): string => {
    const scores = fen ? searchesOf(searches, fen).flatMap((search) => search.scoresRed) : [];
    return scores.length > 0
      ? `it reported ${[...new Set(scores)].join(', ')}`
      : 'it never analysed it';
  };

  capture.graph.forEach((value, ply) => {
    if (value === null) return;
    const fen = fens[ply];
    if (!fen || !wasReportedFor(searches, fen, value)) {
      errors.push(
        `graph, position ${ply}: shows ${value}, but for that position the engine says otherwise (${reported(fen)})`,
      );
    }
  });

  if (capture.bar && !wasReportedFor(searches, capture.bar.fen, capture.bar.scoreRed)) {
    errors.push(
      `evaluation bar: shows ${capture.bar.scoreRed} for ${capture.bar.fen}, but for that position the engine says otherwise (${reported(capture.bar.fen)})`,
    );
  }

  const arrow = capture.arrow;
  if (
    arrow &&
    !searchesOf(searches, capture.fen).some((search) => search.firstMoves.includes(arrow))
  ) {
    errors.push(
      `best-move arrow: shows ${arrow} on position ${capture.ply}, a move the engine never proposed for it`,
    );
  }

  return errors;
}

/**
 * Searches of `fen` by the analysis instance, the only one whose results may be
 * displayed. Searches made to choose the bot's move are left out: see
 * `opponentSearchesOf`.
 */
export function searchesOf(searches: EngineSearch[], fen: string): EngineSearch[] {
  return searches.filter((search) => search.role === 'analysis' && search.fen === fen);
}

/** Searches of `fen` made by the opponent's instance to choose the bot's move. */
export function opponentSearchesOf(searches: EngineSearch[], fen: string): EngineSearch[] {
  return searches.filter((search) => search.role === 'opponent' && search.fen === fen);
}

/** True when the analysis instance reported `scoreRed` at some point while searching `fen`. */
export function wasReportedFor(searches: EngineSearch[], fen: string, scoreRed: number): boolean {
  return searchesOf(searches, fen).some((search) =>
    search.scoresRed.some((score) => Math.abs(score - scoreRed) < 1e-9),
  );
}

/**
 * Lists the values the evaluation bar took too early: scores of `info` lines
 * below `minDepth` shown before `maxWaitMs` had elapsed since the first report of
 * their search. An empty list means the bar skipped the first, least reliable
 * reports of the engine as it should.
 *
 * A score is never too early when the engine also reported it at `minDepth` or
 * deeper, or when it is the last score of a search that has ended.
 *
 * @param toleranceMs Imprecision allowed on the recorded instants.
 */
export function prematureBarReadings(
  changes: DisplayChange[],
  searches: EngineSearch[],
  limits: { minDepth: number; maxWaitMs: number; toleranceMs: number },
): string[] {
  const errors: string[] = [];

  for (const change of changes) {
    if (change.kind !== 'bar') continue;
    const same = (score: number | undefined): boolean =>
      score !== undefined && Math.abs(score - change.scoreRed) < 1e-9;

    const allowed = searchesOf(searches, change.fen).some((search) => {
      const isLast = search.bestMove !== null && same(search.scoresRed.at(-1));
      const isDeep = search.scoresRed.some(
        (score, index) => same(score) && (search.depths[index] ?? 0) >= limits.minDepth,
      );
      const waitIsOver =
        search.firstReportAtMs !== null &&
        search.scoresRed.some(same) &&
        change.atMs >= search.firstReportAtMs + limits.maxWaitMs - limits.toleranceMs;
      return isLast || isDeep || waitIsOver;
    });

    if (!allowed) {
      errors.push(
        `the bar showed ${change.scoreRed} at ${Math.round(change.atMs)} ms for ${change.fen}`,
      );
    }
  }

  return errors;
}
