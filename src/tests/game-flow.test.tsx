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
  computerDrawStance,
  outcomeAfterMove,
  pgnDate,
  recordMove,
  resignationResult,
  timeoutResult,
  type MoveContext,
} from '../modules/game-mode/game-flow';
import {
  COMPUTER_ENGINE_NAME,
  HUMAN_PLAYER_NAME,
  computerGameRecord,
  computerVsComputerGameRecord,
  twoPlayerGameRecord,
} from '../modules/game-mode/game-records';
import { computerMoveHoldMs, resolveComputerMove } from '../modules/game-mode/computer-move';
import { AI_DIFFICULTY_PRESETS } from '../modules/play-vs-ai/constants';
import { useGameModeController, type GameModeController } from '../modules/game-mode/useGameModeController';
import type { GameMode } from '../modules/game-mode/types';
import { opponentEngine } from '../modules/engine/opponent-engine';
import type { EngineEvaluation } from '../modules/engine/types';
import type { ParsedPgn, PgnMoveNode } from '../modules/pgn-parser/types';
import { DEFAULT_TIME_CONTROL } from '../modules/time-control/clock';
import { INITIAL_XIANGQI_FEN } from '../modules/xiangqi-core/constants';
import { XiangqiGame } from '../modules/xiangqi-core/game';
import type { Move, PieceColor } from '../modules/xiangqi-core/types';
import { useXiangqiGameSession } from '../modules/xiangqi-core/useXiangqiGameSession';

const NOW = new Date('2026-03-04T05:06:07Z');
const TODAY = '2026.03.04';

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
  moveLimit: (after) => !after.isCheckmate() && !after.isStalemate() && after.getTermination() !== null,
};

/** Plays, from the position of `color`, the move that brings `ending` about. */
function play(color: PieceColor, ending: Ending): { before: XiangqiGame; move: Move; after: XiangqiGame } {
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
    const { mainLine, node } = recordMove([], { move, uci: move.uci, turn: 'red', author: 'human' }, 123);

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
    const second = recordMove(first.mainLine, { move, uci: move.uci, turn: 'black', author: 'computer' }, 2);
    const third = recordMove(second.mainLine, { move, uci: move.uci, turn: 'red', author: 'human' }, 3);

    expect(second.node).toMatchObject({ id: 'ai_2_2', ply: 2, moveNumber: 1, turn: 'black', parentId: first.node.id });
    expect(third.node).toMatchObject({ id: 'custom_3_3', ply: 3, moveNumber: 2, turn: 'red', parentId: second.node.id });
    expect(third.mainLine.map((node) => node.ply)).toEqual([1, 2, 3]);
  });

  it('leaves the line it was given untouched', () => {
    const line: PgnMoveNode[] = [];
    recordMove(line, { move, uci: move.uci, turn: 'red', author: 'human' });
    expect(line).toEqual([]);
  });

  it('replaces the moves that followed when given a line cut at an earlier position', () => {
    const first = recordMove([], { move, uci: move.uci, turn: 'red', author: 'human' }, 1);
    const second = recordMove(first.mainLine, { move, uci: move.uci, turn: 'black', author: 'human' }, 2);

    const replayed = recordMove(second.mainLine.slice(0, 1), { move, uci: 'other', turn: 'black', author: 'human' }, 9);

    expect(replayed.mainLine).toHaveLength(2);
    expect(replayed.mainLine[0]).toBe(first.node);
    expect(replayed.node).toMatchObject({ id: 'custom_9_2', ply: 2, rawMove: 'other', parentId: first.node.id });
  });
});

