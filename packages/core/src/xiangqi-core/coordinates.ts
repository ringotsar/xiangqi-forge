/**
 * Converts between board coordinates and UCI, WXF, and Chinese move notation.
 *
 * @remarks
 * This module formats and parses coordinates only; legality remains the
 * responsibility of the rules and game modules.
 *
 * @packageDocumentation
 */
import { Position, PieceColor, Piece } from './types';
import {
  BOARD_COLS,
  BOARD_ROWS,
  CHINESE_PIECE_NAMES,
  WESTERN_PIECE_NAMES,
  CHINESE_NUMERALS_RED,
} from './constants';

/** File letters used by UCI-style Xiangqi square notation. */
export const COL_NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];

/**
 * Converts board coordinates to a UCI-style square.
 *
 * @param pos Zero-based board coordinates.
 * @param oneBased Whether rows should be numbered from 1 through 10; defaults to `true`.
 * @returns A square such as `b1` or `a10`.
 * @example
 * const square = posToUciSquare({ col: 1, row: 0 });
 */
export function posToUciSquare(pos: Position, oneBased = true): string {
  const colChar = COL_NAMES[pos.col] ?? 'a';
  const rowNumber = oneBased ? pos.row + 1 : pos.row;
  return `${colChar}${rowNumber}`;
}

/**
 * Converts a UCI-style square to board coordinates.
 *
 * @param square Square notation with a file from `a` to `i`.
 * @param explicitOneBased Row numbering mode; when omitted, notation is inferred.
 * @returns Coordinates, or `null` when the square is invalid.
 * @example
 * const position = uciSquareToPos('b1');
 */
export function uciSquareToPos(square: string, explicitOneBased?: boolean): Position | null {
  if (!square || square.length < 2) return null;
  const colChar = square[0]?.toLowerCase();
  const col = COL_NAMES.indexOf(colChar ?? '');
  if (col < 0 || col >= BOARD_COLS) return null;

  const rowStr = square.slice(1);
  const rowNum = Number.parseInt(rowStr, 10);
  if (Number.isNaN(rowNum)) return null;

  let row: number;
  if (explicitOneBased === true) {
    if (rowNum >= 1 && rowNum <= 10) {
      row = rowNum - 1;
    } else {
      return null;
    }
  } else if (explicitOneBased === false) {
    if (rowNum >= 0 && rowNum <= 9) {
      row = rowNum;
    } else {
      return null;
    }
  } else {
    // Auto-detect based on rowNum:
    // 10 -> definitely 1-based row 9
    // 0  -> definitely 0-based row 0
    // 1..9 -> standard UCI is 1-based (1..10)
    if (rowNum === 10) {
      row = 9;
    } else if (rowNum === 0) {
      row = 0;
    } else if (rowNum >= 1 && rowNum <= 9) {
      row = rowNum - 1;
    } else {
      return null;
    }
  }

  if (row < 0 || row >= BOARD_ROWS) return null;
  return { col, row };
}

/**
 * Parses a UCI move string into source and destination coordinates.
 *
 * @param uci Move notation; optional capture or check punctuation is ignored.
 * @param explicitOneBased Row numbering mode; when omitted, notation is inferred.
 * @returns The move coordinates, or `null` when the string is not a valid board move.
 * @example
 * const move = parseUciMove('b1c3');
 */
