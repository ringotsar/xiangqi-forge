import { EngineModelId } from '../engine/settings';

export type AiDifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert' | 'custom';

export type PlayerSideChoice = 'red' | 'black' | 'random';

export interface AiDifficultyConfig {
  id: AiDifficultyLevel;
  name: string;
  skillLevel: number; // Stockfish Skill Level 0 to 20
  depth: number;      // Search depth limit
  movetimeMs: number; // Search time limit in milliseconds
  elo: number;        // Estimated theoretical Elo
  description: string;
}

export interface AiCustomSettings {
  skillLevel: number;
  depth: number;
  movetimeSeconds: number;
  threads: number;
  hashSizeMb: number;
  model: EngineModelId;
}

export type GameTerminationReason =
  | 'checkmate'
  | 'stalemate'
  | 'resignation'
  | 'draw_agreement';

export interface AiGameResult {
  winner: 'human' | 'ai' | 'draw';
  reason: GameTerminationReason;
  resultScore: '1-0' | '0-1' | '1/2-1/2';
  details: string;
  totalPlies: number;
  date: string;
}
