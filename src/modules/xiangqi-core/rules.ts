import { Piece, PieceColor, Position } from './types';
import {
  BOARD_COLS,
  BOARD_ROWS,
} from './constants';
import { cloneBoard, findKing, isInPalace, isInsideBoard } from './board';

/**
 * Check if the two Kings face each other on the same column with no pieces between
 */
export function isFlyingGeneral(board: (Piece | null)[][]): boolean {
  const redKing = findKing(board, 'red');
  const blackKing = findKing(board, 'black');
  if (!redKing || !blackKing) return false;

  if (redKing.col !== blackKing.col) return false;

  const col = redKing.col;
  const minRow = Math.min(redKing.row, blackKing.row);
  const maxRow = Math.max(redKing.row, blackKing.row);

  for (let r = minRow + 1; r < maxRow; r++) {
    if (board[r]?.[col] !== null && board[r]?.[col] !== undefined) {
      return false; // Obstacle exists
    }
  }

  // No pieces between them -> Flying General violation!
  return true;
}

/**
 * Generate pseudo-legal moves for a specific piece at (col, row)
 */
export function getPseudoLegalMoves(
  board: (Piece | null)[][],
  from: Position
): Position[] {
  const piece = board[from.row]?.[from.col];
  if (!piece) return [];

  const moves: Position[] = [];
  const { col, row } = from;
  const color = piece.color;
  const isRed = color === 'red';

  const addIfValid = (c: number, r: number) => {
    if (!isInsideBoard(c, r)) return;
    const dest = board[r]?.[c];
    if (!dest || dest.color !== color) {
      moves.push({ col: c, row: r });
    }
  };

  switch (piece.type) {
    case 'k': {
      // 1 step orthogonally within palace
      const deltas = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ];
      for (const [dc, dr] of deltas) {
        const nc = col + dc;
        const nr = row + dr;
        if (isInPalace(nc, nr, color)) {
          addIfValid(nc, nr);
        }
      }
      break;
    }

    case 'a': {
      // 1 step diagonally within palace
      const deltas = [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ];
      for (const [dc, dr] of deltas) {
        const nc = col + dc;
        const nr = row + dr;
        if (isInPalace(nc, nr, color)) {
          addIfValid(nc, nr);
        }
      }
      break;
    }

    case 'e': {
      // 2 steps diagonally, cannot cross river, eye must be free
      const deltas = [
        [2, 2],
        [2, -2],
        [-2, 2],
        [-2, -2],
      ];
      for (const [dc, dr] of deltas) {
        const nc = col + dc;
        const nr = row + dr;
        if (!isInsideBoard(nc, nr)) continue;

        // River boundary: Red cannot go >= 5; Black cannot go <= 4
        if (isRed && nr >= 5) continue;
        if (!isRed && nr <= 4) continue;

        // Elephant eye check
        const eyeC = col + dc / 2;
        const eyeR = row + dr / 2;
        if (board[eyeR]?.[eyeC] !== null && board[eyeR]?.[eyeC] !== undefined) {
          continue; // Eye is blocked!
        }

        addIfValid(nc, nr);
      }
      break;
    }

    case 'h': {
      // 8 hops, check horse leg (hobbling)
      const hops = [
        { dc: 1, dr: 2, legC: 0, legR: 1 },
        { dc: -1, dr: 2, legC: 0, legR: 1 },
        { dc: 1, dr: -2, legC: 0, legR: -1 },
        { dc: -1, dr: -2, legC: 0, legR: -1 },
        { dc: 2, dr: 1, legC: 1, legR: 0 },
        { dc: 2, dr: -1, legC: 1, legR: 0 },
        { dc: -2, dr: 1, legC: -1, legR: 0 },
        { dc: -2, dr: -1, legC: -1, legR: 0 },
      ];

      for (const hop of hops) {
        const nc = col + hop.dc;
        const nr = row + hop.dr;
        if (!isInsideBoard(nc, nr)) continue;

        // Horse leg
        const legC = col + hop.legC;
        const legR = row + hop.legR;
        if (board[legR]?.[legC] !== null && board[legR]?.[legC] !== undefined) {
          continue; // Leg is blocked!
        }

        addIfValid(nc, nr);
      }
      break;
    }

    case 'r': {
      // Orthogonal rays
      const directions = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ];
      for (const [dc, dr] of directions) {
        let nc = col + dc;
        let nr = row + dr;
        while (isInsideBoard(nc, nr)) {
          const dest = board[nr]?.[nc];
          if (!dest) {
            moves.push({ col: nc, row: nr });
          } else {
            if (dest.color !== color) {
              moves.push({ col: nc, row: nr });
            }
            break; // Stopped by piece
          }
          nc += dc;
          nr += dr;
        }
      }
      break;
    }

    case 'c': {
      // Orthogonal non-capturing or capture over 1 screen piece
      const directions = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ];
      for (const [dc, dr] of directions) {
        let nc = col + dc;
        let nr = row + dr;
        let foundScreen = false;

        while (isInsideBoard(nc, nr)) {
          const dest = board[nr]?.[nc];
          if (!foundScreen) {
            if (!dest) {
              moves.push({ col: nc, row: nr });
            } else {
              foundScreen = true; // This is the screen
            }
          } else {
            // Looking for capture after screen
            if (dest) {
              if (dest.color !== color) {
                moves.push({ col: nc, row: nr });
              }
              break; // Cannon can only jump 1 piece
            }
          }
          nc += dc;
          nr += dr;
        }
      }
      break;
    }

    case 'p': {
      // Soldier/Pawn
      const forwardR = isRed ? row + 1 : row - 1;
      // Forward move
      if (isInsideBoard(col, forwardR)) {
        addIfValid(col, forwardR);
      }

      // Lateral moves if crossed river
      const crossedRiver = isRed ? row >= 5 : row <= 4;
      if (crossedRiver) {
        if (isInsideBoard(col - 1, row)) addIfValid(col - 1, row);
        if (isInsideBoard(col + 1, row)) addIfValid(col + 1, row);
      }
      break;
    }
  }

  return moves;
}

