/**
 * One UCI output line applied to the analysis state.
 *
 * @remarks
 * Extracted from `EngineService.handleUciOutput`; the facade passes its live
 * state through {@link UciLineHost}, so the dispatch rules stay in one place.
 * UCI output carries no position identifier: output of a worker search that was
 * replaced by a newer request describes another position (see
 * `beginPositionRequest` in the facade) and is dropped, except its `bestmove`,
 * which still closes the search it belongs to.
 *
 * @packageDocumentation
 */
import {
  mergeUciInfo,
  parseBestmoveLine,
  type EngineEvaluation,
  type EnginePvInfo,
} from '@xiangqi-forge/core/engine';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { UciResponseSource, UciSearchTracker } from './uci-search-tracker';

type LocalSearchSource = 'fairy-stockfish-hce' | 'fairy-stockfish-nnue';

/** Live facade state that {@link applyUciLine} reads and drives. */
export interface UciLineHost {
  uciTracker: UciSearchTracker;
  multiPvLines: Map<number, EnginePvInfo>;
  getFen(): string | null;
  getTurn(): PieceColor;
  getEvaluation(): EngineEvaluation | null;
  isSearchSuperseded(source: LocalSearchSource): boolean;
  completeSearch(source: LocalSearchSource): void;
  /** The search owned by a non-worker source is over. */
  finishSearch(): void;
  notifyEval(evaluation: EngineEvaluation): void;
  notifyBestMove(bestMove: string, ponderMove?: string): void;
  rememberIfCompleted(evaluation: EngineEvaluation): void;
}

/** Dispatches one `info`/`bestmove` line to the state it describes. */
export function applyUciLine(host: UciLineHost, line: string, source: UciResponseSource): void {
  const activeSearchId = host.uciTracker.activeSearchId;
  const responseSearch = line.startsWith('bestmove ')
    ? host.uciTracker.getResponseSearch(source)
    : null;
  if (line.startsWith('bestmove ')) {
    host.uciTracker.logResponse(line, source, responseSearch, activeSearchId);
  }

  const fen = host.getFen();
  const isSuperseded =
    (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') &&
    host.isSearchSuperseded(source);

  if (line.startsWith('info ')) {
    if (!fen || isSuperseded) return;
    const evaluation = mergeUciInfo(
      line,
      fen,
      host.getTurn(),
      host.getEvaluation(),
      host.multiPvLines,
    );
    if (evaluation) host.notifyEval(evaluation);
  } else if (line.startsWith('bestmove ')) {
    // Release the worker search slot even while paused (`fen === null`) so
    // the next `evaluate()` does not wait forever for an already-received answer.
    if (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') {
      host.completeSearch(source);
    } else {
      host.finishSearch();
    }
    if (!fen) return;
    const best = parseBestmoveLine(line);
    if (best) {
      host.notifyBestMove(best.bestMove, best.ponderMove);

      // Best-move listeners above are still notified, but a superseded search
      // must not complete the evaluation of the position that replaced it.
      const current = host.getEvaluation();
      if (current && !isSuperseded) {
        const updated: EngineEvaluation = {
          ...current,
          bestMove: best.bestMove,
          ponderMove: best.ponderMove,
          isSearching: false,
        };
        host.notifyEval(updated);
        host.rememberIfCompleted(updated);
      }
    }
  }
}
