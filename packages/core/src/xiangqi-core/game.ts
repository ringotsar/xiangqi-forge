/**
 * Provides the mutable Xiangqi game aggregate and its move-history lifecycle.
 *
 * @remarks
 * This domain object owns board changes and termination state but has no UI,
 * browser, persistence, or network side effects.
 *
 * @packageDocumentation
 */
import type { Piece, PieceColor, Position, Move, XiangqiGameState } from './types';
import { GameTermination, GameTerminationReason, type GameStatus } from './termination';
import {
  INITIAL_XIANGQI_FEN,
  RULE_60_MOVES_CLAIMABLE_PLIES,
  RULE_60_MOVES_MANDATORY_PLIES,
} from './constants';
import { boardToFen, cloneBoard, parseFen, setBoardPiece, toBoardPosition } from './board';
import {
  formatChineseNotation,
  formatUciMove,
  formatWxfNotation,
  parseUciMove,
} from './coordinates';
import { generateLegalMoves, isKingInCheck, isMoveLegal } from './rules';
import { getRepetitionTermination, normalizePositionFen } from './repetition';

/**
 * Removes trailing check (`+`) and checkmate (`#`) suffixes in linear time.
 *
 * @param raw - Trimmed move token that may end with check or checkmate punctuation.
 * @returns The token without trailing `+` or `#` characters.
 */
function stripTrailingCheckMarks(raw: string): string {
  // Strip trailing check/checkmate signs (+, #) without regex backtracking.
  let endIdx = raw.length;
  while (endIdx > 0 && (raw[endIdx - 1] === '+' || raw[endIdx - 1] === '#')) {
    endIdx--;
  }
  return endIdx === raw.length ? raw : raw.slice(0, endIdx);
}

/**
 * Checks whether a user-supplied move token matches a candidate legal move in WXF or
 * traditional Chinese notation, tolerating `=`/`.`, whitespace, and `N`/`B` aliases.
 *
 * @param wxf - Candidate move formatted in World Xiangqi Federation notation.
 * @param chinese - Candidate move formatted in traditional Chinese notation.
 * @param clean - Trimmed move token stripped of trailing check or checkmate punctuation.
 * @param compactClean - `clean` with all whitespace removed.
 * @param normalizedInput - Uppercased `compactClean` with `=` mapped to `.` and leading `N`/`B` mapped to `H`/`E`.
 * @returns `true` when the token matches either formatted representation of the candidate move.
 */
function matchesFormattedMove(
  wxf: string,
  chinese: string,
  clean: string,
  compactClean: string,
  normalizedInput: string,
): boolean {
  if (wxf === clean || wxf.replace('.', '=') === clean) {
    return true;
  }
  if (chinese === clean || chinese.replace(/\s+/g, '') === compactClean) {
    return true;
  }
  return wxf.replaceAll('=', '.').toUpperCase() === normalizedInput;
}

/**
 * Manages a Xiangqi position, legal moves, notation, history, and termination.
 *
 * @remarks
 * The board is mutable within the instance. Use {@link getState} or {@link clone}
 * when callers need an isolated snapshot.
 *
 * @example
 * const game = new XiangqiGame();
 * const move = game.makeUciMove('b1c3');
 */
export class XiangqiGame {
  private board: (Piece | null)[][];
  private turn: PieceColor;
  private halfMoveClock: number;
  private fullMoveNumber: number;
  private history: Move[] = [];
  /** Normalized starting position followed by the position after every move. */
  private positionHistory: string[] = [];
  private claimedTermination: GameTermination | null = null;

  /**
   * Creates a game from a Xiangqi FEN position.
   *
   * @param fen Initial position; defaults to the standard starting position.
   * @throws Error when the FEN board dimensions are invalid.
   */
  constructor(fen: string = INITIAL_XIANGQI_FEN) {
    const parsed = parseFen(fen);
    this.board = parsed.board;
    this.turn = parsed.turn;
    this.halfMoveClock = parsed.halfMoveClock;
    this.fullMoveNumber = parsed.fullMoveNumber;
    this.positionHistory.push(normalizePositionFen(this.getFen()));
  }

  /**
   * Returns the current board reference.
   *
   * @returns The mutable internal board; callers needing isolation should use {@link getState}.
   */
  public getBoard(): (Piece | null)[][] {
    return this.board;
  }

