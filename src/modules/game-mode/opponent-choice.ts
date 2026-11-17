/**
 * Says which bot opponent a game mode plays against.
 *
 * @remarks
 * In `humanVsBot` and `botVsBot` the opponent is one of the four built-in bots: the
 * one of the difficulty the player last picked. In `lab` it is always the custom
 * bot, whose search settings the player sets one by one, and it plays nowhere
 * else. Pure; `useGameModeController` holds the picked difficulty
 * and the custom settings.
 *
 * @packageDocumentation
 */
import type { BotDifficulty, BotPresetDifficulty } from '../solo-game';
import type { GameMode } from './types';

/**
 * The difficulty of the bot opponent in `mode`, given the difficulty the player
 * last picked among the bots.
 *
 * @param mode Game mode the opponent plays in.
 * @param pickedDifficulty Difficulty last picked among the built-in bots.
 * @returns `custom` in the laboratory, `pickedDifficulty` everywhere else.
 *
 * @example
 * ```ts
 * opponentDifficultyInMode('lab', 'easy'); // 'custom'
 * opponentDifficultyInMode('humanVsBot', 'easy'); // 'easy'
 * ```
 */
export function opponentDifficultyInMode(
  mode: GameMode,
  pickedDifficulty: BotPresetDifficulty,
): BotDifficulty {
  return mode === 'lab' ? 'custom' : pickedDifficulty;
}
