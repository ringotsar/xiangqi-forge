/**
 * The course of a game, apart from the screen: recording a move, telling
 * whether it ended the game, and stating each way a game can end.
 *
 * @remarks
 * Everything here is pure: a function receives the position and the facts of
 * the game and returns a value. `useGameModeController` owns the state, the
 * clock and the engine, and calls these functions to decide what a move or an
 * action of a player means for the game.
 *
 * The `details` of a result are written to the `Termination` header of the game
 * record and shown in the end-of-game window. They are French sentences, as
 * they were before being gathered here.
 *
 * @packageDocumentation
 */
import {
  GameTermination,
  GameTerminationReason,
  type Move,
  type PieceColor,
  type XiangqiGame,
} from '../xiangqi-core';
import type { PgnMoveNode } from '../pgn-parser';
import type { EngineEvaluation } from '../engine';
import type { AiGameResult } from '../play-vs-ai';
import { isHumanVsComputerMode, type GameMode } from './types';

/**
 * Date of a game as PGN writes it, `YYYY.MM.DD`, in UTC.
 *
 * @param now Instant to format; the current instant by default.
 * @returns The date of `now`, for the `Date` header and for a game result.
 */
export function pgnDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10).replaceAll('-', '.');
}

/** Who chose a move: a person at the board, or the computer opponent. */
export type MoveAuthor = 'human' | 'computer';

/** A move to add at the end of a game. */
export interface MoveToRecord {
  /** The move, as the rules engine executed it. */
  readonly move: Move;
  /** The move in UCI notation, kept as the node's raw text. */
  readonly uci: string;
  /** Side that played the move. */
  readonly turn: PieceColor;
  /** Who chose the move; only distinguishes the identifiers of the nodes. */
  readonly author: MoveAuthor;
}

/** A game after a move was added to it. */
export interface RecordedMove {
  /** The moves of the game, ending with `node`. */
  readonly mainLine: PgnMoveNode[];
  /** The node created for the move. */
  readonly node: PgnMoveNode;
}

/**
 * Adds a move at the end of a line of moves.
 *
 * @param line Moves already played, in order. To play from an earlier position,
 * pass the line cut at that position: the moves after it are replaced.
 * @param played The move to add.
 * @param nowMs Instant used in the node identifier; the current one by default.
 * @returns The new line, left apart from `line`, and the node of the move.
 */
export function recordMove(line: readonly PgnMoveNode[], played: MoveToRecord, nowMs: number = Date.now()): RecordedMove {
  const ply = line.length + 1;
  const previous = line.at(-1);
  const node: PgnMoveNode = {
    id: `${played.author === 'computer' ? 'ai' : 'custom'}_${nowMs}_${ply}`,
    ply,
    moveNumber: Math.floor((ply - 1) / 2) + 1,
    turn: played.turn,
    rawMove: played.uci,
    move: played.move,
    nags: [],
    parentId: previous ? previous.id : null,
    children: [],
  };
  return { mainLine: [...line, node], node };
}

/** The facts of a game needed to state how a move ended it. */
export interface MoveContext {
  /** Mode of the game. Outside a game against the computer (`pve`, `lab`) the result names the colours. */
  readonly mode: GameMode;
  /** Side that just moved. */
  readonly mover: PieceColor;
  /** Who chose the move. */
  readonly author: MoveAuthor;
  /** Colour of the human player in a game against the computer. */
  readonly humanColor: PieceColor;
  /** Name of the computer opponent, as displayed. */
  readonly botName: string;
  /** Number of moves of the game, the one just played included. */
  readonly totalPlies: number;
  /** Instant of the result; the current one by default. */
  readonly now?: Date | undefined;
}

const colourName = (color: PieceColor): string => (color === 'red' ? 'Rouges' : 'Noirs');

const scoreForWinner = (winner: PieceColor): '1-0' | '0-1' => (winner === 'red' ? '1-0' : '0-1');

/**
 * Tells whether the move that led to `position` ended the game.
 *
 * @remarks
 * Three endings follow from a move without anyone asking: checkmate, stalemate
 * (a loss for the side that cannot move, in Xiangqi) and the mandatory draw
 * after 80 moves without a capture. They are checked in that order.
 *
 * The result is stated from the mode's point of view: against the computer (`pve`, `lab`) the winner is
 * `human` or `ai`; in the other modes it is a colour.
 *
 * @param position The position after the move.
 * @param context Who moved, and in which game.
 * @returns The result of the game, or `null` when the game goes on.
 */
export function outcomeAfterMove(position: XiangqiGame, context: MoveContext): AiGameResult | null {
  const { mode, mover, author, humanColor, botName, totalPlies } = context;
  const date = pgnDate(context.now);
  const versusComputer = isHumanVsComputerMode(mode);

  const decisive = (reason: 'checkmate' | 'stalemate', details: string): AiGameResult => ({
    winner: versusComputer ? (author === 'computer' ? 'ai' : 'human') : mover,
    reason,
    // A person only moves the pieces of their own colour against the computer.
    resultScore: scoreForWinner(versusComputer && author === 'human' ? humanColor : mover),
    details,
    totalPlies,
    date,
  });

  if (position.isCheckmate()) {
    if (author === 'computer') {
      return decisive('checkmate', versusComputer ? `Échec et mat infligé par ${botName}` : 'Échec et mat');
    }
    return decisive(
      'checkmate',
      versusComputer
        ? 'Échec et mat infligé par le Joueur Humain'
        : `Échec et mat ! Victoire des ${colourName(mover)}`
    );
  }

  if (position.isStalemate()) {
    if (author === 'computer') {
      return decisive(
        'stalemate',
        versusComputer
          ? `Pat / Blocage (困毙) infligé par ${botName} : défaite du joueur bloqué`
          : 'Pat / Blocage (困毙) : défaite du joueur bloqué'
      );
    }
    return decisive(
      'stalemate',
      versusComputer
        ? 'Pat / Blocage (困毙) infligé par le Joueur Humain'
        : `Pat / Blocage (困毙) ! Victoire des ${colourName(mover)}`
    );
  }

  if (position.getTermination()?.reason === GameTerminationReason.RULE_60_MOVES) {
    return {
      winner: 'draw',
      reason: 'rule_60_moves',
      resultScore: '1/2-1/2',
      details: 'Partie nulle automatique (limite obligatoire des 80 coups sans prise)',
      totalPlies,
      date,
    };
  }

  return null;
}

