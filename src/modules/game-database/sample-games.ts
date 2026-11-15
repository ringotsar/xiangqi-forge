/**
 * Adapts the built-in game collection into sample-game data for import UI and defaults.
 *
 * @remarks
 * The source dataset and lookup behavior belong to the game-database module;
 * this file prepares the backward-compatible SampleGame structure and curated games list.
 *
 * @packageDocumentation
 */
import { gameDatabase } from './game-database';
import type { GameEntry } from './types';

/** A curated game entry with presentation-ready display metadata. */
export interface SampleGame extends GameEntry {
  /** Compatible description field (maps to shortDescription) */
  description: string;
}

/**
 * Sample games array backed dynamically by the GameDatabase.
 *
 * @remarks
 * Preserves exact backward compatibility for existing tests and modules
 * with index 0 (Dan Ti Pao), index 1 (Wang vs Zheng), and index 2 (Tsume),
 * while incorporating the full library of 10 memorable historical games with long descriptions.
 */
export const SAMPLE_GAMES: SampleGame[] = gameDatabase.getSampleGames().map((g) => ({
  ...g,
  description: g.shortDescription,
}));
