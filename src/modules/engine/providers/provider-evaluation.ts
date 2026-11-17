/**
 * Converts a provider's decoded UCI-compatible reports into progressive and final
 * EngineEvaluation values without coupling the provider to EngineService.
 *
 * @packageDocumentation
 */
import { parseBestmoveLine } from '../parser';
import type { EngineEvaluation, EnginePvInfo } from '../types';
import { mergeUciInfo } from '../uci-evaluation';
import { NoProviderEvaluationError, type AnalysisOptions } from './analysis-provider';

export class ProviderEvaluation {
  private latest: EngineEvaluation | null;
  private readonly multiPvLines = new Map<number, EnginePvInfo>();
  private reportedInfo = false;

  constructor(
    private readonly fen: string,
    private readonly opts: AnalysisOptions,
  ) {
    this.latest = opts.previousEvaluation ?? null;
  }

  public addInfo(line: string): void {
    const next = mergeUciInfo(line, this.fen, this.opts.turn, this.latest, this.multiPvLines);
    if (!next) return;
    this.reportedInfo = true;
    // A new report is in progress even if its first line is MultiPV 2 and the
    // previous evaluation for this same FEN had already finished.
    this.latest = { ...next, isSearching: true };
    this.opts.onProgress(this.latest);
  }

  /** Emits the best move separately, even if no scored evaluation is available. */
  public finish(bestmoveLine?: string): EngineEvaluation {
    if (bestmoveLine) {
      const best = parseBestmoveLine(bestmoveLine);
      if (best) {
        this.opts.onBestMove(best.bestMove, best.ponderMove);
        if (this.latest) {
          return { ...this.latest, ...best, isSearching: false };
        }
      }
    }
    // An old evaluation is context for MultiPV, not a new answer from this
    // request. Without a new scored info line or bestmove there is nothing to
    // publish, and in particular nothing to admit to the completed cache.
    if (this.reportedInfo && this.latest) return this.latest;
    throw new NoProviderEvaluationError();
  }
}
