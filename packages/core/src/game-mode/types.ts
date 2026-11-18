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
 * Supported application modes for playing or reviewing Xiangqi games.
 *
 * - `analysis`: free PGN study, variation browsing and engine analysis.
 * - `humanVsBot`: one human against one of the four built-in bots.
 * - `humanVsHumanLocal`: two humans passing the same screen. `Local` leaves
 *   the name `humanVsHuman…` free for a mode played over a network.
 * - `botVsBot`: a game the bots play alone, to be watched.
 * - `lab`: one human against the custom bot, whose search settings the player
 *   chooses, with the analysis aids on request.
 */
export type GameMode = 'analysis' | 'humanVsBot' | 'humanVsHumanLocal' | 'botVsBot' | 'lab';

/**
 * The solo modes: one human at the board, playing against a bot.
 *
 * @remarks
 * "Solo" is the word for what `humanVsBot` and `lab` have in common, in code
 * and in test ids (`solo-*`). `humanVsBot` names the mode with the four
 * built-in bots only, never the pair.
 */
export type SoloMode = 'humanVsBot' | 'lab';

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
  hasBot: boolean;
  /** See {@link showsAnalysisAids}. */
  showsAnalysisAids: boolean;
}

/**
 * Returns true if the game mode is an active live match (human-vs-bot, local human-vs-human, bot-vs-bot)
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
 * showsAnalysisAids('humanVsBot'); // false
 * ```
 */
export function showsAnalysisAids(mode: GameMode): boolean {
  return mode === 'analysis' || mode === 'botVsBot';
}

/** Reports whether the mode is the one played against one of the four built-in bots. */
export function isHumanVsBotMode(mode: unknown): mode is 'humanVsBot' {
  return mode === 'humanVsBot';
}

/** Reports whether the mode is the laboratory. */
export function isLabMode(mode: unknown): mode is 'lab' {
  return mode === 'lab';
}

/**
 * Reports whether the mode is a solo one: one human plays against a bot.
 *
 * @remarks
 * `humanVsBot` and `lab` are the same game: the human has one colour, the bot the
 * other, and the result is told from the human's side. They differ in how the
 * opponent is chosen and in what the screen shows, not in how a game unfolds.
 *
 * @example
 * ```ts
 * isSoloMode('lab'); // true
 * isSoloMode('botVsBot'); // false
 * ```
 */
export function isSoloMode(mode: unknown): mode is SoloMode {
  return mode === 'humanVsBot' || mode === 'lab';
}

/** Reports whether the mode is the one two humans play on the same screen. */
export function isHumanVsHumanLocalMode(mode: unknown): mode is 'humanVsHumanLocal' {
  return mode === 'humanVsHumanLocal';
}

/** Reports whether the mode is the one the bots play alone. */
export function isBotVsBotMode(mode: unknown): mode is 'botVsBot' {
  return mode === 'botVsBot';
}

/**
 * Returns true if any bot is actively computing moves in this mode
 */
/** Reports whether the mode includes at least one bot player. */
export function hasBotPlayer(mode: GameMode): boolean {
  return isSoloMode(mode) || mode === 'botVsBot';
}

/**
 * Determines if a human player is expected to move for the given turn
 */
export function isHumanTurnInMode(
  mode: GameMode,
  currentTurn: PieceColor,
  humanColor: PieceColor = 'red',
): boolean {
  switch (mode) {
    case 'analysis':
      return true;
    case 'humanVsHumanLocal':
      return true;
    case 'humanVsBot':
    case 'lab':
      return currentTurn === humanColor;
    case 'botVsBot':
      return false;
  }
}

/**
 * Determines if a bot engine is expected to move for the given turn
 */
export function isBotTurnInMode(
  mode: GameMode,
  currentTurn: PieceColor,
  humanColor: PieceColor = 'red',
): boolean {
  switch (mode) {
    case 'analysis':
      return false;
    case 'humanVsHumanLocal':
      return false;
    case 'humanVsBot':
    case 'lab':
      return currentTurn !== humanColor;
    case 'botVsBot':
      return true;
  }
}
