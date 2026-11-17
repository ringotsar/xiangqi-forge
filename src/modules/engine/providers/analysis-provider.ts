/**
 * Contract between the analysis coordinator and its remote providers.
 * A provider owns requests, decoding and cancellation; EngineService owns publication,
 * cache admission and any local fallback. Local worker lifetimes/handshakes use
 * `local-worker-provider.ts`; the search queue remains with EngineService.
 *
 * @packageDocumentation
 */
import type { PieceColor } from '../../xiangqi-core/types';
import type { EngineSettings } from '../settings';
import type { EngineEvaluation } from '../types';

/** Options captured at the start of a single provider request. */
export interface AnalysisOptions {
  readonly turn: PieceColor;
  readonly settings: EngineSettings;
  readonly depth: number;
  readonly timeLimitMs: number;
  readonly previousEvaluation?: EngineEvaluation | null;
  /** Called once per scored info line, before the final Promise resolves. */
  readonly onProgress: (evaluation: EngineEvaluation) => void;
  /** Best moves also reach listeners when a response has no scored info lines. */
  readonly onBestMove: (move: string, ponder?: string) => void;
}

/** A cancellable source of typed, possibly progressive position evaluations. */
export interface AnalysisProvider {
  readonly name: 'chessdb' | 'custom-api';
  evaluate(fen: string, opts: AnalysisOptions): Promise<EngineEvaluation>;
  cancel(): void;
}

/** A valid response with no scored evaluation: do not publish or fall back. */
export class NoProviderEvaluationError extends Error {
  constructor() {
    super('Provider response contains no evaluation');
    this.name = 'NoProviderEvaluationError';
  }
}

/** Cancellation is not a provider failure and must never start a local search. */
export class ProviderCancelledError extends Error {
  constructor() {
    super('Provider request was cancelled');
    this.name = 'ProviderCancelledError';
  }
}

export function ensureProviderActive(signal: AbortSignal): void {
  if (signal.aborted) throw new ProviderCancelledError();
}
