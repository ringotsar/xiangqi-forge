/**
 * Tests Xiangqi termination outcomes, including the distinction between mate and stalemate.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import {
  GameTermination,
  GameTerminationReason,
  type GameStatus,
} from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';

describe('Xiangqi Game Termination & Stalemate vs Checkmate Abstraction', () => {
  describe('GameTermination Value Object & Factories', () => {
    it('should correctly model Checkmate with winner, loser, and decisive outcome', () => {
      const redMated = GameTermination.checkmate('red');
      expect(redMated.reason).toBe(GameTerminationReason.CHECKMATE);
      expect(redMated.winner).toBe('black');
      expect(redMated.loser).toBe('red');
      expect(redMated.score).toBe('0-1');
      expect(redMated.isCheck).toBe(true);
      expect(redMated.isDecisive()).toBe(true);
      expect(redMated.isDraw()).toBe(false);
      expect(redMated.chineseDescription).toBe('绝杀');

      const blackMated = GameTermination.checkmate('black');
      expect(blackMated.winner).toBe('red');
      expect(blackMated.loser).toBe('black');
      expect(blackMated.score).toBe('1-0');
    });

    it('should correctly model Stalemate as a decisive LOSS for the stalemated player in Xiangqi', () => {
      // In Chinese Chess (Xiangqi), stalemate (困毙 - kùnbì) is NOT a draw; it is a loss for the side to move!
      const redStalemated = GameTermination.stalemate('red');
      expect(redStalemated.reason).toBe(GameTerminationReason.STALEMATE);
      expect(redStalemated.winner).toBe('black');
      expect(redStalemated.loser).toBe('red');
      expect(redStalemated.score).toBe('0-1');
      expect(redStalemated.isCheck).toBe(false); // Stalemated king is NOT in check
      expect(redStalemated.isDecisive()).toBe(true);
      expect(redStalemated.isDraw()).toBe(false);
      expect(redStalemated.chineseDescription).toBe('困毙');

      const blackStalemated = GameTermination.stalemate('black');
      expect(blackStalemated.winner).toBe('red');
      expect(blackStalemated.loser).toBe('black');
      expect(blackStalemated.score).toBe('1-0');
      expect(blackStalemated.isCheck).toBe(false);
    });

    it('should correctly model 60-moves rule, resignation, draw agreement, and timeout', () => {
      const draw60 = GameTermination.rule60Moves();
      expect(draw60.reason).toBe(GameTerminationReason.RULE_60_MOVES);
      expect(draw60.winner).toBeNull();
      expect(draw60.score).toBe('1/2-1/2');
      expect(draw60.isDraw()).toBe(true);

      const resignRed = GameTermination.resignation('red');
      expect(resignRed.reason).toBe(GameTerminationReason.RESIGNATION);
      expect(resignRed.winner).toBe('black');
      expect(resignRed.score).toBe('0-1');

      const agree = GameTermination.drawAgreement();
      expect(agree.reason).toBe(GameTerminationReason.DRAW_AGREEMENT);
      expect(agree.winner).toBeNull();
      expect(agree.score).toBe('1/2-1/2');

      const timeoutBlack = GameTermination.timeout('black');
      expect(timeoutBlack.reason).toBe(GameTerminationReason.TIMEOUT);
      expect(timeoutBlack.winner).toBe('red');
      expect(timeoutBlack.score).toBe('1-0');

      const repDraw = GameTermination.repetition(null);
      expect(repDraw.reason).toBe(GameTerminationReason.REPETITION);
      expect(repDraw.winner).toBeNull();

      const repLoss = GameTermination.repetition('red');
      expect(repLoss.reason).toBe(GameTerminationReason.REPETITION);
      expect(repLoss.winner).toBe('black');
    });
  });

  describe('XiangqiGame Integration & Single-Pass Position Evaluation', () => {
    it('should report an ongoing status for initial position', () => {
      const game = new XiangqiGame(INITIAL_XIANGQI_FEN);

      expect(game.isGameOver()).toBe(false);
      expect(game.isCheck()).toBe(false);
      expect(game.isCheckmate()).toBe(false);
      expect(game.isStalemate()).toBe(false);
      expect(game.getTermination()).toBeNull();

      const status: GameStatus = game.getGameStatus();
      expect(status.status).toBe('ongoing');
      if (status.status === 'ongoing') {
        expect(status.isCheck).toBe(false);
      }
    });

    it('should distinguish Checkmate from Stalemate accurately on terminal positions', () => {
      // Checkmate: Black King on (3, 9) is under check from Red Rook on (8, 9),
      // escape square (3, 8) and (4, 9) covered by Red Pawn on (4, 8) and Rook
      const checkmateFen = '3k4R/4P4/9/9/9/9/9/9/9/5K3 b - - 0 1';
      const mateGame = new XiangqiGame(checkmateFen);

      expect(mateGame.isCheck()).toBe(true);
      expect(mateGame.getLegalMoves()).toHaveLength(0);
      expect(mateGame.isCheckmate()).toBe(true);
      expect(mateGame.isStalemate()).toBe(false);
      expect(mateGame.isGameOver()).toBe(true);

      const mateTerm = mateGame.getTermination();
      expect(mateTerm).not.toBeNull();
      expect(mateTerm?.reason).toBe(GameTerminationReason.CHECKMATE);
      expect(mateTerm?.winner).toBe('red');
      expect(mateTerm?.loser).toBe('black');
      expect(mateTerm?.score).toBe('1-0');
      expect(mateTerm?.isCheck).toBe(true);

      // Stalemate (困毙): Black King on (3, 9) is NOT in check (Red Rook is on row 8, Pawn at (4, 8) does not check (3, 9)),
      // but all adjacent palace moves (3, 8) and (4, 9) are attacked -> ZERO legal moves!
      const stalemateFen = '3k5/4P3R/9/9/9/9/9/9/9/5K3 b - - 0 1';
      const staleGame = new XiangqiGame(stalemateFen);

      expect(staleGame.isCheck()).toBe(false); // King is NOT in check!
      expect(staleGame.getLegalMoves()).toHaveLength(0);
      expect(staleGame.isCheckmate()).toBe(false);
      expect(staleGame.isStalemate()).toBe(true);
      expect(staleGame.isGameOver()).toBe(true);

      const staleTerm = staleGame.getTermination();
      expect(staleTerm).not.toBeNull();
      expect(staleTerm?.reason).toBe(GameTerminationReason.STALEMATE);
      expect(staleTerm?.winner).toBe('red'); // Red wins by stalemate in Xiangqi!
      expect(staleTerm?.loser).toBe('black');
      expect(staleTerm?.score).toBe('1-0');
      expect(staleTerm?.isCheck).toBe(false);
    });

    it('should handle 60-moves rule (自然限着): claimable at 120 half-moves, mandatory at 160 half-moves', () => {
      // FEN with halfMoveClock at 120 (60 full moves without capture)
      const fen120 = '3k5/9/9/9/9/9/9/9/9/5K3 w - - 120 61';
      const game120 = new XiangqiGame(fen120);

      // At 120 half-moves, game is NOT automatically over; it is claimable
      expect(game120.canClaim60MovesDraw()).toBe(true);
      expect(game120.isGameOver()).toBe(false);
      expect(game120.getState().canClaim60MovesDraw).toBe(true);

      // Claiming the draw ends the game
      const term = game120.claim60MovesDraw();
      expect(term).not.toBeNull();
      expect(term?.reason).toBe(GameTerminationReason.RULE_60_MOVES);
      expect(term?.isDraw()).toBe(true);
      expect(term?.score).toBe('1/2-1/2');
      expect(game120.isGameOver()).toBe(true);
      expect(game120.getTermination()?.reason).toBe(GameTerminationReason.RULE_60_MOVES);

      // FEN with halfMoveClock at 160 (80 full moves without capture: mandatory safeguard)
      const fen160 = '3k5/9/9/9/9/9/9/9/9/5K3 w - - 160 81';
      const game160 = new XiangqiGame(fen160);
      expect(game160.isGameOver()).toBe(true);
      expect(game160.getTermination()?.reason).toBe(GameTerminationReason.RULE_60_MOVES);
      expect(game160.getTermination()?.score).toBe('1/2-1/2');
    });

    it('should correctly update halfMoveClock: pawn moves do NOT reset it, captures DO reset it', () => {
      const initialGame = new XiangqiGame();
      expect(initialGame.getHalfMoveClock()).toBe(0);

      // Red moves central pawn forward: (4, 3) -> (4, 4)
      const pawnMove = initialGame.makeMove({ col: 4, row: 3 }, { col: 4, row: 4 });
      expect(pawnMove).not.toBeNull();
      // Crucial Xiangqi rule: pawn moves do NOT reset halfMoveClock!
      expect(initialGame.getHalfMoveClock()).toBe(1);

      // Position with an immediate capture available
      const captureFen = '3k5/9/9/9/9/9/9/9/4r4/4R1K2 w - - 45 23';
      const captureGame = new XiangqiGame(captureFen);
      expect(captureGame.getHalfMoveClock()).toBe(45);

      // Red Rook at (4, 0) captures Black Rook at (4, 1)
      const captureMove = captureGame.makeMove({ col: 4, row: 0 }, { col: 4, row: 1 });
      expect(captureMove).not.toBeNull();
      expect(captureMove?.captured).toBeDefined();
      // Capture DOES reset halfMoveClock to 0
      expect(captureGame.getHalfMoveClock()).toBe(0);
    });

    it('should maintain comprehensive state in getState() including status and termination', () => {
      const stalemateFen = '3k5/4P3R/9/9/9/9/9/9/9/5K3 b - - 0 1';
      const game = new XiangqiGame(stalemateFen);
      const state = game.getState();

      expect(state.isCheck).toBe(false);
      expect(state.isCheckmate).toBe(false);
      expect(state.isStalemate).toBe(true);
      expect(state.status.status).toBe('terminated');
      expect(state.termination?.reason).toBe(GameTerminationReason.STALEMATE);
      expect(state.termination?.winner).toBe('red');
    });

    it('should set move flags correctly upon delivering checkmate or stalemate', () => {
      // Position where Red Rook is at (8, 0) and moves to (8, 8) to deliver Stalemate against Black King at (3, 9)
      const setupFen = '3k5/4P4/9/9/9/9/9/9/9/5K2R w - - 0 1';
      const game = new XiangqiGame(setupFen);

      // Move Red Rook from (8, 0) to (8, 8)
      const move = game.makeMove({ col: 8, row: 0 }, { col: 8, row: 8 });
      expect(move).not.toBeNull();
      expect(move?.isCheck).toBe(false);
      expect(move?.isCheckmate).toBe(false);
      expect(move?.isStalemate).toBe(true);
      expect(game.isGameOver()).toBe(true);
      expect(game.isStalemate()).toBe(true);
    });
  });
});
