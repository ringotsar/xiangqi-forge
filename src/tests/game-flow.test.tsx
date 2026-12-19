/**
 * Tests the course of a game apart from the screen: recording a move, the ways a
 * game ends and their results, the record of a new game, and the move played
 * when the engine's answer cannot be. Ends with the controller applying them.
 *
 * @packageDocumentation
 */
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  agreedDrawResult,
  claimedDrawResult,
  botDrawStance,
  drawStanceFromScore,
  outcomeAfterMove,
  pgnDate,
  recordMove,
  resignationResult,
  timeoutResult,
  type MoveContext,
} from '@xiangqi-forge/core/game-mode';
import {
  BOT_ENGINE_NAME,
  soloGameRecord,
  botVsBotGameRecord,
  twoPlayerGameRecord,
  type RecordLabels,
} from '@xiangqi-forge/core/game-mode';
import { botMoveHoldMs, resolveBotMove } from '@xiangqi-forge/core/game-mode';
import { BOT_DIFFICULTY_PRESETS } from '@xiangqi-forge/core/solo-game';
import {} from '../modules/i18n';
import type { SupportedLanguage } from '@xiangqi-forge/core/i18n';
import {
  useGameModeController,
  type GameModeController,
} from '../modules/game-mode/useGameModeController';
import type { GameMode } from '@xiangqi-forge/core/game-mode';
import { opponentEngine } from '../modules/engine/opponent-engine';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { DEFAULT_TIME_CONTROL } from '@xiangqi-forge/core/time-control';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { Move, PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import { useXiangqiGameSession } from '../modules/xiangqi-core/useXiangqiGameSession';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

const NOW = new Date('2026-03-04T05:06:07Z');
const TODAY = '2026.03.04';
const HORSE_REPETITION_CYCLE = ['b1c3', 'b10c8', 'c3b1', 'c8b10'];
const PERPETUAL_CHECK_FEN = '4k4/9/4R4/9/4P4/9/9/9/9/4K4 b - - 0 1';
const PERPETUAL_CHECK_CYCLE = ['e10d10', 'e8d8', 'd10e10', 'd8e8'];

/**
 * Positions one move away from each ending, for each side. The move itself is
 * found by trying the legal moves, so no move is written down here.
 */
const ONE_MOVE_FROM = {
  red: {
    checkmate: '3k5/1R7/9/9/9/9/9/9/R8/4K4 w - - 0 1',
    stalemate: '3k5/9/R8/9/9/9/9/9/9/4K4 w - - 0 1',
    moveLimit: '3k5/9/9/9/9/9/9/9/9/5K3 w - - 159 80',
  },
  black: {
    checkmate: '4k4/r8/9/9/9/9/9/9/1r7/3K5 b - - 0 1',
    stalemate: '4k4/9/9/9/9/9/9/r8/9/3K5 b - - 0 1',
    moveLimit: '3k5/9/9/9/9/9/9/9/9/5K3 b - - 159 80',
  },
} as const;

type Ending = keyof (typeof ONE_MOVE_FROM)['red'];

const reaches: Record<Ending, (after: XiangqiGame) => boolean> = {
  checkmate: (after) => after.isCheckmate(),
  stalemate: (after) => after.isStalemate(),
  moveLimit: (after) =>
    !after.isCheckmate() && !after.isStalemate() && after.getTermination() !== null,
};

/** Plays, from the position of `color`, the move that brings `ending` about. */
function play(
  color: PieceColor,
  ending: Ending,
): { before: XiangqiGame; move: Move; after: XiangqiGame } {
  const before = new XiangqiGame(ONE_MOVE_FROM[color][ending]);
  for (const candidate of before.getLegalMoves()) {
    const after = before.clone();
    const move = after.makeMove(candidate.from, candidate.to);
    if (move && reaches[ending](after)) return { before, move, after };
  }
  throw new Error(`no move brings ${ending} about for ${color}`);
}

/** The first legal move of `game`, executed on a copy. */
function firstMove(game: XiangqiGame): Move {
  const candidate = game.getLegalMoves()[0];
  const move = candidate && game.clone().makeMove(candidate.from, candidate.to);
  if (!move) throw new Error('no legal move');
  return move;
}

/** Plays a line of UCI moves on `game`, failing the test at the first illegal move. */
function playUciMoves(game: XiangqiGame, moves: readonly string[]): void {
  for (const uci of moves) {
    if (!game.makeUciMove(uci)) throw new Error(`illegal repetition-test move: ${uci}`);
  }
}

const evaluationFor = (scoreRed: number): EngineEvaluation => ({
  fen: INITIAL_XIANGQI_FEN,
  depth: 12,
  seldepth: 14,
  nps: 1,
  nodes: 1,
  timeMs: 1,
  isSearching: false,
  score: { type: 'cp', value: Math.round(scoreRed * 100), scoreRed, formatted: '' },
  pvUci: [],
  pvMoves: [],
});

describe('pgnDate', () => {
  it('writes a date as PGN does', () => {
    expect(pgnDate(NOW)).toBe(TODAY);
  });

  it('uses the UTC day', () => {
    expect(pgnDate(new Date('2026-12-31T23:59:59Z'))).toBe('2026.12.31');
    expect(pgnDate(new Date('2027-01-01T00:00:00Z'))).toBe('2027.01.01');
  });
});

describe('recordMove', () => {
  const game = new XiangqiGame();
  const move = firstMove(game);

  it('numbers the first move of a game and gives it no parent', () => {
    const { mainLine, node } = recordMove(
      [],
      { move, uci: move.uci, turn: 'red', author: 'human' },
      123,
    );

    expect(mainLine).toEqual([node]);
    expect(node).toEqual({
      id: 'custom_123_1',
      ply: 1,
      moveNumber: 1,
      turn: 'red',
      rawMove: move.uci,
      move,
      nags: [],
      parentId: null,
      children: [],
    });
  });

  it('chains each move to the one before it and counts moves by pairs', () => {
    const first = recordMove([], { move, uci: move.uci, turn: 'red', author: 'human' }, 1);
    const second = recordMove(
      first.mainLine,
      { move, uci: move.uci, turn: 'black', author: 'bot' },
      2,
    );
    const third = recordMove(
      second.mainLine,
      { move, uci: move.uci, turn: 'red', author: 'human' },
      3,
    );

    expect(second.node).toMatchObject({
      id: 'bot_2_2',
      ply: 2,
      moveNumber: 1,
      turn: 'black',
      parentId: first.node.id,
    });
    expect(third.node).toMatchObject({
      id: 'custom_3_3',
      ply: 3,
      moveNumber: 2,
      turn: 'red',
      parentId: second.node.id,
    });
    expect(third.mainLine.map((node) => node.ply)).toEqual([1, 2, 3]);
  });

  it('leaves the line it was given untouched', () => {
    const line: PgnMoveNode[] = [];
    recordMove(line, { move, uci: move.uci, turn: 'red', author: 'human' });
    expect(line).toEqual([]);
  });

  it('replaces the moves that followed when given a line cut at an earlier position', () => {
    const first = recordMove([], { move, uci: move.uci, turn: 'red', author: 'human' }, 1);
    const second = recordMove(
      first.mainLine,
      { move, uci: move.uci, turn: 'black', author: 'human' },
      2,
    );

    const replayed = recordMove(
      second.mainLine.slice(0, 1),
      { move, uci: 'other', turn: 'black', author: 'human' },
      9,
    );

    expect(replayed.mainLine).toHaveLength(2);
    expect(replayed.mainLine[0]).toBe(first.node);
    expect(replayed.node).toMatchObject({
      id: 'custom_9_2',
      ply: 2,
      rawMove: 'other',
      parentId: first.node.id,
    });
  });
});

describe('outcomeAfterMove', () => {
  const context = (overrides: Partial<MoveContext>): MoveContext => ({
    mode: 'humanVsHumanLocal',
    mover: 'red',
    author: 'human',
    humanColor: 'red',
    totalPlies: 41,
    now: NOW,
    ...overrides,
  });

  it('lets the game go on after an ordinary move', () => {
    const game = new XiangqiGame();
    const move = firstMove(game);
    game.makeMove(move.from, move.to);

    for (const mode of [
      'humanVsBot',
      'humanVsHumanLocal',
      'botVsBot',
      'analysis',
      'lab',
    ] as const) {
      expect(outcomeAfterMove(game, context({ mode }))).toBeNull();
    }
  });

  it('reports an ordinary threefold repetition as a draw', () => {
    const game = new XiangqiGame();
    playUciMoves(game, [...HORSE_REPETITION_CYCLE, ...HORSE_REPETITION_CYCLE]);

    expect(
      outcomeAfterMove(game, context({ mode: 'humanVsHumanLocal', mover: 'black', totalPlies: 8 })),
    ).toEqual({
      winner: 'draw',
      reason: 'repetition',
      resultScore: '1/2-1/2',
      terminationCode: 'repetition',
      totalPlies: 8,
      date: TODAY,
    });
  });

  it('assigns the loss for perpetual check to the offending colour in every mode', () => {
    const game = new XiangqiGame(PERPETUAL_CHECK_FEN);
    playUciMoves(game, [...PERPETUAL_CHECK_CYCLE, ...PERPETUAL_CHECK_CYCLE]);

    const twoPlayers = outcomeAfterMove(
      game,
      context({ mode: 'humanVsHumanLocal', mover: 'red', totalPlies: 8 }),
    );
    const humanGivesCheck = outcomeAfterMove(
      game,
      context({
        mode: 'humanVsBot',
        mover: 'red',
        author: 'human',
        humanColor: 'red',
        totalPlies: 8,
      }),
    );
    const botGivesCheck = outcomeAfterMove(
      game,
      context({
        mode: 'humanVsBot',
        mover: 'red',
        author: 'bot',
        humanColor: 'black',
        totalPlies: 8,
      }),
    );
    const botsPlay = outcomeAfterMove(
      game,
      context({ mode: 'botVsBot', mover: 'red', author: 'bot', totalPlies: 8 }),
    );

    expect(twoPlayers).toMatchObject({
      winner: 'black',
      reason: 'repetition',
      resultScore: '0-1',
      terminationCode: 'repetition',
    });
    expect(humanGivesCheck).toMatchObject({ winner: 'bot', resultScore: '0-1' });
    expect(botGivesCheck).toMatchObject({ winner: 'human', resultScore: '0-1' });
    expect(botsPlay).toMatchObject({ winner: 'black', resultScore: '0-1' });
  });

  describe('against the bot', () => {
    it('gives the person the win when the person mates, whichever colour the person plays', () => {
      const asRed = outcomeAfterMove(
        play('red', 'checkmate').after,
        context({ mode: 'humanVsBot', mover: 'red', humanColor: 'red' }),
      );
      const asBlack = outcomeAfterMove(
        play('black', 'checkmate').after,
        context({ mode: 'humanVsBot', mover: 'black', humanColor: 'black' }),
      );

      expect(asRed).toEqual({
        winner: 'human',
        reason: 'checkmate',
        resultScore: '1-0',
        terminationCode: 'checkmate',
        totalPlies: 41,
        date: TODAY,
      });
      expect(asBlack).toMatchObject({ winner: 'human', resultScore: '0-1' });
    });

    it('gives the bot the win, and names it, when the bot mates', () => {
      const asBlack = outcomeAfterMove(
        play('black', 'checkmate').after,
        context({ mode: 'humanVsBot', mover: 'black', author: 'bot', humanColor: 'red' }),
      );
      const asRed = outcomeAfterMove(
        play('red', 'checkmate').after,
        context({ mode: 'humanVsBot', mover: 'red', author: 'bot', humanColor: 'black' }),
      );

      expect(asBlack).toEqual({
        winner: 'bot',
        reason: 'checkmate',
        resultScore: '0-1',
        terminationCode: 'checkmate',
        totalPlies: 41,
        date: TODAY,
      });
      expect(asRed).toMatchObject({ winner: 'bot', resultScore: '1-0' });
    });

    it('counts a stalemate as a win for the side that brought it about', () => {
      const byPerson = outcomeAfterMove(
        play('red', 'stalemate').after,
        context({ mode: 'humanVsBot', mover: 'red', humanColor: 'red' }),
      );
      const byBot = outcomeAfterMove(
        play('black', 'stalemate').after,
        context({ mode: 'humanVsBot', mover: 'black', author: 'bot', humanColor: 'red' }),
      );

      expect(byPerson).toMatchObject({
        winner: 'human',
        reason: 'stalemate',
        resultScore: '1-0',
        terminationCode: 'stalemate',
      });
      expect(byBot).toMatchObject({
        winner: 'bot',
        reason: 'stalemate',
        resultScore: '0-1',
        terminationCode: 'stalemate',
      });
    });
  });

  describe('in the laboratory', () => {
    it('states every ending as a game against the bot states it', () => {
      const cases: Array<[XiangqiGame, Partial<MoveContext>]> = [
        [play('red', 'checkmate').after, { mover: 'red', humanColor: 'red' }],
        [play('black', 'checkmate').after, { mover: 'black', author: 'bot', humanColor: 'red' }],
        [play('red', 'stalemate').after, { mover: 'red', humanColor: 'red' }],
        [play('black', 'stalemate').after, { mover: 'black', author: 'bot', humanColor: 'red' }],
      ];

      for (const [position, overrides] of cases) {
        const inLab = outcomeAfterMove(position, context({ ...overrides, mode: 'lab' }));
        expect(inLab).not.toBeNull();
        expect(inLab).toEqual(
          outcomeAfterMove(position, context({ ...overrides, mode: 'humanVsBot' })),
        );
      }
      expect(
        outcomeAfterMove(
          play('red', 'checkmate').after,
          context({ mode: 'lab', mover: 'red', humanColor: 'red' }),
        ),
      ).toMatchObject({ winner: 'human', terminationCode: 'checkmate' });
    });
  });

  describe('between two colours', () => {
    it('names the colour that mates in a two-player game', () => {
      expect(
        outcomeAfterMove(
          play('red', 'checkmate').after,
          context({ mode: 'humanVsHumanLocal', mover: 'red' }),
        ),
      ).toMatchObject({
        winner: 'red',
        reason: 'checkmate',
        resultScore: '1-0',
        terminationCode: 'checkmate',
      });
      expect(
        outcomeAfterMove(
          play('black', 'checkmate').after,
          context({ mode: 'humanVsHumanLocal', mover: 'black' }),
        ),
      ).toMatchObject({
        winner: 'black',
        resultScore: '0-1',
        terminationCode: 'checkmate',
      });
    });

    it('names the colour that stalemates in a two-player game', () => {
      expect(
        outcomeAfterMove(
          play('black', 'stalemate').after,
          context({ mode: 'humanVsHumanLocal', mover: 'black' }),
        ),
      ).toMatchObject({
        winner: 'black',
        reason: 'stalemate',
        resultScore: '0-1',
        terminationCode: 'stalemate',
      });
    });

    it('gives the colour the win when the bot plays both sides', () => {
      const mate = outcomeAfterMove(
        play('black', 'checkmate').after,
        context({ mode: 'botVsBot', mover: 'black', author: 'bot' }),
      );
      const stalemate = outcomeAfterMove(
        play('red', 'stalemate').after,
        context({ mode: 'botVsBot', mover: 'red', author: 'bot' }),
      );

      expect(mate).toMatchObject({
        winner: 'black',
        reason: 'checkmate',
        resultScore: '0-1',
        terminationCode: 'checkmate',
      });
      expect(stalemate).toMatchObject({
        winner: 'red',
        reason: 'stalemate',
        resultScore: '1-0',
        terminationCode: 'stalemate',
      });
    });
  });

  it('declares a draw when the 80th move without a capture is played, whoever plays it', () => {
    const expected = {
      winner: 'draw',
      reason: 'rule_60_moves',
      resultScore: '1/2-1/2',
      terminationCode: 'draw_auto_80',
      totalPlies: 41,
      date: TODAY,
    } as const;

    expect(
      outcomeAfterMove(
        play('red', 'moveLimit').after,
        context({ mode: 'humanVsHumanLocal', mover: 'red' }),
      ),
    ).toEqual(expected);
    expect(
      outcomeAfterMove(
        play('black', 'moveLimit').after,
        context({ mode: 'humanVsBot', mover: 'black', author: 'bot' }),
      ),
    ).toEqual(expected);
  });
});

describe('botDrawStance', () => {
  it('takes a draw up to the threshold and refuses above it', () => {
    expect(botDrawStance(evaluationFor(1.2), 'red', 120)).toEqual({
      scoreCp: 120,
      scorePawns: 1.2,
      accepts: true,
    });
    expect(botDrawStance(evaluationFor(1.21), 'red', 120)).toMatchObject({
      scoreCp: 121,
      accepts: false,
    });
  });

  it('reads the evaluation from the side the bot plays', () => {
    // Red is two pawns ahead: good for a bot playing Red, bad for one playing Black.
    expect(botDrawStance(evaluationFor(2), 'red', 120)).toMatchObject({
      scoreCp: 200,
      accepts: false,
    });
    expect(botDrawStance(evaluationFor(2), 'black', 120)).toMatchObject({
      scoreCp: -200,
      scorePawns: -2,
      accepts: true,
    });
    expect(botDrawStance(evaluationFor(-2), 'black', 120)).toMatchObject({
      scoreCp: 200,
      accepts: false,
    });
  });

  it('takes a draw when it is behind, however small the threshold', () => {
    expect(botDrawStance(evaluationFor(-0.01), 'red', 0).accepts).toBe(true);
    expect(botDrawStance(evaluationFor(0.01), 'red', 0).accepts).toBe(false);
  });

  it('counts a missing evaluation as a level game', () => {
    expect(botDrawStance(null, 'black', 120)).toEqual({ scoreCp: 0, scorePawns: 0, accepts: true });
  });
});

describe('drawStanceFromScore', () => {
  it('reads a score in pawns from the side the bot plays', () => {
    expect(drawStanceFromScore(1.5, 'red', 120)).toEqual({
      scoreCp: 150,
      scorePawns: 1.5,
      accepts: false,
    });
    expect(drawStanceFromScore(1.5, 'black', 120)).toEqual({
      scoreCp: -150,
      scorePawns: -1.5,
      accepts: true,
    });
  });

  it('takes a draw exactly at the threshold, with no rounding slack', () => {
    expect(drawStanceFromScore(1.2, 'red', 120).accepts).toBe(true);
    expect(drawStanceFromScore(1.21, 'red', 120).accepts).toBe(false);
  });

  it('agrees with the analysis-based decision it replaces', () => {
    // Same position judged both ways: the rule does not depend on who reports it.
    for (const score of [-3, -0.4, 0, 0.4, 3]) {
      for (const side of ['red', 'black'] as const) {
        expect(drawStanceFromScore(score, side, 120)).toEqual(
          botDrawStance(evaluationFor(score), side, 120),
        );
      }
    }
  });
});

describe("results of a player's action", () => {
  const context = { totalPlies: 30, now: NOW };

  it('states a draw claimed under the 60-move rule, naming the bot when it claimed', () => {
    expect(claimedDrawResult(null, context)).toEqual({
      winner: 'draw',
      reason: 'rule_60_moves',
      resultScore: '1/2-1/2',
      terminationCode: 'draw_claim_60',
      totalPlies: 30,
      date: TODAY,
    });
    expect(claimedDrawResult('Maître Zhang', context).terminationCode).toBe('draw_claim_60');
    expect(claimedDrawResult('Maître Zhang', context).terminationParams?.player).toBe(
      'Maître Zhang',
    );
  });

  it('states an agreed draw, naming the bot when it accepted', () => {
    expect(agreedDrawResult(null, context)).toEqual({
      winner: 'draw',
      reason: 'draw_agreement',
      resultScore: '1/2-1/2',
      terminationCode: 'draw_agreed',
      totalPlies: 30,
      date: TODAY,
    });
    expect(agreedDrawResult('Maître Zhang', context).terminationCode).toBe('draw_agreed');
    expect(agreedDrawResult('Maître Zhang', context).terminationParams?.player).toBe(
      'Maître Zhang',
    );
  });

  it('gives the bot the win when the person resigns, whoever is to move', () => {
    expect(
      resignationResult({ mode: 'humanVsBot', humanColor: 'red', turn: 'black' }, context),
    ).toEqual({
      winner: 'bot',
      reason: 'resignation',
      resultScore: '0-1',
      terminationCode: 'resignation',
      totalPlies: 30,
      date: TODAY,
    });
    expect(
      resignationResult({ mode: 'humanVsBot', humanColor: 'black', turn: 'black' }, context),
    ).toMatchObject({
      winner: 'bot',
      resultScore: '1-0',
    });
  });

  it('tells a resignation and a loss on time in the laboratory as against the bot', () => {
    expect(resignationResult({ mode: 'lab', humanColor: 'red', turn: 'black' }, context)).toEqual(
      resignationResult({ mode: 'humanVsBot', humanColor: 'red', turn: 'black' }, context),
    );
    expect(
      resignationResult({ mode: 'lab', humanColor: 'red', turn: 'black' }, context),
    ).toMatchObject({
      winner: 'bot',
      terminationCode: 'resignation',
    });
    expect(
      timeoutResult({ mode: 'lab', humanColor: 'black', flagged: 'black' }, context),
    ).toMatchObject({
      winner: 'bot',
      resultScore: '1-0',
    });
    expect(
      timeoutResult({ mode: 'lab', humanColor: 'black', flagged: 'red' }, context),
    ).toMatchObject({
      winner: 'human',
      resultScore: '0-1',
    });
  });

  it('has the side to move resign in a two-player game', () => {
    expect(
      resignationResult({ mode: 'humanVsHumanLocal', humanColor: 'red', turn: 'red' }, context),
    ).toMatchObject({
      winner: 'black',
      resultScore: '0-1',
      terminationCode: 'resignation',
    });
    expect(
      resignationResult({ mode: 'humanVsHumanLocal', humanColor: 'red', turn: 'black' }, context),
    ).toMatchObject({
      winner: 'red',
      resultScore: '1-0',
      terminationCode: 'resignation',
    });
  });

  it('gives the win to the side whose clock is still running', () => {
    expect(
      timeoutResult({ mode: 'humanVsHumanLocal', humanColor: 'red', flagged: 'red' }, context),
    ).toEqual({
      winner: 'black',
      reason: 'timeout',
      resultScore: '0-1',
      terminationCode: 'timeout',
      totalPlies: 30,
      date: TODAY,
    });
    expect(
      timeoutResult({ mode: 'botVsBot', humanColor: 'red', flagged: 'black' }, context),
    ).toMatchObject({
      winner: 'red',
      resultScore: '1-0',
    });
  });

  it('tells a loss on time of the person from one of the bot', () => {
    expect(
      timeoutResult({ mode: 'humanVsBot', humanColor: 'black', flagged: 'black' }, context),
    ).toMatchObject({
      winner: 'bot',
      resultScore: '1-0',
    });
    expect(
      timeoutResult({ mode: 'humanVsBot', humanColor: 'black', flagged: 'red' }, context),
    ).toMatchObject({
      winner: 'human',
      resultScore: '0-1',
    });
  });
});

describe('record of a new game', () => {
  // Labels are supplied by the caller (already localized); the builders embed them verbatim.
  const labels: RecordLabels = {
    humanName: 'Joueur Humain',
    localRedName: 'Joueur 1 (Rouge)',
    localBlackName: 'Joueur 2 (Noir)',
    eventVsBot: 'Partie vs {bot}',
    eventLocal: 'Partie Locale (PvP)',
    eventSimulation: 'Simulation IA vs IA',
    sideRed: 'Rouge',
    sideBlack: 'Noir',
  };
  const context = { timeControl: DEFAULT_TIME_CONTROL, now: NOW, labels };
  const bot = { name: 'Novice Li', title: 'Débutant', elo: 1200 };

  const expectEmpty = (record: ParsedPgn) => {
    expect(record.mainLine).toEqual([]);
    expect(record.rootMoves).toEqual([]);
    expect(record.allNodes.size).toBe(0);
    expect(record.initialFen).toBe(INITIAL_XIANGQI_FEN);
    expect(record.errors).toEqual([]);
    expect(record.warnings).toEqual([]);
  };

  it('names the bot as Black, with its engine, title and rating, when the person plays Red', () => {
    const record = soloGameRecord({ bot, humanColor: 'red', stage: 'started' }, context);

    expectEmpty(record);
    expect(record.headers).toEqual({
      Event: labels.eventVsBot.replace('{bot}', 'Novice Li'),
      Site: 'Xiangqi Forge',
      Date: TODAY,
      Round: '?',
      Red: labels.humanName,
      Black: 'Novice Li',
      Result: '*',
      RedType: 'human',
      BlackType: 'program',
      BlackEngine: BOT_ENGINE_NAME,
      BlackTitle: 'Débutant',
      BlackElo: '1200',
      TimeControl: '600+5',
    });
    expect(record.metadata).toEqual({
      event: labels.eventVsBot.replace('{bot}', 'Novice Li'),
      site: 'Xiangqi Forge',
      date: TODAY,
      round: '?',
      red: labels.humanName,
      black: 'Novice Li',
      result: '*',
      variant: 'xiangqi',
      redType: 'human',
      whiteType: 'human',
      blackType: 'program',
      blackElo: '1200',
      blackEngine: BOT_ENGINE_NAME,
      blackTitle: 'Débutant',
    });
  });

  it('names the bot as Red when the person plays Black', () => {
    const record = soloGameRecord({ bot, humanColor: 'black', stage: 'started' }, context);

    expect(record.headers).toMatchObject({
      Red: 'Novice Li',
      Black: labels.humanName,
      RedType: 'program',
      BlackType: 'human',
      RedEngine: BOT_ENGINE_NAME,
      RedTitle: 'Débutant',
      RedElo: '1200',
    });
    expect(Object.keys(record.headers).filter((key) => key.startsWith('Black'))).toEqual([
      'Black',
      'BlackType',
    ]);
    expect(record.metadata).toMatchObject({
      red: 'Novice Li',
      black: labels.humanName,
      redType: 'program',
      whiteType: 'program',
      blackType: 'human',
      redElo: '1200',
      redEngine: BOT_ENGINE_NAME,
      whiteEngine: BOT_ENGINE_NAME,
      redTitle: 'Débutant',
      whiteTitle: 'Débutant',
    });
    expect(record.metadata).not.toHaveProperty('blackElo');
    expect(record.metadata).not.toHaveProperty('blackEngine');
  });

  it('keeps the headers in the order they are written to a PGN file', () => {
    expect(
      Object.keys(soloGameRecord({ bot, humanColor: 'red', stage: 'started' }, context).headers),
    ).toEqual([
      'Event',
      'Site',
      'Date',
      'Round',
      'Red',
      'Black',
      'Result',
      'RedType',
      'BlackType',
      'BlackEngine',
      'BlackTitle',
      'BlackElo',
      'TimeControl',
    ]);
    expect(
      Object.keys(soloGameRecord({ bot, humanColor: 'black', stage: 'lobby' }, context).headers),
    ).toEqual([
      'Event',
      'Site',
      'Date',
      'Round',
      'Red',
      'Black',
      'RedType',
      'BlackType',
      'RedEngine',
      'RedTitle',
      'RedElo',
      'FEN',
      'TimeControl',
    ]);
  });

  it('gives the record shown while a game against the bot is set up its own site, a position and no result header', () => {
    const lobby = soloGameRecord({ bot, humanColor: 'red', stage: 'lobby' }, context);
    const started = soloGameRecord({ bot, humanColor: 'red', stage: 'started' }, context);

    expectEmpty(lobby);
    expect(lobby.headers['Site']).toBe('Xiangqi Forge Web');
    expect(lobby.headers['FEN']).toBe(INITIAL_XIANGQI_FEN);
    expect(lobby.headers).not.toHaveProperty('Result');
    expect(lobby.metadata).toMatchObject({
      site: 'Xiangqi Forge Web',
      fen: INITIAL_XIANGQI_FEN,
      result: '*',
    });

    expect(started.headers).not.toHaveProperty('FEN');
    expect(started.metadata).not.toHaveProperty('fen');
  });

  it('records a two-player game between two people', () => {
    const record = twoPlayerGameRecord(context);

    expectEmpty(record);
    expect(record.headers).toEqual({
      Event: labels.eventLocal,
      Site: 'Xiangqi Forge',
      Date: TODAY,
      Round: '1',
      Red: labels.localRedName,
      Black: labels.localBlackName,
      Result: '*',
      RedType: 'human',
      BlackType: 'human',
      TimeControl: '600+5',
    });
    expect(record.metadata).toEqual({
      event: labels.eventLocal,
      site: 'Xiangqi Forge',
      date: TODAY,
      round: '1',
      red: labels.localRedName,
      black: labels.localBlackName,
      result: '*',
      variant: 'xiangqi',
      redType: 'human',
      whiteType: 'human',
      blackType: 'human',
    });
  });

  it('records the bot on both sides of a game it plays against itself', () => {
    const record = botVsBotGameRecord(bot, context);

    expectEmpty(record);
    expect(record.headers).toEqual({
      Event: labels.eventSimulation,
      Site: 'Xiangqi Forge',
      Date: TODAY,
      Round: '1',
      Red: `Novice Li (${labels.sideRed})`,
      Black: `Novice Li (${labels.sideBlack})`,
      Result: '*',
      WhiteType: 'program',
      RedType: 'program',
      BlackType: 'program',
      RedEngine: BOT_ENGINE_NAME,
      BlackEngine: BOT_ENGINE_NAME,
      RedTitle: 'Débutant',
      BlackTitle: 'Débutant',
      RedElo: '1200',
      BlackElo: '1200',
      TimeControl: '600+5',
    });
    expect(record.metadata).toMatchObject({
      red: `Novice Li (${labels.sideRed})`,
      black: `Novice Li (${labels.sideBlack})`,
      redType: 'program',
      whiteType: 'program',
      blackType: 'program',
      redEngine: BOT_ENGINE_NAME,
      whiteEngine: BOT_ENGINE_NAME,
      blackEngine: BOT_ENGINE_NAME,
      redElo: '1200',
      blackElo: '1200',
    });
  });

  it('writes the time control of the game', () => {
    const blitz = { id: 'blitz', initialSeconds: 180, incrementSeconds: 2 } as const;
    expect(
      twoPlayerGameRecord({ timeControl: blitz, labels, now: NOW }).headers['TimeControl'],
    ).toBe('180+2');
  });
});

describe('record of a new game in another language', () => {
  // Mirrors how useGameModeController builds RecordLabels from the active dictionary:
  // the builders receive pre-localized strings, so an EN game record has no French in it.
  const labelsFor = (language: SupportedLanguage): RecordLabels => {
    const dictionary = TRANSLATIONS[language];
    return {
      humanName: dictionary.playerRow.human,
      localRedName: dictionary.playerRow.localRed,
      localBlackName: dictionary.playerRow.localBlack,
      eventVsBot: dictionary.gameRecord.eventVsBot,
      eventLocal: dictionary.gameRecord.eventLocal,
      eventSimulation: dictionary.gameRecord.eventSimulation,
      sideRed: dictionary.moveHistory.red,
      sideBlack: dictionary.moveHistory.black,
    };
  };
  const bot = { name: 'Novice Li', title: 'Beginner', elo: 1200 };
  const FRENCH_SUBSTRINGS = ['Joueur', 'Partie', 'Rouge', 'Noir', 'Simulation IA', 'Débutant'];

  it('writes an English record with no French left in headers or metadata', () => {
    const labels = labelsFor('en');
    const context = { timeControl: DEFAULT_TIME_CONTROL, now: NOW, labels };
    const records = [
      soloGameRecord({ bot, humanColor: 'red', stage: 'started' }, context),
      twoPlayerGameRecord(context),
      botVsBotGameRecord(bot, context),
    ];

    expect(records[0].headers).toMatchObject({
      Event: 'Game vs Novice Li',
      Red: 'Human player',
      Black: 'Novice Li',
    });
    expect(records[1].headers).toMatchObject({
      Event: 'Local Game (PvP)',
      Red: 'Player 1 (Red)',
      Black: 'Player 2 (Black)',
    });
    expect(records[2].headers).toMatchObject({
      Event: 'AI vs AI Simulation',
      Red: 'Novice Li (Red)',
      Black: 'Novice Li (Black)',
    });

    for (const record of records) {
      const embedded = [...Object.values(record.headers), ...Object.values(record.metadata)].join(
        '\n',
      );
      for (const french of FRENCH_SUBSTRINGS) {
        expect(embedded, `record embeds French "${french}"`).not.toContain(french);
      }
    }
  });

  it('writes the same French record the FR UI shows, for every language that provides one', () => {
    for (const language of Object.keys(TRANSLATIONS) as SupportedLanguage[]) {
      const labels = labelsFor(language);
      const context = { timeControl: DEFAULT_TIME_CONTROL, now: NOW, labels };
      const lobby = soloGameRecord({ bot, humanColor: 'red', stage: 'lobby' }, context);
      expect(lobby.metadata.event, language).toBe(labels.eventVsBot.replace('{bot}', 'Novice Li'));
      expect(lobby.metadata.red, language).toBe(labels.humanName);
    }
  });
});

describe('resolveBotMove', () => {
  it("plays the engine's move when it is legal", () => {
    const game = new XiangqiGame();
    const move = firstMove(game);

    expect(resolveBotMove(game, move.uci)).toEqual({ move, uci: move.uci, source: 'engine' });
  });

  it('replaces an empty, absent or illegal answer by a legal move', () => {
    const game = new XiangqiGame();
    const legal = game
      .getLegalMoves()
      .map((candidate) => game.clone().makeMove(candidate.from, candidate.to)?.uci);

    for (const answer of ['', '(none)', 'a1a1', 'e1e9', 'nonsense']) {
      const chosen = resolveBotMove(game, answer);
      expect(chosen?.source, answer).toBe('fallback-search');
      expect(legal, answer).toContain(chosen?.uci);
      expect(chosen?.move.uci, answer).toBe(chosen?.uci);
    }
  });

  it('replaces a move that is legal for the other side only', () => {
    const { before } = play('black', 'checkmate');
    const redMove = firstMove(new XiangqiGame(ONE_MOVE_FROM.red.checkmate));

    const chosen = resolveBotMove(before, redMove.uci);

    expect(chosen?.source).toBe('fallback-search');
    expect(chosen?.move.piece.color).toBe('black');
  });

  it('has no move to give when the side to move has none', () => {
    expect(resolveBotMove(play('red', 'checkmate').after, '')).toBeNull();
    expect(resolveBotMove(play('red', 'stalemate').after, 'a1a2')).toBeNull();
  });

  it('leaves the position as it was', () => {
    const game = new XiangqiGame();
    const fen = game.getFen();

    resolveBotMove(game, firstMove(game).uci);
    resolveBotMove(game, '');

    expect(game.getFen()).toBe(fen);
  });
});

describe('botMoveHoldMs', () => {
  it("waits for what is left of the bot's minimum delay", () => {
    expect(botMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 150 })).toBe(
      650,
    );
    expect(botMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 0 })).toBe(800);
  });

  it('does not wait when the engine took as long as the minimum delay, or longer', () => {
    expect(botMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 800 })).toBe(0);
    expect(botMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 1900 })).toBe(
      0,
    );
  });

  it('does not wait for a bot without a minimum delay', () => {
    expect(botMoveHoldMs({ minMoveDelayMs: 0, allowedThinkingMs: 2000, elapsedMs: 0 })).toBe(0);
  });

  it('never waits beyond the thinking time the move was allowed', () => {
    // Little time left on the clock: 400 ms were allowed, the bot's pace is 1 s.
    expect(botMoveHoldMs({ minMoveDelayMs: 1000, allowedThinkingMs: 400, elapsedMs: 100 })).toBe(
      300,
    );
    expect(botMoveHoldMs({ minMoveDelayMs: 1000, allowedThinkingMs: 400, elapsedMs: 400 })).toBe(0);
  });

  it('rounds a fraction of a millisecond up, so that the delay is never cut short', () => {
    expect(botMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 150.4 })).toBe(
      650,
    );
    expect(botMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 149.6 })).toBe(
      651,
    );
  });
});

