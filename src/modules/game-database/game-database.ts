/**
 * Provides in-memory lookup, filtering, and search for curated Xiangqi games.
 *
 * @remarks
 * The database owns no persistence or network access; searches scan the bounded
 * local collection while ID lookup uses the constructor-built map.
 *
 * @packageDocumentation
 */
import { GameEntry, GameCategory, GameFilter, CategorySummary } from './types';
import { MEMORABLE_GAMES_DATA } from './memorable-games-data';

/**
 * Provides lookup, search, and filtering for the curated historical game collection.
 *
 * @remarks
 * The constructor builds an ID index once; list and filter operations return new
 * arrays so callers cannot change the collection by reordering their results.
 */
export class GameDatabase {
  private games: GameEntry[];
  private gameMap: Map<string, GameEntry>;

  /**
   * Creates a database from the supplied games or the built-in collection.
   *
   * @param initialGames Dataset to index; defaults to the curated collection.
   */
  constructor(initialGames: GameEntry[] = MEMORABLE_GAMES_DATA) {
    this.games = [...initialGames];
    this.gameMap = new Map();
    for (const g of this.games) {
      this.gameMap.set(g.id, g);
    }
  }

  /**
   * Get all games in the database
   */
  public getAll(): GameEntry[] {
    return [...this.games];
  }

  /**
   * Get the 10 memorable historical games
   */
  public getMemorableGames(): GameEntry[] {
    return this.games.filter((g) => g.isMemorable);
  }

  /**
   * Find a game by its unique ID
   */
  public getById(id: string): GameEntry | undefined {
    return this.gameMap.get(id);
  }

  /**
   * Get games by category
   */
  public getByCategory(category: GameCategory): GameEntry[] {
    return this.games.filter((g) => g.category === category);
  }

  /**
   * Search games across titles, players, historical context, tags and year
   */
  public search(query: string): GameEntry[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.getAll();

    return this.games.filter((g) => {
      const matchTitle =
        g.title.toLowerCase().includes(q) || g.shortTitle.toLowerCase().includes(q);
      const matchChinese = g.chineseTitle?.toLowerCase().includes(q) ?? false;
      const matchPlayers =
        g.redPlayer.toLowerCase().includes(q) || g.blackPlayer.toLowerCase().includes(q);
      const matchYear = String(g.year).includes(q);
      const matchPeriod = g.period?.toLowerCase().includes(q) ?? false;
      const matchContext = g.context.toLowerCase().includes(q);
      const matchSignificance = g.historicalSignificance.toLowerCase().includes(q);
      const matchTags = g.tags.some((t) => t.toLowerCase().includes(q));
      const matchCategory = g.categoryLabel.toLowerCase().includes(q);

      return (
        matchTitle ||
        matchChinese ||
        matchPlayers ||
        matchYear ||
        matchPeriod ||
        matchContext ||
        matchSignificance ||
        matchTags ||
        matchCategory
      );
    });
  }

  /**
   * Multi-criteria filtering
   */
  public filter(filter: GameFilter): GameEntry[] {
    let result = this.games;

    if (filter.isMemorableOnly) {
      result = result.filter((g) => g.isMemorable);
    }

    if (filter.category && filter.category !== 'all') {
      result = result.filter((g) => g.category === filter.category);
    }

    if (filter.tag) {
      const tagLower = filter.tag.toLowerCase();
      result = result.filter((g) => g.tags.some((t) => t.toLowerCase() === tagLower));
    }

    if (filter.searchQuery && filter.searchQuery.trim()) {
      const q = filter.searchQuery.trim().toLowerCase();
      result = result.filter((g) => {
        return (
          g.title.toLowerCase().includes(q) ||
          g.shortTitle.toLowerCase().includes(q) ||
          (g.chineseTitle?.toLowerCase().includes(q) ?? false) ||
          g.redPlayer.toLowerCase().includes(q) ||
          g.blackPlayer.toLowerCase().includes(q) ||
          String(g.year).includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q)) ||
          g.context.toLowerCase().includes(q) ||
          g.historicalSignificance.toLowerCase().includes(q)
        );
      });
    }

    return result;
  }

  /**
   * Get category summaries with game counts
   */
  public getCategories(): CategorySummary[] {
    const counts: Record<string, number> = {};
    for (const g of this.games) {
      counts[g.category] = (counts[g.category] || 0) + 1;
    }

    const categories: CategorySummary[] = [
      { id: 'all', label: 'Toutes les parties', count: this.games.length },
      {
        id: 'ancient-study',
        label: 'Études & Finales anciennes',
        count: counts['ancient-study'] || 0,
      },
      { id: 'historical-duel', label: 'Duels historiques', count: counts['historical-duel'] || 0 },
      {
        id: 'national-championship',
        label: 'Championnats nationaux',
        count: counts['national-championship'] || 0,
      },
      {
        id: 'modern-masters',
        label: 'Maîtres contemporains',
        count: counts['modern-masters'] || 0,
      },
      {
        id: 'tactical-puzzle',
        label: 'Problèmes tactiques',
        count: counts['tactical-puzzle'] || 0,
      },
    ];

    return categories;
  }

  /**
   * Get all unique tags with usage count
   */
  public getAllTags(): { tag: string; count: number }[] {
    const map = new Map<string, number>();
    for (const g of this.games) {
      for (const t of g.tags) {
        map.set(t, (map.get(t) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Ordered array specifically tailored for SAMPLE_GAMES backward compatibility:
   * [0] = Dan Ti Pao
   * [1] = Wang vs Zheng
   * [2] = Mat canonique Tsume
   * [3..12] = 10 memorable games
   */
  public getSampleGames(): GameEntry[] {
    const danTiPao = this.getById('dan-ti-pao-classic');
    const wangVsZheng = this.getById('wang-vs-zheng-2022');
    const tsume = this.getById('tsume-mate-puzzle');
    const memorable = this.getMemorableGames();

    const result: GameEntry[] = [];
    if (danTiPao) result.push(danTiPao);
    if (wangVsZheng) result.push(wangVsZheng);
    if (tsume) result.push(tsume);

    for (const m of memorable) {
      if (!result.some((r) => r.id === m.id)) {
        result.push(m);
      }
    }
    return result;
  }

  /**
   * Add a custom game into the database
   */
  public addCustomGame(entry: GameEntry): void {
    if (!this.gameMap.has(entry.id)) {
      this.games.push(entry);
      this.gameMap.set(entry.id, entry);
    }
  }

  /**
   * Return high-level stats
   */
  public getStats() {
    return {
      total: this.games.length,
      memorableCount: this.getMemorableGames().length,
      categoriesCount: this.getCategories().length - 1,
    };
  }
}

/** Global singleton database instance */
export const gameDatabase = new GameDatabase();
