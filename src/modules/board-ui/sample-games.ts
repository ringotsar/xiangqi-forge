/**
 * Adapts the built-in game collection into sample-game data for import UI.
 *
 * @remarks
 * The source dataset and lookup behavior belong to the game-database module;
 * this file only prepares the board UI's sample shape.
 *
 * @packageDocumentation
 */
import { gameDatabase, GameEntry } from '../game-database';

/** A curated game entry with presentation-ready display metadata. */
export interface SampleGame extends GameEntry {
  /** Compatible description field (maps to shortDescription) */
  description: string;
}

/**
 * Sample games array backed dynamically by the GameDatabase.
 * Preserves exact backward compatibility for existing tests and modules
 * with index 0 (Dan Ti Pao), index 1 (Wang vs Zheng), and index 2 (Tsume),
 * while incorporating the full library of 10 memorable historical games with long descriptions.
 */
export const SAMPLE_GAMES: SampleGame[] = gameDatabase.getSampleGames().map((g) => ({
  ...g,
  description: g.shortDescription,
}));

export { gameDatabase };
