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

type EvaluationListener = (evalResult: EngineEvaluation) => void;
type StatusListener = (status: EngineStatus, error?: string) => void;
type SettingsListener = (settings: EngineSettings) => void;
type BestMoveListener = (bestMove: string, ponderMove?: string) => void;

export class EngineService {
  private worker: Worker | null = null;
  private activeWorkerEngine: 'hce' | 'nnue' | null = null;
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
  private useFallback = false;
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
      if (options.useFallback !== undefined) this.useFallback = options.useFallback;
    }
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public getActiveWorkerEngine(): 'hce' | 'nnue' | null {
    return this.activeWorkerEngine;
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
    const prevEngineMode = this.settings.engineMode;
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

    // If local engine target changes between lightweight HCE and advanced NNUE, restart the worker
    const prevTarget: 'hce' | 'nnue' = prevEngineMode === 'fairy-nnue' ? 'nnue' : 'hce';
    const nextTarget: 'hce' | 'nnue' = this.settings.engineMode === 'fairy-nnue' ? 'nnue' : 'hce';

    if (this.worker && prevTarget !== nextTarget) {
      this.stop(false);
      this.spawnWorker(nextTarget);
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
    const prevTarget: 'hce' | 'nnue' = this.settings.engineMode === 'fairy-nnue' ? 'nnue' : 'hce';
    this.settings = resetEngineSettings();
    const nextTarget: 'hce' | 'nnue' = this.settings.engineMode === 'fairy-nnue' ? 'nnue' : 'hce';

    if (this.worker && prevTarget !== nextTarget) {
      this.stop(false);
      this.spawnWorker(nextTarget);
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
   * Spawn engine worker for target engine ('hce' for 1.6MB lightweight or 'nnue' for 12.8MB advanced)
   */
  private spawnWorker(engineType: 'hce' | 'nnue') {
    this.activeWorkerEngine = engineType;

    // Check if running in browser with Worker support
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      if (this.worker) {
        // Running in unit test with mocked worker
        this.applyUciOptions();
      } else {
        this.useFallback = true;
        this.setStatus('ready');
      }
      return;
    }

    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
    }

    this.setStatus('loading');

    try {
      this.worker = new Worker(`/engine/engine-worker.js?engine=${engineType}`);

      this.worker.onmessage = (event) => {
        const data = event.data;
        if (!data) return;

        if (data.type === 'ready') {
          // Send UCI initialization sequence
          this.sendCommand('uci');
          this.sendCommand('setoption name UCI_Variant value xiangqi');
          this.applyUciOptions();
          this.sendCommand('isready');
          this.setStatus('ready');
        } else if (data.type === 'error') {
          console.warn('[Xiangqi Forge Engine] Worker error, switching to heuristic fallback:', data.error);
          this.useFallback = true;
          this.setStatus('ready');
        } else if (data.type === 'uci') {
          this.handleUciOutput(data.line);
        }
      };

      this.worker.onerror = (err) => {
        err.preventDefault?.();
        console.warn('[Xiangqi Forge Engine] Worker failed to load, switching to fallback:', err);
        this.useFallback = true;
        this.setStatus('ready');
      };

      // Fallback timeout if worker takes more than 10s
      setTimeout(() => {
        if (this.status === 'loading') {
          console.warn('[Xiangqi Forge Engine] Worker load timeout, switching to fallback');
          this.useFallback = true;
          this.setStatus('ready');
        }
      }, 10000);
    } catch (err) {
      console.warn('[Xiangqi Forge Engine] Exception creating worker, fallback mode:', err);
      this.useFallback = true;
      this.setStatus('ready');
    }
  }

  /**
   * Initialize the engine worker and send UCI setup commands
   */
  public async init(): Promise<void> {
    if (this.status === 'ready' || this.status === 'loading') return;
    this.setStatus('loading');

    // Check if running in browser with Worker support
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.useFallback = true;
      this.setStatus('ready');
      return;
    }

    const targetEngine: 'hce' | 'nnue' =
      this.settings.engineMode === 'fairy-nnue' ? 'nnue' : 'hce';
    this.spawnWorker(targetEngine);
  }

  public sendCommand(cmd: string) {
    if (this.worker && !this.useFallback) {
      this.worker.postMessage({ command: cmd });
    }
  }

  public handleUciOutput(line: string) {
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
      this.isCalculating = false;
    }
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
      return new Promise((resolve) => {
        setTimeout(() => {
          runFallbackSearch(
            fen,
            (infoLine) => this.handleUciOutput(infoLine),
            (bestLine) => {
              this.handleUciOutput(bestLine);
              const parsed = parseBestmoveLine(bestLine);
              this.isAiMoveActive = false;
              this.isCalculating = false;
              resolve({ uci: parsed?.bestMove ?? '' });
            }
          );
        }, 30);
      });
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
        this.isAiMoveActive = false;
        this.isCalculating = false;
        // Fallback search on timeout
        runFallbackSearch(
          fen,
          () => {},
          (bestLine) => {
            const parsed = parseBestmoveLine(bestLine);
            resolve({ uci: parsed?.bestMove ?? '' });
          }
        );
      }, timeoutMs);

      cleanup = this.onBestMove((bestMove, ponderMove) => {
        if (resolved) return;

        // If bestMove is '(none)' or empty, do not abort: run fallback immediately
        if (!bestMove || bestMove === '(none)') {
          runFallbackSearch(
            fen,
            () => {},
            (bestLine) => {
              if (resolved) return;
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

  private startEvaluation(fen: string, customDepth?: number) {
    const targetDepth = customDepth ?? this.settings.depth;
    const timeLimitMs = this.settings.searchTimeSeconds * 1000;
    this.isCalculating = true;

    // 1. Mode ChessDB Cloud Public
    if (this.settings.engineMode === 'chessdb') {
      this.startChessDbEvaluation(fen);
      return;
    }

    // 2. Mode API Personnalisée (Cloud Privé)
    if (this.settings.engineMode === 'custom-api' || (this.settings.engineMode === undefined && this.settings.computeMode === 'remote')) {
      this.startRemoteEvaluation(fen, targetDepth, timeLimitMs);
      return;
    }

    // 3 & 4. Calcul local (Fairy HCE ou Fairy NNUE via WebAssembly / Fallback)
    if (this.useFallback || !this.worker) {
      runFallbackSearch(
        fen,
        (infoLine) => this.handleUciOutput(infoLine),
        (bestLine) => this.handleUciOutput(bestLine)
      );
      return;
    }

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
  private async startChessDbEvaluation(fen: string) {
    const endpoint = this.settings.chessDbEndpointUrl || 'https://www.chessdb.cn/chessdb.php';
    this.remoteAbortController = new AbortController();

    try {
      const url = `${endpoint}?action=queryall&board=${encodeURIComponent(fen)}`;
      const res = await fetch(url, {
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
          const infoLine = `info depth ${m.depth} multipv ${i + 1} score cp ${m.scoreCp} pv ${m.uci}`;
          this.handleUciOutput(infoLine);
        }

        if (parsed.bestMove) {
          this.handleUciOutput(`bestmove ${parsed.bestMove}`);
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
        this.sendCommand(`position fen ${fen}`);
        this.sendCommand(`go depth ${depth > 0 ? depth : 18}`);
      } else {
        runFallbackSearch(
          fen,
          (infoLine) => this.handleUciOutput(infoLine),
          (bestLine) => this.handleUciOutput(bestLine)
        );
      }
    }
  }

  /**
   * Execute evaluation via remote server API, with graceful local fallback if offline
   */
  private async startRemoteEvaluation(fen: string, depth: number, timeLimitMs: number) {
    const endpoint = this.settings.remoteEndpointUrl || 'https://api.xiangqi-forge.app/engine/v1';
    this.remoteAbortController = new AbortController();

    try {
      const res = await fetch(`${endpoint}/evaluate`, {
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

      const json = await res.json() as {
        infoLines?: string[];
        bestmove?: string;
      };

      if (json.infoLines) {
        for (const line of json.infoLines) {
          this.handleUciOutput(line);
        }
      }
      if (json.bestmove) {
        this.handleUciOutput(`bestmove ${json.bestmove}`);
      }
    } catch {
      // Remote server unavailable or aborted: smoothly fallback to local search
      this.fallbackToLocalEvaluation(fen, depth);
    }
  }

  public terminate() {
    this.stop(true);
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
    }
    this.activeWorkerEngine = null;
    this.setStatus('uninitialized');
    this.evalListeners.clear();
    this.statusListeners.clear();
    this.settingsListeners.clear();
    this.multiPvLines.clear();
  }
}

// Global engine singleton instance
export const engineService = new EngineService();
