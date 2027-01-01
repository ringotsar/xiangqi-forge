/**
 * Recovery when a local worker dies: detach its late output, fall back when
 * the failed worker is the active one, and retry the position it owned.
 *
 * @remarks
 * Extracted from `EngineService.handleWorkerFailure` (issue #347, lot 8).
 * The facade passes its live state through {@link WorkerFailureHost} and
 * keeps the request identity checks identical: every host read happens at
 * the same point as the former field read, so listeners notified midway
 * (fallback, status) still see — and can supersede — the same state.
 *
 * @packageDocumentation
 */
import type { EngineStatus } from '@xiangqi-forge/core/engine';
import type {
  LocalEngineType,
  LocalSearchEnd,
  LocalWorkerProvider,
} from './providers/local-worker-provider';
import type { UciSearchTracker } from './uci-search-tracker';

/** Live facade state the failure recovery reads and drives. */
export interface WorkerFailureHost {
  localWorkers: LocalWorkerProvider;
  uciTracker: UciSearchTracker;
  getEvaluationRequestId(): number;
  getCurrentFen(): string | null;
  getAnalysisInFlight(): { fen: string; interrupted: boolean } | null;
  setFallback(value: boolean): void;
  setStatus(status: EngineStatus): void;
  evaluate(fen: string): void;
}

/**
 * Recovers from a worker failure: the provider has already retired the
 * failed worker and released any search it owned.
 */
export function handleEngineWorkerFailure(
  host: WorkerFailureHost,
  engineType: LocalEngineType,
  failedSearch: LocalSearchEnd | null,
): void {
  const isActiveWorker = host.localWorkers.activeEngine === engineType;
  const requestId = host.getEvaluationRequestId();
  const analysisInFlight = host.getAnalysisInFlight();
  const retryFen =
    failedSearch &&
    !failedSearch.superseded &&
    isActiveWorker &&
    analysisInFlight &&
    !analysisInFlight.interrupted &&
    analysisInFlight.fen === host.getCurrentFen()
      ? host.getCurrentFen()
      : null;

  // Late output was detached by the provider: it must not complete a new search.
  host.uciTracker.clearSource(engineType);
  // The old search can fail after an engine switch. Its failure must release
  // the queue, not disable the healthy worker now selected by the user.
  if (isActiveWorker) {
    host.setFallback(true);
    host.setStatus('ready');
  }

  // Listeners above may have stopped this search or requested another FEN.
  const currentAnalysis = host.getAnalysisInFlight();
  if (
    retryFen &&
    requestId === host.getEvaluationRequestId() &&
    host.getCurrentFen() === retryFen &&
    host.localWorkers.activeEngine === engineType &&
    currentAnalysis?.fen === retryFen &&
    !currentAnalysis.interrupted
  ) {
    host.evaluate(retryFen);
  }
}
