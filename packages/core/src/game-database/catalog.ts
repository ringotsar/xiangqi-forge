/**
 * Platform-independent in-memory lookup, search, and multi-criteria filtering engine
 * for curated Xiangqi game collections.
 *
 * @remarks
 * Holds zero embedded game datasets (catalogue data with pending editorial provenance
 * stays isolated in the host app per `docs/architecture/provenance.md` §4). All query
 * methods return fresh arrays and perform O(1) ID lookups via an internal `Map`.
 *
 * @packageDocumentation
 */
import type {
  CategoryDefinition,
  CategorySummary,
  GameCategory,
  GameEntry,
  GameFilter,
  SampleGame,
} from './types';

const DEFAULT_CATEGORIES: readonly CategoryDefinition[] = [
  { id: 'all', label: 'Toutes les parties' },
  { id: 'ancient-study', label: 'Études & Finales anciennes' },
  { id: 'historical-duel', label: 'Duels historiques' },
  { id: 'national-championship', label: 'Championnats nationaux' },
  { id: 'modern-masters', label: 'Maîtres contemporains' },
  { id: 'tactical-puzzle', label: 'Problèmes tactiques' },
];

const DEFAULT_FEATURED_IDS: readonly string[] = [
  'dan-ti-pao-classic',
  'wang-vs-zheng-2022',
  'tsume-mate-puzzle',
];

/**
 * Indexes, filters, and searches an in-memory collection of Xiangqi games.
 *
 * @example
 * ```ts
 * const catalog = new GameCatalog([]);
 * catalog.getStats().total; // 0
 * ```
 */
export class GameCatalog {
  private games: GameEntry[];
  private gameMap: Map<string, GameEntry>;

  /**
   * Creates an indexed catalogue from the supplied game entries.
   *
   * @param initialGames Dataset to index (copied defensively; defaults to empty).
   */
  constructor(initialGames: readonly GameEntry[] = []) {
    this.games = [...initialGames];
    this.gameMap = new Map();
    for (const entry of this.games) {
      this.gameMap.set(entry.id, entry);
    }
  }

  /** Returns a shallow copy of all indexed games. */
  public getAll(): GameEntry[] {
    return [...this.games];
  }

  /** Returns all entries marked as memorable historical games. */
  public getMemorableGames(): GameEntry[] {
    return this.games.filter((g) => g.isMemorable);
  }

  /** Looks up a single game by its stable ID in O(1) time. */
  public getById(id: string): GameEntry | undefined {
    return this.gameMap.get(id);
  }

  /** Returns all games belonging to `category`. */
  public getByCategory(category: GameCategory): GameEntry[] {
    return this.games.filter((g) => g.category === category);
  }

  /** Searches titles, players, year, period, historical notes, category, and tags. */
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

  /** Filters games across memorable flag, category, exact case-insensitive tag, and text query. */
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
      result = result.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.shortTitle.toLowerCase().includes(q) ||
          (g.chineseTitle?.toLowerCase().includes(q) ?? false) ||
          g.redPlayer.toLowerCase().includes(q) ||
          g.blackPlayer.toLowerCase().includes(q) ||
          String(g.year).includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q)) ||
          g.context.toLowerCase().includes(q) ||
          g.historicalSignificance.toLowerCase().includes(q),
      );
    }

    return [...result];
  }

  /** Returns category summaries and game counts across the catalogue. */
  public getCategories(): CategorySummary[] {
    const counts: Partial<Record<GameCategory, number>> = {};
    for (const g of this.games) {
      counts[g.category] = (counts[g.category] ?? 0) + 1;
    }

    return DEFAULT_CATEGORIES.map((def) => ({
      id: def.id,
      label: def.label,
      count: def.id === 'all' ? this.games.length : (counts[def.id] ?? 0),
    }));
  }

  /** Returns distinct tags sorted by descending occurrence count. */
  public getAllTags(): { tag: string; count: number }[] {
    const map = new Map<string, number>();
    for (const g of this.games) {
      for (const t of g.tags) {
        map.set(t, (map.get(t) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Returns featured entries followed by remaining memorable games without duplicates.
   *
   * @param featuredIds Ordered IDs placed at the front of the returned list.
   */
  public getSampleGames(featuredIds: readonly string[] = DEFAULT_FEATURED_IDS): GameEntry[] {
    const result: GameEntry[] = [];
    for (const id of featuredIds) {
      const found = this.getById(id);
      if (found) result.push(found);
    }
    for (const entry of this.getMemorableGames()) {
      if (!result.some((existing) => existing.id === entry.id)) {
        result.push(entry);
      }
    }
    return result;
  }

  /** Inserts a new game if its ID is not already present in the catalogue. */
  public addCustomGame(entry: GameEntry): void {
    if (!this.gameMap.has(entry.id)) {
      this.games.push(entry);
      this.gameMap.set(entry.id, entry);
    }
  }

  /** Returns aggregate catalogue statistics. */
  public getStats(): { total: number; memorableCount: number; categoriesCount: number } {
    return {
      total: this.games.length,
      memorableCount: this.getMemorableGames().length,
      categoriesCount: this.getCategories().length - 1,
    };
  }
}

/** Adapts catalogue entries into {@link SampleGame} records with `description` populated. */
export function toSampleGames(entries: readonly GameEntry[]): SampleGame[] {
  return entries.map((entry) => ({
    ...entry,
    description: entry.shortDescription,
  }));
}
