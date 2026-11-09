import type { Piece, PieceColor, Position, Move, XiangqiGameState } from './types';
import { GameTermination, GameTerminationReason, type GameStatus } from './termination';
import {
  INITIAL_XIANGQI_FEN,
  RULE_60_MOVES_CLAIMABLE_PLIES,
  RULE_60_MOVES_MANDATORY_PLIES,
} from './constants';
import {
  boardToFen,
  cloneBoard,
  parseFen,
} from './board';
import {
  formatChineseNotation,
  formatUciMove,
  formatWxfNotation,
  parseUciMove,
} from './coordinates';
import {
  generateLegalMoves,
  isKingInCheck,
  isMoveLegal,
} from './rules';

export class XiangqiGame {
  private board: (Piece | null)[][];
  private turn: PieceColor;
  private halfMoveClock: number;
  private fullMoveNumber: number;
  private history: Move[] = [];
  private claimedTermination: GameTermination | null = null;

  constructor(fen: string = INITIAL_XIANGQI_FEN) {
    const parsed = parseFen(fen);
    this.board = parsed.board;
    this.turn = parsed.turn;
    this.halfMoveClock = parsed.halfMoveClock;
    this.fullMoveNumber = parsed.fullMoveNumber;
  }

  public getBoard(): (Piece | null)[][] {
    return this.board;
  }

  public getTurn(): PieceColor {
    return this.turn;
  }

  public getHistory(): Move[] {
    return [...this.history];
  }

  public getFen(): string {
    return boardToFen(this.board, this.turn, this.halfMoveClock, this.fullMoveNumber);
  }

  public isCheck(): boolean {
    return isKingInCheck(this.board, this.turn);
  }

  public getLegalMoves(): { from: Position; to: Position }[] {
    return generateLegalMoves(this.board, this.turn);
  }

  public getHalfMoveClock(): number {
    return this.halfMoveClock;
  }

  /**
   * Checks whether the 60-moves rule (自然限着 - 120 half-moves without capture) can be claimed as a draw.
   */
  public canClaim60MovesDraw(): boolean {
    return this.halfMoveClock >= RULE_60_MOVES_CLAIMABLE_PLIES && !this.isGameOver();
  }

  /**
   * Claims the 60-moves rule draw (自然限着) if the threshold is met.
   */
  public claim60MovesDraw(): GameTermination | null {
    if (!this.canClaim60MovesDraw()) {
      return null;
    }
    this.claimedTermination = GameTermination.rule60Moves();
    return this.claimedTermination;
  }

  /**
   * Helper evaluating check status, legal moves, and termination conditions in a single pass.
   */
  private evaluatePositionStatus(): {
    isCheck: boolean;
    legalMoves: { from: Position; to: Position }[];
    termination: GameTermination | null;
  } {
    const isCheck = isKingInCheck(this.board, this.turn);
    const legalMoves = generateLegalMoves(this.board, this.turn);

    let termination: GameTermination | null = null;
    if (this.claimedTermination) {
      termination = this.claimedTermination;
    } else if (legalMoves.length === 0) {
      // In Xiangqi, checkmate and stalemate both end the game, with loss for the side to move
      termination = isCheck
        ? GameTermination.checkmate(this.turn)
        : GameTermination.stalemate(this.turn);
    } else if (this.halfMoveClock >= RULE_60_MOVES_MANDATORY_PLIES) {
      // Mandatory natural move limit at 80 moves (160 half-moves) without capture
      termination = GameTermination.rule60Moves();
    }

    return { isCheck, legalMoves, termination };
  }

  /**
   * Evaluates if the current board position has reached a terminal state.
   */
  public getTermination(): GameTermination | null {
    return this.evaluatePositionStatus().termination;
  }

  /**
   * Returns the current lifecycle status of the game (ongoing or terminated).
   */
  public getGameStatus(): GameStatus {
    const { isCheck, termination } = this.evaluatePositionStatus();
    if (termination) {
      return { status: 'terminated', termination };
    }
    return { status: 'ongoing', isCheck };
  }

  /**
   * Checkmate: King is under check and player has no legal moves to escape.
   */
  public isCheckmate(): boolean {
    return this.getTermination()?.reason === GameTerminationReason.CHECKMATE;
  }

  /**
   * Stalemate (困毙 - kùnbì): King is NOT under check, but player has no legal moves anywhere.
   */
  public isStalemate(): boolean {
    return this.getTermination()?.reason === GameTerminationReason.STALEMATE;
  }

  /**
   * Whether the game has concluded (checkmate, stalemate, or 60-moves rule).
   */
  public isGameOver(): boolean {
    return this.getTermination() !== null;
  }

