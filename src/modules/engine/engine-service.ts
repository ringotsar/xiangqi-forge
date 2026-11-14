/**
 * Coordinates local UCI workers, remote analysis providers, and fallback search.
 *
 * @remarks
 * This is the engine boundary: worker messaging, network requests, settings, and
 * failure fallback live here; UI components consume its typed events and methods.
 *
 * @packageDocumentation
 */
import { z } from 'zod';
import { EngineEvaluation, EngineOptions, EnginePvInfo, EngineStatus } from './types';
import { parseBestmoveLine, parseUciInfoLine, parseChessDbResponse } from './parser';
import { runFallbackSearch } from './fallback-evaluator';
import { PieceColor } from '../xiangqi-core/types';
import { parseFen } from '../xiangqi-core/board';
import {
  EngineSettings,
  loadEngineSettings,
  saveEngineSettings,
  resetEngineSettings,
  normalizeEngineSettings,
} from './settings';
import {
  buildSafeChessDbUrl,
  buildSafeRemoteEvaluateUrl,
  SAFE_FEN_REGEX,
  SAFE_CHESSDB_URL_REGEX,
  SAFE_REMOTE_EVALUATE_URL_REGEX,
} from './safe-url';

const RemoteEvaluationResponseSchema = z.object({
  infoLines: z.array(z.string()).optional(),
  bestmove: z.string().optional(),
});

type EvaluationListener = (evalResult: EngineEvaluation) => void;
type StatusListener = (status: EngineStatus, error?: string) => void;
type SettingsListener = (settings: EngineSettings) => void;
type BestMoveListener = (bestMove: string, ponderMove?: string) => void;

/** Identifies the local Fairy-Stockfish WASM worker variant. */
export type LocalEngineType = 'hce' | 'nnue';
type UciResponseSource = LocalEngineType | 'fallback' | 'chessdb' | 'custom-api' | 'unknown';

interface UciSearchContext {
  id: number;
  fen: string;
  source: UciResponseSource;
  stopped: boolean;
}

interface UciDebugEvent {
  timestamp: number;
  direction: 'sent' | 'received' | 'application';
  engine: string;
  searchId?: number | null;
  activeSearchId?: number | null;
  command?: string;
  handshake?: string;
  response?: string;
  fen?: string | null;
  stoppedSearch?: boolean;
  possiblyStale?: boolean;
  move?: string;
}

const UCI_DEBUG_QUERY_PARAMETER = 'debugUci';
const UCI_DEBUG_BUFFER_CAPACITY = 2000;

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
 * ('hce' or 'nnue') or a cloud engine (returns null for ChessDB and Custom REST API).
 *
 * @param engineMode Configured engine mode.
 * @param model Legacy model identifier used when no engine mode is supplied.
 * @returns The local worker variant, or `null` for a remote engine mode.
 */
export function resolveLocalEngineTarget(
  engineMode?: string,
  model?: string
): LocalEngineType | null {
  if (engineMode === 'chessdb' || engineMode === 'custom-api') {
    return null;
  }
  if (engineMode === 'fairy-nnue') {
    return 'nnue';
  }
  if (engineMode === 'fairy-hce') {
    return 'hce';
  }
  if (model === 'stockfish-classic-hce') {
    return 'hce';
  }
  if (model === 'stockfish-nnue-full') {
    return 'nnue';
  }
  return 'hce';
}

/**
 * Coordinates local UCI workers, remote analysis providers, and fallback evaluation.
 *
 * @remarks
 * At most one long-lived worker is retained for each local variant. Worker failures
 * switch analysis to the in-browser fallback evaluator.
 */
