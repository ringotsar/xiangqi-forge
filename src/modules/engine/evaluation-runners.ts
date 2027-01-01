/**
 * Execution of one analysis request: local worker, cloud provider, or fallback.
 *
 * @remarks
 * Extracted from `EngineService`, which keeps request identity and evaluation
 * publication and passes its live state through {@link EvaluationRunnerHost}.
 * UCI output carries no position identifier, so every runner re-checks the
 * request is still the current one after each await: a request that lost that
 * identity stops instead of publishing (see `startEvaluation` in the facade).
 *
 * @packageDocumentation
 */
import {
  NoProviderEvaluationError,
  ProviderCancelledError,
  runFallbackSearch,
  type AnalysisProvider,
  type ChessDbProvider,
  type EngineEvaluation,
  type EngineSettings,
  type RemoteApiProvider,
} from '@xiangqi-forge/core/engine';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { LocalWorkerProvider } from './providers/local-worker-provider';
import type { UciResponseSource, UciSearchTracker } from './uci-search-tracker';
import { buildGoCommand } from './uci-commands';

/** Live facade state the runners read and drive. */
export interface EvaluationRunnerHost {
  localWorkers: LocalWorkerProvider;
  uciTracker: UciSearchTracker;
  getUseFallback(): boolean;
  getWorker(): Worker | null;
  init(): Promise<void>;
  getEvaluationRequestId(): number;
  getCurrentFen(): string | null;
  getCurrentTurn(): PieceColor;
  getCurrentEvaluation(): EngineEvaluation | null;
  getSettings(): EngineSettings;
  getActiveUciSource(): UciResponseSource;
  searchInProgress(): boolean;
  setSearchInProgress(value: boolean): void;
  setAnalysisInFlight(analysis: { fen: string; interrupted: boolean } | null): void;
  getChessDbProvider(): ChessDbProvider;
  getRemoteApiProvider(): RemoteApiProvider;
  getActiveRemoteProvider(): AnalysisProvider | null;
  setActiveRemoteProvider(provider: AnalysisProvider | null): void;
  notifyEval(evaluation: EngineEvaluation): void;
  notifyBestMove(bestMove: string, ponderMove?: string): void;
  rememberIfCompleted(evaluation: EngineEvaluation): void;
  handleUciLine(line: string, source: UciResponseSource): void;
}

/**
 * Launches the in-browser fallback search for `fen`, replacing whatever was in
 * flight: the fallback answers only `info` and `bestmove` lines of its own.
 */
export function runFallbackSearchNow(host: EvaluationRunnerHost, fen: string): void {
  host.setAnalysisInFlight(null);
  host.setSearchInProgress(true);
  host.uciTracker.beginSearch(fen, 'fallback');
  runFallbackSearch(
    fen,
    (infoLine) => host.handleUciLine(infoLine, 'fallback'),
    (bestLine) => host.handleUciLine(bestLine, 'fallback'),
  );
}

async function waitForLocalEngineReady(host: EvaluationRunnerHost): Promise<boolean> {
  if (host.getUseFallback()) return false;
  if (!host.localWorkers.activeEngine || !host.getWorker()) await host.init();
  if (host.getUseFallback()) return false;
  return host.localWorkers.waitUntilReady();
}

/**
 * Runs `fen` on the selected local worker, loading it if needed, or on the
 * fallback when workers are genuinely unavailable or fail to become ready.
 */
export async function runLocalEvaluation(
  host: EvaluationRunnerHost,
  fen: string,
  depth: number,
  timeLimitMs: number,
  requestId: number,
): Promise<void> {
  const ready = await waitForLocalEngineReady(host);
  if (requestId !== host.getEvaluationRequestId() || host.getCurrentFen() !== fen) return;

  await host.localWorkers.waitForSearchCompletion();
  if (requestId !== host.getEvaluationRequestId() || host.getCurrentFen() !== fen) return;

  if (!ready || host.getUseFallback() || !host.getWorker()) {
    runFallbackSearchNow(host, fen);
    return;
  }

  const goCommand = buildGoCommand(depth, timeLimitMs);
  host.uciTracker.beginSearch(fen, host.getActiveUciSource());
  host.setSearchInProgress(true);
  host.localWorkers.startSearch(fen, goCommand);
}

/**
 * Runs `fen` on `provider`, publishing progress as it arrives.
 *
 * @remarks
 * The provider owns transport and decoding; the facade owns request identity.
 * Malformed or empty provider data is a non-result and never starts a
 * substitute search; a transport failure substitutes a local search through
 * {@link fallbackToLocalEvaluation}.
 */
