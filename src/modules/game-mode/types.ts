import { PieceColor } from '../xiangqi-core/types';

/**
 * Supported application game modes
 * - 'analysis': Free PGN study, variation browsing, and engine analysis
 * - 'pve': Player vs Fairy-Stockfish AI
 * - 'pvp': Local 2-player pass-and-play on the same board
 * - 'ai_vs_ai': Autonomous AI vs AI engine match
 */
export type GameMode = 'analysis' | 'pve' | 'pvp' | 'ai_vs_ai';

/**
 * Mutually exclusive match lifecycle states (Finite State Machine):
 * - 'idle': Analysis mode or no game active
 * - 'setup': Pre-match configuration lobby (choosing time control, bot, side)
 * - 'playing': Live match in progress (clocks ticking, interactive turns)
 * - 'ended': Match concluded (checkmate, stalemate, timeout, resign, draw)
 */
export const MatchStatus = {
  IDLE: 'idle',
  SETUP: 'setup',
  PLAYING: 'playing',
  ENDED: 'ended',
} as const;

export type MatchStatus = (typeof MatchStatus)[keyof typeof MatchStatus];

export interface GameModeDefinition {
  id: GameMode;
  nameKey: string;
  defaultName: string;
  badgeLabel: string;
  description: string;
  isLiveGame: boolean;
  hasAi: boolean;
}

/**
 * Returns true if the game mode is an active live match (PvE, PvP, AI vs AI)
 */
export function isLiveGame(mode: GameMode): boolean {
  return mode !== 'analysis';
}

/**
 * Returns true if the mode is Player vs AI (PvE)
 */
export function isPveMode(mode: GameMode): boolean {
  return mode === 'pve';
}

/**
 * Returns true if the mode is Local Player vs Player (PvP)
 */
export function isPvpMode(mode: GameMode): boolean {
  return mode === 'pvp';
}

/**
 * Returns true if the mode is AI vs AI simulation
 */
export function isAiVsAiMode(mode: GameMode): boolean {
  return mode === 'ai_vs_ai';
}

/**
 * Returns true if any AI is actively computing moves in this mode
 */
export function hasAiPlayer(mode: GameMode): boolean {
  return mode === 'pve' || mode === 'ai_vs_ai';
}

/**
 * Determines if a human player is expected to move for the given turn
 */
export function isHumanTurnInMode(
  mode: GameMode,
  currentTurn: PieceColor,
  humanColor: PieceColor = 'red'
): boolean {
  switch (mode) {
    case 'analysis':
      return true;
    case 'pvp':
      return true;
    case 'pve':
      return currentTurn === humanColor;
    case 'ai_vs_ai':
      return false;
  }
}

/**
 * Determines if an AI engine is expected to move for the given turn
 */
export function isAiTurnInMode(
  mode: GameMode,
  currentTurn: PieceColor,
  humanColor: PieceColor = 'red'
): boolean {
  switch (mode) {
    case 'analysis':
      return false;
    case 'pvp':
      return false;
    case 'pve':
      return currentTurn !== humanColor;
    case 'ai_vs_ai':
      return true;
  }
}