describe('outcomeAfterMove', () => {
  const context = (overrides: Partial<MoveContext>): MoveContext => ({
    mode: 'pvp',
    mover: 'red',
    author: 'human',
    humanColor: 'red',
    botName: 'Novice Li',
    totalPlies: 41,
    now: NOW,
    ...overrides,
  });

  it('lets the game go on after an ordinary move', () => {
    const game = new XiangqiGame();
    const move = firstMove(game);
    game.makeMove(move.from, move.to);

    for (const mode of ['pve', 'pvp', 'ai_vs_ai', 'analysis', 'lab'] as const) {
      expect(outcomeAfterMove(game, context({ mode }))).toBeNull();
    }
  });

  describe('against the computer', () => {
    it('gives the person the win when the person mates, whichever colour the person plays', () => {
      const asRed = outcomeAfterMove(play('red', 'checkmate').after, context({ mode: 'pve', mover: 'red', humanColor: 'red' }));
      const asBlack = outcomeAfterMove(play('black', 'checkmate').after, context({ mode: 'pve', mover: 'black', humanColor: 'black' }));

      expect(asRed).toEqual({
        winner: 'human',
        reason: 'checkmate',
        resultScore: '1-0',
        details: 'Échec et mat infligé par le Joueur Humain',
        totalPlies: 41,
        date: TODAY,
      });
      expect(asBlack).toMatchObject({ winner: 'human', resultScore: '0-1' });
    });

    it('gives the computer the win, and names it, when the computer mates', () => {
      const asBlack = outcomeAfterMove(
        play('black', 'checkmate').after,
        context({ mode: 'pve', mover: 'black', author: 'computer', humanColor: 'red' })
      );
      const asRed = outcomeAfterMove(
        play('red', 'checkmate').after,
        context({ mode: 'pve', mover: 'red', author: 'computer', humanColor: 'black' })
      );

      expect(asBlack).toEqual({
        winner: 'ai',
        reason: 'checkmate',
        resultScore: '0-1',
        details: 'Échec et mat infligé par Novice Li',
        totalPlies: 41,
        date: TODAY,
      });
      expect(asRed).toMatchObject({ winner: 'ai', resultScore: '1-0' });
    });

    it('counts a stalemate as a win for the side that brought it about', () => {
      const byPerson = outcomeAfterMove(play('red', 'stalemate').after, context({ mode: 'pve', mover: 'red', humanColor: 'red' }));
      const byComputer = outcomeAfterMove(
        play('black', 'stalemate').after,
        context({ mode: 'pve', mover: 'black', author: 'computer', humanColor: 'red' })
      );

      expect(byPerson).toMatchObject({
        winner: 'human',
        reason: 'stalemate',
        resultScore: '1-0',
        details: 'Pat / Blocage (困毙) infligé par le Joueur Humain',
      });
      expect(byComputer).toMatchObject({
        winner: 'ai',
        reason: 'stalemate',
        resultScore: '0-1',
        details: 'Pat / Blocage (困毙) infligé par Novice Li : défaite du joueur bloqué',
      });
    });
  });

  describe('in the laboratory', () => {
    it('states every ending as a game against the computer states it', () => {
      const cases: Array<[XiangqiGame, Partial<MoveContext>]> = [
        [play('red', 'checkmate').after, { mover: 'red', humanColor: 'red' }],
        [play('black', 'checkmate').after, { mover: 'black', author: 'computer', humanColor: 'red' }],
        [play('red', 'stalemate').after, { mover: 'red', humanColor: 'red' }],
        [play('black', 'stalemate').after, { mover: 'black', author: 'computer', humanColor: 'red' }],
      ];

      for (const [position, overrides] of cases) {
        const inLab = outcomeAfterMove(position, context({ ...overrides, mode: 'lab' }));
        expect(inLab).not.toBeNull();
        expect(inLab).toEqual(outcomeAfterMove(position, context({ ...overrides, mode: 'pve' })));
      }
      expect(
        outcomeAfterMove(play('red', 'checkmate').after, context({ mode: 'lab', mover: 'red', humanColor: 'red' }))
      ).toMatchObject({ winner: 'human', details: 'Échec et mat infligé par le Joueur Humain' });
    });
  });

  describe('between two colours', () => {
    it('names the colour that mates in a two-player game', () => {
      expect(outcomeAfterMove(play('red', 'checkmate').after, context({ mode: 'pvp', mover: 'red' }))).toMatchObject({
        winner: 'red',
        reason: 'checkmate',
        resultScore: '1-0',
        details: 'Échec et mat ! Victoire des Rouges',
      });
      expect(outcomeAfterMove(play('black', 'checkmate').after, context({ mode: 'pvp', mover: 'black' }))).toMatchObject({
        winner: 'black',
        resultScore: '0-1',
        details: 'Échec et mat ! Victoire des Noirs',
      });
    });

    it('names the colour that stalemates in a two-player game', () => {
      expect(outcomeAfterMove(play('black', 'stalemate').after, context({ mode: 'pvp', mover: 'black' }))).toMatchObject({
        winner: 'black',
        reason: 'stalemate',
        resultScore: '0-1',
        details: 'Pat / Blocage (困毙) ! Victoire des Noirs',
      });
    });

    it('gives the colour the win when the computer plays both sides', () => {
      const mate = outcomeAfterMove(
        play('black', 'checkmate').after,
        context({ mode: 'ai_vs_ai', mover: 'black', author: 'computer' })
      );
      const stalemate = outcomeAfterMove(
        play('red', 'stalemate').after,
        context({ mode: 'ai_vs_ai', mover: 'red', author: 'computer' })
      );

      expect(mate).toMatchObject({ winner: 'black', reason: 'checkmate', resultScore: '0-1', details: 'Échec et mat' });
      expect(stalemate).toMatchObject({
        winner: 'red',
        reason: 'stalemate',
        resultScore: '1-0',
        details: 'Pat / Blocage (困毙) : défaite du joueur bloqué',
      });
    });
  });

  it('declares a draw when the 80th move without a capture is played, whoever plays it', () => {
    const expected = {
      winner: 'draw',
      reason: 'rule_60_moves',
      resultScore: '1/2-1/2',
      details: 'Partie nulle automatique (limite obligatoire des 80 coups sans prise)',
      totalPlies: 41,
      date: TODAY,
    };

    expect(outcomeAfterMove(play('red', 'moveLimit').after, context({ mode: 'pvp', mover: 'red' }))).toEqual(expected);
    expect(
      outcomeAfterMove(play('black', 'moveLimit').after, context({ mode: 'pve', mover: 'black', author: 'computer' }))
    ).toEqual(expected);
  });
});

