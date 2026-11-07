import { Position } from '../xiangqi-core/types';

export interface EngineScore {
  type: 'cp' | 'mate';
  value: number; // raw cp or mate steps from side to move
  scoreRed: number; // centipawns / 100 from Red's perspective (e.g. +1.45, -0.80)
  formatted: string; // e.g. "+1.45", "-0.80", "M3", "-M2", "0.00"
}

export interface EnginePvMove {
  uci: string;
  from: Position;
  to: Position;
  wxf?: string | undefined;
  chinese?: string | undefined;
}

export interface EnginePvInfo {
  multipv: number;
  depth: number;
  seldepth: number;
  score: EngineScore;
  pvUci: string[];
  pvMoves: EnginePvMove[];
}

export interface EngineEvaluation {
  fen: string;
  depth: number;
  seldepth: number;
  score: EngineScore;
  nps: number;
  nodes: number;
  timeMs: number;
  pvUci: string[];
  pvMoves: EnginePvMove[];
  lines?: EnginePvInfo[];
  bestMove?: string | undefined;
  ponderMove?: string | undefined;
  isSearching: boolean;
}

export type EngineStatus = 'uninitialized' | 'loading' | 'ready' | 'evaluating' | 'error';

export interface EngineOptions {
  depth?: number | undefined;
  movetime?: number | undefined;
  multiPv?: number | undefined;
  useFallback?: boolean | undefined;
}
