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
  NoProviderEvaluationError,
  ProviderCancelledError,
  RemoteApiProvider,
  mergeUciInfo,
  normalizeEngineSettings,
  parseBestmoveLine,
  resolveEffectiveEngineResources,
  runFallbackSearch,
  type AnalysisProvider,
  type EngineEvaluation,
  type EngineOptions,
  type EnginePvInfo,
  type EngineSettings,
  type EngineStatus,
} from '@xiangqi-forge/core/engine';
import { parseFen, type PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import { loadEngineSettings, resetEngineSettings, saveEngineSettings } from './settings-storage';
import { uciDebugLog, type UciDebugEvent } from './uci-debug-log';
import {
  LocalWorkerProvider,
  type LocalEngineType,
  type LocalInitPhase,
  type LocalSearchEnd,
} from './providers/local-worker-provider';

export type { LocalEngineType, LocalInitPhase } from './providers/local-worker-provider';

type EvaluationListener = (evalResult: EngineEvaluation) => void;
type StatusListener = (status: EngineStatus, error?: string) => void;

/**
 * Progress of an engine switch, as published to the settings dialog.
 *
 * @remarks
 * `phase` is the observable step of the new worker (`null` while the previous one
 * is being asked to stop); `settled` is false while the switch may still be
 * cancelled, and `failed` tells that the previous engine kept the hand.
 */
export interface EngineSwitchState {
  /** Identifies one switch; a stale id belongs to a cancelled or replaced switch. */
  readonly id: number;
  readonly phase: LocalInitPhase | null;
  readonly settled: boolean;
  readonly failed: boolean;
}

type SwitchListener = (state: EngineSwitchState | null) => void;
type SettingsListener = (settings: EngineSettings) => void;
type BestMoveListener = (bestMove: string, ponderMove?: string) => void;

type UciResponseSource = LocalEngineType | 'fallback' | 'chessdb' | 'custom-api' | 'unknown';

interface UciSearchContext {
  id: number;
  fen: string;
  source: UciResponseSource;
  stopped: boolean;
}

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

/**
 * Number of completed analyses {@link EngineService} remembers so that
 * {@link EngineService.evaluate} does not search those positions again.
 *
 * @remarks
 * One entry per position, each holding one {@link EngineEvaluation} (a few
 * kilobytes with its principal variations). When the limit is reached the oldest
 * entry is dropped, and that position is simply searched again on its next visit.
 */
export const COMPLETED_ANALYSIS_CAPACITY = 2000;

/**
 * Resolves whether the current engine configuration targets a local WASM engine
 * ('fairy-stockfish-hce' or 'fairy-stockfish-nnue') or a cloud engine (returns null for ChessDB and Custom REST API).
 *
 * @param engineMode Configured engine mode.
 * @param model Legacy model identifier used when no engine mode is supplied.
 * @returns The local worker variant, or `null` for a remote engine mode.
 */
export function resolveLocalEngineTarget(
  engineMode?: string,
  model?: string,
): LocalEngineType | null {
  if (engineMode === 'chessdb' || engineMode === 'custom-api') {
    return null;
  }
  if (engineMode === 'fairy-stockfish-nnue') {
    return 'fairy-stockfish-nnue';
  }
  if (engineMode === 'fairy-stockfish-hce') {
    return 'fairy-stockfish-hce';
  }
  if (model === 'stockfish-classic-hce') {
    return 'fairy-stockfish-hce';
  }
  if (model === 'stockfish-nnue-full') {
    return 'fairy-stockfish-nnue';
  }
  return 'fairy-stockfish-hce';
}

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
    onHandshakeLine: (engine, line) => this.logUciHandshakeLine(line, engine),
    onFailure: (engine, search) => this.handleWorkerFailure(engine, search),
    onCommand: (engine, command) => this.logUciCommand(command, engine),
    onSearchCommand: (command) => this.sendCommand(command),
    onInitPhase: (engine, phase) => this.handleInitPhase(engine, phase),
    onSearchFinished: (superseded) => {
      // A replacement (including a cloud request) now owns this flag.
      if (!superseded) this.isCalculating = false;
    },
    getStatus: () => this.status,
  });
  private status: EngineStatus = 'uninitialized';
  /** Switch being carried out; `null` when none is waiting. */
  private switch: EngineSwitchState | null = null;
  /** Build that served before the switch in progress. */
  private switchFrom: LocalEngineType | null = null;
  private switchListeners: Set<SwitchListener> = new Set();
  private nextSwitchId = 0;
  private currentFen: string | null = null;
  private currentTurn: PieceColor = 'red';
  private currentEvaluation: EngineEvaluation | null = null;
  private evalListeners: Set<EvaluationListener> = new Set();
  private statusListeners: Set<StatusListener> = new Set();
  private settingsListeners: Set<SettingsListener> = new Set();
  private bestMoveListeners: Set<BestMoveListener> = new Set();
  private isCalculating = false;
  private evaluationRequestId = 0;
  // Analysis that may still run until its own depth or time limit. It is marked
  // as interrupted as soon as anything stops it.
  private analysisInFlight: { fen: string; interrupted: boolean } | null = null;
  // Final evaluation of every analysis that ran to its own limit under the
  // current settings, by FEN, oldest first. See `evaluate`.
  private completedAnalyses: Map<string, EngineEvaluation> = new Map();
  // Development-only response contexts, not the worker queue (owned by localWorkers).
  private nextUciSearchId = 0;
  private activeUciSearch: UciSearchContext | null = null;
  private pendingLocalSearches: Map<LocalEngineType, UciSearchContext[]> = new Map();
  private useFallback = false;
  private fallbackListeners: Set<(isFallback: boolean) => void> = new Set();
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
    this.evalListeners.add(listener);
    if (this.currentEvaluation) {
      listener(this.currentEvaluation);
    }
    return () => this.evalListeners.delete(listener);
  }

  public onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => this.statusListeners.delete(listener);
  }

  public onSettingsChange(listener: SettingsListener): () => void {
    this.settingsListeners.add(listener);
    listener(this.getSettings());
    return () => this.settingsListeners.delete(listener);
  }

  public onBestMove(listener: BestMoveListener): () => void {
    this.bestMoveListeners.add(listener);
    return () => this.bestMoveListeners.delete(listener);
  }

  public isFallbackMode(): boolean {
    return this.useFallback;
  }

  public onFallbackChange(listener: (isFallback: boolean) => void): () => void {
    this.fallbackListeners.add(listener);
    listener(this.useFallback);
    return () => this.fallbackListeners.delete(listener);
  }

  public setFallback(value: boolean) {
    if (this.useFallback !== value) {
      this.useFallback = value;
      if (value) this.localWorkers.releaseReadyWaiters();
      for (const l of this.fallbackListeners) {
        l(value);
      }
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
    this.switchListeners.add(listener);
    listener(this.switch);
    return () => this.switchListeners.delete(listener);
  }

  /** The switch in progress, or `null`. */
  public getSwitchState(): EngineSwitchState | null {
    return this.switch;
  }

  private publishSwitch(state: EngineSwitchState | null): void {
    this.switch = state;
    for (const listener of this.switchListeners) listener(state);
  }

  private handleInitPhase(engine: LocalEngineType, phase: LocalInitPhase | null): void {
    if (!this.switch || this.localWorkers.activeEngine !== engine) return;
    this.publishSwitch({ ...this.switch, phase });
  }

  /**
   * Makes `target` the build that answers, without ever leaving the application
   * without an engine.
   *
   * @param target Build to load and use.
   * @returns Whether the switch succeeded; on failure the previous engine still
   * answers and a fallback notice has been published.
   * @remarks
   * The order is fixed by what the user keeps seeing: stop the running search,
   * wait for its `bestmove`, load the new worker, and only then destroy the old
   * one. Destroying first would leave nothing to analyse with if the new binary
   * failed to load, and would drop the answer of the search being stopped.
   *
   * While the switch is unsettled, {@link EngineService.getSwitchState} reports it
   * so that the settings dialog can offer to abandon it; abandoning keeps the
   * previous engine, which is still alive for exactly this reason.
   */
  private async switchTo(target: LocalEngineType, id: number): Promise<boolean> {
    const previous = this.localWorkers.activeEngine;
    this.switchFrom = previous;
    this.localWorkers.select(target);

    const ready = await this.localWorkers.waitUntilReady();
    // Cancelled or replaced meanwhile: the caller that settled the switch owns the
    // outcome, and a cancelled switch must never fall back.
    if (this.switch?.id !== id || this.switch.settled) return false;

    if (!ready) {
      if (this.localWorkers.activeEngine === target) this.localWorkers.deactivate();
      if (previous) this.localWorkers.select(previous);
      this.publishSwitch({ id, phase: null, settled: true, failed: true });
      this.setFallback(true);
      this.setStatus('ready');
      return false;
    }

    this.applyUciOptions();
    this.localWorkers.evictOtherThan(target);
    this.publishSwitch(null);
    this.setStatus('ready');
    return true;
  }

  /**
   * Abandons the switch in progress: the previous engine keeps serving.
   *
   * @returns Whether a switch was abandoned.
   * @remarks
   * Nothing is destroyed here. The new worker, if it was already loading, is
   * retired once it finishes loading (or at once if it already had), so cancelling
   * never leaves a half-loaded engine behind.
   */
  public cancelSwitch(): boolean {
    const current = this.switch;
    if (!current || current.settled) return false;

    const target = this.localWorkers.activeEngine;
    this.publishSwitch({ ...current, settled: true });
    if (!target) return true;

    // The previous build is the one the app had before this switch started.
    const previous = this.switchPreviousEngine;
    if (previous && this.localWorkers.has(previous)) {
      this.localWorkers.select(previous);
      this.localWorkers.evictWhenIdle(target);
    }
    return true;
  }

  /** The engine that served before the switch in progress, if any. */
  private get switchPreviousEngine(): LocalEngineType | null {
    return this.switchFrom;
  }

  private setStatus(status: EngineStatus, error?: string) {
    this.status = status;
    for (const l of this.statusListeners) {
      l(status, error);
    }
  }

  private notifyEval(evalResult: EngineEvaluation) {
    this.currentEvaluation = evalResult;
    for (const l of this.evalListeners) {
      l(evalResult);
    }
  }

  private notifySettings() {
    const current = this.getSettings();
    for (const l of this.settingsListeners) {
      l(current);
    }
  }

  /**
   * Apply current settings to Stockfish via UCI commands
   */
  public applyUciOptions() {
    if (!this.worker || this.useFallback) return;
    const activeEngine = this.localWorkers.activeEngine;
    if (!activeEngine || !this.localWorkers.canApplyOptions(activeEngine)) return;

    // 1. MultiPV
    this.sendCommand(`setoption name MultiPV value ${this.settings.multiPv}`);

    // 4-5. Threads and Hash, bounded on phones to protect memory and battery.
    const resources = resolveEffectiveEngineResources(
      this.settings.threads,
      this.settings.hashSizeMb,
    );
    this.sendCommand(`setoption name Threads value ${resources.threads}`);
    this.sendCommand(`setoption name Hash value ${resources.hashSizeMb}`);

    // 6. Mode / NNUE
    const isNnue =
      this.settings.engineMode === 'fairy-stockfish-nnue' ||
      (this.settings.engineMode !== 'fairy-stockfish-hce' &&
        this.settings.model !== 'stockfish-classic-hce');

    if (isNnue) {
      this.sendCommand('setoption name Use NNUE value true');
    } else {
      this.sendCommand('setoption name Use NNUE value false');
    }
  }

  private async waitForLocalEngineReady(): Promise<boolean> {
    if (this.useFallback) return false;
    if (!this.localWorkers.activeEngine || !this.worker) await this.init();
    if (this.useFallback) return false;
    return this.localWorkers.waitUntilReady();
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

    return this.getSettings();
  }

  /**
   * Starts a switch, stopping the running search first.
   *
   * @param target Build to load and use.
   * @returns The switch id, which {@link EngineService.cancelSwitch} and the
   * progress listeners use.
   * @remarks
   * The returned promise resolves once the switch settled; nothing awaits it here
   * because settings are saved synchronously and the previous engine keeps
   * answering until the new one is ready.
   */
  private startSwitch(target: LocalEngineType): number {
    const id = ++this.nextSwitchId;
    this.publishSwitch({ id, phase: null, settled: false, failed: false });
    // Stopping asks the worker that received `go` to answer before it retires.
    this.stop();
    void this.switchTo(target, id);
    return id;
  }

  /**
   * Reset all settings to default values
   */
  public resetToDefaults(): EngineSettings {
    this.settings = resetEngineSettings();
    saveEngineSettings(this.settings);
    this.completedAnalyses.clear();
    const nextEngineMode = this.settings.engineMode;

    const nextTarget = resolveLocalEngineTarget(nextEngineMode, this.settings.model);

    if (nextTarget === null) {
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

    if (this.currentFen) {
      this.evaluate(this.currentFen);
    }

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
    this.pendingLocalSearches.delete(engineType);
    if (this.activeUciSearch?.source === engineType) this.activeUciSearch = null;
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

  public sendCommand(cmd: string) {
    if (this.worker && !this.useFallback) {
      const activeEngine = this.localWorkers.activeEngine;
      if (
        (cmd.startsWith('position ') || cmd.startsWith('go ')) &&
        (!activeEngine || !this.localWorkers.isReady(activeEngine))
      ) {
        return;
      }
      this.logUciCommand(cmd, this.getActiveUciSource());
      this.worker.postMessage({ command: cmd });
    }
  }

  public handleUciOutput(line: string, source: UciResponseSource = this.getActiveUciSource()) {
    const activeSearchId = this.activeUciSearch?.id ?? null;
    const responseSearch = line.startsWith('bestmove ') ? this.getResponseSearch(source) : null;
    if (line.startsWith('bestmove ')) {
      this.logUciResponse(line, source, responseSearch, activeSearchId);
    }

    if (!this.currentFen) return;

    // Output of a worker search that was replaced by a newer request describes
    // another position: see beginPositionRequest.
    const isSuperseded =
      (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') &&
      this.localWorkers.isSearchSuperseded(source);

    if (line.startsWith('info ')) {
      if (isSuperseded) return;
      const evaluation = mergeUciInfo(
        line,
        this.currentFen,
        this.currentTurn,
        this.currentEvaluation,
        this.multiPvLines,
      );
      if (evaluation) this.notifyEval(evaluation);
    } else if (line.startsWith('bestmove ')) {
      if (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') {
        this.localWorkers.completeSearch(source);
      } else {
        this.isCalculating = false;
      }
      const best = parseBestmoveLine(line);
      if (best) {
        this.notifyBestMove(best.bestMove, best.ponderMove);

        // Best-move listeners above are still notified, but a superseded search
        // must not complete the evaluation of the position that replaced it.
        if (this.currentEvaluation && !isSuperseded) {
          const updated: EngineEvaluation = {
            ...this.currentEvaluation,
            bestMove: best.bestMove,
            ponderMove: best.ponderMove,
            isSearching: false,
          };
          this.notifyEval(updated);
          this.rememberIfCompleted(updated);
        }
      }
    }
  }

  private notifyBestMove(bestMove: string, ponderMove?: string): void {
    for (const listener of this.bestMoveListeners) {
      try {
        listener(bestMove, ponderMove);
      } catch (err) {
        console.error('Error in bestMove listener:', err);
      }
    }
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

    if (
      !this.completedAnalyses.has(evaluation.fen) &&
      this.completedAnalyses.size >= COMPLETED_ANALYSIS_CAPACITY
    ) {
      const oldest = this.completedAnalyses.keys().next();
      if (!oldest.done) this.completedAnalyses.delete(oldest.value);
    }
    this.completedAnalyses.set(evaluation.fen, evaluation);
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
    if (this.localWorkers.stopSearch() && this.activeUciSearch) {
      this.activeUciSearch.stopped = true;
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
    this.activeUciSearch = null;
    this.pendingLocalSearches.clear();
    this.isCalculating = false;
    this.analysisInFlight = null;
    this.setStatus('uninitialized');
    return true;
  }

  private isUciDebugEnabled(): boolean {
    return uciDebugLog.isEnabled();
  }

  private getActiveUciSource(): UciResponseSource {
    if (this.useFallback) return 'fallback';
    return (
      this.localWorkers.activeEngine ??
      (this.localWorkers.has('fairy-stockfish-hce')
        ? 'fairy-stockfish-hce'
        : this.localWorkers.has('fairy-stockfish-nnue')
          ? 'fairy-stockfish-nnue'
          : 'unknown')
    );
  }

  private getUciEngineName(source: UciResponseSource): string {
    switch (source) {
      case 'fairy-stockfish-hce':
        return 'Fairy-Stockfish HCE';
      case 'fairy-stockfish-nnue':
        return 'Fairy-Stockfish NNUE';
      case 'fallback':
        return 'Xiangqi Forge fallback';
      case 'chessdb':
        return 'ChessDB';
      case 'custom-api':
        return 'Custom engine API';
      case 'unknown':
        return 'Unknown engine';
    }
  }

  private logUciCommand(command: string, source: UciResponseSource): void {
    if (!this.isUciDebugEnabled()) return;

    this.recordUciDebugEvent({
      direction: 'sent',
      engine: this.getUciEngineName(source),
      searchId: this.activeUciSearch?.id ?? null,
      command,
    });
  }

  private logUciHandshakeLine(line: string, source: LocalEngineType): void {
    if (!this.isUciDebugEnabled()) return;
    if (
      line !== 'uciok' &&
      line !== 'readyok' &&
      !line.startsWith('id name ') &&
      !line.startsWith('option name UCI_Variant ')
    ) {
      return;
    }

    this.recordUciDebugEvent({
      direction: 'received',
      engine: this.getUciEngineName(source),
      handshake: line,
    });
  }

  private logUciResponse(
    line: string,
    source: UciResponseSource,
    responseSearch: UciSearchContext | null,
    activeSearchId: number | null,
  ): void {
    if (!this.isUciDebugEnabled()) return;

    this.recordUciDebugEvent({
      direction: 'received',
      engine: this.getUciEngineName(source),
      searchId: responseSearch?.id ?? null,
      activeSearchId,
      stoppedSearch: responseSearch?.stopped ?? false,
      possiblyStale:
        responseSearch !== null && activeSearchId !== null && responseSearch.id !== activeSearchId,
      fen: responseSearch?.fen ?? this.activeUciSearch?.fen ?? null,
      response: line,
    });
  }

  private recordUciDebugEvent(event: Omit<UciDebugEvent, 'timestamp'>): void {
    uciDebugLog.record(event);
  }

  private beginUciSearch(fen: string, source: UciResponseSource): void {
    if (!this.isUciDebugEnabled()) return;

    const search: UciSearchContext = {
      id: ++this.nextUciSearchId,
      fen,
      source,
      stopped: false,
    };
    this.activeUciSearch = search;

    if (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') {
      const pending = this.pendingLocalSearches.get(source) ?? [];
      pending.push(search);
      this.pendingLocalSearches.set(source, pending);
    }
  }

  private getResponseSearch(source: UciResponseSource): UciSearchContext | null {
    if (!this.isUciDebugEnabled()) return null;

    if (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') {
      const pending = this.pendingLocalSearches.get(source);
      const search = pending?.shift() ?? null;
      if (pending?.length === 0) {
        this.pendingLocalSearches.delete(source);
      }
      if (search?.id === this.activeUciSearch?.id) {
        this.activeUciSearch = null;
      }
      return search;
    }

    if (this.activeUciSearch?.source === source) {
      const search = this.activeUciSearch;
      this.activeUciSearch = null;
      return search;
    }
    return null;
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
      void this.startProviderEvaluation(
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
      void this.startProviderEvaluation(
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
      this.analysisInFlight = null;
      this.isCalculating = true;
      this.beginUciSearch(fen, 'fallback');
      runFallbackSearch(
        fen,
        (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
        (bestLine) => this.handleUciOutput(bestLine, 'fallback'),
      );
      return;
    }

    void this.startLocalEvaluation(fen, targetDepth, timeLimitMs, requestId);
  }

  private async startLocalEvaluation(
    fen: string,
    depth: number,
    timeLimitMs: number,
    requestId: number,
  ): Promise<void> {
    const ready = await this.waitForLocalEngineReady();
    if (requestId !== this.evaluationRequestId || this.currentFen !== fen) return;

    await this.localWorkers.waitForSearchCompletion();
    if (requestId !== this.evaluationRequestId || this.currentFen !== fen) return;

    if (!ready || this.useFallback || !this.worker) {
      this.analysisInFlight = null;
      this.isCalculating = true;
      this.beginUciSearch(fen, 'fallback');
      runFallbackSearch(
        fen,
        (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
        (bestLine) => this.handleUciOutput(bestLine, 'fallback'),
      );
      return;
    }

    let goCommand: string;
    if (depth > 0 && timeLimitMs > 0) {
      goCommand = `go depth ${depth} movetime ${timeLimitMs}`;
    } else if (depth > 0) {
      goCommand = `go depth ${depth}`;
    } else if (timeLimitMs > 0) {
      goCommand = `go movetime ${timeLimitMs}`;
    } else {
      goCommand = 'go infinite';
    }
    this.beginUciSearch(fen, this.getActiveUciSource());
    this.isCalculating = true;
    this.localWorkers.startSearch(fen, goCommand);
  }

  private async startProviderEvaluation(
    provider: AnalysisProvider,
    fen: string,
    depth: number,
    timeLimitMs: number,
    requestId: number,
  ): Promise<void> {
    this.beginUciSearch(fen, provider.name);
    this.activeRemoteProvider = provider;
    // Checking only FEN is insufficient: stop, a same-FEN retry, or a provider
    // switch can all leave an old fetch/body promise that ignores AbortSignal.
    const isCurrentRequest = () =>
      this.activeRemoteProvider === provider &&
      this.evaluationRequestId === requestId &&
      this.currentFen === fen;

    try {
      const result = await provider.evaluate(fen, {
        turn: this.currentTurn,
        settings: this.getSettings(),
        depth,
        timeLimitMs,
        previousEvaluation: this.currentEvaluation,
        onProgress: (progress) => {
          if (isCurrentRequest() && progress.fen === fen) this.notifyEval(progress);
        },
        onBestMove: (bestMove, ponderMove) => {
          if (!isCurrentRequest()) return;
          const line = `bestmove ${bestMove}${ponderMove ? ` ponder ${ponderMove}` : ''}`;
          const activeSearchId = this.activeUciSearch?.id ?? null;
          const responseSearch = this.getResponseSearch(provider.name);
          this.logUciResponse(line, provider.name, responseSearch, activeSearchId);
          this.isCalculating = false;
          this.notifyBestMove(bestMove, ponderMove);
        },
      });

      if (!isCurrentRequest() || result.fen !== fen || result.isSearching) return;
      if (this.currentEvaluation) {
        this.notifyEval(result);
        this.rememberIfCompleted(result);
      }
    } catch (error) {
      if (!isCurrentRequest()) return;
      // Malformed/empty API data is a non-result, not a network failure. A
      // cancelled search cannot start a substitute search or populate the cache.
      if (error instanceof NoProviderEvaluationError || error instanceof ProviderCancelledError)
        return;
      this.fallbackToLocalEvaluation(fen, depth);
    } finally {
      if (isCurrentRequest()) this.activeRemoteProvider = null;
    }
  }

  private fallbackToLocalEvaluation(fen: string, depth: number) {
    // The configured provider did not answer: what follows is a substitute, to be
    // asked again from the provider on the next visit.
    this.analysisInFlight = null;
    if (this.isCalculating && this.currentFen === fen) {
      if (this.worker && !this.useFallback) {
        void this.startLocalEvaluation(fen, depth > 0 ? depth : 18, 0, this.evaluationRequestId);
      } else {
        this.isCalculating = true;
        this.beginUciSearch(fen, 'fallback');
        runFallbackSearch(
          fen,
          (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
          (bestLine) => this.handleUciOutput(bestLine, 'fallback'),
        );
      }
    }
  }

  /**
   * Cleanly tear down all pooled workers, listeners, and search states
   */
  public terminate() {
    this.stop();
    this.evaluationRequestId++;
    this.localWorkers.terminate();
    this.activeUciSearch = null;
    this.pendingLocalSearches.clear();
    this.setStatus('uninitialized');
    this.evalListeners.clear();
    this.statusListeners.clear();
    this.settingsListeners.clear();
    this.multiPvLines.clear();
    this.analysisInFlight = null;
    this.completedAnalyses.clear();
  }
}

// Global engine singleton instance
export const engineService = new EngineService();