describe('computerDrawStance', () => {
  it('takes a draw up to the threshold and refuses above it', () => {
    expect(computerDrawStance(evaluationFor(1.2), 'red', 120)).toEqual({ scoreCp: 120, scorePawns: 1.2, accepts: true });
    expect(computerDrawStance(evaluationFor(1.21), 'red', 120)).toMatchObject({ scoreCp: 121, accepts: false });
  });

  it('reads the evaluation from the side the computer plays', () => {
    // Red is two pawns ahead: good for a computer playing Red, bad for one playing Black.
    expect(computerDrawStance(evaluationFor(2), 'red', 120)).toMatchObject({ scoreCp: 200, accepts: false });
    expect(computerDrawStance(evaluationFor(2), 'black', 120)).toMatchObject({ scoreCp: -200, scorePawns: -2, accepts: true });
    expect(computerDrawStance(evaluationFor(-2), 'black', 120)).toMatchObject({ scoreCp: 200, accepts: false });
  });

  it('takes a draw when it is behind, however small the threshold', () => {
    expect(computerDrawStance(evaluationFor(-0.01), 'red', 0).accepts).toBe(true);
    expect(computerDrawStance(evaluationFor(0.01), 'red', 0).accepts).toBe(false);
  });

  it('counts a missing evaluation as a level game', () => {
    expect(computerDrawStance(null, 'black', 120)).toEqual({ scoreCp: 0, scorePawns: 0, accepts: true });
  });
});

