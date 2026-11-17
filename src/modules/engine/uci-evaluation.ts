/**
 * Assembles one UCI `info` report into a typed, progressively updated evaluation.
 * Shared by the local worker path and the remote providers; it owns no search state.
 *
 * @packageDocumentation
 */
import type { PieceColor } from '../xiangqi-core/types';
import { parseUciInfoLine } from './parser';
import type { EngineEvaluation, EnginePvInfo } from './types';

/**
 * Merges an info line into the current position's MultiPV lines. Returns null for
 * non-scoring lines; the caller owns the map and publication of each result.
 */
export function mergeUciInfo(
  line: string,
  fen: string,
  turn: PieceColor,
  previous: EngineEvaluation | null,
  multiPvLines: Map<number, EnginePvInfo>
): EngineEvaluation | null {
  const parsed = parseUciInfoLine(line, fen, turn);
  if (!parsed?.score) return null;

  const mpvIndex = parsed.multipv ?? 1;
  const linePv: EnginePvInfo = {
    multipv: mpvIndex,
    depth: parsed.depth ?? 0,
    seldepth: parsed.seldepth ?? 0,
    score: parsed.score,
    pvUci: parsed.pvUci ?? [],
    pvMoves: parsed.pvMoves ?? [],
  };
  multiPvLines.set(mpvIndex, linePv);

  const sortedLines = Array.from(multiPvLines.values()).sort(
    (a, b) => a.multipv - b.multipv
  );

  if (mpvIndex !== 1 && previous) {
    return { ...previous, lines: sortedLines };
  }

  return {
    fen,
    depth: parsed.depth ?? 0,
    seldepth: parsed.seldepth ?? 0,
    score: parsed.score,
    nps: parsed.nps ?? (previous?.nps || 0),
    nodes: parsed.nodes ?? (previous?.nodes || 0),
    timeMs: parsed.timeMs ?? (previous?.timeMs || 0),
    pvUci: parsed.pvUci ?? [],
    pvMoves: parsed.pvMoves ?? [],
    lines: sortedLines,
    isSearching: true,
  };
}
