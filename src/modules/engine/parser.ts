/**
 * Converts UCI and ChessDB text responses into typed engine evaluation data.
 *
 * @remarks
 * This parsing boundary does not initiate searches or perform network requests;
 * malformed response lines are represented as `null` or normalized result data.
 *
 * @packageDocumentation
 */
import { EngineEvaluation, EngineScore, EnginePvMove } from './types';
import { parseUciMove } from '../xiangqi-core/coordinates';
import { PieceColor } from '../xiangqi-core/types';
import { XiangqiGame } from '../xiangqi-core/game';

/**
 * Converts a UCI centipawn or mate score to Red's perspective.
 *
 * @param type - Whether the score is a centipawn value or mate distance.
 * @param value - Raw score reported by the engine from its side-to-move perspective.
 * @param sideToMove - Side whose perspective the raw score uses.
 * @returns A normalized score and a display string.
 */
export function formatEngineScore(
  type: 'cp' | 'mate',
  value: number,
  sideToMove: PieceColor
): EngineScore {
  const isRed = sideToMove === 'red';
  const sign = isRed ? 1 : -1;

  if (type === 'mate') {
    const mateTurns = Math.abs(value);
    // When value is 0, the side to move is already checkmated, so the opponent has won.
    const winningForRed = (value > 0) === isRed;
    const prefix = winningForRed ? 'M' : '-M';
    const scoreRed = winningForRed ? 10000 - mateTurns * 100 : -10000 + mateTurns * 100;
    return {
      type: 'mate',
      value,
      scoreRed,
      formatted: `${prefix}${mateTurns}`,
    };
  }

  // Centipawns
  const scoreInPawns = (value * sign) / 100;
  let formatted = scoreInPawns > 0 ? `+${scoreInPawns.toFixed(2)}` : scoreInPawns.toFixed(2);
  if (scoreInPawns === 0) formatted = '0.00';

  return {
    type: 'cp',
    value,
    scoreRed: scoreInPawns,
    formatted,
  };
}

/** Parsed fields from one UCI `info` line, including its MultiPV index. */
export interface ParsedUciInfo extends Partial<EngineEvaluation> {
  multipv?: number;
}

/**
 * Parses a UCI `info` line and simulates any principal-variation moves.
 *
 * @param line UCI engine output line.
 * @param fen Position to which the line refers.
 * @param currentTurn Side to move in that position.
 * @returns Parsed evaluation data, or `null` when the line is not an `info` line.
 * @remarks
 * Invalid principal-variation simulations are omitted; malformed position data does
 * not prevent the scalar fields in the line from being returned.
 */
export function parseUciInfoLine(
  line: string,
  fen: string,
  currentTurn: PieceColor
): ParsedUciInfo | null {
  if (!line.startsWith('info ')) return null;

  const result: ParsedUciInfo = {
    fen,
    multipv: 1,
  };

  // MultiPV index
  const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
  if (multipvMatch && multipvMatch[1]) {
    result.multipv = Number.parseInt(multipvMatch[1], 10);
  }

  // Depth
  const depthMatch = line.match(/\bdepth\s+(\d+)/);
  if (depthMatch && depthMatch[1]) {
    result.depth = Number.parseInt(depthMatch[1], 10);
  }

  // Seldepth
  const seldepthMatch = line.match(/\bseldepth\s+(\d+)/);
  if (seldepthMatch && seldepthMatch[1]) {
    result.seldepth = Number.parseInt(seldepthMatch[1], 10);
  }

  // Nodes
  const nodesMatch = line.match(/\bnodes\s+(\d+)/);
  if (nodesMatch && nodesMatch[1]) {
    result.nodes = Number.parseInt(nodesMatch[1], 10);
  }

  // NPS
  const npsMatch = line.match(/\bnps\s+(\d+)/);
  if (npsMatch && npsMatch[1]) {
    result.nps = Number.parseInt(npsMatch[1], 10);
  }

  // Time ms
  const timeMatch = line.match(/\btime\s+(\d+)/);
  if (timeMatch && timeMatch[1]) {
    result.timeMs = Number.parseInt(timeMatch[1], 10);
  }

  // Score
  const scoreCpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
  const scoreMateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
  if (scoreCpMatch && scoreCpMatch[1]) {
    const cp = Number.parseInt(scoreCpMatch[1], 10);
    result.score = formatEngineScore('cp', cp, currentTurn);
  } else if (scoreMateMatch && scoreMateMatch[1]) {
    const mate = Number.parseInt(scoreMateMatch[1], 10);
    result.score = formatEngineScore('mate', mate, currentTurn);
  }

  // PV
  const pvIndex = line.indexOf(' pv ');
  if (pvIndex !== -1) {
    const pvStr = line.slice(pvIndex + 4).trim();
    const tokens = pvStr.split(/\s+/).filter(Boolean);
    result.pvUci = tokens;

    // Convert PV moves into detailed moves with board simulation
    const moves: EnginePvMove[] = [];
    try {
      const tempGame = new XiangqiGame(fen);
      for (const token of tokens) {
        const parsed = parseUciMove(token);
        if (parsed) {
          const move = tempGame.makeMove(parsed.from, parsed.to);
          moves.push({
            uci: token,
            from: parsed.from,
            to: parsed.to,
            wxf: move ? move.wxf : undefined,
            chinese: move ? move.chinese : undefined,
          });
        }
      }
    } catch {
      // Ignore simulation errors in deep PV
    }
    result.pvMoves = moves;
  }

  return result;
}

/**
 * Parses a UCI `bestmove` response.
 *
 * @param line Engine output line.
 * @returns Best move and optional ponder move, or `null` for an invalid response.
 */
export function parseBestmoveLine(line: string): { bestMove: string; ponderMove?: string | undefined } | null {
  if (!line.startsWith('bestmove ')) return null;
  const parts = line.trim().split(/\s+/);
  const bestMove = parts[1];
  if (!bestMove) return null;

  let ponderMove: string | undefined = undefined;
  const ponderIndex = parts.indexOf('ponder');
  if (ponderIndex !== -1 && parts[ponderIndex + 1]) {
    ponderMove = parts[ponderIndex + 1];
  }

  return { bestMove, ponderMove };
}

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
  if (!trimmed || trimmed.startsWith('unknown') || trimmed.startsWith('nobestmove') || trimmed.startsWith('invalid')) {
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