  /**
   * Identifies the side required to make the next move.
   *
   * @returns `'red'` or `'black'`.
   */
  public getTurn(): PieceColor {
    return this.turn;
  }

  /**
   * Exposes the sequence of moves recorded since the initial position.
   *
   * @returns A shallow copy of the internal move list.
   */
  public getHistory(): Move[] {
    return [...this.history];
  }

  /**
   * Serializes the current board, side to move, and move counters in Xiangqi FEN format.
   *
   * @returns A single-line Xiangqi FEN string.
   */
  public getFen(): string {
    return boardToFen(this.board, this.turn, this.halfMoveClock, this.fullMoveNumber);
  }

  /**
   * Reports whether the general of the side to move is currently attacked or facing the opposing general.
   *
   * @returns `true` when the side to move is in check.
   */
  public isCheck(): boolean {
    return isKingInCheck(this.board, this.turn);
  }

  /**
   * Computes every legal move available to the side to move from the current position.
   *
   * @returns Zero-based source and destination coordinate pairs for all legal moves.
   */
  public getLegalMoves(): { from: Position; to: Position }[] {
    return generateLegalMoves(this.board, this.turn);
  }

  /**
   * Counts plies elapsed since the most recent capture (pawn advances do not reset this counter in Xiangqi).
   *
   * @returns Non-negative half-move count.
   */
  public getHalfMoveClock(): number {
    return this.halfMoveClock;
  }

  /**
   * Checks whether the optional 60-move draw claim is currently available.
   *
   * @returns `true` after 120 half-moves without a capture, unless the game has ended.
   */
  public canClaim60MovesDraw(): boolean {
    return this.halfMoveClock >= RULE_60_MOVES_CLAIMABLE_PLIES && !this.isGameOver();
  }

  /**
   * Claims a draw under the 60-move rule when its claim threshold is reached.
   *
   * @returns The resulting termination, or `null` when the claim is unavailable.
   */
  public claim60MovesDraw(): GameTermination | null {
    if (!this.canClaim60MovesDraw()) {
      return null;
    }
    this.claimedTermination = GameTermination.rule60Moves();
    return this.claimedTermination;
  }

  /**
   * Computes check status, legal moves, and the termination state for the current position.
   *
   * @returns A consistent snapshot of the position's status.
   */
  private evaluatePositionStatus(): {
    isCheck: boolean;
    legalMoves: { from: Position; to: Position }[];
    termination: GameTermination | null;
  } {
    const isCheck = isKingInCheck(this.board, this.turn);
    const legalMoves = generateLegalMoves(this.board, this.turn);

    let termination: GameTermination | null;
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
    } else {
      termination = getRepetitionTermination(this.positionHistory, this.history);
    }

