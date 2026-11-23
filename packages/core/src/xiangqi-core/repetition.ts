/**
 * Identifies repeated Xiangqi positions and their perpetual-check consequence.
 *
 * @remarks
 * Position identity uses the board and the side to move. The half-move clock and
 * full-move number in FEN describe the route to a position, not the position itself.
 *
 * @packageDocumentation
 */
import { GameTermination } from './termination';
import type { Move, PieceColor } from './types';

/** One played move's facts needed to decide whether a side checked continuously. */
type RepetitionMove = Pick<Move, 'piece' | 'isCheck'>;

/**
 * Removes the move counters from a Xiangqi FEN, leaving its board and side to move.
 *
 * @param fen Full Xiangqi FEN.
 * @returns The board and side-to-move fields.
 * @throws Error when the FEN does not contain both required fields.
 */
export function normalizePositionFen(fen: string): string {
  const [board, sideToMove] = fen.trim().split(/\s+/);
  if (!board || !sideToMove) {
    throw new Error('A Xiangqi FEN must contain a board and a side to move');
  }
  return `${board} ${sideToMove}`;
}

/**
 * Finds the first position in the game that occurred three times.
 *
 * @param positions Normalized starting position followed by the position after each move.
 * @param moves Moves that lead from each position to the next.
 * @returns A draw for an ordinary repetition, a loss for a sole perpetual checker,
 *   or `null` when no position has occurred three times.
 * @throws Error when the position and move histories do not describe one game.
 * @remarks
 * The first three occurrences delimit the two repeated sequences. A move's
 * `isCheck` flag says whether its mover left the opposing general in check. If the
 * same side did so on every one of its moves in both sequences, that side loses.
 * If neither side, or both sides, checked on every move, no sole offender is
 * identified and the repetition is a draw. Returning the first repetition keeps
 * the game ended if a caller later replays moves beyond its recorded result.
 */
export function getRepetitionTermination(
  positions: readonly string[],
  moves: readonly RepetitionMove[],
): GameTermination | null {
  if (positions.length !== moves.length + 1) {
    throw new Error('Repetition history must contain one more position than moves');
  }

  const occurrencesByPosition = new Map<string, number[]>();
  for (const [index, position] of positions.entries()) {
    const occurrences = occurrencesByPosition.get(position) ?? [];
    occurrences.push(index);
    occurrencesByPosition.set(position, occurrences);
    if (occurrences.length === 3) {
      const firstOccurrence = occurrences[0];
      if (firstOccurrence === undefined) return null;

      const repeatedMoves = moves.slice(firstOccurrence, index);
      const checksEveryMove = (color: PieceColor): boolean => {
        const sideMoves = repeatedMoves.filter((move) => move.piece.color === color);
        return sideMoves.length > 0 && sideMoves.every((move) => move.isCheck);
      };

      const redChecksEveryMove = checksEveryMove('red');
      const blackChecksEveryMove = checksEveryMove('black');
      if (redChecksEveryMove !== blackChecksEveryMove) {
        return GameTermination.repetition(redChecksEveryMove ? 'red' : 'black');
      }
      return GameTermination.repetition(null);
    }
  }

  return null;
}
