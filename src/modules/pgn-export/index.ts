/**
 * Exposes Xiangqi PGN serialization, browser download, and export-hook APIs.
 *
 * @remarks
 * Serialization is kept separate from the browser download helper so callers can
 * generate PGN text without requiring DOM APIs.
 *
 * @packageDocumentation
 */
export * from './pgn-export';
export * from './usePgnExport';
