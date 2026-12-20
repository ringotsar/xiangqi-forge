/**
 * Implements board construction, FEN conversion, and coordinate-based board queries.
 *
 * @remarks
 * This module is pure game-domain logic: it must not access React, browser APIs,
 * storage, or the network.
 *
 * @packageDocumentation
 */
import { Piece, PieceColor, PieceType, Position } from './types';
import {
  BOARD_COLS,
  BOARD_ROWS,
  INITIAL_XIANGQI_FEN,
  PALACE_BOUNDS,
  PIECE_CHAR_TO_TYPE,
} from './constants';

/**
 * Creates an empty Xiangqi board with the standard dimensions.
 *
 * @returns A board with ten rows and nine empty squares per row.
 */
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

/**
 * Returns a deep copy of a board and its pieces.
 *
 * @param board Board to copy.
 * @returns A new board whose rows and occupied squares are independent copies.
 */
export function cloneBoard(board: (Piece | null)[][]): (Piece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

/**
 * Reports whether a board coordinate is within the 9-by-10 grid.
 *
 * @param col Zero-based file coordinate.
 * @param row Zero-based rank coordinate.
 * @returns `true` when both coordinates are on the board.
 */
export function isInsideBoard(col: number, row: number): boolean {
  return (
    Number.isInteger(col) &&
    Number.isInteger(row) &&
    col >= 0 &&
    col < BOARD_COLS &&
    row >= 0 &&
    row < BOARD_ROWS
  );
}

/**
 * Captures a plain `{ col, row }` snapshot when `pos` holds valid integer
 * board coordinates, preventing repeated property reads on untrusted inputs.
 *
 * @internal
 * @param pos Candidate square coordinates.
 * @returns A fresh plain coordinate object, or `null` when `pos` is invalid.
 */
export function toBoardPosition(pos: Position): Position | null {
  if (!pos || typeof pos !== 'object') {
    return null;
  }
  const { col, row } = pos;
  if (!isInsideBoard(col, row)) {
    return null;
  }
  return { col, row };
}

/**
 * Writes a piece onto the board when `pos` refers to valid integer coordinates
 * inside board bounds and the target row is an array.
 *
 * @remarks
 * Rejects malformed runtime inputs, out-of-bounds or non-integer coordinates,
 * and non-array rows so dynamic indexing cannot mutate prototype properties.
 *
 * @internal
 * @param board Mutable board indexed by row then column.
 * @param pos Zero-based destination coordinates.
 * @param piece Piece to place, or `null` to clear the square.
 * @returns `true` when the square was updated, `false` when the write was rejected.
 */
export function setBoardPiece(
  board: (Piece | null)[][],
  pos: Position,
  piece: Piece | null,
): boolean {
  if (!Array.isArray(board) || !pos || typeof pos !== 'object') {
    return false;
  }
  const { col, row } = pos;
  if (!isInsideBoard(col, row)) {
    return false;
  }
  const targetRow = board[row];
  if (!Array.isArray(targetRow)) {
    return false;
  }
  targetRow[col] = piece;
  return true;
}

/**
 * Reports whether a coordinate lies inside the palace belonging to `color`.
 *
 * @param col Zero-based file coordinate.
 * @param row Zero-based rank coordinate.
 * @param color Side whose palace is being checked.
 * @returns `true` when the coordinate is inside that side's palace.
 */
export function isInPalace(col: number, row: number, color: PieceColor): boolean {
  const b = PALACE_BOUNDS[color];
  return col >= b.colMin && col <= b.colMax && row >= b.rowMin && row <= b.rowMax;
}

/**
 * Reports whether a piece of `color` has crossed the river at `row`.
 *
 * @param row Zero-based rank coordinate.
 * @param color Side whose river crossing is being checked.
 * @returns `true` when the piece has reached the opponent's half of the board.
 */
export function isAcrossRiver(row: number, color: PieceColor): boolean {
  return color === 'red' ? row >= 5 : row <= 4;
}

/**
 * Maps an internal piece descriptor to its single-character Xiangqi FEN symbol.
 *
 * @remarks
 * Standard Xiangqi FEN uses `B`/`b` for elephants (`e`) and `N`/`n` for horses (`h`),
 * with uppercase letters for Red and lowercase letters for Black.
 *
 * @param piece - Piece to encode.
 * @returns One-character FEN piece symbol.
 */
function pieceToFenChar(piece: Piece): string {
  let char = piece.type.toUpperCase();
  // Standard FEN uses B for elephant and N for horse.
  if (char === 'E') char = 'B';
  if (char === 'H') char = 'N';
  return piece.color === 'black' ? char.toLowerCase() : char;
}

/**
 * Run-length encodes one board rank from file `0` through file `8` into a FEN rank segment.
 *
 * @param row - Row array of nine squares, or `undefined` when missing.
 * @returns Encoded rank string without slash separators.
 */
function serializeFenRow(row: (Piece | null)[] | undefined): string {
  let emptyCount = 0;
  let rowStr = '';

  for (let c = 0; c < BOARD_COLS; c++) {
    const piece = row?.[c];
    if (!piece) {
      emptyCount++;
      continue;
    }
    if (emptyCount > 0) {
      rowStr += emptyCount;
      emptyCount = 0;
    }
    rowStr += pieceToFenChar(piece);
  }

  return emptyCount > 0 ? `${rowStr}${emptyCount}` : rowStr;
}

/**
 * Decodes one FEN rank segment and writes the resulting pieces into `board` at rank `r`.
 *
 * @remarks
 * Mutates `board` in place via {@link setBoardPiece} and assigns deterministic piece IDs
 * in the form `<color>_<type>_r<row>c<col>`.
 *
 * @param rowStr - Single slash-delimited FEN rank string.
 * @param r - Zero-based target rank (`0` is Red's back rank, `9` is Black's back rank).
 * @param board - Mutable board receiving decoded pieces.
 * @throws Error when the decoded rank exceeds or does not equal nine files.
 */
function parseFenRow(rowStr: string, r: number, board: (Piece | null)[][]): void {
  let c = 0;

  for (const char of rowStr) {
    if (/[1-9]/.test(char)) {
      c += Number.parseInt(char, 10);
      continue;
    }
    if (c >= BOARD_COLS) {
      throw new Error(`Invalid FEN: row ${r} exceeds ${BOARD_COLS} columns`);
    }
    const color: PieceColor = char === char.toUpperCase() ? 'red' : 'black';
    const type: PieceType = PIECE_CHAR_TO_TYPE[char.toLowerCase()] ?? 'p';
    setBoardPiece(
      board,
      { col: c, row: r },
      {
        type,
        color,
        id: `${color}_${type}_r${r}c${c}`,
      },
    );
    c++;
  }

  if (c !== BOARD_COLS) {
    throw new Error(`Invalid FEN: row ${r} has ${c} columns, expected ${BOARD_COLS}`);
  }
}

/**
 * Serializes a board position and counters as Xiangqi FEN.
 *
 * @param board Board to serialize, indexed by row then column.
 * @param turn Side to move.
 * @param halfMoveClock Half-moves since the most recent capture.
 * @param fullMoveNumber Current full-move number.
 * @returns A FEN string using standard elephant and horse letters.
 * @example
 * const fen = boardToFen(createEmptyBoard(), 'red');
 */
export function boardToFen(
  board: (Piece | null)[][],
  turn: PieceColor,
  halfMoveClock = 0,
  fullMoveNumber = 1,
): string {
  const rows: string[] = [];

  // FEN starts from top (row 9, Black back rank) down to row 0 (Red back rank)
  for (let r = BOARD_ROWS - 1; r >= 0; r--) {
    rows.push(serializeFenRow(board[r]));
  }

  const turnChar = turn === 'red' ? 'w' : 'b';
  return `${rows.join('/')} ${turnChar} - - ${halfMoveClock} ${fullMoveNumber}`;
}

/**
 * Parse a Xiangqi FEN string into board and state.
 * Generates stable deterministic piece IDs based on starting grid coordinates.
 *
 * @param fenStr Position to parse; defaults to the standard initial position.
 * @returns The board, side to move, and move counters.
 * @throws Error when the FEN does not describe exactly ten rows of nine columns.
 * @example
 * const { board, turn } = parseFen();
 * console.log(turn, board.length);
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
    parseFenRow(rowStrings[rIndex] ?? '', r, board);
  }

  const turn: PieceColor = turnStr === 'w' || turnStr === 'r' ? 'red' : 'black';

  return {
    board,
    turn,
    halfMoveClock,
    fullMoveNumber,
  };
}

/**
 * Finds the position of the requested general.
 *
 * @param board Board to search.
 * @param color Color of the general to find.
 * @returns Its coordinates, or `null` when it is absent.
 */
export function findKing(board: (Piece | null)[][], color: PieceColor): Position | null {
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const piece = board[r]?.[c];
      if (piece?.color === color && piece.type === 'k') {
        return { col: c, row: r };
      }
    }
  }
  return null;
}
