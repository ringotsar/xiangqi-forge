import { EngineEvaluation, EngineScore, EnginePvMove } from './types';
import { parseUciMove } from '../xiangqi-core/coordinates';
import { PieceColor } from '../xiangqi-core/types';
import { XiangqiGame } from '../xiangqi-core/game';

/**
 * Format score from raw cp/mate to normalized Red perspective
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
    const winningForRed = (value > 0 && isRed) || (value < 0 && !isRed);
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

export interface ParsedUciInfo extends Partial<EngineEvaluation> {
  multipv?: number;
}

/**
 * Parse a UCI "info" line into an EngineEvaluation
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
 * Parse a UCI "bestmove" line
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

export interface ChessDbMoveEntry {
  uci: string;
  scoreCp: number;
  rank: number;
  depth: number;
}

export interface ParsedChessDbResult {
  moves: ChessDbMoveEntry[];
  bestMove?: string;
  status: 'ok' | 'unknown' | 'error';
}

/**
 * Analyse la réponse texte de l'API ChessDB (action=queryall ou querybest)
 * Format type : "move:b2e2,score:18,rank:0,depth:35|move:b0c2,score:12,rank:1..."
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
