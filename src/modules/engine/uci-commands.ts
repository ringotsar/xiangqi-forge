/**
 * UCI command strings derived from engine settings and search limits.
 *
 * @remarks
 * Pure builders: the facade sends the returned commands, so the mapping from
 * settings to `setoption`/`go` syntax is testable without a worker.
 *
 * @packageDocumentation
 */
import { resolveEffectiveEngineResources, type EngineSettings } from '@xiangqi-forge/core/engine';

/**
 * The `setoption` commands that apply `settings` to a local engine, in the
 * order the facade sends them.
 */
export function buildUciOptionCommands(settings: EngineSettings): string[] {
  const commands = [`setoption name MultiPV value ${settings.multiPv}`];

  // Threads and Hash, bounded on phones to protect memory and battery.
  const resources = resolveEffectiveEngineResources(settings.threads, settings.hashSizeMb);
  commands.push(`setoption name Threads value ${resources.threads}`);
  commands.push(`setoption name Hash value ${resources.hashSizeMb}`);

  const isNnue =
    settings.engineMode === 'fairy-stockfish-nnue' ||
    (settings.engineMode !== 'fairy-stockfish-hce' && settings.model !== 'stockfish-classic-hce');
  commands.push(`setoption name Use NNUE value ${isNnue ? 'true' : 'false'}`);

  return commands;
}

/**
 * The `go` command for a search bounded by `depth` and `timeLimitMs`.
 *
 * @param depth Maximum depth, `0` meaning unlimited.
 * @param timeLimitMs Maximum search time in milliseconds, `0` meaning unlimited.
 */
export function buildGoCommand(depth: number, timeLimitMs: number): string {
  if (depth > 0 && timeLimitMs > 0) return `go depth ${depth} movetime ${timeLimitMs}`;
  if (depth > 0) return `go depth ${depth}`;
  if (timeLimitMs > 0) return `go movetime ${timeLimitMs}`;
  return 'go infinite';
}