export class EngineService {
  // Pool of long-lived Web Workers (at most 1 instance per local engine type)
  private workers: Map<LocalEngineType, Worker> = new Map();
  private workerReady: Map<LocalEngineType, boolean> = new Map();
  private uciReady: Map<LocalEngineType, boolean> = new Map();
  private uciInitializationPhase: Map<LocalEngineType, 'waiting-uciok' | 'waiting-readyok'> = new Map();
  private uciReadyWaiters: Map<LocalEngineType, Array<(ready: boolean) => void>> = new Map();
  private activeWorkerEngine: LocalEngineType | null = null;
  private status: EngineStatus = 'uninitialized';
  private currentFen: string | null = null;
  private currentTurn: PieceColor = 'red';
  private currentEvaluation: EngineEvaluation | null = null;
  private evalListeners: Set<EvaluationListener> = new Set();
  private statusListeners: Set<StatusListener> = new Set();
  private settingsListeners: Set<SettingsListener> = new Set();
  private bestMoveListeners: Set<BestMoveListener> = new Set();
  private isCalculating = false;
  private isAiMoveActive = false;
  private aiMoveRequestId = 0;
  private evaluationRequestId = 0;
  private workerSearchCompletion: Promise<void> | null = null;
  private resolveWorkerSearchCompletion: (() => void) | null = null;
  // True while the worker is still running a search whose position is no longer
  // the requested one; its remaining output must not be published as evaluations.
  private workerSearchSuperseded = false;
  // Engine whose worker runs the in-flight search. It differs from
  // `activeWorkerEngine` once the user selects another engine mid-search.
  private workerSearchEngine: LocalEngineType | null = null;
  // Analysis that may still run until its own depth or time limit. It is marked
  // as interrupted as soon as anything stops it, an AI move request included.
  private analysisInFlight: { fen: string; interrupted: boolean } | null = null;
  // Final evaluation of every analysis that ran to its own limit under the
  // current settings, by FEN, oldest first. See `evaluate`.
  private completedAnalyses: Map<string, EngineEvaluation> = new Map();
  // Local engines last told to play below full strength by an AI move request.
  private weakenedEngines: Set<LocalEngineType> = new Set();
  private nextUciSearchId = 0;
  private activeUciSearch: UciSearchContext | null = null;
  private pendingLocalSearches: Map<LocalEngineType, UciSearchContext[]> = new Map();
  private uciDebugBuffer: UciDebugEvent[] = [];
  private uciDebugBufferNext = 0;
  private uciDebugBufferCount = 0;
  private uciDebugFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private useFallback = false;
  private fallbackListeners: Set<(isFallback: boolean) => void> = new Set();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private remoteAbortController: AbortController | null = null;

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
    return this.activeWorkerEngine;
  }

  /**
   * Reference to the currently active Worker instance (or mocked worker in unit tests).
   */
  public get worker(): Worker | null {
    if (this.activeWorkerEngine) {
      return this.workers.get(this.activeWorkerEngine) ?? null;
    }
    return this.workers.get('hce') ?? this.workers.get('nnue') ?? null;
  }

  public set worker(w: Worker | null) {
    if (w) {
      const target = this.activeWorkerEngine ?? 'hce';
      this.activeWorkerEngine = target;
      this.workers.set(target, w);
      this.workerReady.set(target, true);
      this.uciReady.set(target, true);
      this.resolveUciReadyWaiters(target, true);
    } else {
      if (this.activeWorkerEngine) {
        this.workers.delete(this.activeWorkerEngine);
        this.workerReady.delete(this.activeWorkerEngine);
        this.uciReady.delete(this.activeWorkerEngine);
      } else {
        this.workers.clear();
        this.workerReady.clear();
        this.uciReady.clear();
      }
    }
  }

  /**
   * Total number of cached Worker instances currently in the pool.
   * Capped to at most 2 ('hce' and 'nnue').
   */
  public getWorkerPoolSize(): number {
    return this.workers.size;
  }

  public getSettings(): EngineSettings {
    return { ...this.settings };
  }

  public getCurrentEvaluation(): EngineEvaluation | null {
    return this.currentEvaluation;
  }

  public isAiSearching(): boolean {
    return this.isAiMoveActive;
  }

  public cancelAiMove() {
    this.stop(true);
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
      if (value) {
        for (const engineType of this.uciReadyWaiters.keys()) {
          this.resolveUciReadyWaiters(engineType, false);
        }
      }
      for (const l of this.fallbackListeners) {
        l(value);
      }
    }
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
    const activeEngine = this.activeWorkerEngine;
    if (!activeEngine) return;
    const phase = this.uciInitializationPhase.get(activeEngine);
    if (!this.uciReady.get(activeEngine) && phase !== 'waiting-readyok') return;

    // 1. MultiPV
    this.sendCommand(`setoption name MultiPV value ${this.settings.multiPv}`);

    // 4. Threads
    this.sendCommand(`setoption name Threads value ${this.settings.threads}`);

    // 5. Hash Size
    this.sendCommand(`setoption name Hash value ${this.settings.hashSizeMb}`);

    // 6. Mode / NNUE
    const isNnue =
      this.settings.engineMode === 'fairy-nnue' ||
      (this.settings.engineMode !== 'fairy-hce' && this.settings.model !== 'stockfish-classic-hce');

    if (isNnue) {
      this.sendCommand('setoption name Use NNUE value true');
    } else {
      this.sendCommand('setoption name Use NNUE value false');
    }

    // Reset Skill Level to full strength for standard analysis
    this.sendCommand('setoption name Skill Level value 20');
    this.weakenedEngines.delete(activeEngine);
  }

  /**
   * Gives the active local engine its full strength back before an analysis.
   *
   * @remarks
   * An AI move request lowers `Skill Level` on the engine it uses, and that option
   * stays in force for every later search. Left as is, the analysis that follows
   * runs on a handicapped engine: it explores several lines instead of one and
   * reaches a given depth several times later. Must be called while the engine is
   * idle, since UCI options may not change during a search.
   */
  private restoreFullStrength(): void {
    const engine = this.activeWorkerEngine;
    if (!engine || !this.weakenedEngines.has(engine)) return;
    this.sendCommand('setoption name Skill Level value 20');
    this.weakenedEngines.delete(engine);
  }

  private sendWorkerCommand(engineType: LocalEngineType, command: string): void {
    const worker = this.workers.get(engineType);
    if (!worker) return;

    this.logUciCommand(command, engineType);
    worker.postMessage({ command });
  }

  private startUciInitialization(engineType: LocalEngineType): void {
    if (this.uciReady.get(engineType) || this.uciInitializationPhase.has(engineType)) return;

    this.uciInitializationPhase.set(engineType, 'waiting-uciok');
    this.sendWorkerCommand(engineType, 'uci');
  }

  private handleUciHandshake(engineType: LocalEngineType, line: string): void {
    const phase = this.uciInitializationPhase.get(engineType);
    if (line === 'uciok' && phase === 'waiting-uciok') {
      this.uciInitializationPhase.set(engineType, 'waiting-readyok');
      this.sendWorkerCommand(engineType, 'setoption name UCI_Variant value xiangqi');
      this.applyUciOptions();
      this.sendWorkerCommand(engineType, 'isready');
      return;
    }

    if (line === 'readyok' && phase === 'waiting-readyok') {
      this.uciInitializationPhase.delete(engineType);
      this.uciReady.set(engineType, true);
      this.resolveUciReadyWaiters(engineType, true);
      this.setStatus('ready');
      if (this.currentFen && !this.isAiMoveActive) {
        this.evaluate(this.currentFen);
      }
    }
  }

  private resolveUciReadyWaiters(engineType: LocalEngineType, ready: boolean): void {
    const waiters = this.uciReadyWaiters.get(engineType) ?? [];
    this.uciReadyWaiters.set(engineType, []);
    for (const resolve of waiters) resolve(ready);
  }

  private async waitForLocalEngineReady(): Promise<boolean> {
    if (this.useFallback) return false;
    if (!this.activeWorkerEngine || !this.worker) {
      await this.init();
    }
    if (this.useFallback) return false;

    const engineType = this.activeWorkerEngine;
    if (!engineType || !this.workers.has(engineType)) return false;
    if (this.uciReady.get(engineType)) return true;

    if (this.workerReady.get(engineType)) {
      this.startUciInitialization(engineType);
    }

    return new Promise<boolean>((resolve) => {
      const waiters = this.uciReadyWaiters.get(engineType) ?? [];
      waiters.push(resolve);
      this.uciReadyWaiters.set(engineType, waiters);
    });
  }

  private startWorkerSearch(fen: string, goCommand: string): void {
    const source = this.getActiveUciSource();
    this.beginUciSearch(fen, source);
    this.isCalculating = true;
    this.workerSearchSuperseded = false;
    this.workerSearchEngine = this.activeWorkerEngine;
    this.workerSearchCompletion = new Promise<void>((resolve) => {
      this.resolveWorkerSearchCompletion = resolve;
    });
    this.sendCommand(`position fen ${fen}`);
    this.sendCommand(goCommand);
  }

  private finishWorkerSearch(): void {
    // A superseded search ends while its replacement is pending or already running
    // (possibly on a cloud provider): that request owns the flag from now on.
    if (!this.workerSearchSuperseded) {
      this.isCalculating = false;
    }
    this.workerSearchSuperseded = false;
    this.workerSearchEngine = null;
    const resolve = this.resolveWorkerSearchCompletion;
    this.resolveWorkerSearchCompletion = null;
    this.workerSearchCompletion = null;
    resolve?.();
  }

  private waitForWorkerSearchCompletion(): Promise<void> {
    return this.workerSearchCompletion ?? Promise.resolve();
  }

  /**
   * Asks the worker that runs the in-flight search to stop it.
   *
   * @remarks
   * The command goes to the worker that received the `go`, which is no longer the
   * active one after an engine switch. That worker stays listened to until its
   * `bestmove` (see {@link routeWorkerOutput}), which is what releases
   * {@link waitForWorkerSearchCompletion}.
   */
  private stopWorkerSearch(): void {
    if (!this.workerSearchCompletion) return;

    if (this.workerSearchEngine && !this.useFallback) {
      this.sendWorkerCommand(this.workerSearchEngine, 'stop');
    } else {
      this.sendCommand('stop');
    }
    if (this.activeUciSearch) {
      this.activeUciSearch.stopped = true;
    }
  }

  /**
   * Dispatches one line of UCI output according to the worker that produced it.
   *
   * @remarks
   * The active engine drives the handshake and the analysis. A worker that is no
   * longer active is still heard while it owns the in-flight search: the service
   * runs one search at a time and waits for the `bestmove` of the previous one, so
   * dropping that line would block every later search.
   */
  private routeWorkerOutput(engineType: LocalEngineType, line: string): void {
    if (this.activeWorkerEngine === engineType) {
      this.logUciHandshakeLine(line, engineType);
      this.handleUciHandshake(engineType, line);
      this.handleUciOutput(line, engineType);
    } else if (this.workerSearchEngine === engineType) {
      this.handleUciOutput(line, engineType);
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
    if (this.workerSearchCompletion) {
      this.workerSearchSuperseded = true;
    }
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
          ? 'fairy-hce'
          : 'fairy-nnue'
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
      this.stop(false);
      this.activeWorkerEngine = null;
      this.setStatus('ready');
    } else if (this.activeWorkerEngine !== nextTarget || !this.workers.has(nextTarget)) {
      this.stop(false);
      this.switchOrSpawnWorker(nextTarget);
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
   * Reset all settings to default values
   */
  public resetToDefaults(): EngineSettings {
    this.settings = resetEngineSettings();
    saveEngineSettings(this.settings);
    this.completedAnalyses.clear();
    const nextEngineMode = this.settings.engineMode;

    const nextTarget = resolveLocalEngineTarget(nextEngineMode, this.settings.model);

    if (nextTarget === null) {
      this.stop(false);
      this.activeWorkerEngine = null;
      this.setStatus('ready');
    } else if (this.activeWorkerEngine !== nextTarget || !this.workers.has(nextTarget)) {
      this.stop(false);
      this.switchOrSpawnWorker(nextTarget);
    } else {
      this.applyUciOptions();
    }

    this.notifySettings();

    if (this.currentFen) {
      this.evaluate(this.currentFen);
    }

    return this.getSettings();
  }

  /**
   * Select a worker from the pool or spawn it once if not already instantiated.
   * Ensures at most 1 worker instance exists per engine type ('hce' and 'nnue').
   */
  private switchOrSpawnWorker(engineType: LocalEngineType) {
    this.activeWorkerEngine = engineType;

    // Check if running in browser or unit test environment
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      const anyMock = this.workers.get('hce') ?? this.workers.get('nnue');
      if (anyMock) {
        this.workers.set(engineType, anyMock);
        this.workerReady.set(engineType, true);
        this.uciReady.set(engineType, true);
        this.applyUciOptions();
      } else {
        this.setFallback(true);
        this.setStatus('ready');
      }
      return;
    }

    // Reuse existing pooled worker if already spawned and ready
    const existingWorker = this.workers.get(engineType);
    if (existingWorker && this.uciReady.get(engineType)) {
      this.setStatus('ready');
      this.applyUciOptions();
      return;
    }

    if (existingWorker && this.workerReady.get(engineType)) {
      this.setStatus('loading');
      this.startUciInitialization(engineType);
      return;
    }

    // If worker exists but still loading WASM, maintain loading state
    if (existingWorker && !this.workerReady.get(engineType)) {
      this.setStatus('loading');
      return;
    }

    this.setStatus('loading');

    try {
      const worker = new Worker(`/engine/engine-worker.js?engine=${engineType}`);
      this.workers.set(engineType, worker);
      this.workerReady.set(engineType, false);
      this.uciReady.set(engineType, false);
      this.uciReadyWaiters.set(engineType, []);

      worker.onmessage = (event) => {
        const data = event.data;
        if (!data) return;

        if (data.type === 'ready') {
          this.workerReady.set(engineType, true);
          if (this.activeWorkerEngine === engineType) {
            this.startUciInitialization(engineType);
          }
        } else if (data.type === 'error') {
          console.warn(`[Xiangqi Forge Engine] Worker (${engineType}) error, switching to heuristic fallback:`, data.error);
          this.resolveUciReadyWaiters(engineType, false);
          this.setFallback(true);
          this.setStatus('ready');
        } else if (data.type === 'uci') {
          this.routeWorkerOutput(engineType, data.line);
        }
      };

      worker.onerror = (err) => {
        err.preventDefault?.();
        console.warn(`[Xiangqi Forge Engine] Worker (${engineType}) failed to load, switching to fallback:`, err);
        this.resolveUciReadyWaiters(engineType, false);
        this.setFallback(true);
        this.setStatus('ready');
      };

      // Fallback timeout if worker takes more than 10s
      setTimeout(() => {
        if (
          this.status === 'loading' &&
          this.activeWorkerEngine === engineType &&
          !this.uciReady.get(engineType)
        ) {
          console.warn(`[Xiangqi Forge Engine] Worker (${engineType}) initialization timeout, switching to fallback`);
          this.resolveUciReadyWaiters(engineType, false);
          this.setFallback(true);
          this.setStatus('ready');
        }
      }, 10000);
    } catch (err) {
      console.warn(`[Xiangqi Forge Engine] Exception creating worker (${engineType}), fallback mode:`, err);
      this.resolveUciReadyWaiters(engineType, false);
      this.setFallback(true);
      this.setStatus('ready');
    }
  }

  /**
   * Initialize the engine worker and send UCI setup commands
   */
  public async init(): Promise<void> {
    if (this.status === 'ready' || this.status === 'loading') return;
    this.setStatus('loading');

    const targetEngine = resolveLocalEngineTarget(
      this.settings.engineMode,
      this.settings.model
    );

    if (!targetEngine) {
      this.setStatus('ready');
      return;
    }

    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.setFallback(true);
      this.setStatus('ready');
      return;
    }

    this.switchOrSpawnWorker(targetEngine);
  }

  public sendCommand(cmd: string) {
    if (this.worker && !this.useFallback) {
      if (
        (cmd.startsWith('position ') || cmd.startsWith('go ')) &&
        (!this.activeWorkerEngine || !this.uciReady.get(this.activeWorkerEngine))
      ) {
        return;
      }
      this.logUciCommand(cmd, this.getActiveUciSource());
      this.worker.postMessage({ command: cmd });
    }
  }

  public handleUciOutput(line: string, source: UciResponseSource = this.getActiveUciSource()) {
    const activeSearchId = this.activeUciSearch?.id ?? null;
    const responseSearch = line.startsWith('bestmove ')
      ? this.getResponseSearch(source)
      : null;
    if (line.startsWith('bestmove ')) {
      this.logUciResponse(line, source, responseSearch, activeSearchId);
    }

    if (!this.currentFen) return;

    // Output of a worker search that was replaced by a newer request describes
    // another position: see beginPositionRequest.
    const isSuperseded =
      this.workerSearchSuperseded && (source === 'hce' || source === 'nnue');

    if (line.startsWith('info ')) {
      if (isSuperseded) return;
      const parsed = parseUciInfoLine(line, this.currentFen, this.currentTurn);
      if (parsed && parsed.score) {
        const mpvIndex = parsed.multipv ?? 1;

        // Store MultiPV line entry
        const linePv: EnginePvInfo = {
          multipv: mpvIndex,
          depth: parsed.depth ?? 0,
          seldepth: parsed.seldepth ?? 0,
          score: parsed.score,
          pvUci: parsed.pvUci ?? [],
          pvMoves: parsed.pvMoves ?? [],
        };
        this.multiPvLines.set(mpvIndex, linePv);

        const sortedLines = Array.from(this.multiPvLines.values()).sort(
          (a, b) => a.multipv - b.multipv
        );

        // Update main evaluation if line 1 or only line
        if (mpvIndex === 1 || !this.currentEvaluation) {
          const fullEval: EngineEvaluation = {
            fen: this.currentFen,
            depth: parsed.depth ?? 0,
            seldepth: parsed.seldepth ?? 0,
            score: parsed.score,
            nps: parsed.nps ?? (this.currentEvaluation?.nps || 0),
            nodes: parsed.nodes ?? (this.currentEvaluation?.nodes || 0),
            timeMs: parsed.timeMs ?? (this.currentEvaluation?.timeMs || 0),
            pvUci: parsed.pvUci ?? [],
            pvMoves: parsed.pvMoves ?? [],
            lines: sortedLines,
            isSearching: true,
          };
          this.notifyEval(fullEval);
        } else {
          // Update lines list in current evaluation
          this.notifyEval({
            ...this.currentEvaluation,
            lines: sortedLines,
          });
        }
      }
    } else if (line.startsWith('bestmove ')) {
      if (source === 'hce' || source === 'nnue') {
        this.finishWorkerSearch();
      } else {
        this.isCalculating = false;
      }
      const best = parseBestmoveLine(line);
      if (best) {
        for (const listener of this.bestMoveListeners) {
          try {
            listener(best.bestMove, best.ponderMove);
          } catch (err) {
            console.error('Error in bestMove listener:', err);
          }
        }

        // Best-move listeners above are still notified so that a cancelled AI
        // request can settle, but a superseded search must not complete the
        // evaluation of the position that replaced it.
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

  /**
   * Remembers the final evaluation of an analysis that ended on its own.
   *
   * @remarks
   * Only an analysis that ran until its configured depth or time limit qualifies:
   * one that was stopped would have gone deeper, and the search of an AI move
   * answers to the difficulty level, not to the analysis settings. Results of the
   * fallback evaluator, and of the local engine standing in for a cloud provider
   * that did not answer, are not remembered either: they are substitutes.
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
   * Stop any current evaluation calculation
   * @param force - If true, cancels even an active AI move calculation
   */
  public stop(force = false) {
    if (!force && this.isAiMoveActive) {
      return;
    }

    if (force) {
      this.aiMoveRequestId++;
      this.evaluationRequestId++;
      this.isAiMoveActive = false;
    }

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    if (this.remoteAbortController) {
      this.remoteAbortController.abort();
      this.remoteAbortController = null;
    }

    if (this.analysisInFlight) {
      this.analysisInFlight.interrupted = true;
    }
    this.stopWorkerSearch();
  }

  private isUciDebugEnabled(): boolean {
    return import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get(UCI_DEBUG_QUERY_PARAMETER) === '1';
  }

  private getActiveUciSource(): UciResponseSource {
    if (this.useFallback) return 'fallback';
    return this.activeWorkerEngine ??
      (this.workers.has('hce') ? 'hce' : this.workers.has('nnue') ? 'nnue' : 'unknown');
  }

  private getUciEngineName(source: UciResponseSource): string {
    switch (source) {
      case 'hce':
        return 'Fairy-Stockfish HCE';
      case 'nnue':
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
    activeSearchId: number | null
  ): void {
    if (!this.isUciDebugEnabled()) return;

    this.recordUciDebugEvent({
      direction: 'received',
      engine: this.getUciEngineName(source),
      searchId: responseSearch?.id ?? null,
      activeSearchId,
      stoppedSearch: responseSearch?.stopped ?? false,
      possiblyStale: responseSearch !== null &&
        activeSearchId !== null &&
        responseSearch.id !== activeSearchId,
      fen: responseSearch?.fen ?? this.activeUciSearch?.fen ?? null,
      response: line,
    });
  }

  private recordUciDebugEvent(event: Omit<UciDebugEvent, 'timestamp'>): void {
    if (!this.isUciDebugEnabled()) return;

    this.uciDebugBuffer[this.uciDebugBufferNext] = {
      ...event,
      timestamp: Date.now(),
    };
    this.uciDebugBufferNext = (this.uciDebugBufferNext + 1) % UCI_DEBUG_BUFFER_CAPACITY;
    this.uciDebugBufferCount = Math.min(this.uciDebugBufferCount + 1, UCI_DEBUG_BUFFER_CAPACITY);
  }

  public reportInvalidAiMove(move: string, fen: string): void {
    if (!this.isUciDebugEnabled()) return;

    this.recordUciDebugEvent({
      direction: 'application',
      engine: 'Xiangqi Forge',
      searchId: this.activeUciSearch?.id ?? null,
      activeSearchId: this.activeUciSearch?.id ?? null,
      fen,
      move,
    });

    if (this.uciDebugFlushTimer !== null) return;
    this.uciDebugFlushTimer = setTimeout(() => {
      this.uciDebugFlushTimer = null;
      this.flushUciDebugLog();
    }, 0);
  }

  private flushUciDebugLog(): void {
    const firstIndex =
      (this.uciDebugBufferNext - this.uciDebugBufferCount + UCI_DEBUG_BUFFER_CAPACITY) %
      UCI_DEBUG_BUFFER_CAPACITY;
    const events: UciDebugEvent[] = [];
    for (let i = 0; i < this.uciDebugBufferCount; i++) {
      const event = this.uciDebugBuffer[(firstIndex + i) % UCI_DEBUG_BUFFER_CAPACITY];
      if (event) events.push(event);
    }

    this.uciDebugBuffer = [];
    this.uciDebugBufferNext = 0;
    this.uciDebugBufferCount = 0;

    if (events.length === 0) return;

    const formattedEvents = events.map(({ timestamp, ...event }) => ({
      time: new Date(timestamp).toISOString(),
      ...event,
    }));
    console.info(
      '[Xiangqi Forge UCI debug dump]',
      JSON.stringify({ events: formattedEvents })
    );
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

    if (source === 'hce' || source === 'nnue') {
      const pending = this.pendingLocalSearches.get(source) ?? [];
      pending.push(search);
      this.pendingLocalSearches.set(source, pending);
    }
  }

  private getResponseSearch(source: UciResponseSource): UciSearchContext | null {
    if (!this.isUciDebugEnabled()) return null;

    if (source === 'hce' || source === 'nnue') {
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
   * Calculate and play an AI move against the user given difficulty parameters
   */
  public requestAiMove(
    fen: string,
    options: {
      skillLevel: number;
      depth: number;
      movetimeMs: number;
    }
  ): Promise<{ uci: string; ponderMove?: string | undefined }> {
    this.stop(true);
    const requestId = ++this.aiMoveRequestId;
    this.evaluationRequestId++;
    this.isAiMoveActive = true;
    this.beginPositionRequest(fen);

    return this.executeAiMoveRequest(fen, options, requestId);
  }

  private async executeAiMoveRequest(
    fen: string,
    options: { skillLevel: number; depth: number; movetimeMs: number },
    requestId: number
  ): Promise<{ uci: string; ponderMove?: string | undefined }> {
    const localEngineReady = await this.waitForLocalEngineReady();
    if (requestId !== this.aiMoveRequestId) return { uci: '' };

    if (!localEngineReady || this.useFallback || !this.worker) {
      return new Promise((resolve) => {
        this.beginUciSearch(fen, 'fallback');
        setTimeout(() => {
          if (requestId !== this.aiMoveRequestId) {
            resolve({ uci: '' });
            return;
          }
          runFallbackSearch(
            fen,
            (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
            (bestLine) => {
              this.handleUciOutput(bestLine, 'fallback');
              const parsed = parseBestmoveLine(bestLine);
              if (requestId === this.aiMoveRequestId) {
                this.isAiMoveActive = false;
                this.isCalculating = false;
              }
              resolve({ uci: parsed?.bestMove ?? '' });
            }
          );
        }, 30);
      });
    }

    await this.waitForWorkerSearchCompletion();
    if (requestId !== this.aiMoveRequestId) return { uci: '' };
    // The engine may have failed or been replaced during the wait: start over so
    // that the request waits for whichever engine is selected now.
    if (
      this.useFallback ||
      !this.worker ||
      !this.activeWorkerEngine ||
      !this.uciReady.get(this.activeWorkerEngine)
    ) {
      return this.executeAiMoveRequest(fen, options, requestId);
    }

    const clampedLevel = Math.max(0, Math.min(20, Math.round(options.skillLevel)));
    this.sendCommand(`setoption name Skill Level value ${clampedLevel}`);
    if (clampedLevel < 20) {
      this.weakenedEngines.add(this.activeWorkerEngine);
    } else {
      this.weakenedEngines.delete(this.activeWorkerEngine);
    }

    return new Promise((resolve) => {
      let resolved = false;
      let cleanup: (() => void) | null = null;

      // Safety timeout in case engine takes too long or freezes
      const timeoutMs = Math.max(2500, options.movetimeMs + 4000);
      const timer = setTimeout(() => {
        if (resolved) return;
        resolved = true;
        cleanup?.();
        this.stopWorkerSearch();
        if (requestId === this.aiMoveRequestId) {
          this.isAiMoveActive = false;
        }
        // Fallback search on timeout
        this.beginUciSearch(fen, 'fallback');
        runFallbackSearch(
          fen,
          () => {},
          (bestLine) => {
            this.handleUciOutput(bestLine, 'fallback');
            const parsed = parseBestmoveLine(bestLine);
            if (requestId === this.aiMoveRequestId) {
              this.isCalculating = false;
            }
            resolve({ uci: parsed?.bestMove ?? '' });
          }
        );
      }, timeoutMs);

      cleanup = this.onBestMove((bestMove, ponderMove) => {
        if (resolved) return;

        // If bestMove is '(none)' or empty, do not abort: run fallback immediately
        if (!bestMove || bestMove === '(none)') {
          this.beginUciSearch(fen, 'fallback');
          runFallbackSearch(
            fen,
            () => {},
            (bestLine) => {
              if (resolved) return;
              this.handleUciOutput(bestLine, 'fallback');
              resolved = true;
              clearTimeout(timer);
              cleanup?.();
              if (requestId === this.aiMoveRequestId) {
                this.isAiMoveActive = false;
                this.isCalculating = false;
              }
              const parsed = parseBestmoveLine(bestLine);
              resolve({ uci: parsed?.bestMove ?? '', ponderMove: undefined });
            }
          );
          return;
        }

        resolved = true;
        clearTimeout(timer);
        cleanup?.();
        if (requestId === this.aiMoveRequestId) {
          this.isAiMoveActive = false;
          this.isCalculating = false;
        }
        resolve({ uci: bestMove, ponderMove });
      });

      let goCommand: string;
      if (options.depth > 0 && options.movetimeMs > 0) {
        goCommand = `go depth ${options.depth} movetime ${options.movetimeMs}`;
      } else if (options.depth > 0) {
        goCommand = `go depth ${options.depth}`;
      } else {
        goCommand = `go movetime ${Math.max(500, options.movetimeMs)}`;
      }
      this.startWorkerSearch(fen, goCommand);
    });
  }

  /**
   * Requests an evaluation of a position, replacing any analysis in progress.
   *
   * @remarks
   * The search is debounced: it is handed to the engine only once
   * {@link EVALUATION_DEBOUNCE_MS} have elapsed without another call. Output still
   * arriving from the search being replaced is discarded rather than attributed
   * to `fen`, so every published {@link EngineEvaluation} describes the position
   * named by its own `fen` field. The call is ignored while an AI move is being
   * computed.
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
    if (this.isAiMoveActive) {
      return;
    }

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
      if (this.isAiMoveActive) return;
      this.startEvaluation(fen, customDepth, requestId);
    }, EVALUATION_DEBOUNCE_MS);
  }

  private startEvaluation(
    fen: string,
    customDepth: number | undefined,
    requestId = this.evaluationRequestId
  ): void {
    const targetDepth = customDepth ?? this.settings.depth;
    const timeLimitMs = this.settings.searchTimeSeconds * 1000;
    this.analysisInFlight = customDepth === undefined ? { fen, interrupted: false } : null;

    // 1. Mode ChessDB Cloud Public
    if (this.settings.engineMode === 'chessdb') {
      this.isCalculating = true;
      void this.startChessDbEvaluation(fen);
      return;
    }

    // 2. Mode API Personnalisée (Cloud Privé)
    if (this.settings.engineMode === 'custom-api' || (this.settings.engineMode === undefined && this.settings.computeMode === 'remote')) {
      this.isCalculating = true;
      void this.startRemoteEvaluation(fen, targetDepth, timeLimitMs);
      return;
    }

    // 3 & 4. Calcul local (Fairy HCE ou Fairy NNUE via WebAssembly / Fallback)
    if (this.useFallback || !this.worker) {
      this.analysisInFlight = null;
      this.isCalculating = true;
      this.beginUciSearch(fen, 'fallback');
      runFallbackSearch(
        fen,
        (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
        (bestLine) => this.handleUciOutput(bestLine, 'fallback')
      );
      return;
    }

    void this.startLocalEvaluation(fen, targetDepth, timeLimitMs, requestId);
  }

  private async startLocalEvaluation(
    fen: string,
    depth: number,
    timeLimitMs: number,
    requestId: number
  ): Promise<void> {
    const ready = await this.waitForLocalEngineReady();
    if (
      requestId !== this.evaluationRequestId ||
      this.currentFen !== fen ||
      this.isAiMoveActive
    ) return;

    await this.waitForWorkerSearchCompletion();
    if (
      requestId !== this.evaluationRequestId ||
      this.currentFen !== fen ||
      this.isAiMoveActive
    ) return;

    if (!ready || this.useFallback || !this.worker) {
      this.analysisInFlight = null;
      this.isCalculating = true;
      this.beginUciSearch(fen, 'fallback');
      runFallbackSearch(
        fen,
        (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
        (bestLine) => this.handleUciOutput(bestLine, 'fallback')
      );
      return;
    }

    this.restoreFullStrength();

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
    this.startWorkerSearch(fen, goCommand);
  }

  /**
   * Évaluation via l'API publique ChessDB (chessdb.cn)
   */
  private async startChessDbEvaluation(fen: string): Promise<void> {
    this.beginUciSearch(fen, 'chessdb');
    const trimmedFen = fen.trim();
    if (!trimmedFen || trimmedFen.length > 200 || !SAFE_FEN_REGEX.test(trimmedFen)) {
      console.warn('[Xiangqi Forge Engine] Blocked unsafe or malformed FEN for ChessDB:', fen);
      this.fallbackToLocalEvaluation(fen, this.settings.depth);
      return;
    }

    const rawEndpoint = this.settings.chessDbEndpointUrl || 'https://www.chessdb.cn/chessdb.php';
    const safeUrl = buildSafeChessDbUrl(rawEndpoint, trimmedFen);

    // Validate safe URL against strict allowlist and pattern (prevents Client-Side Request Forgery - SonarQube tssecurity:S8476)
    if (!safeUrl || !SAFE_CHESSDB_URL_REGEX.test(safeUrl)) {
      console.warn('[Xiangqi Forge Engine] Blocked unsafe or malformed ChessDB URL request:', rawEndpoint);
      this.fallbackToLocalEvaluation(fen, this.settings.depth);
      return;
    }

    this.remoteAbortController = new AbortController();

    try {
      const res = await fetch(safeUrl, {
        method: 'GET',
        signal: this.remoteAbortController.signal,
      });

      if (!res.ok) {
        throw new Error(`ChessDB HTTP ${res.status}`);
      }

      const text = await res.text();
      // The response answers `fen`; drop it if another position was requested meanwhile.
      if (this.currentFen !== fen) return;
      const parsed = parseChessDbResponse(text);

      if (parsed.status === 'ok' && parsed.moves.length > 0) {
        const maxLines = Math.min(this.settings.multiPv, parsed.moves.length);
        for (let i = 0; i < maxLines; i++) {
          const m = parsed.moves[i];
          if (m) {
            const infoLine = `info depth ${m.depth} multipv ${i + 1} score cp ${m.scoreCp} pv ${m.uci}`;
            this.handleUciOutput(infoLine, 'chessdb');
          }
        }

        if (parsed.bestMove) {
          this.handleUciOutput(`bestmove ${parsed.bestMove}`, 'chessdb');
        }
      } else {
        // Position inconnue dans ChessDB : repli gracieux sur le calcul local
        this.fallbackToLocalEvaluation(fen, this.settings.depth);
      }
    } catch {
      // Échec réseau ou timeout : repli gracieux sur le calcul local
      this.fallbackToLocalEvaluation(fen, this.settings.depth);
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
          (bestLine) => this.handleUciOutput(bestLine, 'fallback')
        );
      }
    }
  }

  /**
   * Execute evaluation via remote server API, with graceful local fallback if offline
   */
  private async startRemoteEvaluation(fen: string, depth: number, timeLimitMs: number): Promise<void> {
    this.beginUciSearch(fen, 'custom-api');
    const rawEndpoint = this.settings.remoteEndpointUrl || 'https://api.xiangqi-forge.app/engine/v1';
    const safeUrl = buildSafeRemoteEvaluateUrl(rawEndpoint);

    // Validate safe URL against strict allowlist and pattern (prevents Client-Side Request Forgery - SonarQube tssecurity:S8476)
    if (!safeUrl || !SAFE_REMOTE_EVALUATE_URL_REGEX.test(safeUrl)) {
      console.warn('[Xiangqi Forge Engine] Blocked unsafe or malformed remote evaluate URL request:', rawEndpoint);
      this.fallbackToLocalEvaluation(fen, depth);
      return;
    }

    this.remoteAbortController = new AbortController();

    try {
      const res = await fetch(safeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fen,
          depth: depth > 0 ? depth : 26,
          movetime: timeLimitMs > 0 ? timeLimitMs : undefined,
          multiPv: this.settings.multiPv,
          model: this.settings.model,
          threads: this.settings.threads,
        }),
        signal: this.remoteAbortController.signal,
      });

      if (!res.ok) {
        throw new Error(`Remote engine HTTP ${res.status}`);
      }

      const rawJson: unknown = await res.json();
      // The response answers `fen`; drop it if another position was requested meanwhile.
      if (this.currentFen !== fen) return;
      const parsed = RemoteEvaluationResponseSchema.safeParse(rawJson);

      if (parsed.success) {
        if (parsed.data.infoLines) {
          for (const line of parsed.data.infoLines) {
            this.handleUciOutput(line, 'custom-api');
          }
        }
        if (parsed.data.bestmove) {
          this.handleUciOutput(`bestmove ${parsed.data.bestmove}`, 'custom-api');
        }
      }
    } catch {
      // Remote server unavailable or aborted: smoothly fallback to local search
      this.fallbackToLocalEvaluation(fen, depth);
    }
  }

  /**
   * Terminate a specific pooled worker with graceful UCI quit and cleanup
   */
  private terminateWorker(target: LocalEngineType) {
    const worker = this.workers.get(target);
    if (worker) {
      try {
        worker.postMessage({ command: 'quit' });
      } catch {
        // ignore
      }
      try {
        worker.onmessage = null;
        worker.onerror = null;
        worker.terminate();
      } catch {
        // ignore
      }
      this.workers.delete(target);
      this.workerReady.delete(target);
      this.uciReady.delete(target);
      this.uciInitializationPhase.delete(target);
      this.resolveUciReadyWaiters(target, false);
    }
  }

  /**
   * Cleanly tear down all pooled workers, listeners, and search states
   */
  public terminate() {
    this.stop(true);
    this.finishWorkerSearch();
    for (const engineType of this.uciReadyWaiters.keys()) {
      this.resolveUciReadyWaiters(engineType, false);
    }
    for (const target of Array.from(this.workers.keys())) {
      this.terminateWorker(target);
    }
    this.activeWorkerEngine = null;
    this.activeUciSearch = null;
    this.pendingLocalSearches.clear();
    this.setStatus('uninitialized');
    this.evalListeners.clear();
    this.statusListeners.clear();
    this.settingsListeners.clear();
    this.multiPvLines.clear();
    this.analysisInFlight = null;
    this.completedAnalyses.clear();
    this.weakenedEngines.clear();
  }
}

// Global engine singleton instance
export const engineService = new EngineService();
