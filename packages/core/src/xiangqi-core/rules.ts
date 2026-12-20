/**
 * Implements Xiangqi pseudo-legal and fully legal move generation.
 *
 * @remarks
 * All operations are pure board calculations; this layer must not mutate the
 * supplied board or depend on UI, browser, or network APIs.
 *
 * @packageDocumentation
 */
import { Piece, PieceColor, Position } from './types';
import { BOARD_COLS, BOARD_ROWS } from './constants';
import {
  cloneBoard,
  findKing,
  isInPalace,
  isInsideBoard,
  setBoardPiece,
  toBoardPosition,
} from './board';

/**
 * Reports whether the generals face one another on an unobstructed file.
 *
 * @param board Position to inspect.
 * @returns `true` when the flying-general rule is violated.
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
 * Generates piece-rule moves without filtering moves that expose the moving general.
 *
 * @param board Position to inspect.
 * @param from Source square of the piece.
 * @returns Candidate destination squares; an empty list is returned for an empty source.
 */
export function getPseudoLegalMoves(board: (Piece | null)[][], from: Position): Position[] {
  if (!Array.isArray(board)) return [];
  const fromPos = toBoardPosition(from);
  if (!fromPos) return [];
  const sourceRow = board[fromPos.row];
  if (!Array.isArray(sourceRow)) return [];
  const piece = sourceRow[fromPos.col];
  if (!piece) return [];

  const moves: Position[] = [];
  const { col, row } = fromPos;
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
 * Reports whether a general is attacked or missing.
 *
 * @param board Position to inspect.
 * @param kingColor Color of the general being tested.
 * @returns `true` when the general is in check, missing, or subject to a flying-general violation.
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
        if (moves.some((m) => m.col === kingPos.col && m.row === kingPos.row)) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Reports whether a move is legal for the current side and leaves its general safe.
 *
 * @param board Position before the move.
 * @param from Source square.
 * @param to Destination square.
 * @param turn Side that must make the move.
 * @returns `true` only when the piece may move there without leaving its general in check.
 */
export function isMoveLegal(
  board: (Piece | null)[][],
  from: Position,
  to: Position,
  turn: PieceColor,
): boolean {
  if (!Array.isArray(board) || !board.every(Array.isArray)) {
    return false;
  }
  const fromPos = toBoardPosition(from);
  const toPos = toBoardPosition(to);
  if (!fromPos || !toPos) {
    return false;
  }
  const piece = board[fromPos.row]?.[fromPos.col];
  if (!piece || piece.color !== turn) return false;

  const pseudoMoves = getPseudoLegalMoves(board, fromPos);
  const isPseudoValid = pseudoMoves.some((m) => m.col === toPos.col && m.row === toPos.row);
  if (!isPseudoValid) return false;

  // Make move on clone
  const nextBoard = cloneBoard(board);
  if (!setBoardPiece(nextBoard, toPos, piece) || !setBoardPiece(nextBoard, fromPos, null)) {
    return false;
  }

  // Check if own king is in check after move
  return !isKingInCheck(nextBoard, turn);
}

/**
 * Generates every legal move available to the specified side.
 *
 * @param board Position to inspect.
 * @param turn Side whose moves are generated.
 * @returns Source and destination coordinates for all legal moves.
 * @example
 * import { XiangqiGame, generateLegalMoves } from './index';
 *
 * const game = new XiangqiGame();
 * const moves = generateLegalMoves(game.getBoard(), game.getTurn());
 */
export function generateLegalMoves(
  board: (Piece | null)[][],
  turn: PieceColor,
): { from: Position; to: Position }[] {
  if (!Array.isArray(board) || !board.every(Array.isArray)) return [];
  const legalMoves: { from: Position; to: Position }[] = [];

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const piece = board[r]?.[c];
      if (piece && piece.color === turn) {
        const from = { col: c, row: r };
        const pseudoMoves = getPseudoLegalMoves(board, from);
        for (const to of pseudoMoves) {
          const nextBoard = cloneBoard(board);
          if (!setBoardPiece(nextBoard, to, piece) || !setBoardPiece(nextBoard, from, null)) {
            continue;
          }

          if (!isKingInCheck(nextBoard, turn)) {
            legalMoves.push({ from, to });
          }
        }
      }
    }
  }

  return legalMoves;
}
