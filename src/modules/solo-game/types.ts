/**
 * Defines bot difficulty, persona, player-side, and game-result contracts.
 *
 * @remarks
 * These types describe application configuration and outcomes without owning
 * engine search or match state.
 *
 * @packageDocumentation
 */
import type { EngineModelId } from '../engine/settings';
import type { GameTerminationReason } from '../xiangqi-core';

/** Re-exports the game-ending reason type used in game results. */
export type { GameTerminationReason };

/** Available bot strength presets, including user-configured settings. */
export type BotDifficulty = 'easy' | 'medium' | 'hard' | 'expert' | 'custom';

/**
 * The difficulties of the built-in bots, weakest first: the ones a player picks
 * from before a game against the bot. The custom difficulty is not one of them; it
 * is the opponent of the laboratory.
 */
export type BotPresetDifficulty = Exclude<BotDifficulty, 'custom'>;

/** Side selected for the human player before a solo game. */
export type PlayerSideChoice = 'red' | 'black' | 'random';

/** Personality metadata shown for a bot difficulty preset. */
export interface BotPersona {
  id: BotDifficulty | string;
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

/**
 * Search settings and display data of a built-in or custom bot difficulty.
 *
 * @remarks
 * A bot's strength comes from `nodes`, `depth`, `movetimeMs` and `multiPv`, which
 * are sent to its engine with every move request, and from `skillLevel`, which
 * the application applies to the lines the engine reports. The engine stops at
 * the first of the three limits it reaches.
 */
export interface BotDifficultyConfig {
  id: BotDifficulty;
  name: string;
  /**
   * Maximum number of nodes (positions) the engine examines per move; 0 for no
   * node limit. The same figure gives the same strength on every device.
   */
  nodes: number;
  /** Maximum search depth, in plies. */
  depth: number;
  /**
   * Maximum thinking time per move, in milliseconds. What it allows the engine
   * to compute depends on the device.
   */
  movetimeMs: number;
  /**
   * Shortest time, in milliseconds, between the moment the bot is to move and
   * the moment its move is played. A move found sooner is held back until then;
   * a search that lasts longer is not delayed further. It paces the game and
   * does not change the move. The wait counts on the bot's clock and never
   * exceeds the thinking time the request allows.
   */
  minMoveDelayMs: number;
  /**
   * Number of lines the engine searches and reports (`MultiPV`). With 1 the bot
   * plays the engine's best move. With more, it chooses among the lines
   * according to `skillLevel`, and the same number of nodes reaches a smaller
   * depth.
   */
  multiPv: number;
  /**
   * Choice level, 0 to 20: how often and how far the bot departs from the best
   * of the reported lines (the first-party choice rule in
   * `engine/opponent-level.ts`). No effect at 20 or when `multiPv` is 1.
   */
  skillLevel: number;
  /** Strength shown to the player, in Elo points. An estimate, not a measurement. */
  elo: number;
  description: string;
  drawAcceptanceThresholdCp?: number | undefined;
}

/**
 * Settings the player chooses for the custom bot. `nodes`, `depth`,
 * `multiPv` and `skillLevel` have the meaning they have in
 * {@link BotDifficultyConfig}.
 */
export interface BotCustomSettings {
  nodes: number;
  depth: number;
  /** Maximum thinking time per move, in seconds. */
  movetimeSeconds: number;
  /** Shortest time before the bot plays a move, in seconds. */
  minMoveDelaySeconds: number;
  multiPv: number;
  skillLevel: number;
  threads: number;
  hashSizeMb: number;
  model: EngineModelId;
  drawAcceptanceThresholdCp?: number | undefined;
}

/**
 * Stable, language-independent codes for how a game ended.
 *
 * @remarks
 * `TerminationCode` is the machine form of an ending: it is written to the PGN
 * `Termination` header and used as the key into `ui.gameOver.reasons.*` when the
 * end-of-game window is rendered. It never carries user-facing text.
 * `draw_claim_60` (a player claims the draw 60-move rule allow) is kept
 * distinct from `draw_auto_80` (the mandatory draw after 80 moves without a
 * capture), which the bare `rule_60_moves` reason conflates.
 */
export const TerminationCode = {
  CHECKMATE: 'checkmate',
  STALEMATE: 'stalemate',
  TIMEOUT: 'timeout',
  RESIGNATION: 'resignation',
  DRAW_AGREED: 'draw_agreed',
  DRAW_CLAIM_60: 'draw_claim_60',
  DRAW_AUTO_80: 'draw_auto_80',
  REPETITION: 'repetition',
} as const;

/** Stable machine code for how a game ended. */
export type TerminationCode = (typeof TerminationCode)[keyof typeof TerminationCode];

/**
 * Outcome details recorded when a game ends, in any mode.
 *
 * @remarks
 * `terminationCode` is the stable machine code of the ending; `terminationParams`
 * carries optional structured extras, e.g. `player` = the display name of the bot
 * that claimed or accepted a draw. It is data, not display text: the PGN header
 * and the end-of-game window localize from the code (and, for the two draw codes
 * that carry `player`, from the parameter), never from stored sentences.
 */
export interface GameResult {
  winner: 'human' | 'bot' | 'red' | 'black' | 'draw';
  reason: GameTerminationReason;
  resultScore: '1-0' | '0-1' | '1/2-1/2';
  terminationCode: TerminationCode;
  terminationParams?: Record<string, string> | undefined;
  totalPlies: number;
  date: string;
}