describe('results of a player\'s action', () => {
  const context = { totalPlies: 30, now: NOW };

  it('states a draw claimed under the 60-move rule, naming the computer when it claimed', () => {
    expect(claimedDrawResult(null, context)).toEqual({
      winner: 'draw',
      reason: 'rule_60_moves',
      resultScore: '1/2-1/2',
      details: 'Partie nulle revendiquée par la règle des 60 coups (自然限着)',
      totalPlies: 30,
      date: TODAY,
    });
    expect(claimedDrawResult('Maître Zhang', context).details).toBe(
      'Partie nulle revendiquée par Maître Zhang (règle des 60 coups / 自然限着)'
    );
  });

  it('states an agreed draw, naming the computer when it accepted', () => {
    expect(agreedDrawResult(null, context)).toEqual({
      winner: 'draw',
      reason: 'draw_agreement',
      resultScore: '1/2-1/2',
      details: 'Accord mutuel de nulle entre les joueurs',
      totalPlies: 30,
      date: TODAY,
    });
    expect(agreedDrawResult('Maître Zhang', context).details).toBe('Accord mutuel de nulle avec Maître Zhang');
  });

  it('gives the computer the win when the person resigns, whoever is to move', () => {
    expect(resignationResult({ mode: 'pve', humanColor: 'red', turn: 'black' }, context)).toEqual({
      winner: 'ai',
      reason: 'resignation',
      resultScore: '0-1',
      details: 'Abandon du Joueur Humain',
      totalPlies: 30,
      date: TODAY,
    });
    expect(resignationResult({ mode: 'pve', humanColor: 'black', turn: 'black' }, context)).toMatchObject({
      winner: 'ai',
      resultScore: '1-0',
    });
  });

  it('tells a resignation and a loss on time in the laboratory as against the computer', () => {
    expect(resignationResult({ mode: 'lab', humanColor: 'red', turn: 'black' }, context)).toEqual(
      resignationResult({ mode: 'pve', humanColor: 'red', turn: 'black' }, context)
    );
    expect(resignationResult({ mode: 'lab', humanColor: 'red', turn: 'black' }, context)).toMatchObject({
      winner: 'ai',
      details: 'Abandon du Joueur Humain',
    });
    expect(timeoutResult({ mode: 'lab', humanColor: 'black', flagged: 'black' }, context)).toMatchObject({
      winner: 'ai',
      resultScore: '1-0',
    });
    expect(timeoutResult({ mode: 'lab', humanColor: 'black', flagged: 'red' }, context)).toMatchObject({
      winner: 'human',
      resultScore: '0-1',
    });
  });

  it('has the side to move resign in a two-player game', () => {
    expect(resignationResult({ mode: 'pvp', humanColor: 'red', turn: 'red' }, context)).toMatchObject({
      winner: 'black',
      resultScore: '0-1',
      details: 'Abandon des Rouges',
    });
    expect(resignationResult({ mode: 'pvp', humanColor: 'red', turn: 'black' }, context)).toMatchObject({
      winner: 'red',
      resultScore: '1-0',
      details: 'Abandon des Noirs',
    });
  });

  it('gives the win to the side whose clock is still running', () => {
    expect(timeoutResult({ mode: 'pvp', humanColor: 'red', flagged: 'red' }, context)).toEqual({
      winner: 'black',
      reason: 'timeout',
      resultScore: '0-1',
      details: 'Victoire au temps des Noirs',
      totalPlies: 30,
      date: TODAY,
    });
    expect(timeoutResult({ mode: 'ai_vs_ai', humanColor: 'red', flagged: 'black' }, context)).toMatchObject({
      winner: 'red',
      resultScore: '1-0',
    });
  });

  it('tells a loss on time of the person from one of the computer', () => {
    expect(timeoutResult({ mode: 'pve', humanColor: 'black', flagged: 'black' }, context)).toMatchObject({
      winner: 'ai',
      resultScore: '1-0',
    });
    expect(timeoutResult({ mode: 'pve', humanColor: 'black', flagged: 'red' }, context)).toMatchObject({
      winner: 'human',
      resultScore: '0-1',
    });
  });
});

