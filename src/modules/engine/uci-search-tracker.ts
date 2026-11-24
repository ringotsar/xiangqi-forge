/**
 * Tracks UCI search contexts for the development debug log.
 *
 * @remarks
 * The engine service attributes every `bestmove` to the search that produced it
 * so the debug log can flag stale responses. This tracker owns that bookkeeping
 * and stays silent when the debug log is disabled.
 *
 * @packageDocumentation
 */
import { uciDebugLog, type UciDebugEvent } from './uci-debug-log';
import type { LocalEngineType } from './providers/local-worker-provider';

export type UciResponseSource = LocalEngineType | 'fallback' | 'chessdb' | 'custom-api' | 'unknown';

export interface UciSearchContext {
  id: number;
  fen: string;
  source: UciResponseSource;
  stopped: boolean;
}

/** Maps a response source to the human-readable engine name used in debug logs. */
export function getUciEngineName(source: UciResponseSource): string {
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

/** Records and correlates UCI search contexts for debug logging. */
export class UciSearchTracker {
  private nextSearchId = 0;
  private activeSearch: UciSearchContext | null = null;
  private pendingLocalSearches: Map<LocalEngineType, UciSearchContext[]> = new Map();

  public isEnabled(): boolean {
    return uciDebugLog.isEnabled();
  }

  public get activeSearchId(): number | null {
    return this.activeSearch?.id ?? null;
  }

  public get activeFen(): string | null {
    return this.activeSearch?.fen ?? null;
  }

  public markActiveStopped(): void {
    if (this.activeSearch) this.activeSearch.stopped = true;
  }

  public clear(): void {
    this.activeSearch = null;
    this.pendingLocalSearches.clear();
  }

  public clearSource(source: LocalEngineType): void {
    this.pendingLocalSearches.delete(source);
    if (this.activeSearch?.source === source) this.activeSearch = null;
  }

  public beginSearch(fen: string, source: UciResponseSource): void {
    if (!this.isEnabled()) return;

    const search: UciSearchContext = {
      id: ++this.nextSearchId,
      fen,
      source,
      stopped: false,
    };
    this.activeSearch = search;

    if (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') {
      const pending = this.pendingLocalSearches.get(source) ?? [];
      pending.push(search);
      this.pendingLocalSearches.set(source, pending);
    }
  }

  public getResponseSearch(source: UciResponseSource): UciSearchContext | null {
    if (!this.isEnabled()) return null;

    if (source === 'fairy-stockfish-hce' || source === 'fairy-stockfish-nnue') {
      const pending = this.pendingLocalSearches.get(source);
      const search = pending?.shift() ?? null;
      if (pending?.length === 0) {
        this.pendingLocalSearches.delete(source);
      }
      if (search?.id === this.activeSearch?.id) {
        this.activeSearch = null;
      }
      return search;
    }

    if (this.activeSearch?.source === source) {
      const search = this.activeSearch;
      this.activeSearch = null;
      return search;
    }
    return null;
  }

  public logCommand(command: string, source: UciResponseSource): void {
    if (!this.isEnabled()) return;
    this.record({
      direction: 'sent',
      engine: getUciEngineName(source),
      searchId: this.activeSearch?.id ?? null,
      command,
    });
  }

  public logHandshakeLine(line: string, source: LocalEngineType): void {
    if (!this.isEnabled()) return;
    if (
      line !== 'uciok' &&
      line !== 'readyok' &&
      !line.startsWith('id name ') &&
      !line.startsWith('option name UCI_Variant ')
    ) {
      return;
    }
    this.record({
      direction: 'received',
      engine: getUciEngineName(source),
      handshake: line,
    });
  }

  public logResponse(
    line: string,
    source: UciResponseSource,
    responseSearch: UciSearchContext | null,
    activeSearchId: number | null,
  ): void {
    if (!this.isEnabled()) return;
    this.record({
      direction: 'received',
      engine: getUciEngineName(source),
      searchId: responseSearch?.id ?? null,
      activeSearchId,
      stoppedSearch: responseSearch?.stopped ?? false,
      possiblyStale:
        responseSearch !== null && activeSearchId !== null && responseSearch.id !== activeSearchId,
      fen: responseSearch?.fen ?? this.activeSearch?.fen ?? null,
      response: line,
    });
  }

  private record(event: Omit<UciDebugEvent, 'timestamp'>): void {
    uciDebugLog.record(event);
  }
}
