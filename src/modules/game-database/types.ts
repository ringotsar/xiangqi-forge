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

export interface GameFilter {
  category?: GameCategory | 'all';
  searchQuery?: string;
  tag?: string;
  isMemorableOnly?: boolean;
}

export interface CategorySummary {
  id: GameCategory | 'all';
  label: string;
  count: number;
}
