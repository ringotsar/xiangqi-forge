/**
 * Defines the typed evaluation, principal-variation, and lifecycle contracts.
 *
 * @remarks
 * These transport-neutral shapes separate engine consumers from UCI line formats
 * and Worker message details.
 *
 * @packageDocumentation
 */
import { Position } from '../xiangqi-core/types';

/** Engine score normalized to Red's perspective and ready for display. */
export interface EngineScore {
  type: 'cp' | 'mate';
  value: number; // raw cp or mate steps from side to move
  scoreRed: number; // centipawns / 100 from Red's perspective (e.g. +1.45, -0.80)
  formatted: string; // e.g. "+1.45", "-0.80", "M3", "-M2", "0.00"
}

/** A move in the engine's principal variation with available Xiangqi notations. */
export interface EnginePvMove {
  uci: string;
  from: Position;
  to: Position;
  wxf?: string | undefined;
  chinese?: string | undefined;
}

/** Evaluation and principal variation for one MultiPV search line. */
export interface EnginePvInfo {
  multipv: number;
  depth: number;
  seldepth: number;
  score: EngineScore;
  pvUci: string[];
  pvMoves: EnginePvMove[];
}

/** Complete evaluation information emitted for a position by the engine service. */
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

/** Lifecycle state exposed by the engine service. */
export type EngineStatus = 'uninitialized' | 'loading' | 'ready' | 'evaluating' | 'error';

/** Optional overrides applied when constructing an engine service. */
export interface EngineOptions {
  depth?: number | undefined;
  movetime?: number | undefined;
  multiPv?: number | undefined;
  useFallback?: boolean | undefined;
}