export function parseUciMove(
  uci: string,
  explicitOneBased?: boolean,
): { from: Position; to: Position } | null {
  const cleaned = uci
    .trim()
    .toLowerCase()
    .replace(/[-x:+#]/g, '');
  // Match either 4, 5 or 6 chars (e.g. b1c3, a10a9, a10i10)
  const match = cleaned.match(/^([a-i])(10|[0-9])([a-i])(10|[0-9])$/);
  if (!match) return null;

  const fromSquare = `${match[1]}${match[2]}`;
  const toSquare = `${match[3]}${match[4]}`;

  let oneBased = explicitOneBased;
  if (oneBased === undefined) {
    if (match[2] === '0' || match[4] === '0') {
      oneBased = false;
    } else if (match[2] === '10' || match[4] === '10') {
      oneBased = true;
    } else {
      oneBased = true;
    }
  }

  const from = uciSquareToPos(fromSquare, oneBased);
  const to = uciSquareToPos(toSquare, oneBased);

  if (!from || !to) return null;
  return { from, to };
}

/**
 * Formats coordinates as a standard one-based UCI move.
 *
 * @param from Source square.
 * @param to Destination square.
 * @returns Concatenated source and destination square names.
 * @example
 * const uci = formatUciMove({ col: 1, row: 0 }, { col: 2, row: 2 });
 */
export function formatUciMove(from: Position, to: Position): string {
  return `${posToUciSquare(from, true)}${posToUciSquare(to, true)}`;
}

/**
 * Converts a board column to the player-relative WXF file number.
 *
 * @param col Zero-based board column.
 * @param color Player whose perspective determines file numbering.
 * @returns A WXF file number from 1 through 9.
 * @example
 * const redFile = getWxfCol(8, 'red');
 */
export function getWxfCol(col: number, color: PieceColor): number {
  return color === 'red' ? 9 - col : col + 1;
}

/**
 * Converts a player-relative WXF file number to a board column.
 *
 * @param wxfCol WXF file number from 1 through 9.
 * @param color Player whose perspective determines file numbering.
 * @returns The corresponding zero-based board column.
 * @example
 * const boardColumn = getBoardColFromWxf(1, 'red');
 */
export function getBoardColFromWxf(wxfCol: number, color: PieceColor): number {
  return color === 'red' ? 9 - wxfCol : wxfCol - 1;
}

/**
 * Formats a move using World Xiangqi Federation notation.
 *
 * @param from Source square.
 * @param to Destination square.
 * @param piece Piece being moved.
 * @param board Position before the move, used to disambiguate same-file pieces.
 * @returns WXF notation such as `C2.5` or `H2+3`.
 */
export function formatWxfNotation(
  from: Position,
  to: Position,
  piece: Piece,
  board: (Piece | null)[][],
): string {
  const color = piece.color;
  const isDiagonal = piece.type === 'h' || piece.type === 'e' || piece.type === 'a';
  const westernLetter = WESTERN_PIECE_NAMES[piece.type];

  // Check if disambiguation is needed (two pieces of same type on same column)
  const sameColPieces: { pos: Position; piece: Piece }[] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    const p = board[r]?.[from.col];
    if (p && p.color === color && p.type === piece.type) {
      sameColPieces.push({ pos: { col: from.col, row: r }, piece: p });
    }
  }

  const fromWxfCol = getWxfCol(from.col, color);
  let pieceDescriptor = `${westernLetter}${fromWxfCol}`;

  if (sameColPieces.length === 2) {
    // Determine which is forward (+) and which is backward (-)
    const isFirstForward =
      color === 'red'
        ? sameColPieces[0]!.pos.row > sameColPieces[1]!.pos.row
        : sameColPieces[0]!.pos.row < sameColPieces[1]!.pos.row;

    const forwardPos = isFirstForward ? sameColPieces[0]!.pos : sameColPieces[1]!.pos;
    const isThisForward = from.row === forwardPos.row;
    const prefix = isThisForward ? '+' : '-';
    pieceDescriptor = `${prefix}${westernLetter}`;
  }

  // Determine movement direction
  let moveChar: string;
  let fourthChar: string;

  if (from.row === to.row) {
    // Horizontal
    moveChar = '.';
    fourthChar = `${getWxfCol(to.col, color)}`;
  } else if (color === 'red') {
    if (to.row > from.row) {
      // Advancing
      moveChar = '+';
      fourthChar = isDiagonal ? `${getWxfCol(to.col, color)}` : `${to.row - from.row}`;
    } else {
      // Retreating
      moveChar = '-';
      fourthChar = isDiagonal ? `${getWxfCol(to.col, color)}` : `${from.row - to.row}`;
    }
  } else {
    // Black
    if (to.row < from.row) {
      // Advancing
      moveChar = '+';
      fourthChar = isDiagonal ? `${getWxfCol(to.col, color)}` : `${from.row - to.row}`;
    } else {
      // Retreating
      moveChar = '-';
      fourthChar = isDiagonal ? `${getWxfCol(to.col, color)}` : `${to.row - from.row}`;
    }
  }

  return `${pieceDescriptor}${moveChar}${fourthChar}`;
}

/**
 * Formats a move using traditional Chinese Xiangqi notation.
 *
 * @param from Source square.
 * @param to Destination square.
 * @param piece Piece being moved.
 * @param board Position before the move, used to disambiguate same-file pieces.
 * @returns Traditional notation such as `炮二平五`.
 */
export function formatChineseNotation(
  from: Position,
  to: Position,
  piece: Piece,
  board: (Piece | null)[][],
): string {
  const color = piece.color;
  const isDiagonal = piece.type === 'h' || piece.type === 'e' || piece.type === 'a';
  const pieceChar = CHINESE_PIECE_NAMES[color][piece.type];

  // Disambiguation
  const sameColPieces: { pos: Position; piece: Piece }[] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    const p = board[r]?.[from.col];
    if (p && p.color === color && p.type === piece.type) {
      sameColPieces.push({ pos: { col: from.col, row: r }, piece: p });
    }
  }

  let prefixOrCol: string;
  if (sameColPieces.length === 2) {
    const isFirstForward =
      color === 'red'
        ? sameColPieces[0]!.pos.row > sameColPieces[1]!.pos.row
        : sameColPieces[0]!.pos.row < sameColPieces[1]!.pos.row;
    const forwardPos = isFirstForward ? sameColPieces[0]!.pos : sameColPieces[1]!.pos;
    prefixOrCol = from.row === forwardPos.row ? `前${pieceChar}` : `後${pieceChar}`;
  } else {
    if (color === 'red') {
      const colIdx = 8 - from.col;
      prefixOrCol = `${pieceChar}${CHINESE_NUMERALS_RED[colIdx]}`;
    } else {
      prefixOrCol = `${pieceChar}${from.col + 1}`;
    }
  }

  // Direction action
  let actionChar: string;
  let targetChar: string;

  if (from.row === to.row) {
    actionChar = '平';
    if (color === 'red') {
      targetChar = CHINESE_NUMERALS_RED[8 - to.col] ?? '';
    } else {
      targetChar = `${to.col + 1}`;
    }
  } else if (color === 'red') {
    if (to.row > from.row) {
      actionChar = '進';
      targetChar = isDiagonal
        ? (CHINESE_NUMERALS_RED[8 - to.col] ?? '')
        : (CHINESE_NUMERALS_RED[to.row - from.row - 1] ?? '');
    } else {
      actionChar = '退';
      targetChar = isDiagonal
        ? (CHINESE_NUMERALS_RED[8 - to.col] ?? '')
        : (CHINESE_NUMERALS_RED[from.row - to.row - 1] ?? '');
    }
  } else {
    if (to.row < from.row) {
      actionChar = '進';
      targetChar = isDiagonal ? `${to.col + 1}` : `${from.row - to.row}`;
    } else {
      actionChar = '退';
      targetChar = isDiagonal ? `${to.col + 1}` : `${to.row - from.row}`;
    }
  }

  return `${prefixOrCol}${actionChar}${targetChar}`;
}