/**
 * Check if king of kingColor is in check
 */
export function isKingInCheck(board: (Piece | null)[][], kingColor: PieceColor): boolean {
  // 1. Flying General check
  if (isFlyingGeneral(board)) {
    return true;
  }

  const kingPos = findKing(board, kingColor);
  if (!kingPos) return true; // Captured or missing king

  const enemyColor: PieceColor = kingColor === 'red' ? 'black' : 'red';

  // Check if any enemy piece can attack kingPos
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const p = board[r]?.[c];
      if (p && p.color === enemyColor) {
        const moves = getPseudoLegalMoves(board, { col: c, row: r });
        if (moves.some(m => m.col === kingPos.col && m.row === kingPos.row)) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Check if a move is strictly legal
 */
export function isMoveLegal(
  board: (Piece | null)[][],
  from: Position,
  to: Position,
  turn: PieceColor
): boolean {
  const piece = board[from.row]?.[from.col];
  if (!piece || piece.color !== turn) return false;

  const pseudoMoves = getPseudoLegalMoves(board, from);
  const isPseudoValid = pseudoMoves.some(m => m.col === to.col && m.row === to.row);
  if (!isPseudoValid) return false;

  // Make move on clone
  const nextBoard = cloneBoard(board);
  nextBoard[to.row]![to.col] = piece;
  nextBoard[from.row]![from.col] = null;

  // Check if own king is in check after move
  return !isKingInCheck(nextBoard, turn);
}

/**
 * Generate all strictly legal moves for the current turn
 */
export function generateLegalMoves(
  board: (Piece | null)[][],
  turn: PieceColor
): { from: Position; to: Position }[] {
  const legalMoves: { from: Position; to: Position }[] = [];

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const piece = board[r]?.[c];
      if (piece && piece.color === turn) {
        const from = { col: c, row: r };
        const pseudoMoves = getPseudoLegalMoves(board, from);
        for (const to of pseudoMoves) {
          const nextBoard = cloneBoard(board);
          nextBoard[to.row]![to.col] = piece;
          nextBoard[from.row]![from.col] = null;

          if (!isKingInCheck(nextBoard, turn)) {
            legalMoves.push({ from, to });
          }
        }
      }
    }
  }

  return legalMoves;
}
