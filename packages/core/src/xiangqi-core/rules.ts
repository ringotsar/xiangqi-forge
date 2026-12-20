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

const ORTHOGONAL_DELTAS = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
] as const;

const DIAGONAL_DELTAS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

const ELEPHANT_DELTAS = [
  [2, 2],
  [2, -2],
  [-2, 2],
  [-2, -2],
] as const;

const HORSE_HOPS = [
  { dc: 1, dr: 2, legC: 0, legR: 1 },
  { dc: -1, dr: 2, legC: 0, legR: 1 },
  { dc: 1, dr: -2, legC: 0, legR: -1 },
  { dc: -1, dr: -2, legC: 0, legR: -1 },
  { dc: 2, dr: 1, legC: 1, legR: 0 },
  { dc: 2, dr: -1, legC: 1, legR: 0 },
  { dc: -2, dr: 1, legC: -1, legR: 0 },
  { dc: -2, dr: -1, legC: -1, legR: 0 },
] as const;

/**
 * Appends `{ col, row }` to `moves` when the square lies on the board and is not occupied by a friendly piece.
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param col - Candidate destination file (`0`–`8`).
 * @param row - Candidate destination rank (`0`–`9`).
 * @param color - Color of the moving piece.
 * @param moves - Accumulator receiving valid destination squares.
 */
function pushIfCapturableOrEmpty(
  board: (Piece | null)[][],
  col: number,
  row: number,
  color: PieceColor,
  moves: Position[],
): void {
  if (!isInsideBoard(col, row)) return;
  const dest = board[row]?.[col];
  if (dest?.color !== color) {
    moves.push({ col, row });
  }
}

/**
 * Appends one-step palace-restricted candidate moves for generals (orthogonal) and advisors (diagonal).
 *
 * @remarks
 * Mutates `moves` in place and confines destinations to the moving side's Nine Palaces.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square inside the board.
 * @param color - Color of the moving piece.
 * @param deltas - Allowed `(dc, dr)` step vectors.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectPalaceStepMoves(
  board: (Piece | null)[][],
  from: Position,
  color: PieceColor,
  deltas: readonly (readonly [number, number])[],
  moves: Position[],
): void {
  for (const [dc, dr] of deltas) {
    const nc = from.col + dc;
    const nr = from.row + dr;
    if (isInPalace(nc, nr, color)) {
      pushIfCapturableOrEmpty(board, nc, nr, color, moves);
    }
  }
}

/**
 * Reports whether `row` lies in the opponent's half of the board across the river.
 *
 * @param row - Zero-based rank coordinate (`0`–`9`).
 * @param isRed - `true` for Red (opponent side starts at rank `5`), `false` for Black (opponent side ends at rank `4`).
 * @returns `true` when `row` is past the river for that side.
 */
function crossesElephantRiver(row: number, isRed: boolean): boolean {
  // River boundary: Red cannot go >= 5; Black cannot go <= 4.
  return isRed ? row >= 5 : row <= 4;
}

/**
 * Appends elephant moves: two intersections diagonally, confined to its own side of the river and blocked by an occupied midpoint ("elephant eye").
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of the elephant.
 * @param color - Color of the moving elephant.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectElephantMoves(
  board: (Piece | null)[][],
  from: Position,
  color: PieceColor,
  moves: Position[],
): void {
  const isRed = color === 'red';
  for (const [dc, dr] of ELEPHANT_DELTAS) {
    const nc = from.col + dc;
    const nr = from.row + dr;
    if (!isInsideBoard(nc, nr) || crossesElephantRiver(nr, isRed)) continue;

    // Elephant eye check.
    const eye = board[from.row + dr / 2]?.[from.col + dc / 2];
    if (eye !== null && eye !== undefined) continue;

    pushIfCapturableOrEmpty(board, nc, nr, color, moves);
  }
}

/**
 * Appends horse moves: one orthogonal step followed by one diagonal step, blocked when the adjacent orthogonal square ("horse leg") is occupied.
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of the horse.
 * @param color - Color of the moving horse.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectHorseMoves(
  board: (Piece | null)[][],
  from: Position,
  color: PieceColor,
  moves: Position[],
): void {
  for (const hop of HORSE_HOPS) {
    const nc = from.col + hop.dc;
    const nr = from.row + hop.dr;
    if (!isInsideBoard(nc, nr)) continue;

    // Horse leg check (hobbling).
    const leg = board[from.row + hop.legR]?.[from.col + hop.legC];
    if (leg !== null && leg !== undefined) continue;

    pushIfCapturableOrEmpty(board, nc, nr, color, moves);
  }
}

/**
 * Scans one orthogonal ray for a rook, appending empty squares and stopping after the first piece (capturing it if opposing).
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of the rook.
 * @param dc - File step (`-1`, `0`, or `1`).
 * @param dr - Rank step (`-1`, `0`, or `1`).
 * @param color - Color of the moving rook.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectRookRay(
  board: (Piece | null)[][],
  from: Position,
  dc: number,
  dr: number,
  color: PieceColor,
  moves: Position[],
): void {
  let nc = from.col + dc;
  let nr = from.row + dr;
  while (isInsideBoard(nc, nr)) {
    const dest = board[nr]?.[nc];
    if (!dest) {
      moves.push({ col: nc, row: nr });
      nc += dc;
      nr += dr;
      continue;
    }
    if (dest.color !== color) {
      moves.push({ col: nc, row: nr });
    }
    return;
  }
}

/**
 * Appends rook moves along all four orthogonal rays from `from`.
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of the rook.
 * @param color - Color of the moving rook.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectRookMoves(
  board: (Piece | null)[][],
  from: Position,
  color: PieceColor,
  moves: Position[],
): void {
  for (const [dc, dr] of ORTHOGONAL_DELTAS) {
    collectRookRay(board, from, dc, dr, color, moves);
  }
}

/**
 * Scans one orthogonal ray for a cannon: collects empty squares before the first blocking piece (screen), then captures only the first opposing piece beyond it.
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of the cannon.
 * @param dc - File step (`-1`, `0`, or `1`).
 * @param dr - Rank step (`-1`, `0`, or `1`).
 * @param color - Color of the moving cannon.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectCannonRay(
  board: (Piece | null)[][],
  from: Position,
  dc: number,
  dr: number,
  color: PieceColor,
  moves: Position[],
): void {
  let nc = from.col + dc;
  let nr = from.row + dr;
  // Advance along empty squares until the first blocking piece (the cannon screen).
  while (isInsideBoard(nc, nr)) {
    if (board[nr]?.[nc]) {
      nc += dc;
      nr += dr;
      break;
    }
    moves.push({ col: nc, row: nr });
    nc += dc;
    nr += dr;
  }
  // After the screen, only the first occupied square may be captured.
  while (isInsideBoard(nc, nr)) {
    const dest = board[nr]?.[nc];
    if (!dest) {
      nc += dc;
      nr += dr;
      continue;
    }
    if (dest.color !== color) {
      moves.push({ col: nc, row: nr });
    }
    return;
  }
}

/**
 * Appends cannon moves along all four orthogonal rays from `from`.
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of the cannon.
 * @param color - Color of the moving cannon.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectCannonMoves(
  board: (Piece | null)[][],
  from: Position,
  color: PieceColor,
  moves: Position[],
): void {
  for (const [dc, dr] of ORTHOGONAL_DELTAS) {
    collectCannonRay(board, from, dc, dr, color, moves);
  }
}

/**
 * Appends soldier moves: one step forward, plus one step left or right after crossing the river.
 *
 * @remarks
 * Mutates `moves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of the soldier.
 * @param color - Color of the moving soldier.
 * @param moves - Accumulator receiving valid destination squares.
 */
