/**
 * Tests Xiangqi move legality and piece-specific constraints, including checks and river rules.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import * as xiangqiCoreBarrel from '@xiangqi-forge/core/xiangqi-core';
import {
  XiangqiGame,
  createEmptyBoard,
  generateLegalMoves,
  getPseudoLegalMoves,
  isFlyingGeneral,
  isInsideBoard,
  isKingInCheck,
  isMoveLegal,
  parseFen,
  type Piece,
  type Position,
} from '@xiangqi-forge/core/xiangqi-core';
import { setBoardPiece } from '../../packages/core/src/xiangqi-core/board';

describe('Xiangqi Legality & Rules Engine', () => {
  it('should detect Flying General (face-à-face des Généraux) violation', () => {
    // FEN where only two kings exist on column 4 (col e) with NO piece between them
    const flyingGeneralFen = '4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1';
    const parsed = parseFen(flyingGeneralFen);

    expect(isFlyingGeneral(parsed.board)).toBe(true);
    expect(isKingInCheck(parsed.board, 'red')).toBe(true);
    expect(isKingInCheck(parsed.board, 'black')).toBe(true);

    // If a piece is placed between them, flying general is prevented
    const blockedFen = '4k4/9/9/9/4R4/9/9/9/9/4K4 w - - 0 1';
    const parsedBlocked = parseFen(blockedFen);
    expect(isFlyingGeneral(parsedBlocked.board)).toBe(false);

    // If Red moves the blocking Rook away laterally, that move MUST be illegal
    const game = new XiangqiGame(blockedFen);
    // Rook from (4, 5) to (3, 5) exposes King to King
    const illegalMove = game.makeMove({ col: 4, row: 5 }, { col: 3, row: 5 });
    expect(illegalMove).toBeNull(); // Move forbidden by Flying General rule!
  });

  it('should prevent the Elephant from crossing the River', () => {
    // Red elephant at (2, 4), Red king at (3, 0), Black king at (5, 9)
    const elephantFen = '5k3/9/9/9/9/2B6/9/9/9/3K5 w - - 0 1';
    const game = new XiangqiGame(elephantFen);

    // Elephant at col 2, row 4 (South bank) attempting to jump across river to row 6 (North bank)
    const crossMove = game.makeMove({ col: 2, row: 4 }, { col: 4, row: 6 });
    expect(crossMove).toBeNull(); // Elephant cannot cross river!

    // Moving backward to row 2 within Red camp is legal
    const legalMove = game.makeMove({ col: 2, row: 4 }, { col: 4, row: 2 });
    expect(legalMove).not.toBeNull();
  });

  it('should block the Elephant when its eye is obstructed', () => {
    // Red elephant at (2, 0), target (4, 2), eye is at (3, 1). Kings on safe columns.
    const freeEyeFen = '5k3/9/9/9/9/9/9/9/9/2B1K4 w - - 0 1';
    const freeGame = new XiangqiGame(freeEyeFen);
    // Jump from (2, 0) to (4, 2) when eye (3, 1) is free
    const legalJump = freeGame.makeMove({ col: 2, row: 0 }, { col: 4, row: 2 });
    expect(legalJump).not.toBeNull();

    // Now place an obstacle on eye (3, 1)
    const blockedEyeFen = '5k3/9/9/9/9/9/9/9/3P5/2B1K4 w - - 0 1';
    const blockedGame = new XiangqiGame(blockedEyeFen);
    const blockedJump = blockedGame.makeMove({ col: 2, row: 0 }, { col: 4, row: 2 });
    expect(blockedJump).toBeNull(); // Blocked by elephant eye!
  });

  it('should hobble the Horse when its leg is obstructed', () => {
    // Standard opening move H2+3 (b1c3) from initial board
    const initialGame = new XiangqiGame();
    const openingHorseMove = initialGame.makeMove({ col: 1, row: 0 }, { col: 2, row: 2 });
    expect(openingHorseMove).not.toBeNull();

    // Now place a piece blocking the horse leg at col 1, row 1
    const hobbledFen = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/1P7/RNBAKABNR w - - 0 1';
    const hobbledGame = new XiangqiGame(hobbledFen);
    const hobbledMove = hobbledGame.makeMove({ col: 1, row: 0 }, { col: 2, row: 2 });
    expect(hobbledMove).toBeNull(); // Horse is hobbled!
  });

  it('should enforce Soldier movement restrictions before and after crossing river', () => {
    // Red king at (3, 0), Black king at (5, 9).
    // Red soldier at (4, 3) (before river)
    const soldierFen = '5k3/9/9/9/9/9/4P4/9/9/3K5 w - - 0 1';
    const game = new XiangqiGame(soldierFen);

    // Sideways before river -> illegal
    expect(game.makeMove({ col: 4, row: 3 }, { col: 3, row: 3 })).toBeNull();
    // Backward -> illegal
    expect(game.makeMove({ col: 4, row: 3 }, { col: 4, row: 2 })).toBeNull();
    // Forward -> legal
    const forwardMove = game.makeMove({ col: 4, row: 3 }, { col: 4, row: 4 });
    expect(forwardMove).not.toBeNull();

    // Soldier across river at (4, 6)
    const riverCrossedFen = '5k3/9/9/4P4/9/9/9/9/9/3K5 w - - 0 1';
    const riverGame = new XiangqiGame(riverCrossedFen);
    // Sideways to left -> legal
    const sideMove = riverGame.makeMove({ col: 4, row: 6 }, { col: 3, row: 6 });
    expect(sideMove).not.toBeNull();
  });

  it('should enforce Cannon capture with screen and forbid jumping without screen', () => {
    // Cannon at (1, 2), screen piece at (1, 5), enemy rook at (1, 9).
    // Red king at (3, 0), Black king at (5, 9).
    const cannonFen = '1r3k3/9/9/9/1P7/9/9/1C7/9/3K5 w - - 0 1';
    const game = new XiangqiGame(cannonFen);

    // Moving over screen to empty square (1, 7) -> illegal
    expect(game.makeMove({ col: 1, row: 2 }, { col: 1, row: 7 })).toBeNull();
    // Capturing enemy rook at (1, 9) through screen (1, 5) -> legal!
    const captureMove = game.makeMove({ col: 1, row: 2 }, { col: 1, row: 9 });
    expect(captureMove).not.toBeNull();
    expect(captureMove?.captured?.type).toBe('r');
  });

  it('should confine King and Advisor strictly within the Nine Palaces', () => {
    // Red King at edge of palace (5, 0), Black king at (3, 9).
    const palaceFen = '3k5/9/9/9/9/9/9/9/9/5K3 w - - 0 1';
    const game = new XiangqiGame(palaceFen);

    // Moving to col 6 (outside palace) -> illegal
    expect(game.makeMove({ col: 5, row: 0 }, { col: 6, row: 0 })).toBeNull();
    // Moving inside palace to (4, 0) -> legal
    expect(game.makeMove({ col: 5, row: 0 }, { col: 4, row: 0 })).not.toBeNull();
  });

  it('should parse moves by notation with trailing check and checkmate signs (+, #)', () => {
    const game = new XiangqiGame();
    // Cannon 2 centralize: C2.5 or C2.5+ or b2e2 or b0e0
    const moveWithCheck = game.makeMoveByNotation('C2.5+');
    expect(moveWithCheck).not.toBeNull();

    // Black knight move with checkmate sign e.g. H8+7#
    const blackMove = game.makeMoveByNotation('H8+7#');
    expect(blackMove).not.toBeNull();

    // UCI with check sign
    const uciMove = game.makeMoveByNotation('h0g2+');
    expect(uciMove).not.toBeNull();
  });

  it('should reject non-integer and out-of-bounds coordinates in isInsideBoard', () => {
    expect(isInsideBoard(0, 0)).toBe(true);
    expect(isInsideBoard(8, 9)).toBe(true);
    expect(isInsideBoard(1.5, 0)).toBe(false);
    expect(isInsideBoard(0, 2.25)).toBe(false);
    expect(isInsideBoard(Number.NaN, 0)).toBe(false);
    expect(isInsideBoard(0, Number.POSITIVE_INFINITY)).toBe(false);
    expect(isInsideBoard(-1, 0)).toBe(false);
    expect(isInsideBoard(9, 0)).toBe(false);
    expect(isInsideBoard(0, -1)).toBe(false);
    expect(isInsideBoard(0, 10)).toBe(false);
  });

  it('should keep setBoardPiece and toBoardPosition internal and handle valid and malformed writes', () => {
    expect(Object.hasOwn(xiangqiCoreBarrel, 'setBoardPiece')).toBe(false);
    expect(Object.hasOwn(xiangqiCoreBarrel, 'toBoardPosition')).toBe(false);

    const board = createEmptyBoard();
    const piece: Piece = { id: 'r-test', type: 'r', color: 'red' };

    expect(setBoardPiece(board, { col: 4, row: 5 }, piece)).toBe(true);
    expect(board[5]?.[4]).toBe(piece);
    expect(setBoardPiece(board, { col: 4, row: 5 }, null)).toBe(true);
    expect(board[5]?.[4]).toBeNull();

    expect(setBoardPiece(board, { col: 1.5, row: 0 }, piece)).toBe(false);
    expect(setBoardPiece(board, { col: -1, row: 0 }, piece)).toBe(false);
    expect(setBoardPiece(board, { col: 0, row: 10 }, piece)).toBe(false);
    expect(Reflect.apply(setBoardPiece, undefined, [board, null, piece])).toBe(false);
    expect(Reflect.apply(setBoardPiece, undefined, [board, undefined, piece])).toBe(false);
    expect(Reflect.apply(setBoardPiece, undefined, [null, { col: 0, row: 0 }, piece])).toBe(false);

    const malformedBoard: unknown[] = [];
    malformedBoard[0] = 'not-an-array';
    expect(
      Reflect.apply(setBoardPiece, undefined, [malformedBoard, { col: 0, row: 0 }, piece]),
    ).toBe(false);

    expect(
      Reflect.apply(setBoardPiece, undefined, [board, { col: '__proto__', row: 0 }, piece]),
    ).toBe(false);
    expect(
      Reflect.apply(setBoardPiece, undefined, [
        board,
        { col: 'polluted', row: '__proto__' },
        piece,
      ]),
    ).toBe(false);
    expect(
      Reflect.apply(setBoardPiece, undefined, [
        board,
        { col: 'polluted', row: 'constructor' },
        piece,
      ]),
    ).toBe(false);

    expect(board.every((row) => row.every((cell) => cell === null))).toBe(true);
    expect(Object.prototype.hasOwnProperty.call(Object.prototype, 'polluted')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(Array.prototype, 'polluted')).toBe(false);
  });

  it('should reject invalid and prototype-key coordinates on public read/move APIs', () => {
    const game = new XiangqiGame();
    const board = game.getBoard();
    const protoPos = { col: 'polluted', row: '__proto__' };
    const constructorPos = { col: 'polluted', row: 'constructor' };
    const validPos = { col: 0, row: 0 };

    expect(getPseudoLegalMoves(board, { col: -1, row: 0 })).toEqual([]);
    expect(Reflect.apply(getPseudoLegalMoves, undefined, [board, null])).toEqual([]);
    expect(Reflect.apply(getPseudoLegalMoves, undefined, [board, protoPos])).toEqual([]);
    expect(Reflect.apply(getPseudoLegalMoves, undefined, [board, constructorPos])).toEqual([]);

    expect(isMoveLegal(board, { col: -1, row: 0 }, validPos, 'red')).toBe(false);
    expect(isMoveLegal(board, validPos, { col: 0, row: 1.5 }, 'red')).toBe(false);
    expect(Reflect.apply(isMoveLegal, undefined, [board, protoPos, validPos, 'red'])).toBe(false);
    expect(Reflect.apply(isMoveLegal, undefined, [board, validPos, constructorPos, 'red'])).toBe(
      false,
    );
    expect(Reflect.apply(isMoveLegal, undefined, [board, null, validPos, 'red'])).toBe(false);
    expect(Reflect.apply(isMoveLegal, undefined, [board, validPos, null, 'red'])).toBe(false);

    const malformedBoard: unknown[] = ['not-an-array'];
    expect(Reflect.apply(getPseudoLegalMoves, undefined, [null, validPos])).toEqual([]);
    expect(Reflect.apply(getPseudoLegalMoves, undefined, [undefined, validPos])).toEqual([]);
    expect(Reflect.apply(getPseudoLegalMoves, undefined, [malformedBoard, validPos])).toEqual([]);
    expect(Reflect.apply(isMoveLegal, undefined, [null, validPos, validPos, 'red'])).toBe(false);
    expect(Reflect.apply(isMoveLegal, undefined, [malformedBoard, validPos, validPos, 'red'])).toBe(
      false,
    );
    expect(Reflect.apply(generateLegalMoves, undefined, [null, 'red'])).toEqual([]);
    expect(Reflect.apply(generateLegalMoves, undefined, [undefined, 'red'])).toEqual([]);
    expect(Reflect.apply(generateLegalMoves, undefined, [malformedBoard, 'red'])).toEqual([]);

    expect(game.makeMove(validPos, { col: 1.5, row: 0 })).toBeNull();
    expect(Reflect.apply(game.makeMove, game, [protoPos, validPos])).toBeNull();
    expect(Reflect.apply(game.makeMove, game, [validPos, constructorPos])).toBeNull();
    expect(Reflect.apply(game.makeMove, game, [null, validPos])).toBeNull();

    expect(Object.prototype.hasOwnProperty.call(Object.prototype, 'polluted')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(Array.prototype, 'polluted')).toBe(false);
  });

  it('should read Position coordinate getters only once across rules and makeMove', () => {
    const createOneShotPosition = (col: number, row: number) => {
      let colReads = 0;
      let rowReads = 0;
      const position: Position = {
        get col(): number {
          colReads++;
          if (colReads > 1) {
            throw new Error('col getter read more than once');
          }
          return col;
        },
        get row(): number {
          rowReads++;
          if (rowReads > 1) {
            throw new Error('row getter read more than once');
          }
          return row;
        },
      };
      return {
        position,
        counts: () => ({ colReads, rowReads }),
      };
    };

    const game = new XiangqiGame();
    const board = game.getBoard();

    const pseudoFrom = createOneShotPosition(1, 0);
    expect(getPseudoLegalMoves(board, pseudoFrom.position)).toEqual([
      { col: 2, row: 2 },
      { col: 0, row: 2 },
    ]);
    expect(pseudoFrom.counts()).toEqual({ colReads: 1, rowReads: 1 });

    const legalFrom = createOneShotPosition(1, 0);
    const legalTo = createOneShotPosition(2, 2);
    expect(isMoveLegal(board, legalFrom.position, legalTo.position, 'red')).toBe(true);
    expect(legalFrom.counts()).toEqual({ colReads: 1, rowReads: 1 });
    expect(legalTo.counts()).toEqual({ colReads: 1, rowReads: 1 });

    const moveFrom = createOneShotPosition(1, 0);
    const moveTo = createOneShotPosition(2, 2);
    const move = game.makeMove(moveFrom.position, moveTo.position);
    expect(move).not.toBeNull();
    expect(moveFrom.counts()).toEqual({ colReads: 1, rowReads: 1 });
    expect(moveTo.counts()).toEqual({ colReads: 1, rowReads: 1 });
    expect(move?.from).toEqual({ col: 1, row: 0 });
    expect(move?.to).toEqual({ col: 2, row: 2 });
    expect(Object.getOwnPropertyDescriptor(move?.from, 'col')?.get).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(move?.to, 'row')?.get).toBeUndefined();
  });
});
