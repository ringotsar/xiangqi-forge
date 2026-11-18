/**
 * Defines game-entry, category, and filter contracts for the local game catalog.
 *
 * @remarks
 * These shapes describe client-side curated data and do not imply a remote
 * database or persistence layer.
 *
 * @packageDocumentation
 */
/**
 * Game Database Types for Xiangqi Forge
 * Represents structured Xiangqi games, historical studies, and championships
 */

export type GameCategory =
  | 'ancient-study'
  | 'historical-duel'
  | 'national-championship'
  | 'modern-masters'
  | 'tactical-puzzle';

/** Curated game metadata and PGN used by the game database and browser. */
export interface GameEntry {
  /** Unique permanent ID (slug) */
  id: string;
  /** Full display title */
  title: string;
  /** Short display title for compact cards/chips */
  shortTitle: string;
  /** Original Chinese title if applicable */
  chineseTitle?: string;
  /** Year of game or compilation */
  year: number | string;
  /** Historical period or dynasty */
  period?: string;
  /** Categorization */
  category: GameCategory;
  /** Human-readable category label */
  categoryLabel: string;
  /** Red player / camp */
  redPlayer: string;
  /** Black player / camp */
  blackPlayer: string;
  /** Game outcome */
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  /** Human-friendly result label */
  resultLabel: string;
  /** Event name */
  event?: string;
  /** Location / site */
  site?: string;
  /** Date string */
  date?: string;
  /** Brief one-line summary */
  shortDescription: string;
  /** Historical context (Contexte) */
  context: string;
  /** Board configuration details (Configuration) */
  configuration?: string;
  /** Historical importance and legacy (Portée historique) */
  historicalSignificance: string;
  /** Formatted long description with Markdown headings */
  longDescription: string;
  /** Search and filtering tags */
  tags: string[];
  /** Custom initial FEN if not standard setup */
  initialFen?: string;
  /** Complete Xiangqi PGN text */
  pgn: string;
  /** Whether this is one of the 10 memorable games */
  isMemorable?: boolean;
  /** Featured game flag */
  featured?: boolean;
}

/** Optional criteria applied when filtering the game collection. */
export interface GameFilter {
  category?: GameCategory | 'all';
  searchQuery?: string;
  tag?: string;
  isMemorableOnly?: boolean;
}

/** A curated game entry with presentation-ready display metadata. */
export interface SampleGame extends GameEntry {
  /** Short summary alias kept for compatibility with sample-game callers. */
  description: string;
}

/** Category definition with stable machine identifier and default label. */
export interface CategoryDefinition {
  readonly id: GameCategory | 'all';
  readonly label: string;
}

/** Display label and count for one game category. */
export interface CategorySummary extends CategoryDefinition {
  count: number;
}