export async function runProviderEvaluation(
  host: EvaluationRunnerHost,
  provider: AnalysisProvider,
  fen: string,
  depth: number,
  timeLimitMs: number,
  requestId: number,
): Promise<void> {
  host.uciTracker.beginSearch(fen, provider.name);
  host.setActiveRemoteProvider(provider);
  // Checking only FEN is insufficient: stop, a same-FEN retry, or a provider
  // switch can all leave an old fetch/body promise that ignores AbortSignal.
  const isCurrentRequest = () =>
    host.getActiveRemoteProvider() === provider &&
    host.getEvaluationRequestId() === requestId &&
    host.getCurrentFen() === fen;

  try {
    const result = await provider.evaluate(fen, {
      turn: host.getCurrentTurn(),
      settings: host.getSettings(),
      depth,
      timeLimitMs,
      previousEvaluation: host.getCurrentEvaluation(),
      onProgress: (progress) => {
        if (isCurrentRequest() && progress.fen === fen) host.notifyEval(progress);
      },
      onBestMove: (bestMove, ponderMove) => {
        if (!isCurrentRequest()) return;
        const line = `bestmove ${bestMove}${ponderMove ? ` ponder ${ponderMove}` : ''}`;
        const activeSearchId = host.uciTracker.activeSearchId;
        const responseSearch = host.uciTracker.getResponseSearch(provider.name);
        host.uciTracker.logResponse(line, provider.name, responseSearch, activeSearchId);
        host.setSearchInProgress(false);
        host.notifyBestMove(bestMove, ponderMove);
      },
    });

    if (!isCurrentRequest() || result.fen !== fen || result.isSearching) return;
    if (host.getCurrentEvaluation()) {
      host.notifyEval(result);
      host.rememberIfCompleted(result);
    }
  } catch (error) {
    if (!isCurrentRequest()) return;
    // Malformed/empty API data is a non-result, not a network failure. A
    // cancelled search cannot start a substitute search or populate the cache.
    if (error instanceof NoProviderEvaluationError || error instanceof ProviderCancelledError)
      return;
    fallbackToLocalEvaluation(host, fen, depth);
  } finally {
    if (isCurrentRequest()) host.setActiveRemoteProvider(null);
  }
}

/**
 * The configured provider did not answer: what follows is a substitute, to be
 * asked again from the provider on the next visit.
 */
function fallbackToLocalEvaluation(host: EvaluationRunnerHost, fen: string, depth: number): void {
  host.setAnalysisInFlight(null);
  if (host.searchInProgress() && host.getCurrentFen() === fen) {
    if (host.getWorker() && !host.getUseFallback()) {
      void runLocalEvaluation(host, fen, depth > 0 ? depth : 18, 0, host.getEvaluationRequestId());
    } else {
      runFallbackSearchNow(host, fen);
    }
  }
}

/**
 * Chooses the runner for one analysis request and hands it over.
 *
 * @remarks
 * Extracted from `EngineService.startEvaluation` (issue #347, lot 8). Cloud
 * providers own transport and decoding; the facade owns request identity,
 * progressive publication, cache admission and local substitution on failure.
 * ChessDB ignores `customDepth`; its local substitute uses the configured
 * depth. A missing worker is not by itself a reason to use the fallback:
 * `release()` deliberately removes it, and the local runner loads it again,
 * choosing the fallback only if workers are genuinely unavailable.
 */
export function startConfiguredEvaluation(
  host: EvaluationRunnerHost,
  fen: string,
  customDepth: number | undefined,
  requestId: number,
): void {
  const settings = host.getSettings();
  const targetDepth = customDepth ?? settings.depth;
  const timeLimitMs = settings.searchTimeSeconds * 1000;
  host.setAnalysisInFlight(customDepth === undefined ? { fen, interrupted: false } : null);

  if (settings.engineMode === 'chessdb') {
    host.setSearchInProgress(true);
    // ChessDB ignores customDepth; its local substitute uses the configured depth.
    void runProviderEvaluation(
      host,
      host.getChessDbProvider(),
      fen,
      settings.depth,
      timeLimitMs,
      requestId,
    );
    return;
  }

  if (
    settings.engineMode === 'custom-api' ||
    (settings.engineMode === undefined && settings.computeMode === 'remote')
  ) {
    host.setSearchInProgress(true);
    void runProviderEvaluation(
      host,
      host.getRemoteApiProvider(),
      fen,
      targetDepth,
      timeLimitMs,
      requestId,
    );
    return;
  }

  if (host.getUseFallback()) {
    runFallbackSearchNow(host, fen);
    return;
  }

  void runLocalEvaluation(host, fen, targetDepth, timeLimitMs, requestId);
}
