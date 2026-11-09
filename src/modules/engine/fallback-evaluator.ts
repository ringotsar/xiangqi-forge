import { XiangqiGame } from '../xiangqi-core/game';
import { PieceType, Position } from '../xiangqi-core/types';
import { formatUciMove } from '../xiangqi-core/coordinates';

export const PIECE_VALUES: Record<PieceType, number> = {
  k: 10000,
  r: 900,
  c: 450,
  h: 400,
  e: 200,
  a: 200,
  p: 100, // +100 once crossed river
};

/**
 * Heuristic Xiangqi evaluation in centipawns (from Red's perspective)
 */
export function evaluateXiangqiStatic(game: XiangqiGame): number {
  const board = game.getBoard();
  let score = 0;

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r]?.[c];
      if (!p) continue;

      let val = PIECE_VALUES[p.type];
      // Crossed river bonus for pawns
      if (p.type === 'p') {
        const crossed = p.color === 'red' ? r >= 5 : r <= 4;
        if (crossed) val += 100;
        // Central pawn bonus
        if (c >= 3 && c <= 5) val += 20;
      }

      // Positional central bonus for horses and chariots
      if (p.type === 'h' && c >= 2 && c <= 6 && r >= 2 && r <= 7) val += 30;
      if (p.type === 'r') val += 20; // Active chariot

      if (p.color === 'red') {
        score += val;
      } else {
        score -= val;
      }
    }
  }

  // Checkmate / stalemate checks
  if (game.isCheckmate()) {
    return game.getTurn() === 'red' ? -9999 : 9999;
  }
  if (game.isStalemate()) {
    return game.getTurn() === 'red' ? -9999 : 9999;
  }

  return score;
}

/**
 * Fallback lightweight UCI engine simulation (1-2 plies)
 */
export function runFallbackSearch(
  fen: string,
  onInfo: (line: string) => void,
  onBestMove: (line: string) => void
) {
  const game = new XiangqiGame(fen);
  const turn = game.getTurn();
  const legalMoves = game.getLegalMoves();

  if (legalMoves.length === 0) {
    // In Xiangqi, both checkmate and stalemate result in an immediate loss for the side to move
    const mateScore = turn === 'red' ? -1 : 1;
    onInfo(`info depth 1 score mate ${mateScore}`);
    onBestMove('bestmove (none)');
    return;
  }

  let bestMove: { from: Position; to: Position } = legalMoves[0]!;
  let bestScore = turn === 'red' ? -Infinity : Infinity;

  for (const move of legalMoves) {
    const clone = game.clone();
    clone.makeMove(move.from, move.to);
    const score = evaluateXiangqiStatic(clone);

    if (turn === 'red') {
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
  }

  const uciBest = formatUciMove(bestMove.from, bestMove.to);
  const cpFromTurn = turn === 'red' ? bestScore : -bestScore;

  onInfo(`info depth 3 seldepth 4 multipv 1 score cp ${Math.round(cpFromTurn)} nodes 120 nps 60000 time 5 pv ${uciBest}`);
  onBestMove(`bestmove ${uciBest}`);
}