  /**
   * Make a move by positions
   */
  public makeMove(from: Position, to: Position): Move | null {
    if (!isMoveLegal(this.board, from, to, this.turn)) {
      return null;
    }

    const movingPiece = this.board[from.row]?.[from.col];
    if (!movingPiece) return null;

    const captured = this.board[to.row]?.[to.col] ?? undefined;

    // Notation formatting BEFORE updating board
    const wxf = formatWxfNotation(from, to, movingPiece, this.board);
    const chinese = formatChineseNotation(from, to, movingPiece, this.board);
    const uci = formatUciMove(from, to);

    // Apply move
    this.board[to.row]![to.col] = movingPiece;
    this.board[from.row]![from.col] = null;

    // Switch turn
    this.turn = this.turn === 'red' ? 'black' : 'red';
    if (this.turn === 'red') {
      this.fullMoveNumber++;
    }
    // In Xiangqi (WXF/CXA), only captures reset the half-move clock (pawn moves do not reset it!)
    if (captured) {
      this.halfMoveClock = 0;
    } else {
      this.halfMoveClock++;
    }

    const { isCheck, termination } = this.evaluatePositionStatus();
    const isCheckmate = termination?.reason === GameTerminationReason.CHECKMATE;
    const isStalemate = termination?.reason === GameTerminationReason.STALEMATE;
    const fenAfter = this.getFen();

    const move: Move = {
      from,
      to,
      piece: movingPiece,
      captured,
      uci,
      wxf,
      chinese,
      isCheck,
      isCheckmate,
      isStalemate,
      fenAfter,
    };

    this.history.push(move);
    return move;
  }

  /**
   * Make a move given a UCI string (e.g. 'b1c3', 'b2e2', 'a10a9', 'b0c2')
   */
  public makeUciMove(uci: string): Move | null {
    // 1. Try auto-detect / 1-based first
    const parsed1 = parseUciMove(uci, true);
    if (parsed1) {
      const move = this.makeMove(parsed1.from, parsed1.to);
      if (move) return move;
    }

    // 2. Try 0-based (cyclone format)
    const parsed0 = parseUciMove(uci, false);
    if (parsed0) {
      const move = this.makeMove(parsed0.from, parsed0.to);
      if (move) return move;
    }

    return null;
  }

  /**
   * Make a move by matching any notation: WXF, Chinese, or UCI
   */
  public makeMoveByNotation(notation: string): Move | null {
    const rawClean = notation.trim();
    if (!rawClean) return null;

    // Strip trailing check/checkmate signs (+, #) without regex backtracking
    let endIdx = rawClean.length;
    while (endIdx > 0 && (rawClean[endIdx - 1] === '+' || rawClean[endIdx - 1] === '#')) {
      endIdx--;
    }
    const clean = endIdx === rawClean.length ? rawClean : rawClean.slice(0, endIdx);

    // 1. Try UCI first (4 or 5 chars e.g. b1c3, b2e2, a10a9)
    if (/^[a-i](10|[0-9])[a-i](10|[0-9])$/i.test(clean)) {
      const uciResult = this.makeUciMove(clean);
      if (uciResult) return uciResult;
    }

    // 2. Prepare normalized WXF candidate
    // In WXF, '=' is equivalent to '.' (e.g. C2=5 is C2.5)
    // Also N is often used for H (Knight for Horse), B for E (Bishop for Elephant)
    const normalizedInput = clean
      .replace(/=/g, '.')
      .replace(/^N/i, 'H')
      .replace(/^B/i, 'E')
      .replace(/\s+/g, '')
      .toUpperCase();

    const legalMoves = this.getLegalMoves();

    // First pass: exact matches
    for (const lm of legalMoves) {
      const piece = this.board[lm.from.row]?.[lm.from.col];
      if (!piece) continue;

      const wxf = formatWxfNotation(lm.from, lm.to, piece, this.board);
      const chinese = formatChineseNotation(lm.from, lm.to, piece, this.board);

      if (wxf === clean || wxf.replace('.', '=') === clean) {
        return this.makeMove(lm.from, lm.to);
      }

      if (chinese === clean || chinese.replace(/\s+/g, '') === clean.replace(/\s+/g, '')) {
        return this.makeMove(lm.from, lm.to);
      }

      const normWxf = wxf.replace(/=/g, '.').toUpperCase();
      if (normWxf === normalizedInput) {
        return this.makeMove(lm.from, lm.to);
      }
    }

    // Second pass: handle UCI format without check symbol (e.g. b1c3# or b1c3+)
    const uciClean = clean.replace(/[+#x:]/g, '');
    const uciResult = this.makeUciMove(uciClean);
    if (uciResult) return uciResult;

    return null;
  }

  public getState(): XiangqiGameState {
    const { isCheck, termination } = this.evaluatePositionStatus();
    const isCheckmate = termination?.reason === GameTerminationReason.CHECKMATE;
    const isStalemate = termination?.reason === GameTerminationReason.STALEMATE;
    const status: GameStatus = termination
      ? { status: 'terminated', termination }
      : { status: 'ongoing', isCheck };

    const state: XiangqiGameState = {
      board: cloneBoard(this.board),
      turn: this.turn,
      fullMoveNumber: this.fullMoveNumber,
      halfMoveClock: this.halfMoveClock,
      history: [...this.history],
      fen: this.getFen(),
      isCheck,
      isCheckmate,
      isStalemate,
      status,
      termination,
    };
    if (this.canClaim60MovesDraw()) {
      state.canClaim60MovesDraw = true;
    }
    return state;
  }

  public clone(): XiangqiGame {
    const copy = new XiangqiGame(this.getFen());
    copy.board = cloneBoard(this.board);
    copy.turn = this.turn;
    copy.halfMoveClock = this.halfMoveClock;
    copy.fullMoveNumber = this.fullMoveNumber;
    copy.history = [...this.history];
    copy.claimedTermination = this.claimedTermination;
    return copy;
  }
}
