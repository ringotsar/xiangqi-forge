/**
 * Defines application game modes, statuses, and turn-ownership helpers.
 *
 * @remarks
 * These contracts model application orchestration, not Xiangqi legality or
 * board-state transitions.
 *
 * @packageDocumentation
 */
import { PieceColor } from '../xiangqi-core/types';

/**
 * Supported application game modes
 * - 'analysis': Free PGN study, variation browsing, and engine analysis
 * - 'pve': Player vs Fairy-Stockfish AI
 * - 'pvp': Local 2-player pass-and-play on the same board
 * - 'ai_vs_ai': Autonomous AI vs AI engine match
 * - 'lab': Player vs an opponent whose search settings the player chooses
 */
/** Supported application modes for playing or reviewing Xiangqi games. */
export type GameMode = 'analysis' | 'pve' | 'pvp' | 'ai_vs_ai' | 'lab';

/** The modes in which one human plays against the computer. */
export type HumanVsComputerMode = 'pve' | 'lab';

/**
 * Mutually exclusive match lifecycle states (Finite State Machine):
 * - 'idle': Analysis mode or no game active
 * - 'setup': Pre-match configuration lobby (choosing time control, bot, side)
 * - 'playing': Live match in progress (clocks ticking, interactive turns)
 * - 'ended': Match concluded (checkmate, stalemate, timeout, resign, draw)
 */
/** Describes the lifecycle state of a match. */
export const MatchStatus = {
  IDLE: 'idle',
  SETUP: 'setup',
  PLAYING: 'playing',
  ENDED: 'ended',
} as const;

/** Union of the supported match lifecycle values. */
export type MatchStatus = (typeof MatchStatus)[keyof typeof MatchStatus];

/** Definition and display metadata for a game mode. */
export interface GameModeDefinition {
  id: GameMode;
  nameKey: string;
  defaultName: string;
  badgeLabel: string;
  description: string;
  isLiveGame: boolean;
  hasAi: boolean;
  /** See {@link showsAnalysisAids}. */
  showsAnalysisAids: boolean;
}

/**
 * Returns true if the game mode is an active live match (PvE, PvP, AI vs AI)
 */
/** Reports whether a mode represents an active live game. */
export function isLiveGame(mode: GameMode): boolean {
  return mode !== 'analysis';
}

/**
 * Reports whether a mode displays, without being asked, what the engine thinks
 * of the position: the evaluation bar, the best-move arrow and the evaluation
 * graph.
 *
 * @remarks
 * A game played by a human gets none of them, whoever the opponent is: they tell
 * the player who is winning and which move to play. Hiding them does not stop the
 * engine: positions are still evaluated in the background, which is what the
 * end-of-game review and the bot's draw decisions rely on.
 *
 * The laboratory answers `false` here and lets the player switch each aid on:
 * what a screen shows is decided by `aidsShownInMode` (`analysis-aids.ts`).
 *
 * @example
 * ```ts
 * showsAnalysisAids('analysis'); // true
 * showsAnalysisAids('pve'); // false
 * ```
 */
export function showsAnalysisAids(mode: GameMode): boolean {
  return mode === 'analysis' || mode === 'ai_vs_ai';
}

/**
 * Returns true if the mode is Player vs AI (PvE)
 */
/** Reports whether the mode is the one played against a bot of a fixed level. */
export function isPveMode(mode: GameMode): boolean {
  return mode === 'pve';
}

/** Reports whether the mode is the laboratory. */
export function isLabMode(mode: GameMode): boolean {
  return mode === 'lab';
}

/**
 * Reports whether one human plays against the computer in this mode.
 *
 * @remarks
 * `pve` and `lab` are the same game: the human has one colour, the computer the
 * other, and the result is told from the human's side. They differ in how the
 * opponent is chosen and in what the screen shows, not in how a game unfolds.
 *
 * @example
 * ```ts
 * isHumanVsComputerMode('lab'); // true
 * isHumanVsComputerMode('ai_vs_ai'); // false
 * ```
 */
export function isHumanVsComputerMode(mode: GameMode): mode is HumanVsComputerMode {
  return mode === 'pve' || mode === 'lab';
}

/**
 * Returns true if the mode is Local Player vs Player (PvP)
 */
/** Reports whether the mode is human versus human. */
export function isPvpMode(mode: GameMode): boolean {
  return mode === 'pvp';
}

/**
 * Returns true if the mode is AI vs AI simulation
 */
/** Reports whether the mode is AI versus AI. */
export function isAiVsAiMode(mode: GameMode): boolean {
  return mode === 'ai_vs_ai';
}

/**
 * Returns true if any AI is actively computing moves in this mode
 */
/** Reports whether the mode includes at least one AI player. */
export function hasAiPlayer(mode: GameMode): boolean {
  return isHumanVsComputerMode(mode) || mode === 'ai_vs_ai';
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
    case 'lab':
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
    case 'lab':
      return currentTurn !== humanColor;
    case 'ai_vs_ai':
      return true;
  }
}
