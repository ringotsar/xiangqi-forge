/**
 * Coordinates local UCI workers, remote analysis providers, and fallback search.
 *
 * @remarks
 * This is the engine boundary for position analysis: settings, request identity,
 * evaluation publication and failure fallback live here. The local provider owns
 * worker lifetimes, handshake and the search queue; remote providers own requests. UI
 * components consume its typed events and methods. The bot opponent's
 * moves are chosen by a separate engine instance, in `opponent-engine.ts`.
 *
 * @packageDocumentation
 */
import {
  ChessDbProvider,
  RemoteApiProvider,
  normalizeEngineSettings,
  type AnalysisProvider,
  type EngineEvaluation,
  type EngineOptions,
  type EnginePvInfo,
  type EngineSettings,
  type EngineStatus,
} from '@xiangqi-forge/core/engine';
import { parseFen, type PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import { loadEngineSettings, resetEngineSettings, saveEngineSettings } from './settings-storage';
import {
  LocalWorkerProvider,
  type LocalEngineType,
  type LocalSearchEnd,
} from './providers/local-worker-provider';
import { UciSearchTracker, type UciResponseSource } from './uci-search-tracker';
import {
  EngineSwitchController,
  type EngineSwitchState,
  type SwitchListener,
} from './engine-switch';
import { resolveLocalEngineTarget } from './local-engine-target';
import { CompletedAnalysisCache } from './completed-analysis-cache';
import {
  createEngineListenerRegistries,
  type BestMoveListener,
  type EvaluationListener,
  type FallbackListener,
  type SettingsListener,
  type StatusListener,
} from './engine-listeners';
import { buildUciOptionCommands } from './uci-commands';
import {
  runFallbackSearchNow,
  runLocalEvaluation,
  runProviderEvaluation,
  type EvaluationRunnerHost,
} from './evaluation-runners';
import { applyUciLine, type UciLineHost } from './apply-uci-line';

export type { LocalEngineType, LocalInitPhase } from './providers/local-worker-provider';

export type { EngineSwitchState };

/**
 * Quiet period, in milliseconds, between a call to {@link EngineService.evaluate}
 * and the moment the search for that position is actually handed to the engine.
 *
 * @remarks
 * Every `evaluate` call restarts this timer, so only the position the user settles
 * on is searched. Without it, holding an arrow key to scrub through a game would
 * send a `stop` / `position` / `go` sequence for every position passed through,
 * each one interrupted a few milliseconds later by the next.
 *
 * No rationale was recorded for the exact figure. It acts as a trade-off: long
 * enough to outlast the interval between two keyboard auto-repeat events, so that
 * scrubbing starts no search at all, and short enough that the wait goes unnoticed
 * once the user stops. Raising it delays every analysis by as much; lowering it
 * towards the auto-repeat interval brings back one aborted search per position.
 *
 * A position left before the timer fires is never searched and therefore has no
 * evaluation until it is displayed again.
 */
export const EVALUATION_DEBOUNCE_MS = 120;

export { COMPLETED_ANALYSIS_CAPACITY } from './completed-analysis-cache';

export { resolveLocalEngineTarget } from './local-engine-target';

/**
 * Coordinates local UCI workers, remote analysis providers, and fallback evaluation.
 *
 * @remarks
 * At most one long-lived worker is retained for each local variant. Failure of the
 * selected worker switches analysis to the in-browser fallback evaluator.
 */
export class EngineService {
  private readonly localWorkers = new LocalWorkerProvider({
    onStatus: (status) => this.setStatus(status),
    onFallback: () => this.setFallback(true),
    onReady: () => {
      if (this.currentFen) this.evaluate(this.currentFen);
    },
    onApplyOptions: () => this.applyUciOptions(),
    onUciLine: (engine, line) => this.handleUciOutput(line, engine),
    onHandshakeLine: (engine, line) => this.uciTracker.logHandshakeLine(line, engine),
    onFailure: (engine, search) => this.handleWorkerFailure(engine, search),
    onCommand: (engine, command) => this.uciTracker.logCommand(command, engine),
    onSearchCommand: (command) => this.sendCommand(command),
    onInitPhase: (engine, phase) => this.switchController.handleInitPhase(engine, phase),
    onSearchFinished: (superseded) => {
      // A replacement (including a cloud request) now owns this flag.
      if (!superseded) this.isCalculating = false;
    },
    getStatus: () => this.status,
  });
  private status: EngineStatus = 'uninitialized';
  private readonly switchController = new EngineSwitchController({
    localWorkers: this.localWorkers,
    stop: () => this.stop(),
    setFallback: (value) => this.setFallback(value),
    setStatusReady: () => this.setStatus('ready'),
    applyUciOptions: () => this.applyUciOptions(),
  });
  private currentFen: string | null = null;
  private currentTurn: PieceColor = 'red';
  private currentEvaluation: EngineEvaluation | null = null;
  private readonly listeners = createEngineListenerRegistries();
  private isCalculating = false;
  private evaluationRequestId = 0;
  // Analysis that may still run until its own depth or time limit. It is marked
  // as interrupted as soon as anything stops it.
  private analysisInFlight: { fen: string; interrupted: boolean } | null = null;
  // Final evaluation of every analysis that ran to its own limit under the
  // current settings, by FEN, oldest first. See `evaluate`.
  private readonly completedAnalyses = new CompletedAnalysisCache();
  // Development-only UCI response attribution; not the worker queue.
  private readonly uciTracker = new UciSearchTracker();
  private useFallback = false;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly chessDbProvider = new ChessDbProvider();
  private readonly remoteApiProvider = new RemoteApiProvider();
  private activeRemoteProvider: AnalysisProvider | null = null;

  // MultiPV cached lines for current search
  private multiPvLines: Map<number, EnginePvInfo> = new Map();

  // Active settings loaded from LocalStorage
  private settings: EngineSettings = loadEngineSettings();

  /**
   * Creates the engine coordinator with optional initial search settings.
   *
   * @param options Optional depth, time, MultiPV, and fallback overrides.
   */
  constructor(options?: EngineOptions) {
    if (options) {
      if (options.depth !== undefined) this.settings.depth = options.depth;
      if (options.movetime !== undefined) {
        this.settings.searchTimeSeconds = Math.max(1, Math.round(options.movetime / 1000));
      }
      if (options.multiPv !== undefined) this.settings.multiPv = options.multiPv;
      if (options.useFallback !== undefined) this.setFallback(options.useFallback);
    }
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public getActiveWorkerEngine(): LocalEngineType | null {
    return this.localWorkers.activeEngine;
  }

  /**
   * Reference to the currently active Worker instance (or mocked worker in unit tests).
   */
  public get worker(): Worker | null {
    return this.localWorkers.worker;
  }

  public set worker(worker: Worker | null) {
    this.localWorkers.setWorker(worker);
  }

  /**
   * Total number of cached Worker instances currently in the pool.
   * Capped to at most 2 ('fairy-stockfish-hce' and 'fairy-stockfish-nnue').
   */
  public getWorkerPoolSize(): number {
    return this.localWorkers.poolSize;
  }

  public getSettings(): EngineSettings {
    return { ...this.settings };
  }

  public getCurrentEvaluation(): EngineEvaluation | null {
    return this.currentEvaluation;
  }

  public onEvaluation(listener: EvaluationListener): () => void {
    return this.listeners.eval.subscribe(
      listener,
      this.currentEvaluation ? [this.currentEvaluation] : undefined,
    );
  }

  public onStatusChange(listener: StatusListener): () => void {
    return this.listeners.status.subscribe(listener, [this.status]);
  }

  public onSettingsChange(listener: SettingsListener): () => void {
    return this.listeners.settings.subscribe(listener, [this.getSettings()]);
  }

  public onBestMove(listener: BestMoveListener): () => void {
    return this.listeners.bestMove.subscribe(listener);
  }

  public isFallbackMode(): boolean {
    return this.useFallback;
  }

  public onFallbackChange(listener: FallbackListener): () => void {
    return this.listeners.fallback.subscribe(listener, [this.useFallback]);
  }

  public setFallback(value: boolean) {
    if (this.useFallback !== value) {
      this.useFallback = value;
      if (value) this.localWorkers.releaseReadyWaiters();
      this.listeners.fallback.notify(value);
    }
  }

  /**
   * Subscribes to the progress of engine switches.
   *
   * @param listener Called with the current state, then on every change; `null`
   * once no switch is running.
   * @returns A function that unsubscribes.
   */
  public onSwitchChange(listener: SwitchListener): () => void {
    return this.switchController.onChange(listener);
  }

  /** The switch in progress, or `null`. */
  public getSwitchState(): EngineSwitchState | null {
    return this.switchController.getState();
  }

  /** Abandons the switch in progress: the previous engine keeps serving. */
  public cancelSwitch(): boolean {
    return this.switchController.cancel();
  }

  private setStatus(status: EngineStatus, error?: string) {
    this.status = status;
    this.listeners.status.notify(status, error);
  }

  private notifyEval(evalResult: EngineEvaluation) {
    this.currentEvaluation = evalResult;
    this.listeners.eval.notify(evalResult);
  }

  private notifySettings() {
    this.listeners.settings.notify(this.getSettings());
  }

  /**
   * Apply current settings to Stockfish via UCI commands
   */
  public applyUciOptions() {
    if (!this.worker || this.useFallback) return;
    const activeEngine = this.localWorkers.activeEngine;
    if (!activeEngine || !this.localWorkers.canApplyOptions(activeEngine)) return;

    for (const command of buildUciOptionCommands(this.settings)) {
      this.sendCommand(command);
    }
  }

  /**
   * Records that a new position has been requested and detaches engine state
   * that still describes the previous one.
   *
   * @remarks
   * UCI output carries no position identifier, and a worker keeps emitting `info`
   * lines, followed by a final `bestmove`, until it has processed `stop`. Those
   * lines describe the position of the search that produced them, never the one
   * just requested: parsing them against the new FEN would flip the score sign
   * (UCI scores are relative to the side to move) and attach a move for the wrong
   * side. The in-flight worker search is therefore marked as superseded until its
   * `bestmove` arrives, and the last published evaluation is dropped when it
   * belongs to another position.
   */
  private beginPositionRequest(fen: string): void {
    this.localWorkers.supersedeSearch();
    if (this.currentEvaluation && this.currentEvaluation.fen !== fen) {
      this.currentEvaluation = null;
    }
    this.currentFen = fen;
    this.multiPvLines.clear();

    try {
      this.currentTurn = parseFen(fen).turn;
    } catch {
      this.currentTurn = 'red';
    }
  }

  /**
   * Update engine settings, save to LocalStorage, and re-apply options
   */
  public updateSettings(partial: Partial<EngineSettings>): EngineSettings {
    const nextEngineMode =
      partial.engineMode ??
      (partial.model
        ? partial.model === 'stockfish-classic-hce'
          ? 'fairy-stockfish-hce'
          : 'fairy-stockfish-nnue'
        : this.settings.engineMode);

    this.settings = normalizeEngineSettings({
      ...this.settings,
      ...partial,
      engineMode: nextEngineMode,
    });
    saveEngineSettings(this.settings);
    // Analyses completed so far answer to the previous settings.
    this.completedAnalyses.clear();
    this.applySettingsTransition();
    return this.getSettings();
  }

  /**
   * Starts serving with the engine the current settings name: switches target,
   * notifies listeners, and re-analyses the tracked position.
   */
  private applySettingsTransition(): void {
    const nextTarget = resolveLocalEngineTarget(this.settings.engineMode, this.settings.model);

    if (nextTarget === null) {
      // Switching to Cloud provider (ChessDB or Custom API): pause any local engine calculation
      this.stop();
      this.localWorkers.deactivate();
      this.setStatus('ready');
    } else if (
      this.localWorkers.activeEngine !== nextTarget ||
      !this.localWorkers.has(nextTarget)
    ) {
      void this.startSwitch(nextTarget);
    } else {
      this.applyUciOptions();
    }

    this.notifySettings();

    // Re-evaluate current position if engine is active
    if (this.currentFen) {
      this.evaluate(this.currentFen);
    }
  }

  private startSwitch(target: LocalEngineType): number {
    return this.switchController.start(target);
  }

  /**
   * Reset all settings to default values
   */
  public resetToDefaults(): EngineSettings {
    this.settings = resetEngineSettings();
    saveEngineSettings(this.settings);
    this.completedAnalyses.clear();
    this.applySettingsTransition();
    return this.getSettings();
  }

  /** The provider has retired the failed worker and released any search it owned. */
  private handleWorkerFailure(
    engineType: LocalEngineType,
    failedSearch: LocalSearchEnd | null,
  ): void {
    const isActiveWorker = this.localWorkers.activeEngine === engineType;
    const requestId = this.evaluationRequestId;
    const retryFen =
      failedSearch &&
      !failedSearch.superseded &&
      isActiveWorker &&
      this.analysisInFlight &&
      !this.analysisInFlight.interrupted &&
      this.analysisInFlight.fen === this.currentFen
        ? this.currentFen
        : null;

    // Late output was detached by the provider: it must not complete a new search.
    this.uciTracker.clearSource(engineType);
    // The old search can fail after an engine switch. Its failure must release
    // the queue, not disable the healthy worker now selected by the user.
    if (isActiveWorker) {
      this.setFallback(true);
      this.setStatus('ready');
    }

    // Listeners above may have stopped this search or requested another FEN.
    if (
      retryFen &&
      requestId === this.evaluationRequestId &&
      this.currentFen === retryFen &&
      this.localWorkers.activeEngine === engineType &&
      this.analysisInFlight?.fen === retryFen &&
      !this.analysisInFlight.interrupted
    ) {
      this.evaluate(retryFen);
    }
  }

  /**
   * Initialize the engine worker and send UCI setup commands
   */
  public async init(): Promise<void> {
    if (this.status === 'ready' || this.status === 'loading') return;
    this.setStatus('loading');

    const targetEngine = resolveLocalEngineTarget(this.settings.engineMode, this.settings.model);

    if (!targetEngine) {
      this.setStatus('ready');
      return;
    }

    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.setFallback(true);
      this.setStatus('ready');
      return;
    }

    this.localWorkers.select(targetEngine);
  }

  private getActiveUciSource(): UciResponseSource {
    if (this.useFallback) return 'fallback';
    const active = this.localWorkers.activeEngine;
    if (active) return active;
    if (this.localWorkers.has('fairy-stockfish-hce')) return 'fairy-stockfish-hce';
    if (this.localWorkers.has('fairy-stockfish-nnue')) return 'fairy-stockfish-nnue';
    return 'unknown';
  }
  public sendCommand(cmd: string) {
    if (this.worker && !this.useFallback) {
      const activeEngine = this.localWorkers.activeEngine;
      if (
        (cmd.startsWith('position ') || cmd.startsWith('go ')) &&
        (!activeEngine || !this.localWorkers.isReady(activeEngine))
      ) {
        return;
      }
      this.uciTracker.logCommand(cmd, this.getActiveUciSource());
      this.worker.postMessage({ command: cmd });
    }
  }

  public handleUciOutput(line: string, source: UciResponseSource = this.getActiveUciSource()) {
    applyUciLine(this.uciLineHost(), line, source);
  }

  /** Live facade state handed to {@link applyUciLine}. */
  private uciLineHost(): UciLineHost {
    return {
      uciTracker: this.uciTracker,
      multiPvLines: this.multiPvLines,
      getFen: () => this.currentFen,
      getTurn: () => this.currentTurn,
      getEvaluation: () => this.currentEvaluation,
      isSearchSuperseded: (source) => this.localWorkers.isSearchSuperseded(source),
      completeSearch: (source) => this.localWorkers.completeSearch(source),
      finishSearch: () => {
        this.isCalculating = false;
      },
      notifyEval: (evaluation) => this.notifyEval(evaluation),
      notifyBestMove: (bestMove, ponderMove) => this.notifyBestMove(bestMove, ponderMove),
      rememberIfCompleted: (evaluation) => this.rememberIfCompleted(evaluation),
    };
  }

  /** Live facade state handed to the evaluation runners. */
  private runnerHost(): EvaluationRunnerHost {
    return {
      localWorkers: this.localWorkers,
      uciTracker: this.uciTracker,
      getUseFallback: () => this.useFallback,
      getWorker: () => this.worker,
      init: () => this.init(),
      getEvaluationRequestId: () => this.evaluationRequestId,
      getCurrentFen: () => this.currentFen,
      getCurrentTurn: () => this.currentTurn,
      getCurrentEvaluation: () => this.currentEvaluation,
      getSettings: () => this.getSettings(),
      getActiveUciSource: () => this.getActiveUciSource(),
      searchInProgress: () => this.isCalculating,
      setSearchInProgress: (value) => {
        this.isCalculating = value;
      },
      clearAnalysisInFlight: () => {
        this.analysisInFlight = null;
      },
      getActiveRemoteProvider: () => this.activeRemoteProvider,
      setActiveRemoteProvider: (provider) => {
        this.activeRemoteProvider = provider;
      },
      notifyEval: (evaluation) => this.notifyEval(evaluation),
      notifyBestMove: (bestMove, ponderMove) => this.notifyBestMove(bestMove, ponderMove),
      rememberIfCompleted: (evaluation) => this.rememberIfCompleted(evaluation),
      handleUciLine: (line, source) => this.handleUciOutput(line, source),
    };
  }

  private notifyBestMove(bestMove: string, ponderMove?: string): void {
    this.listeners.bestMove.notifyContained('bestMove', bestMove, ponderMove);
  }

  /**
   * Remembers the final evaluation of an analysis that ended on its own.
   *
   * @remarks
   * Only an analysis that ran until its configured depth or time limit qualifies:
   * one that was stopped would have gone deeper. Results of the fallback
   * evaluator, and of the local engine standing in for a cloud provider that did
   * not answer, are not remembered either: they are substitutes.
   */
  private rememberIfCompleted(evaluation: EngineEvaluation): void {
    const analysis = this.analysisInFlight;
    this.analysisInFlight = null;
    if (!analysis || analysis.interrupted || analysis.fen !== evaluation.fen) return;
    this.completedAnalyses.remember(evaluation);
  }

  /**
   * Stops the analysis in progress, if any, and drops the one still waiting for
   * its debounce delay.
   *
   * @remarks
   * A stopped analysis counts as interrupted: it is not remembered as completed
   * and the position is searched again on its next visit.
   */
  public stop() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    this.activeRemoteProvider?.cancel();
    this.activeRemoteProvider = null;

    if (this.analysisInFlight) {
      this.analysisInFlight.interrupted = true;
    }
    if (this.localWorkers.stopSearch()) {
      this.uciTracker.markActiveStopped();
    }
  }

  /**
   * Stops any running or debounced analysis and clears the tracked position so
   * subsequent settings edits while off the board do not spawn a worker or search.
   */
  public pause(): void {
    this.stop();
    this.currentFen = null;
  }

  /**
   * Stops the analysis and destroys every worker of the analysis engine, keeping
   * the settings and the worker of the opponent untouched.
   *
   * @remarks
   * A worker reserves its linear memory for its whole lifetime, so a tab left
   * hidden for a long time gives back tens of megabytes here. The next
   * {@link EngineService.evaluate} recreates a worker: `init()` sees the status
   * `uninitialized` and loads the build again from the UCI options the settings
   * describe (see `onApplyOptions`), which is why the settings are not reset.
   *
   * `stop()` runs first on purpose. A worker that owns a running search must
   * answer its `bestmove` before being destroyed, otherwise the queue waits
   * forever (see `docs/explanation/pool-workers-concurrence.md`). The release waits
   * for that answer rather than treating the `stop` command itself as proof that
   * the worker is idle.
   *
   * A new evaluation can arrive while the worker is answering. In that case the
   * release backs out: the new request owns the still-live worker and will resume
   * its search, rather than having its worker destroyed underneath it.
   *
   * @returns Whether the workers were released, so a caller can log the transition
   * once instead of guessing.
   */
  public async release(): Promise<boolean> {
    if (this.getWorkerPoolSize() === 0 && this.status === 'uninitialized') return false;
    this.stop();
    const releaseRequestId = ++this.evaluationRequestId;
    await this.localWorkers.waitForSearchEnd();
    if (this.evaluationRequestId !== releaseRequestId) return false;
    this.localWorkers.terminate();
    this.uciTracker.clear();
    this.isCalculating = false;
    this.analysisInFlight = null;
    this.setStatus('uninitialized');
    return true;
  }

  /**
   * Requests an evaluation of a position, replacing any analysis in progress.
   *
   * @remarks
   * The search is debounced: it is handed to the engine only once
   * {@link EVALUATION_DEBOUNCE_MS} have elapsed without another call. Output still
   * arriving from the search being replaced is discarded rather than attributed
   * to `fen`, so every published {@link EngineEvaluation} describes the position
   * named by its own `fen` field.
   *
   * A position whose analysis already ran until its own depth or time limit under
   * the current settings is not searched again: its final evaluation is published
   * once more, synchronously, and the engine is left idle. An analysis that was
   * interrupted does not count and is started over. Up to
   * {@link COMPLETED_ANALYSIS_CAPACITY} completed analyses are remembered; they
   * are all forgotten when the settings change.
   *
   * @param fen Position to analyse.
   * @param customDepth Search depth overriding the configured one. Such a request
   * is always searched and its result is not remembered.
   */
  public evaluate(fen: string, customDepth?: number) {
    this.stop();
    const requestId = ++this.evaluationRequestId;
    this.beginPositionRequest(fen);

    const completed = customDepth === undefined ? this.completedAnalyses.get(fen) : undefined;
    if (completed) {
      this.isCalculating = false;
      this.notifyEval(completed);
      return;
    }

    this.debounceTimer = setTimeout(() => {
      this.startEvaluation(fen, customDepth, requestId);
    }, EVALUATION_DEBOUNCE_MS);
  }

  private startEvaluation(
    fen: string,
    customDepth: number | undefined,
    requestId = this.evaluationRequestId,
  ): void {
    const targetDepth = customDepth ?? this.settings.depth;
    const timeLimitMs = this.settings.searchTimeSeconds * 1000;
    this.analysisInFlight = customDepth === undefined ? { fen, interrupted: false } : null;

    // Cloud providers own transport and decoding; the facade owns request identity,
    // progressive publication, cache admission and local substitution on failure.
    if (this.settings.engineMode === 'chessdb') {
      this.isCalculating = true;
      // ChessDB ignores customDepth; its local substitute uses the configured depth.
      void runProviderEvaluation(
        this.runnerHost(),
        this.chessDbProvider,
        fen,
        this.settings.depth,
        timeLimitMs,
        requestId,
      );
      return;
    }

    if (
      this.settings.engineMode === 'custom-api' ||
      (this.settings.engineMode === undefined && this.settings.computeMode === 'remote')
    ) {
      this.isCalculating = true;
      void runProviderEvaluation(
        this.runnerHost(),
        this.remoteApiProvider,
        fen,
        targetDepth,
        timeLimitMs,
        requestId,
      );
      return;
    }

    // 3 & 4. Calcul local (Fairy HCE ou Fairy NNUE via WebAssembly / Fallback)
    // A missing worker is not by itself a reason to use the fallback: `release()`
    // deliberately removes it, and `startLocalEvaluation` loads it again through
    // `waitForLocalEngineReady`. That method still chooses the fallback if workers
    // are genuinely unavailable or fail to become ready.
    if (this.useFallback) {
      runFallbackSearchNow(this.runnerHost(), fen);
      return;
    }

    void runLocalEvaluation(this.runnerHost(), fen, targetDepth, timeLimitMs, requestId);
  }

  /**
   * Cleanly tear down all pooled workers, listeners, and search states
   */
  public terminate() {
    this.stop();
    this.evaluationRequestId++;
    this.localWorkers.terminate();
    this.uciTracker.clear();
    this.setStatus('uninitialized');
    this.listeners.eval.clear();
    this.listeners.status.clear();
    this.listeners.settings.clear();
    this.multiPvLines.clear();
    this.analysisInFlight = null;
    this.completedAnalyses.clear();
  }
}

// Global engine singleton instance
export const engineService = new EngineService();
