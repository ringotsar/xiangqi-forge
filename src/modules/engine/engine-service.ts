import { EngineEvaluation, EngineOptions, EnginePvInfo, EngineStatus } from './types';
import { parseBestmoveLine, parseUciInfoLine } from './parser';
import { runFallbackSearch } from './fallback-evaluator';
import { PieceColor } from '../xiangqi-core/types';
import { parseFen } from '../xiangqi-core/board';
import {
  EngineSettings,
  loadEngineSettings,
  saveEngineSettings,
  resetEngineSettings,
} from './settings';

type EvaluationListener = (evalResult: EngineEvaluation) => void;
type StatusListener = (status: EngineStatus, error?: string) => void;
type SettingsListener = (settings: EngineSettings) => void;

export class EngineService {
  private worker: Worker | null = null;
  private status: EngineStatus = 'uninitialized';
  private currentFen: string | null = null;
  private currentTurn: PieceColor = 'red';
  private currentEvaluation: EngineEvaluation | null = null;
  private evalListeners: Set<EvaluationListener> = new Set();
  private statusListeners: Set<StatusListener> = new Set();
  private settingsListeners: Set<SettingsListener> = new Set();
  private isCalculating = false;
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

    // 6. Model / NNUE
    if (this.settings.model === 'stockfish-classic-hce') {
      this.sendCommand('setoption name Use NNUE value false');
    } else {
      this.sendCommand('setoption name Use NNUE value true');
    }
  }

  /**
   * Update engine settings, save to LocalStorage, and re-apply options
   */
  public updateSettings(partial: Partial<EngineSettings>): EngineSettings {
    this.settings = { ...this.settings, ...partial };
    saveEngineSettings(this.settings);
    this.applyUciOptions();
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
    this.applyUciOptions();
    this.notifySettings();

    if (this.currentFen) {
      this.evaluate(this.currentFen);
    }

    return this.getSettings();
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

    try {
      this.worker = new Worker('/engine/engine-worker.js');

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

      // Fallback timeout if worker takes more than 5s
      setTimeout(() => {
        if (this.status === 'loading') {
          console.warn('[Xiangqi Forge Engine] Worker load timeout, switching to fallback');
          this.useFallback = true;
          this.setStatus('ready');
        }
      }, 5000);
    } catch (err) {
      console.warn('[Xiangqi Forge Engine] Exception creating worker, fallback mode:', err);
      this.useFallback = true;
      this.setStatus('ready');
    }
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
      if (best && this.currentEvaluation) {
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

  /**
   * Stop any current evaluation calculation
   */
  public stop() {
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
   * Evaluate a position given its FEN with debouncing
   */
  public evaluate(fen: string, customDepth?: number) {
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
      this.startEvaluation(fen, customDepth);
    }, 120);
  }

  private startEvaluation(fen: string, customDepth?: number) {
    const targetDepth = customDepth ?? this.settings.depth;
    const timeLimitMs = this.settings.searchTimeSeconds * 1000;
    this.isCalculating = true;

    // 7. Calcul distant (Serveur cloud dédié)
    if (this.settings.computeMode === 'remote') {
      this.startRemoteEvaluation(fen, targetDepth, timeLimitMs);
      return;
    }

    // 7. Calcul local (Navigateur / WASM / Fallback)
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
  }

  public terminate() {
    this.stop();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.setStatus('uninitialized');
    this.evalListeners.clear();
    this.statusListeners.clear();
    this.settingsListeners.clear();
    this.multiPvLines.clear();
  }
}

// Global engine singleton instance
export const engineService = new EngineService();
