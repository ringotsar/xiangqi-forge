/**
 * Says which bot opponent a game mode plays against.
 *
 * @remarks
 * In `humanVsBot` and `botVsBot` the opponent is one of the four built-in bots: the
 * one of the level the player last picked. In `lab` it is always the custom
 * bot, whose search settings the player sets one by one, and it plays nowhere
 * else. Pure; `useGameModeController` holds the picked level
 * and the custom settings.
 *
 * @packageDocumentation
 */
import type { BotLevel, BotPresetLevel } from '../solo-game';
import type { GameMode } from './types';

/**
 * The level of the bot opponent in `mode`, given the level the player
 * last picked among the bots.
 *
 * @param mode Game mode the opponent plays in.
 * @param pickedLevel Level last picked among the built-in bots.
 * @returns `custom` in the laboratory, `pickedLevel` everywhere else.
 *
 * @example
 * ```ts
 * opponentLevelInMode('lab', 'easy'); // 'custom'
 * opponentLevelInMode('humanVsBot', 'easy'); // 'easy'
 * ```
 */
export function opponentLevelInMode(mode: GameMode, pickedLevel: BotPresetLevel): BotLevel {
  return mode === 'lab' ? 'custom' : pickedLevel;
}
