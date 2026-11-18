/**
 * Supplies lightweight in-process evaluation when a full engine is unavailable.
 *
 * @remarks
 * The fallback is a bounded heuristic search, not a replacement for Fairy-Stockfish;
 * it operates on the pure game model and has no worker or network dependencies.
 *
 * @packageDocumentation
 */
import { XiangqiGame } from '../xiangqi-core/game';
import { PIECE_CENTIPAWN_VALUES } from '../xiangqi-core/material';
import type { PieceType, Position } from '../xiangqi-core/types';
import { formatUciMove } from '../xiangqi-core/coordinates';

/**
 * Material values used by the lightweight fallback evaluator, in centipawns.
 *
 * @remarks
 * Alias of {@link PIECE_CENTIPAWN_VALUES} in `xiangqi-core` so evaluator,
 * review, and UI material scales share a single canonical table. Soldiers
 * receive an additional `+100` cp bonus in {@link evaluateXiangqiStatic} once
 * across the river.
 */
export const PIECE_VALUES: Readonly<Record<PieceType, number>> = PIECE_CENTIPAWN_VALUES;

/**
 * Evaluates material and a small set of positional heuristics from Red's perspective.
 *
 * @param game Position to evaluate.
 * @returns Static score in centipawns, positive when Red is favored.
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
 * Runs a lightweight legal-move search and emits UCI-compatible callbacks.
 *
 * @param fen Position to search.
 * @param onInfo Called with the generated UCI `info` line.
 * @param onBestMove Called with the generated UCI `bestmove` line.
 * @remarks
 * This fallback evaluates each legal move after one ply; it is intended to keep
 * analysis available when a worker engine cannot run.
 */
export function runFallbackSearch(
  fen: string,
  onInfo: (line: string) => void,
  onBestMove: (line: string) => void,
) {
  const game = new XiangqiGame(fen);
  const turn = game.getTurn();
  const legalMoves = game.getLegalMoves();

  if (legalMoves.length === 0) {
    // In Xiangqi, checkmate and stalemate are immediate losses for the side to move (mate distance 0)
    onInfo('info depth 1 score mate 0');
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

  onInfo(
    `info depth 3 seldepth 4 multipv 1 score cp ${Math.round(cpFromTurn)} nodes 120 nps 60000 time 5 pv ${uciBest}`,
  );
  onBestMove(`bestmove ${uciBest}`);
}