describe('useGameModeController: a move that ends the game', () => {
  interface Harness {
    controller: GameModeController;
    /** The record as the controller last wrote it. */
    record: () => ParsedPgn | null;
  }

  /** Renders the controller once, on a board that shows `position`. */
  function render(options: {
    mode: GameMode;
    position?: XiangqiGame;
    humanColor?: PieceColor;
  }): Harness {
    let controller: GameModeController | null = null;
    let record: ParsedPgn | null = null;

    const Host: React.FC = () => {
      const session = useXiangqiGameSession({ initialPgnString: '' });
      controller = useGameModeController({
        currentGame: options.position ?? session.currentGame,
        currentPly: session.currentPly,
        totalPlies: session.totalPlies,
        currentTurn: session.currentTurn,
        parsedPgn: session.parsedPgn,
        setParsedPgn: (update) => {
          record = typeof update === 'function' ? update(record ?? session.parsedPgn) : update;
        },
        setCurrentPly: () => {},
        selectedSquare: session.selectedSquare,
        setSelectedSquare: session.setSelectedSquare,
        setIsPlaying: session.setIsPlaying,
        initialGameMode: options.mode,
        initialHumanColor: options.humanColor,
        initialBotDifficulty: 'easy',
      });
      return React.createElement('div');
    };
    ReactDOMServer.renderToString(React.createElement(Host));

    if (!controller) throw new Error('the controller was not rendered');
    return { controller, record: () => record };
  }

  /** A search that never answers: the bot stays thinking. */
  const neverAnswers = () => new Promise<{ uci: string }>(() => {});

  /**
   * Has the bot move in `position` and lets the minimum delay of the bot
   * pass, so that the move its engine answered at once is played.
   */
  async function botPlays(controller: GameModeController, position: XiangqiGame): Promise<void> {
    const played = controller.triggerBotMove(position, []);
    await vi.advanceTimersByTimeAsync(BOT_DIFFICULTY_PRESETS.easy.minMoveDelayMs);
    await played;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    opponentEngine.terminate();
    vi.restoreAllMocks();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('ends a game against the bot when the person mates, without asking the bot for a reply', () => {
    const requestMove = vi.spyOn(opponentEngine, 'requestMove').mockImplementation(neverAnswers);
    const { before, move } = play('red', 'checkmate');
    const { controller, record } = render({
      mode: 'humanVsBot',
      position: before,
      humanColor: 'red',
    });

    controller.startSoloGame('red', 'easy');
    controller.executeMove(move.from, move.to, move);

    expect(controller.gameResult).toEqual({
      winner: 'human',
      reason: 'checkmate',
      resultScore: '1-0',
      terminationCode: 'checkmate',
      totalPlies: 1,
      date: TODAY,
    });
    expect(controller.matchStatus).toBe('ended');
    expect(record()?.headers).toMatchObject({ Result: '1-0', Termination: 'checkmate' });
    expect(record()?.mainLine.map((node) => node.rawMove)).toEqual([move.uci]);
    expect(requestMove).not.toHaveBeenCalled();
  });

  it('asks the bot for a reply after a move that does not end the game', () => {
    const requestMove = vi.spyOn(opponentEngine, 'requestMove').mockImplementation(neverAnswers);
    const position = new XiangqiGame();
    const move = firstMove(position);
    const { controller } = render({ mode: 'humanVsBot', position, humanColor: 'red' });

    controller.startSoloGame('red', 'easy');
    controller.executeMove(move.from, move.to, move);

    const after = position.clone();
    after.makeMove(move.from, move.to);
    expect(controller.gameResult).toBeNull();
    expect(requestMove).toHaveBeenCalledTimes(1);
    expect(requestMove).toHaveBeenCalledWith(expect.objectContaining({ fen: after.getFen() }));
  });

  it('ends a two-player game on a stalemate, naming the colour that wins', () => {
    const { before, move } = play('red', 'stalemate');
    const { controller } = render({ mode: 'humanVsHumanLocal', position: before });

    controller.executeMove(move.from, move.to, move);

    expect(controller.gameResult).toMatchObject({
      winner: 'red',
      reason: 'stalemate',
      resultScore: '1-0',
      terminationCode: 'stalemate',
      totalPlies: 1,
    });
  });

  it('records a mating move in analysis mode without ending any game', () => {
    const { before, move } = play('red', 'checkmate');
    const { controller, record } = render({ mode: 'analysis', position: before });

    controller.executeMove(move.from, move.to, move);

    expect(controller.gameResult).toBeNull();
    expect(controller.matchStatus).toBe('idle');
    expect(record()?.mainLine.map((node) => node.rawMove)).toEqual([move.uci]);
    expect(record()?.headers).not.toHaveProperty('Termination');
  });

  it('ends the game when the bot mates, and names the bot', async () => {
    const { before, move } = play('red', 'checkmate');
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: move.uci });
    const { controller, record } = render({ mode: 'humanVsBot', humanColor: 'red' });

    controller.startSoloGame('red', 'easy');
    await botPlays(controller, before);

    expect(controller.gameResult).toEqual({
      winner: 'bot',
      reason: 'checkmate',
      resultScore: '1-0',
      terminationCode: 'checkmate',
      totalPlies: 1,
      date: TODAY,
    });
    expect(record()?.mainLine.at(-1)).toMatchObject({
      rawMove: move.uci,
      ply: 1,
      turn: 'red',
      parentId: null,
    });
    expect(record()?.mainLine.at(-1)?.id.startsWith('bot_')).toBe(true);
  });

  it("declares the draw of the 80-move limit after the bot's move when it did not claim one earlier", async () => {
    const { before, move } = play('red', 'moveLimit');
    // The bot plays Black and is five pawns ahead according to its own engine:
    // it does not claim the draw it is entitled to and plays its move.
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: move.uci, scoreRed: -5 });
    const { controller } = render({
      mode: 'humanVsBot',
      humanColor: 'red',
    });

    controller.startSoloGame('red', 'easy');
    await botPlays(controller, before);

    expect(controller.gameResult).toMatchObject({
      winner: 'draw',
      reason: 'rule_60_moves',
      terminationCode: 'draw_auto_80',
      totalPlies: 1,
    });
  });

  it('has the bot claim the draw instead of moving when its own engine is not clearly ahead', async () => {
    const requestMove = vi
      .spyOn(opponentEngine, 'requestMove')
      .mockResolvedValue({ uci: '', scoreRed: -0.5 });
    const { before } = play('red', 'moveLimit');
    const { controller } = render({
      mode: 'humanVsBot',
      humanColor: 'red',
    });

    controller.startSoloGame('red', 'easy');
    await controller.triggerBotMove(before, []);

    expect(controller.gameResult).toMatchObject({
      winner: 'draw',
      reason: 'rule_60_moves',
      terminationCode: 'draw_claim_60',
      totalPlies: 0,
    });
    // Entitled to the draw, the bot still asked its own engine before claiming.
    expect(requestMove).toHaveBeenCalledTimes(1);
  });

  it("plays a legal move and reports the answer when the engine's move cannot be played", async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: 'a1a1' });
    const reportInvalidMove = vi.spyOn(opponentEngine, 'reportInvalidMove');
    const position = new XiangqiGame();
    const legal = position
      .getLegalMoves()
      .map((candidate) => position.clone().makeMove(candidate.from, candidate.to)?.uci);
    const { controller, record } = render({ mode: 'humanVsBot', humanColor: 'red' });

    controller.startSoloGame('red', 'easy');
    await botPlays(controller, position);

    expect(reportInvalidMove).toHaveBeenCalledWith('a1a1', position.getFen());
    expect(record()?.mainLine).toHaveLength(1);
    expect(legal).toContain(record()?.mainLine[0]?.rawMove);
    expect(controller.gameResult).toBeNull();
  });

  it("reports nothing when the engine's move is played as answered", async () => {
    const position = new XiangqiGame();
    const move = firstMove(position);
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: move.uci });
    const reportInvalidMove = vi.spyOn(opponentEngine, 'reportInvalidMove');
    const { controller, record } = render({ mode: 'humanVsBot', humanColor: 'red' });

    controller.startSoloGame('red', 'easy');
    await botPlays(controller, position);

    expect(reportInvalidMove).not.toHaveBeenCalled();
    expect(record()?.mainLine.map((node) => node.rawMove)).toEqual([move.uci]);
  });
});
