/**
 * Parses ChessDB's pipe-separated `queryall` response without making network calls.
 * Re-exported from the public parser module for existing consumers.
 *
 * @packageDocumentation
 */

/** A move entry decoded from the ChessDB query response format. */
export interface ChessDbMoveEntry {
  uci: string;
  scoreCp: number;
  rank: number;
  depth: number;
}

/** Normalized ChessDB response, including a best move when available. */
export interface ParsedChessDbResult {
  moves: ChessDbMoveEntry[];
  bestMove?: string;
  status: 'ok' | 'unknown' | 'error';
}

/**
 * Parses a text response from a ChessDB `queryall` or `querybest` request.
 *
 * @param text Response body containing pipe-separated move records.
 * @returns Parsed move records and an `ok` or `unknown` status.
 * @remarks
 * Unknown, invalid, and empty responses produce an empty move list with `unknown` status.
 */
export function parseChessDbResponse(text: string): ParsedChessDbResult {
  const trimmed = text.trim();
  if (
    !trimmed ||
    trimmed.startsWith('unknown') ||
    trimmed.startsWith('nobestmove') ||
    trimmed.startsWith('invalid')
  ) {
    return { moves: [], status: 'unknown' };
  }

  const entries = trimmed.split('|');
  const moves: ChessDbMoveEntry[] = [];

  for (const entry of entries) {
    if (!entry.trim()) continue;
    const parts = entry.split(',');
    let uci = '';
    let scoreCp = 0;
    let rank = moves.length;
    let depth = 25;

    for (const part of parts) {
      const idx = part.indexOf(':');
      if (idx === -1) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();

      if (key === 'move') {
        uci = val;
      } else if (key === 'score') {
        scoreCp = Number.parseInt(val, 10) || 0;
      } else if (key === 'rank') {
        rank = Number.parseInt(val, 10) || 0;
      } else if (key === 'depth') {
        depth = Number.parseInt(val, 10) || 25;
      }
    }

    if (uci && /^[a-i][0-9][a-i][0-9]$/.test(uci)) {
      moves.push({ uci, scoreCp, rank, depth });
    }
  }

  const bestMove = moves[0]?.uci;
  return {
    moves,
    bestMove,
    status: moves.length > 0 ? 'ok' : 'unknown',
  };
}