describe('record of a new game', () => {
  const context = { timeControl: DEFAULT_TIME_CONTROL, now: NOW };
  const bot = { name: 'Novice Li', title: 'Débutant', elo: 1200 };

  const expectEmpty = (record: ParsedPgn) => {
    expect(record.mainLine).toEqual([]);
    expect(record.rootMoves).toEqual([]);
    expect(record.allNodes.size).toBe(0);
    expect(record.initialFen).toBe(INITIAL_XIANGQI_FEN);
    expect(record.errors).toEqual([]);
    expect(record.warnings).toEqual([]);
  };

  it('names the computer as Black, with its engine, title and rating, when the person plays Red', () => {
    const record = computerGameRecord({ bot, humanColor: 'red', stage: 'started' }, context);

    expectEmpty(record);
    expect(record.headers).toEqual({
      Event: 'Partie vs Novice Li',
      Site: 'Xiangqi Forge',
      Date: TODAY,
      Round: '?',
      Red: HUMAN_PLAYER_NAME,
      Black: 'Novice Li',
      Result: '*',
      RedType: 'human',
      BlackType: 'program',
      BlackEngine: COMPUTER_ENGINE_NAME,
      BlackTitle: 'Débutant',
      BlackElo: '1200',
      TimeControl: '600+5',
    });
    expect(record.metadata).toEqual({
      event: 'Partie vs Novice Li',
      site: 'Xiangqi Forge',
      date: TODAY,
      round: '?',
      red: HUMAN_PLAYER_NAME,
      black: 'Novice Li',
      result: '*',
      variant: 'xiangqi',
      redType: 'human',
      whiteType: 'human',
      blackType: 'program',
      blackElo: '1200',
      blackEngine: COMPUTER_ENGINE_NAME,
      blackTitle: 'Débutant',
    });
  });

  it('names the computer as Red when the person plays Black', () => {
    const record = computerGameRecord({ bot, humanColor: 'black', stage: 'started' }, context);

    expect(record.headers).toMatchObject({
      Red: 'Novice Li',
      Black: HUMAN_PLAYER_NAME,
      RedType: 'program',
      BlackType: 'human',
      RedEngine: COMPUTER_ENGINE_NAME,
      RedTitle: 'Débutant',
      RedElo: '1200',
    });
    expect(Object.keys(record.headers).filter((key) => key.startsWith('Black'))).toEqual(['Black', 'BlackType']);
    expect(record.metadata).toMatchObject({
      red: 'Novice Li',
      black: HUMAN_PLAYER_NAME,
      redType: 'program',
      whiteType: 'program',
      blackType: 'human',
      redElo: '1200',
      redEngine: COMPUTER_ENGINE_NAME,
      whiteEngine: COMPUTER_ENGINE_NAME,
      redTitle: 'Débutant',
      whiteTitle: 'Débutant',
    });
    expect(record.metadata).not.toHaveProperty('blackElo');
    expect(record.metadata).not.toHaveProperty('blackEngine');
  });

  it('keeps the headers in the order they are written to a PGN file', () => {
    expect(Object.keys(computerGameRecord({ bot, humanColor: 'red', stage: 'started' }, context).headers)).toEqual([
      'Event', 'Site', 'Date', 'Round', 'Red', 'Black', 'Result', 'RedType', 'BlackType',
      'BlackEngine', 'BlackTitle', 'BlackElo', 'TimeControl',
    ]);
    expect(Object.keys(computerGameRecord({ bot, humanColor: 'black', stage: 'lobby' }, context).headers)).toEqual([
      'Event', 'Site', 'Date', 'Round', 'Red', 'Black', 'RedType', 'BlackType',
      'RedEngine', 'RedTitle', 'RedElo', 'FEN', 'TimeControl',
    ]);
  });

  it('gives the record shown while a game against the computer is set up its own site, a position and no result header', () => {
    const lobby = computerGameRecord({ bot, humanColor: 'red', stage: 'lobby' }, context);
    const started = computerGameRecord({ bot, humanColor: 'red', stage: 'started' }, context);

    expectEmpty(lobby);
    expect(lobby.headers['Site']).toBe('Xiangqi Forge Web');
    expect(lobby.headers['FEN']).toBe(INITIAL_XIANGQI_FEN);
    expect(lobby.headers).not.toHaveProperty('Result');
    expect(lobby.metadata).toMatchObject({ site: 'Xiangqi Forge Web', fen: INITIAL_XIANGQI_FEN, result: '*' });

    expect(started.headers).not.toHaveProperty('FEN');
    expect(started.metadata).not.toHaveProperty('fen');
  });

  it('records a two-player game between two people', () => {
    const record = twoPlayerGameRecord(context);

    expectEmpty(record);
    expect(record.headers).toEqual({
      Event: 'Partie Locale (PvP)',
      Site: 'Xiangqi Forge',
      Date: TODAY,
      Round: '1',
      Red: 'Joueur 1 (Rouge)',
      Black: 'Joueur 2 (Noir)',
      Result: '*',
      RedType: 'human',
      BlackType: 'human',
      TimeControl: '600+5',
    });
    expect(record.metadata).toEqual({
      event: 'Partie Locale (PvP)',
      site: 'Xiangqi Forge',
      date: TODAY,
      round: '1',
      red: 'Joueur 1 (Rouge)',
      black: 'Joueur 2 (Noir)',
      result: '*',
      variant: 'xiangqi',
      redType: 'human',
      whiteType: 'human',
      blackType: 'human',
    });
  });

  it('records the computer on both sides of a game it plays against itself', () => {
    const record = computerVsComputerGameRecord(bot, context);

    expectEmpty(record);
    expect(record.headers).toEqual({
      Event: 'Simulation IA vs IA',
      Site: 'Xiangqi Forge',
      Date: TODAY,
      Round: '1',
      Red: 'Novice Li (Rouge)',
      Black: 'Novice Li (Noir)',
      Result: '*',
      WhiteType: 'program',
      RedType: 'program',
      BlackType: 'program',
      RedEngine: COMPUTER_ENGINE_NAME,
      BlackEngine: COMPUTER_ENGINE_NAME,
      RedTitle: 'Débutant',
      BlackTitle: 'Débutant',
      RedElo: '1200',
      BlackElo: '1200',
      TimeControl: '600+5',
    });
    expect(record.metadata).toMatchObject({
      red: 'Novice Li (Rouge)',
      black: 'Novice Li (Noir)',
      redType: 'program',
      whiteType: 'program',
      blackType: 'program',
      redEngine: COMPUTER_ENGINE_NAME,
      whiteEngine: COMPUTER_ENGINE_NAME,
      blackEngine: COMPUTER_ENGINE_NAME,
      redElo: '1200',
      blackElo: '1200',
    });
  });

  it('writes the time control of the game', () => {
    const blitz = { id: 'blitz', initialSeconds: 180, incrementSeconds: 2 } as const;
    expect(twoPlayerGameRecord({ timeControl: blitz, now: NOW }).headers['TimeControl']).toBe('180+2');
  });
});