    return { isCheck, legalMoves, termination };
  }

  /**
   * Returns the termination outcome for the current position, if any.
   *
   * @returns The outcome, or `null` while the game is ongoing.
   */
  public getTermination(): GameTermination | null {
    return this.evaluatePositionStatus().termination;
  }

  /**
   * Returns the current lifecycle status, including check state while ongoing.
   *
   * @returns A discriminated ongoing or terminated status.
   */
  public getGameStatus(): GameStatus {
    const { isCheck, termination } = this.evaluatePositionStatus();
    if (termination) {
      return { status: 'terminated', termination };
    }
    return { status: 'ongoing', isCheck };
  }

  /**
   * Reports whether the side to move is checkmated.
   *
   * @returns `true` when the side to move is in check with no legal escape.
   */
  public isCheckmate(): boolean {
    return this.getTermination()?.reason === GameTerminationReason.CHECKMATE;
  }

  /**
   * Reports whether the side to move is stalemated and loses under Xiangqi rules.
   *
   * @returns `true` when the side to move has no legal moves and is not in check.
   */
  public isStalemate(): boolean {
    return this.getTermination()?.reason === GameTerminationReason.STALEMATE;
  }

  /**
   * Reports whether the game has reached any supported terminal condition.
   *
   * @returns `true` when the game is terminated.
   */
  public isGameOver(): boolean {
    return this.getTermination() !== null;
  }

  /**
   * Applies a move expressed as board coordinates.
   *
   * @param from Source square.
   * @param to Destination square.
   * @returns The recorded move, or `null` when the move is illegal.
   * @example
   * const game = new XiangqiGame();
   * const move = game.makeMove({ col: 1, row: 0 }, { col: 2, row: 2 });
   */
  public makeMove(from: Position, to: Position): Move | null {
    const fromPos = toBoardPosition(from);
    const toPos = toBoardPosition(to);
    if (!fromPos || !toPos || !isMoveLegal(this.board, fromPos, toPos, this.turn)) {
      return null;
    }

    const movingPiece = this.board[fromPos.row]?.[fromPos.col];
    if (!movingPiece) return null;

    const captured = this.board[toPos.row]?.[toPos.col] ?? undefined;

    // Notation formatting BEFORE updating board
    const wxf = formatWxfNotation(fromPos, toPos, movingPiece, this.board);
    const chinese = formatChineseNotation(fromPos, toPos, movingPiece, this.board);
    const uci = formatUciMove(fromPos, toPos);

    // Verify both rows exist before mutating so a move cannot drop the piece
    if (!Array.isArray(this.board[toPos.row]) || !Array.isArray(this.board[fromPos.row])) {
      return null;
    }
    if (
      !setBoardPiece(this.board, toPos, movingPiece) ||
      !setBoardPiece(this.board, fromPos, null)
    ) {
      return null;
    }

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
      from: fromPos,
      to: toPos,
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
    this.positionHistory.push(normalizePositionFen(fenAfter));
    return move;
  }

  /**
   * Applies a move expressed in one-based or zero-based UCI-style notation.
   *
   * @param uci Move string such as `b1c3` or `b0c2`.
   * @returns The recorded move, or `null` when the notation or move is invalid.
   * @example
   * const game = new XiangqiGame();
   * const move = game.makeUciMove('b1c3');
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
   * Applies a move expressed in UCI, WXF, or Chinese notation.
   *
   * @param notation Move text, optionally followed by check or checkmate punctuation.
   * @returns The recorded move, or `null` when no legal move matches.
   * @example
   * const game = new XiangqiGame();
   * const move = game.makeMoveByNotation('H2+3');
   */
  public makeMoveByNotation(notation: string): Move | null {
    const rawClean = notation.trim();
    if (!rawClean) return null;

    const clean = stripTrailingCheckMarks(rawClean);

    // 1. Try UCI first (4 or 5 chars e.g. b1c3, b2e2, a10a9)
    if (/^[a-i](10|\d)[a-i](10|\d)$/i.test(clean)) {
      const uciResult = this.makeUciMove(clean);
      if (uciResult) return uciResult;
    }

    // 2. Prepare normalized WXF candidate
    // In WXF, '=' is equivalent to '.' (e.g. C2=5 is C2.5)
    // Also N is often used for H (Knight for Horse), B for E (Bishop for Elephant)
    const compactClean = clean.replace(/\s+/g, '');
    const normalizedInput = compactClean
      .replaceAll('=', '.')
      .replace(/^N/i, 'H')
      .replace(/^B/i, 'E')
      .toUpperCase();

    const legalMoves = this.getLegalMoves();

    // First pass: exact matches
    for (const lm of legalMoves) {
      const piece = this.board[lm.from.row]?.[lm.from.col];
      if (!piece) continue;

      const wxf = formatWxfNotation(lm.from, lm.to, piece, this.board);
      const chinese = formatChineseNotation(lm.from, lm.to, piece, this.board);

      if (matchesFormattedMove(wxf, chinese, clean, compactClean, normalizedInput)) {
        return this.makeMove(lm.from, lm.to);
      }
    }

    // Second pass: handle UCI format without check symbol (e.g. b1c3# or b1c3+)
    const uciClean = clean.replace(/[+#x:]/g, '');
    return this.makeUciMove(uciClean);
  }

  /**
   * Returns a detached snapshot of the current board, counters, history, and status.
   *
   * @returns A game-state snapshot safe to mutate without changing this instance.
   */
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

  /**
   * Creates an independent game instance at the same position and with the same history.
   *
   * @returns A cloned game.
   */
  public clone(): XiangqiGame {
    const copy = new XiangqiGame(this.getFen());
    copy.board = cloneBoard(this.board);
    copy.turn = this.turn;
    copy.halfMoveClock = this.halfMoveClock;
    copy.fullMoveNumber = this.fullMoveNumber;
    copy.history = [...this.history];
    copy.positionHistory = [...this.positionHistory];
    copy.claimedTermination = this.claimedTermination;
    return copy;
  }
}
