/**
 * Verifies repeated-position, perpetual-check, and move-replay history in Xiangqi.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import {
  GameTerminationReason,
  INITIAL_XIANGQI_FEN,
  XiangqiGame,
  normalizePositionFen,
} from '@xiangqi-forge/core/xiangqi-core';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';

const horseCycle = ['b1c3', 'b10c8', 'c3b1', 'c8b10'];
const horseRepetition = [...horseCycle, ...horseCycle];
const perpetualCheckFen = '4k4/9/4R4/9/4P4/9/9/9/9/4K4 b - - 0 1';
const perpetualCheckCycle = ['e10d10', 'e8d8', 'd10e10', 'd8e8'];

function play(game: XiangqiGame, moves: readonly string[]): void {
  for (const uci of moves) {
    expect(game.makeUciMove(uci), `legal move ${uci}`).not.toBeNull();
  }
}

describe('Xiangqi repetition', () => {
  it('normalizes a position by keeping the board and side to move only', () => {
    const [board, sideToMove] = INITIAL_XIANGQI_FEN.split(' ');
    const first = normalizePositionFen(`${board} ${sideToMove} - - 0 1`);
    const samePositionDifferentCounters = normalizePositionFen(`${board} ${sideToMove} - - 137 81`);
    const otherSideToMove = normalizePositionFen(`${board} b - - 137 81`);

    expect(samePositionDifferentCounters).toBe(first);
    expect(otherSideToMove).not.toBe(first);
  });

  it('declares a draw when the same position occurs three times without perpetual check', () => {
    const game = new XiangqiGame();

    play(game, horseCycle);
    expect(game.getTermination()).toBeNull();

    play(game, horseCycle);
    const termination = game.getTermination();

    expect(termination).not.toBeNull();
    expect(termination?.reason).toBe(GameTerminationReason.REPETITION);
    expect(termination?.winner).toBeNull();
    expect(termination?.loser).toBeNull();
    expect(termination?.score).toBe('1/2-1/2');
    if (termination !== null) {
      expect(game.getGameStatus()).toEqual({ status: 'terminated', termination });
    }

    // Once reached, a repetition remains the game's ending even if a PGN contains
    // stray moves after its result marker.
    expect(game.makeUciMove('b1c3')).not.toBeNull();
    expect(game.getTermination()).toEqual(termination);
  });

  it('declares the perpetual checker the loser after two repeated checking cycles', () => {
    const game = new XiangqiGame(perpetualCheckFen);
    const firstCycleMoves = game.getHistory().length;

    play(game, perpetualCheckCycle);
    expect(game.getTermination()).toBeNull();
    play(game, perpetualCheckCycle);

    const moves = game.getHistory().slice(firstCycleMoves);
    const redMoves = moves.filter((move) => move.piece.color === 'red');
    const blackMoves = moves.filter((move) => move.piece.color === 'black');
    const termination = game.getTermination();

    expect(redMoves.length).toBeGreaterThan(0);
    expect(redMoves.every((move) => move.isCheck)).toBe(true);
    expect(blackMoves.every((move) => move.isCheck)).toBe(false);
    expect(termination?.reason).toBe(GameTerminationReason.REPETITION);
    expect(termination?.loser).toBe('red');
    expect(termination?.winner).toBe('black');
    expect(termination?.score).toBe('0-1');
    expect(game.clone().getTermination()).toEqual(termination);
  });

  it('restores repetition history by replaying the main line of a PGN', () => {
    const pgn = `1. ${horseRepetition[0]} ${horseRepetition[1]} 2. ${horseRepetition[2]} ${horseRepetition[3]} 3. ${horseRepetition[4]} ${horseRepetition[5]} 4. ${horseRepetition[6]} ${horseRepetition[7]} 1/2-1/2`;
    const parsed = parsePgn(pgn, { strictLegality: true });
    const replayed = new XiangqiGame(parsed.initialFen);

    expect(parsed.errors).toEqual([]);
    expect(parsed.mainLine).toHaveLength(horseRepetition.length);
    for (const node of parsed.mainLine) {
      expect(
        replayed.makeMoveByNotation(node.rawMove),
        `legal PGN move ${node.rawMove}`,
      ).not.toBeNull();
    }

    expect(replayed.getTermination()?.reason).toBe(GameTerminationReason.REPETITION);
    expect(replayed.getTermination()?.isDraw()).toBe(true);
  });
});
