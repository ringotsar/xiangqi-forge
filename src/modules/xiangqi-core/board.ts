import { Piece, PieceColor, PieceType, Position } from './types';
import {
  BOARD_COLS,
  BOARD_ROWS,
  INITIAL_XIANGQI_FEN,
  PALACE_BOUNDS,
  PIECE_CHAR_TO_TYPE,
} from './constants';

export function createEmptyBoard(): (Piece | null)[][] {
  const board: (Piece | null)[][] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    const row: (Piece | null)[] = [];
    for (let c = 0; c < BOARD_COLS; c++) {
      row.push(null);
    }
    board.push(row);
  }
  return board;
}

export function cloneBoard(board: (Piece | null)[][]): (Piece | null)[][] {
  return board.map(row => row.map(cell => (cell ? { ...cell } : null)));
}

export function isInsideBoard(col: number, row: number): boolean {
  return col >= 0 && col < BOARD_COLS && row >= 0 && row < BOARD_ROWS;
}

export function isInPalace(col: number, row: number, color: PieceColor): boolean {
  const b = PALACE_BOUNDS[color];
  return col >= b.colMin && col <= b.colMax && row >= b.rowMin && row <= b.rowMax;
}

export function isAcrossRiver(row: number, color: PieceColor): boolean {
  return color === 'red' ? row >= 5 : row <= 4;
}

/**
 * Generate FEN string from board state
 */
export function boardToFen(
  board: (Piece | null)[][],
  turn: PieceColor,
  halfMoveClock = 0,
  fullMoveNumber = 1
): string {
  const rows: string[] = [];

  // FEN starts from top (row 9, Black back rank) down to row 0 (Red back rank)
  for (let r = BOARD_ROWS - 1; r >= 0; r--) {
    let emptyCount = 0;
    let rowStr = '';

    for (let c = 0; c < BOARD_COLS; c++) {
      const piece = board[r]?.[c];
      if (!piece) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          rowStr += emptyCount;
          emptyCount = 0;
        }

        let char = piece.type.toUpperCase();
        // Standard FEN uses B for elephant and N for horse
        if (char === 'E') char = 'B';
        if (char === 'H') char = 'N';

        if (piece.color === 'black') {
          char = char.toLowerCase();
        }
        rowStr += char;
      }
    }

    if (emptyCount > 0) {
      rowStr += emptyCount;
    }
    rows.push(rowStr);
  }

  const turnChar = turn === 'red' ? 'w' : 'b';
  return `${rows.join('/')} ${turnChar} - - ${halfMoveClock} ${fullMoveNumber}`;
}

/**
 * Parse a Xiangqi FEN string into board and state.
 * Generates stable deterministic piece IDs based on starting grid coordinates.
 */
export function parseFen(fenStr: string = INITIAL_XIANGQI_FEN): {
  board: (Piece | null)[][];
  turn: PieceColor;
  halfMoveClock: number;
  fullMoveNumber: number;
} {
  const trimmed = fenStr.trim();
  const parts = trimmed.split(/\s+/);
  const boardStr = parts[0] ?? '';
  const turnStr = (parts[1] ?? 'w').toLowerCase();
  const halfMoveClock = Number.parseInt(parts[4] ?? '0', 10) || 0;
  const fullMoveNumber = Number.parseInt(parts[5] ?? '1', 10) || 1;

  const board = createEmptyBoard();
  const rowStrings = boardStr.split('/');

  if (rowStrings.length !== BOARD_ROWS) {
    throw new Error(`Invalid Xiangqi FEN: expected 10 rows, got ${rowStrings.length}`);
  }

  // rowStrings[0] corresponds to row 9, rowStrings[9] corresponds to row 0
  for (let rIndex = 0; rIndex < BOARD_ROWS; rIndex++) {
    const r = BOARD_ROWS - 1 - rIndex;
    const rowStr = rowStrings[rIndex] ?? '';
    let c = 0;

    for (let i = 0; i < rowStr.length; i++) {
      const char = rowStr[i] ?? '';
      if (/[1-9]/.test(char)) {
        c += Number.parseInt(char, 10);
      } else {
        if (c >= BOARD_COLS) {
          throw new Error(`Invalid FEN: row ${r} exceeds ${BOARD_COLS} columns`);
        }
        const isUpper = char === char.toUpperCase();
        const color: PieceColor = isUpper ? 'red' : 'black';
        const lowerChar = char.toLowerCase();
        const type: PieceType = PIECE_CHAR_TO_TYPE[lowerChar] ?? 'p';

        board[r]![c] = {
          type,
          color,
          id: `${color}_${type}_r${r}c${c}`,
        };
        c++;
      }
    }

    if (c !== BOARD_COLS) {
      throw new Error(`Invalid FEN: row ${r} has ${c} columns, expected ${BOARD_COLS}`);
    }
  }

  const turn: PieceColor = (turnStr === 'w' || turnStr === 'r') ? 'red' : 'black';

  return {
    board,
    turn,
    halfMoveClock,
    fullMoveNumber,
  };
}

/**
 * Find the position of a King
 */
export function findKing(board: (Piece | null)[][], color: PieceColor): Position | null {
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const piece = board[r]?.[c];
      if (piece && piece.color === color && piece.type === 'k') {
        return { col: c, row: r };
      }
    }
  }
  return null;
}
