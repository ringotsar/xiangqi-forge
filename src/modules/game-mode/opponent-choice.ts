/**
 * Says which computer opponent a game mode plays against.
 *
 * @remarks
 * In `pve` and `ai_vs_ai` the opponent is one of the four built-in bots: the
 * one of the level the player last picked. In `lab` it is always the custom
 * bot, whose search settings the player sets one by one, and it plays nowhere
 * else. Pure; `useGameModeController` holds the picked level
 * and the custom settings.
 *
 * @packageDocumentation
 */
import type { AiDifficultyLevel, AiPresetLevel } from '../play-vs-ai';
import type { GameMode } from './types';

/**
 * The level of the computer opponent in `mode`, given the level the player
 * last picked among the bots.
 *
 * @param mode Game mode the opponent plays in.
 * @param pickedLevel Level last picked among the built-in bots.
 * @returns `custom` in the laboratory, `pickedLevel` everywhere else.
 *
 * @example
 * ```ts
 * opponentLevelInMode('lab', 'easy'); // 'custom'
 * opponentLevelInMode('pve', 'easy'); // 'easy'
 * ```
 */
export function opponentLevelInMode(mode: GameMode, pickedLevel: AiPresetLevel): AiDifficultyLevel {
  return mode === 'lab' ? 'custom' : pickedLevel;
}
