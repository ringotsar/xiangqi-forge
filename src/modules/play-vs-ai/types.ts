/**
 * Defines AI difficulty, persona, player-side, and game-result contracts.
 *
 * @remarks
 * These types describe application configuration and outcomes without owning
 * engine search or match state.
 *
 * @packageDocumentation
 */
import type { EngineModelId } from '../engine/settings';
import type { GameTerminationReason } from '../xiangqi-core';

/** Re-exports the game-ending reason type used in AI game results. */
export type { GameTerminationReason };

/** Available AI strength presets, including user-configured settings. */
export type AiDifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert' | 'custom';

/** Side selected for the human player before an AI game. */
export type PlayerSideChoice = 'red' | 'black' | 'random';

/** Personality metadata shown for an AI difficulty preset. */
export interface BotPersona {
  id: AiDifficultyLevel | string;
  name: string;
  title: string;
  avatar: string;
  color: string;
  description?: string | undefined;
  /**
   * Maximum advantage (in centipawns) from the bot's perspective for which it will accept a draw offer.
   * If the bot is losing (advantage <= 0) or slightly ahead (0 < advantage <= threshold), it accepts.
   * If advantage > threshold, it refuses the draw.
   * Defaults to DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP (120).
   */
  drawAcceptanceThresholdCp?: number | undefined;
}

/** Search parameters associated with a built-in or custom AI difficulty. */
export interface AiDifficultyConfig {
  id: AiDifficultyLevel;
  name: string;
  skillLevel: number; // Stockfish Skill Level 0 to 20
  depth: number;      // Search depth limit
  movetimeMs: number; // Search time limit in milliseconds
  elo: number;        // Estimated theoretical Elo
  description: string;
  drawAcceptanceThresholdCp?: number | undefined;
}

/** User-defined engine search parameters for a custom AI level. */
export interface AiCustomSettings {
  skillLevel: number;
  depth: number;
  movetimeSeconds: number;
  threads: number;
  hashSizeMb: number;
  model: EngineModelId;
  drawAcceptanceThresholdCp?: number | undefined;
}

/** Outcome details recorded when a player-versus-AI game ends. */
export interface AiGameResult {
  winner: 'human' | 'ai' | 'red' | 'black' | 'draw';
  reason: GameTerminationReason;
  resultScore: '1-0' | '0-1' | '1/2-1/2';
  details: string;
  totalPlies: number;
  date: string;
}
