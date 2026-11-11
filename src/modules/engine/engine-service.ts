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

export type LocalEngineType = 'hce' | 'nnue';
type UciResponseSource = LocalEngineType | 'fallback' | 'chessdb' | 'custom-api' | 'unknown';

interface UciSearchContext {
  id: number;
  fen: string;
  source: UciResponseSource;
  stopped: boolean;
}

const UCI_DEBUG_QUERY_PARAMETER = 'debugUci';

/**
 * Resolves whether the current engine configuration targets a local WASM engine
 * ('hce' or 'nnue') or a cloud engine (returns null for ChessDB and Custom REST API).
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

export class EngineService {
  // Pool of long-lived Web Workers (at most 1 instance per local engine type)
  private workers: Map<LocalEngineType, Worker> = new Map();
  private workerReady: Map<LocalEngineType, boolean> = new Map();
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
  private nextUciSearchId = 0;
  private activeUciSearch: UciSearchContext | null = null;
  private pendingLocalSearches: Map<LocalEngineType, UciSearchContext[]> = new Map();
  private useFallback = false;
  private fallbackListeners: Set<(isFallback: boolean) => void> = new Set();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private remoteAbortController: AbortController | null = null;

  // MultiPV cached lines for current search
  private multiPvLines: Map<number, EnginePvInfo> = new Map();

  // Active settings loaded from LocalStorage
  private settings: EngineSettings = loadEngineSettings();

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
      this.workers.set(target, w);
      this.workerReady.set(target, true);
    } else {
      if (this.activeWorkerEngine) {
        this.workers.delete(this.activeWorkerEngine);
        this.workerReady.delete(this.activeWorkerEngine);
      } else {
        this.workers.clear();
        this.workerReady.clear();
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
        this.applyUciOptions();
      } else {
        this.setFallback(true);
        this.setStatus('ready');
      }
      return;
    }

    // Reuse existing pooled worker if already spawned and ready
    const existingWorker = this.workers.get(engineType);
    if (existingWorker && this.workerReady.get(engineType)) {
      this.setStatus('ready');
      this.applyUciOptions();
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

      worker.onmessage = (event) => {
        const data = event.data;
        if (!data) return;

        if (data.type === 'ready') {
          this.workerReady.set(engineType, true);
          if (this.activeWorkerEngine === engineType) {
            // Send UCI initialization sequence
            this.sendCommand('uci');
            this.sendCommand('setoption name UCI_Variant value xiangqi');
            this.applyUciOptions();
            this.sendCommand('isready');
            this.setStatus('ready');
            if (this.currentFen) {
              this.evaluate(this.currentFen);
            }
          }
        } else if (data.type === 'error') {
          console.warn(`[Xiangqi Forge Engine] Worker (${engineType}) error, switching to heuristic fallback:`, data.error);
          this.setFallback(true);
          this.setStatus('ready');
        } else if (data.type === 'uci') {
          if (this.activeWorkerEngine === engineType) {
            this.logUciHandshakeLine(data.line, engineType);
            this.handleUciOutput(data.line, engineType);
          }
        }
      };

      worker.onerror = (err) => {
        err.preventDefault?.();
        console.warn(`[Xiangqi Forge Engine] Worker (${engineType}) failed to load, switching to fallback:`, err);
        this.setFallback(true);
        this.setStatus('ready');
      };

      // Fallback timeout if worker takes more than 10s
      setTimeout(() => {
        if (
          this.status === 'loading' &&
          this.activeWorkerEngine === engineType &&
          !this.workerReady.get(engineType)
        ) {
          console.warn(`[Xiangqi Forge Engine] Worker (${engineType}) load timeout, switching to fallback`);
          this.setFallback(true);
          this.setStatus('ready');
        }
      }, 10000);
    } catch (err) {
      console.warn(`[Xiangqi Forge Engine] Exception creating worker (${engineType}), fallback mode:`, err);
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

    if (line.startsWith('info ')) {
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
      this.isCalculating = false;
      const best = parseBestmoveLine(line);
      if (best) {
        for (const listener of this.bestMoveListeners) {
          try {
            listener(best.bestMove, best.ponderMove);
          } catch (err) {
            console.error('Error in bestMove listener:', err);
          }
        }

        if (this.currentEvaluation) {
          const updated: EngineEvaluation = {
            ...this.currentEvaluation,
            bestMove: best.bestMove,
            ponderMove: best.ponderMove,
            isSearching: false,
          };
          this.notifyEval(updated);
        }
      }
    }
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

    if (this.isCalculating) {
      this.sendCommand('stop');
      if (this.activeUciSearch) {
        this.activeUciSearch.stopped = true;
      }
      this.isCalculating = false;
    }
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

    console.info(`[Xiangqi Forge UCI] ${JSON.stringify({
      time: new Date().toISOString(),
      direction: 'sent',
      engine: this.getUciEngineName(source),
      searchId: this.activeUciSearch?.id ?? null,
      command,
    })}`);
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

    console.info(`[Xiangqi Forge UCI] ${JSON.stringify({
      time: new Date().toISOString(),
      direction: 'received',
      engine: this.getUciEngineName(source),
      handshake: line,
    })}`);
  }

  private logUciResponse(
    line: string,
    source: UciResponseSource,
    responseSearch: UciSearchContext | null,
    activeSearchId: number | null
  ): void {
    if (!this.isUciDebugEnabled()) return;

    console.info(`[Xiangqi Forge UCI] ${JSON.stringify({
      time: new Date().toISOString(),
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
    })}`);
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
    this.isAiMoveActive = true;
    this.currentFen = fen;
    this.isCalculating = true;

    try {
      const parsedFen = parseFen(fen);
      this.currentTurn = parsedFen.turn;
    } catch {
      this.currentTurn = 'red';
    }

    // Set Skill Level in engine if worker active
    if (!this.useFallback && this.worker) {
      const clampedLevel = Math.max(0, Math.min(20, Math.round(options.skillLevel)));
      this.sendCommand(`setoption name Skill Level value ${clampedLevel}`);
    }

    // If in fallback mode or worker not ready, use heuristic engine
    if (this.useFallback || !this.worker) {
      this.beginUciSearch(fen, 'fallback');
      return new Promise((resolve) => {
        setTimeout(() => {
          runFallbackSearch(
            fen,
            (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
            (bestLine) => {
              this.handleUciOutput(bestLine, 'fallback');
              const parsed = parseBestmoveLine(bestLine);
              this.isAiMoveActive = false;
              this.isCalculating = false;
              resolve({ uci: parsed?.bestMove ?? '' });
            }
          );
        }, 30);
      });
    }

    this.beginUciSearch(fen, this.getActiveUciSource());
    return new Promise((resolve) => {
      let resolved = false;
      let cleanup: (() => void) | null = null;

      // Safety timeout in case engine takes too long or freezes
      const timeoutMs = Math.max(2500, options.movetimeMs + 4000);
      const timer = setTimeout(() => {
        if (resolved) return;
        resolved = true;
        cleanup?.();
        this.isAiMoveActive = false;
        this.isCalculating = false;
        // Fallback search on timeout
        this.beginUciSearch(fen, 'fallback');
        runFallbackSearch(
          fen,
          () => {},
          (bestLine) => {
            this.handleUciOutput(bestLine, 'fallback');
            const parsed = parseBestmoveLine(bestLine);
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
              this.isAiMoveActive = false;
              this.isCalculating = false;
              const parsed = parseBestmoveLine(bestLine);
              resolve({ uci: parsed?.bestMove ?? '', ponderMove: undefined });
            }
          );
          return;
        }

        resolved = true;
        clearTimeout(timer);
        cleanup?.();
        this.isAiMoveActive = false;
        this.isCalculating = false;
        resolve({ uci: bestMove, ponderMove });
      });

      this.sendCommand(`position fen ${fen}`);
      if (options.depth > 0 && options.movetimeMs > 0) {
        this.sendCommand(`go depth ${options.depth} movetime ${options.movetimeMs}`);
      } else if (options.depth > 0) {
        this.sendCommand(`go depth ${options.depth}`);
      } else {
        this.sendCommand(`go movetime ${Math.max(500, options.movetimeMs)}`);
      }
    });
  }

  /**
   * Evaluate a position given its FEN with debouncing
   */
  public evaluate(fen: string, customDepth?: number) {
    if (this.isAiMoveActive) {
      return;
    }

    this.stop();
    this.currentFen = fen;
    this.multiPvLines.clear();

    try {
      const parsedFen = parseFen(fen);
      this.currentTurn = parsedFen.turn;
    } catch {
      this.currentTurn = 'red';
    }

    // Debounce to allow smooth arrow-key scrubbing
    this.debounceTimer = setTimeout(() => {
      if (this.isAiMoveActive) return;
      this.startEvaluation(fen, customDepth);
    }, 120);
  }

  private startEvaluation(fen: string, customDepth?: number): void {
    const targetDepth = customDepth ?? this.settings.depth;
    const timeLimitMs = this.settings.searchTimeSeconds * 1000;
    this.isCalculating = true;

    // 1. Mode ChessDB Cloud Public
    if (this.settings.engineMode === 'chessdb') {
      void this.startChessDbEvaluation(fen);
      return;
    }

    // 2. Mode API Personnalisée (Cloud Privé)
    if (this.settings.engineMode === 'custom-api' || (this.settings.engineMode === undefined && this.settings.computeMode === 'remote')) {
      void this.startRemoteEvaluation(fen, targetDepth, timeLimitMs);
      return;
    }

    // 3 & 4. Calcul local (Fairy HCE ou Fairy NNUE via WebAssembly / Fallback)
    if (this.useFallback || !this.worker) {
      this.beginUciSearch(fen, 'fallback');
      runFallbackSearch(
        fen,
        (infoLine) => this.handleUciOutput(infoLine, 'fallback'),
        (bestLine) => this.handleUciOutput(bestLine, 'fallback')
      );
      return;
    }

    this.beginUciSearch(fen, this.getActiveUciSource());
    this.sendCommand(`position fen ${fen}`);

    // Generate UCI search command matching depth and searchTime settings
    if (targetDepth > 0 && timeLimitMs > 0) {
      this.sendCommand(`go depth ${targetDepth} movetime ${timeLimitMs}`);
    } else if (targetDepth > 0) {
      this.sendCommand(`go depth ${targetDepth}`);
    } else if (timeLimitMs > 0) {
      this.sendCommand(`go movetime ${timeLimitMs}`);
    } else {
      this.sendCommand('go infinite');
    }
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
      const parsed = parseChessDbResponse(text);

      if (parsed.status === 'ok' && parsed.moves.length > 0) {
        const maxLines = Math.min(this.settings.multiPv, parsed.moves.length);
        for (let i = 0; i < maxLines; i++) {
          const m = parsed.moves[i];
          if (m) {
            const infoLine = `info depth ${m.depth} multipv ${i + 1} score cp ${m.scoreCp} pv ${m.uci}`;
            this.handleUciOutput(infoLine);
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
    if (this.isCalculating && this.currentFen === fen) {
      if (this.worker && !this.useFallback) {
        this.beginUciSearch(fen, this.getActiveUciSource());
        this.sendCommand(`position fen ${fen}`);
        this.sendCommand(`go depth ${depth > 0 ? depth : 18}`);
      } else {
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
    }
  }

  /**
   * Cleanly tear down all pooled workers, listeners, and search states
   */
  public terminate() {
    this.stop(true);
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
  }
}

// Global engine singleton instance
export const engineService = new EngineService();