describe('resolveComputerMove', () => {
  it('plays the engine\'s move when it is legal', () => {
    const game = new XiangqiGame();
    const move = firstMove(game);

    expect(resolveComputerMove(game, move.uci)).toEqual({ move, uci: move.uci, source: 'engine' });
  });

  it('replaces an empty, absent or illegal answer by a legal move', () => {
    const game = new XiangqiGame();
    const legal = game.getLegalMoves().map((candidate) => game.clone().makeMove(candidate.from, candidate.to)?.uci);

    for (const answer of ['', '(none)', 'a1a1', 'e1e9', 'nonsense']) {
      const chosen = resolveComputerMove(game, answer);
      expect(chosen?.source, answer).toBe('fallback-search');
      expect(legal, answer).toContain(chosen?.uci);
      expect(chosen?.move.uci, answer).toBe(chosen?.uci);
    }
  });

  it('replaces a move that is legal for the other side only', () => {
    const { before } = play('black', 'checkmate');
    const redMove = firstMove(new XiangqiGame(ONE_MOVE_FROM.red.checkmate));

    const chosen = resolveComputerMove(before, redMove.uci);

    expect(chosen?.source).toBe('fallback-search');
    expect(chosen?.move.piece.color).toBe('black');
  });

  it('has no move to give when the side to move has none', () => {
    expect(resolveComputerMove(play('red', 'checkmate').after, '')).toBeNull();
    expect(resolveComputerMove(play('red', 'stalemate').after, 'a1a2')).toBeNull();
  });

  it('leaves the position as it was', () => {
    const game = new XiangqiGame();
    const fen = game.getFen();

    resolveComputerMove(game, firstMove(game).uci);
    resolveComputerMove(game, '');

    expect(game.getFen()).toBe(fen);
  });
});

