/**
 * Resolves which local engine build a configuration targets.
 *
 * @packageDocumentation
 */
import type { LocalEngineType } from './providers/local-worker-provider';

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
