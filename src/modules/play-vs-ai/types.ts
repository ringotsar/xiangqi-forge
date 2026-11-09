import type { EngineModelId } from '../engine/settings';
import type { GameTerminationReason } from '../xiangqi-core';

export type { GameTerminationReason };

export type AiDifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert' | 'custom';

export type PlayerSideChoice = 'red' | 'black' | 'random';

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

export interface AiCustomSettings {
  skillLevel: number;
  depth: number;
  movetimeSeconds: number;
  threads: number;
  hashSizeMb: number;
  model: EngineModelId;
  drawAcceptanceThresholdCp?: number | undefined;
}

export interface AiGameResult {
  winner: 'human' | 'ai' | 'red' | 'black' | 'draw';
  reason: GameTerminationReason;
  resultScore: '1-0' | '0-1' | '1/2-1/2';
  details: string;
  totalPlies: number;
  date: string;
}