describe('computerMoveHoldMs', () => {
  it('waits for what is left of the bot\'s minimum delay', () => {
    expect(computerMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 150 })).toBe(650);
    expect(computerMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 0 })).toBe(800);
  });

  it('does not wait when the engine took as long as the minimum delay, or longer', () => {
    expect(computerMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 800 })).toBe(0);
    expect(computerMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 1900 })).toBe(0);
  });

  it('does not wait for a bot without a minimum delay', () => {
    expect(computerMoveHoldMs({ minMoveDelayMs: 0, allowedThinkingMs: 2000, elapsedMs: 0 })).toBe(0);
  });

  it('never waits beyond the thinking time the move was allowed', () => {
    // Little time left on the clock: 400 ms were allowed, the bot's pace is 1 s.
    expect(computerMoveHoldMs({ minMoveDelayMs: 1000, allowedThinkingMs: 400, elapsedMs: 100 })).toBe(300);
    expect(computerMoveHoldMs({ minMoveDelayMs: 1000, allowedThinkingMs: 400, elapsedMs: 400 })).toBe(0);
  });

  it('rounds a fraction of a millisecond up, so that the delay is never cut short', () => {
    expect(computerMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 150.4 })).toBe(650);
    expect(computerMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 149.6 })).toBe(651);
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
    evaluation?: EngineEvaluation;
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
        currentEvaluation: options.evaluation ?? null,
        initialGameMode: options.mode,
        initialHumanColor: options.humanColor,
        initialAiDifficulty: 'easy',
      });
      return React.createElement('div');
    };
    ReactDOMServer.renderToString(React.createElement(Host));

    if (!controller) throw new Error('the controller was not rendered');
    return { controller, record: () => record };
  }

  /** A search that never answers: the computer stays thinking. */
  const neverAnswers = () => new Promise<{ uci: string }>(() => {});

  /**
   * Has the computer move in `position` and lets the minimum delay of the bot
   * pass, so that the move its engine answered at once is played.
   */
  async function computerPlays(controller: GameModeController, position: XiangqiGame): Promise<void> {
    const played = controller.triggerAiMove(position, []);
    await vi.advanceTimersByTimeAsync(AI_DIFFICULTY_PRESETS.easy.minMoveDelayMs);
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

  it('ends a game against the computer when the person mates, without asking the computer for a reply', () => {
    const requestMove = vi.spyOn(opponentEngine, 'requestMove').mockImplementation(neverAnswers);
    const { before, move } = play('red', 'checkmate');
    const { controller, record } = render({ mode: 'pve', position: before, humanColor: 'red' });

    controller.startAiGame('red', 'easy');
    controller.executeMove(move.from, move.to, move);

    expect(controller.aiGameResult).toEqual({
      winner: 'human',
      reason: 'checkmate',
      resultScore: '1-0',
      details: 'Échec et mat infligé par le Joueur Humain',
      totalPlies: 1,
      date: TODAY,
    });
    expect(controller.matchStatus).toBe('ended');
    expect(record()?.headers).toMatchObject({ Result: '1-0', Termination: 'Échec et mat infligé par le Joueur Humain' });
    expect(record()?.mainLine.map((node) => node.rawMove)).toEqual([move.uci]);
    expect(requestMove).not.toHaveBeenCalled();
  });

  it('asks the computer for a reply after a move that does not end the game', () => {
    const requestMove = vi.spyOn(opponentEngine, 'requestMove').mockImplementation(neverAnswers);
    const position = new XiangqiGame();
    const move = firstMove(position);
    const { controller } = render({ mode: 'pve', position, humanColor: 'red' });

    controller.startAiGame('red', 'easy');
    controller.executeMove(move.from, move.to, move);

    const after = position.clone();
    after.makeMove(move.from, move.to);
    expect(controller.aiGameResult).toBeNull();
    expect(requestMove).toHaveBeenCalledTimes(1);
    expect(requestMove).toHaveBeenCalledWith(expect.objectContaining({ fen: after.getFen() }));
  });

  it('ends a two-player game on a stalemate, naming the colour that wins', () => {
    const { before, move } = play('red', 'stalemate');
    const { controller } = render({ mode: 'pvp', position: before });

    controller.executeMove(move.from, move.to, move);

    expect(controller.aiGameResult).toMatchObject({
      winner: 'red',
      reason: 'stalemate',
      resultScore: '1-0',
      details: 'Pat / Blocage (困毙) ! Victoire des Rouges',
      totalPlies: 1,
    });
  });

  it('records a mating move in analysis mode without ending any game', () => {
    const { before, move } = play('red', 'checkmate');
    const { controller, record } = render({ mode: 'analysis', position: before });

    controller.executeMove(move.from, move.to, move);

    expect(controller.aiGameResult).toBeNull();
    expect(controller.matchStatus).toBe('idle');
    expect(record()?.mainLine.map((node) => node.rawMove)).toEqual([move.uci]);
    expect(record()?.headers).not.toHaveProperty('Termination');
  });

  it('ends the game when the computer mates, and names the computer', async () => {
    const { before, move } = play('red', 'checkmate');
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: move.uci });
    const { controller, record } = render({ mode: 'pve', humanColor: 'red' });

    controller.startAiGame('red', 'easy');
    await computerPlays(controller, before);

    expect(controller.aiGameResult).toEqual({
      winner: 'ai',
      reason: 'checkmate',
      resultScore: '1-0',
      details: 'Échec et mat infligé par Novice Li',
      totalPlies: 1,
      date: TODAY,
    });
    expect(record()?.mainLine.at(-1)).toMatchObject({ rawMove: move.uci, ply: 1, turn: 'red', parentId: null });
    expect(record()?.mainLine.at(-1)?.id.startsWith('ai_')).toBe(true);
  });

  it('declares the draw of the 80-move limit after the computer\'s move when it did not claim one earlier', async () => {
    const { before, move } = play('red', 'moveLimit');
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: move.uci });
    // The computer plays Black and is five pawns ahead: it does not claim the draw it is entitled to.
    const { controller } = render({ mode: 'pve', humanColor: 'red', evaluation: evaluationFor(-5) });

    controller.startAiGame('red', 'easy');
    await computerPlays(controller, before);

    expect(controller.aiGameResult).toMatchObject({
      winner: 'draw',
      reason: 'rule_60_moves',
      details: 'Partie nulle automatique (limite obligatoire des 80 coups sans prise)',
      totalPlies: 1,
    });
  });

  it('has the computer claim the draw instead of moving when it is not clearly ahead', async () => {
    const requestMove = vi.spyOn(opponentEngine, 'requestMove').mockImplementation(neverAnswers);
    const { before } = play('red', 'moveLimit');
    const { controller } = render({ mode: 'pve', humanColor: 'red', evaluation: evaluationFor(0.5) });

    controller.startAiGame('red', 'easy');
    await controller.triggerAiMove(before, []);

    expect(controller.aiGameResult).toMatchObject({
      winner: 'draw',
      reason: 'rule_60_moves',
      details: 'Partie nulle revendiquée par Novice Li (règle des 60 coups / 自然限着)',
      totalPlies: 0,
    });
    expect(requestMove).not.toHaveBeenCalled();
  });

  it('plays a legal move and reports the answer when the engine\'s move cannot be played', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: 'a1a1' });
    const reportInvalidMove = vi.spyOn(opponentEngine, 'reportInvalidMove');
    const position = new XiangqiGame();
    const legal = position.getLegalMoves().map((candidate) => position.clone().makeMove(candidate.from, candidate.to)?.uci);
    const { controller, record } = render({ mode: 'pve', humanColor: 'red' });

    controller.startAiGame('red', 'easy');
    await computerPlays(controller, position);

    expect(reportInvalidMove).toHaveBeenCalledWith('a1a1', position.getFen());
    expect(record()?.mainLine).toHaveLength(1);
    expect(legal).toContain(record()?.mainLine[0]?.rawMove);
    expect(controller.aiGameResult).toBeNull();
  });

  it('reports nothing when the engine\'s move is played as answered', async () => {
    const position = new XiangqiGame();
    const move = firstMove(position);
    vi.spyOn(opponentEngine, 'requestMove').mockResolvedValue({ uci: move.uci });
    const reportInvalidMove = vi.spyOn(opponentEngine, 'reportInvalidMove');
    const { controller, record } = render({ mode: 'pve', humanColor: 'red' });

    controller.startAiGame('red', 'easy');
    await computerPlays(controller, position);

    expect(reportInvalidMove).not.toHaveBeenCalled();
    expect(record()?.mainLine.map((node) => node.rawMove)).toEqual([move.uci]);
  });
});
