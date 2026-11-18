/**
 * Adapts the built-in game collection into sample-game data for import UI and defaults.
 *
 * @remarks
 * Delegates record mapping to `toSampleGames` from `@xiangqi-forge/core/game-database`
 * while preserving exact index ordering for default/memorable game consumers.
 *
 * @packageDocumentation
 */
import { toSampleGames, type SampleGame } from '@xiangqi-forge/core/game-database';
import { gameDatabase } from './game-database';

export type { SampleGame };

/** Built-in sample games ordered with featured demos first followed by the 10 memorable games. */
export const SAMPLE_GAMES: SampleGame[] = toSampleGames(gameDatabase.getSampleGames());