function collectSoldierMoves(
  board: (Piece | null)[][],
  from: Position,
  color: PieceColor,
  moves: Position[],
): void {
  const isRed = color === 'red';
  const forwardR = isRed ? from.row + 1 : from.row - 1;
  pushIfCapturableOrEmpty(board, from.col, forwardR, color, moves);

  // Lateral moves become available once the soldier crosses the river.
  if (crossesElephantRiver(from.row, isRed)) {
    pushIfCapturableOrEmpty(board, from.col - 1, from.row, color, moves);
    pushIfCapturableOrEmpty(board, from.col + 1, from.row, color, moves);
  }
}

/**
 * Simulates moving `piece` from `from` to `to` on a cloned board and checks whether `turn`'s general remains safe.
 *
 * @param board - Position before the move (never mutated).
 * @param from - Zero-based source square.
 * @param to - Zero-based destination square.
 * @param piece - Piece being moved.
 * @param turn - Side whose general safety is checked after the move.
 * @returns `true` only when both board writes succeed and `turn`'s general is not left in check.
 */
function leavesKingSafe(
  board: (Piece | null)[][],
  from: Position,
  to: Position,
  piece: Piece,
  turn: PieceColor,
): boolean {
  const nextBoard = cloneBoard(board);
  if (!setBoardPiece(nextBoard, to, piece) || !setBoardPiece(nextBoard, from, null)) {
    return false;
  }
  return !isKingInCheck(nextBoard, turn);
}

/**
 * Filters pseudo-legal moves of `piece` at `from` by general safety and appends legal pairs to `legalMoves`.
 *
 * @remarks
 * Mutates `legalMoves` in place.
 *
 * @param board - Current position indexed by zero-based rank then file.
 * @param from - Zero-based source square of `piece`.
 * @param piece - Moving piece belonging to `turn`.
 * @param turn - Side to move.
 * @param legalMoves - Accumulator receiving legal `{ from, to }` move pairs.
 */
function collectLegalMovesFromSquare(
  board: (Piece | null)[][],
  from: Position,
  piece: Piece,
  turn: PieceColor,
  legalMoves: { from: Position; to: Position }[],
): void {
  for (const to of getPseudoLegalMoves(board, from)) {
    if (leavesKingSafe(board, from, to, piece, turn)) {
      legalMoves.push({ from, to });
    }
  }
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
  switch (piece.type) {
    case 'k':
      collectPalaceStepMoves(board, fromPos, piece.color, ORTHOGONAL_DELTAS, moves);
      break;
    case 'a':
      collectPalaceStepMoves(board, fromPos, piece.color, DIAGONAL_DELTAS, moves);
      break;
    case 'e':
      collectElephantMoves(board, fromPos, piece.color, moves);
      break;
    case 'h':
      collectHorseMoves(board, fromPos, piece.color, moves);
      break;
    case 'r':
      collectRookMoves(board, fromPos, piece.color, moves);
      break;
    case 'c':
      collectCannonMoves(board, fromPos, piece.color, moves);
      break;
    case 'p':
      collectSoldierMoves(board, fromPos, piece.color, moves);
      break;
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
      if (p?.color === enemyColor) {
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
  if (piece?.color !== turn) return false;

  const pseudoMoves = getPseudoLegalMoves(board, fromPos);
  const isPseudoValid = pseudoMoves.some((m) => m.col === toPos.col && m.row === toPos.row);
  if (!isPseudoValid) return false;

  return leavesKingSafe(board, fromPos, toPos, piece, turn);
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
      if (piece?.color === turn) {
        collectLegalMovesFromSquare(board, { col: c, row: r }, piece, turn, legalMoves);
      }
    }
  }

  return legalMoves;
}
