/**
 * Binds the pure {@link GameCatalog} engine to the web app's built-in historical games.
 *
 * @remarks
 * `memorable-games-data.ts` stays in the web app (outside `packages/core`) until its
 * editorial provenance record is completed (`docs/architecture/provenance.md` §4);
 * all search, filter, and lookup operations come from `@xiangqi-forge/core/game-database`.
 *
 * @packageDocumentation
 */
import { GameCatalog, type GameEntry } from '@xiangqi-forge/core/game-database';
import { MEMORABLE_GAMES_DATA } from './memorable-games-data';

/**
 * Lookup, search, and filtering over the curated historical game collection.
 */
export class GameDatabase extends GameCatalog {
  /**
   * Creates a database from `initialGames` or defaults to {@link MEMORABLE_GAMES_DATA}.
   */
  constructor(initialGames: readonly GameEntry[] = MEMORABLE_GAMES_DATA) {
    super(initialGames);
  }
}

/** Default web game database singleton initialized with {@link MEMORABLE_GAMES_DATA}. */
export const gameDatabase = new GameDatabase();
