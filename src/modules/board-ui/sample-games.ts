import { gameDatabase, GameEntry } from '../game-database';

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