/** What the computer opponent thinks of a draw. */
export interface DrawStance {
  /** The computer's advantage in centipawns; negative when it is behind. */
  readonly scoreCp: number;
  /** The same advantage in pawns. */
  readonly scorePawns: number;
  /** True when the computer takes a draw: its advantage does not exceed the threshold. */
  readonly accepts: boolean;
}

/**
 * Decides whether the computer opponent takes a draw: it does unless its
 * advantage is above `thresholdCp`. The same rule answers a draw offer and
 * decides whether to claim the draw the 60-move rule allows.
 *
 * @param evaluation The engine's judgement of the game; `null` counts as level.
 * @param computerColor Side the computer plays.
 * @param thresholdCp Largest advantage, in centipawns, with which it still takes a draw.
 * @returns The computer's advantage and its decision.
 */
export function computerDrawStance(
  evaluation: EngineEvaluation | null,
  computerColor: PieceColor,
  thresholdCp: number
): DrawStance {
  const scoreRed = evaluation?.score?.scoreRed ?? 0;
  // `+ 0` turns the -0 of a level score seen from Black's side into 0.
  const scorePawns = (computerColor === 'red' ? scoreRed : -scoreRed) + 0;
  const scoreCp = Math.round(scorePawns * 100);
  return { scoreCp, scorePawns, accepts: scoreCp <= thresholdCp };
}

/** What is common to every result that an action of a player produces. */
export interface ResultContext {
  /** Number of moves of the game when it ended. */
  readonly totalPlies: number;
  /** Instant of the result; the current one by default. */
  readonly now?: Date | undefined;
}

/**
 * Draw claimed under the 60-move rule (自然限着): 60 moves by each side without
 * a capture.
 *
 * @param claimant Name of the computer opponent when it made the claim in a
 * game against a person; `null` otherwise.
 * @param context Length of the game.
 * @returns The result of the game.
 */
export function claimedDrawResult(claimant: string | null, context: ResultContext): AiGameResult {
  return {
    winner: 'draw',
    reason: 'rule_60_moves',
    resultScore: '1/2-1/2',
    details: claimant === null
      ? 'Partie nulle revendiquée par la règle des 60 coups (自然限着)'
      : `Partie nulle revendiquée par ${claimant} (règle des 60 coups / 自然限着)`,
    totalPlies: context.totalPlies,
    date: pgnDate(context.now),
  };
}

/**
 * Draw agreed between the two sides.
 *
 * @param botName Name of the computer opponent that accepted the offer; `null`
 * when two people agreed.
 * @param context Length of the game.
 * @returns The result of the game.
 */
export function agreedDrawResult(botName: string | null, context: ResultContext): AiGameResult {
  return {
    winner: 'draw',
    reason: 'draw_agreement',
    resultScore: '1/2-1/2',
    details: botName === null
      ? 'Accord mutuel de nulle entre les joueurs'
      : `Accord mutuel de nulle avec ${botName}`,
    totalPlies: context.totalPlies,
    date: pgnDate(context.now),
  };
}

/**
 * Resignation. Against the computer the person resigns; in the other modes the side to
 * move does.
 *
 * @param game Mode of the game, colour of the human player against the computer, and side to move.
 * @param context Length of the game.
 * @returns The result of the game.
 */
export function resignationResult(
  game: { readonly mode: GameMode; readonly humanColor: PieceColor; readonly turn: PieceColor },
  context: ResultContext
): AiGameResult {
  const versusComputer = isHumanVsComputerMode(game.mode);
  const resigning = versusComputer ? game.humanColor : game.turn;
  const winner: PieceColor = resigning === 'red' ? 'black' : 'red';
  return {
    winner: versusComputer ? 'ai' : winner,
    reason: 'resignation',
    resultScore: scoreForWinner(winner),
    details: versusComputer ? 'Abandon du Joueur Humain' : `Abandon des ${colourName(resigning)}`,
    totalPlies: context.totalPlies,
    date: pgnDate(context.now),
  };
}

/**
 * Loss on time.
 *
 * @param game Mode of the game, colour of the human player against the computer, and side
 * whose clock ran out.
 * @param context Length of the game.
 * @returns The result of the game.
 */
export function timeoutResult(
  game: { readonly mode: GameMode; readonly humanColor: PieceColor; readonly flagged: PieceColor },
  context: ResultContext
): AiGameResult {
  const termination = GameTermination.timeout(game.flagged);
  const winner = isHumanVsComputerMode(game.mode)
    ? (game.flagged === game.humanColor ? 'ai' : 'human')
    : (termination.winner ?? 'draw');
  return {
    winner,
    reason: 'timeout',
    resultScore: termination.score as '1-0' | '0-1',
    details: termination.description,
    totalPlies: context.totalPlies,
    date: pgnDate(context.now),
  };
}
