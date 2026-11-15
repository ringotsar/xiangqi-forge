/**
 * Turns what the opponent's engine answered into a move that can be played.
 *
 * @remarks
 * An engine may answer nothing, or a move that is not legal in the position it
 * was asked about. A game must go on all the same, so the answer is checked
 * against the rules and replaced when needed: first by the move of the
 * fallback evaluator, then by the legal move that leaves the best position.
 * Pure and synchronous; `useGameModeController` asks the engine and plays the
 * move. This module also says how long a move found early is held back, so
 * that each bot plays at its own pace.
 *
 * @packageDocumentation
 */
import { evaluateXiangqiStatic, parseBestmoveLine, runFallbackSearch } from '../engine';
import type { Move, XiangqiGame } from '../xiangqi-core';

/** A legal move for the computer, and where it came from. */
export interface ComputerMove {
  /** The move, as the rules engine executes it. */
  readonly move: Move;
  /** The move in UCI notation. */
  readonly uci: string;
  /**
   * `engine` when the engine's answer was legal; `fallback-search` and
   * `static-choice` when it had to be replaced.
   */
  readonly source: 'engine' | 'fallback-search' | 'static-choice';
}

/** The move `uci` names in `position`, or `null` when it is empty or illegal. */
function legalMove(position: XiangqiGame, uci: string): Move | null {
  if (!uci || uci === '(none)') return null;
  return position.clone().makeUciMove(uci);
}

/** The legal move after which the static evaluation is best for the side to move. */
function bestStaticMove(position: XiangqiGame): Move | null {
  const legalMoves = position.getLegalMoves();
  let chosen = legalMoves[0];
  let bestValue = -Infinity;

  for (const candidate of legalMoves) {
    const after = position.clone();
    if (!after.makeMove(candidate.from, candidate.to)) continue;
    const valueForRed = evaluateXiangqiStatic(after);
    const value = position.getTurn() === 'black' ? -valueForRed : valueForRed;
    if (value > bestValue) {
      bestValue = value;
      chosen = candidate;
    }
  }

  return chosen ? position.clone().makeMove(chosen.from, chosen.to) : null;
}

/**
 * Chooses the move the computer plays in `position`.
 *
 * @param position The position the computer is to move in. Left unchanged.
 * @param engineUci The move the opponent's engine answered, in UCI notation;
 * may be empty, `(none)` or illegal.
 * @returns The engine's move when it is legal, otherwise a replacement; `null`
 * when the side to move has no legal move.
 */
export function resolveComputerMove(position: XiangqiGame, engineUci: string): ComputerMove | null {
  const fromEngine = legalMove(position, engineUci);
  if (fromEngine) return { move: fromEngine, uci: engineUci, source: 'engine' };

  let searchedUci = '';
  runFallbackSearch(
    position.getFen(),
    () => {},
    (line) => {
      searchedUci = parseBestmoveLine(line)?.bestMove ?? '';
    }
  );
  const fromSearch = legalMove(position, searchedUci);
  if (fromSearch) return { move: fromSearch, uci: searchedUci, source: 'fallback-search' };

  const fromStatic = bestStaticMove(position);
  return fromStatic ? { move: fromStatic, uci: fromStatic.uci, source: 'static-choice' } : null;
}

/** What decides how long a move the computer has found is held back. */
export interface ComputerMovePace {
  /** Shortest time the bot takes over a move, in milliseconds. */
  readonly minMoveDelayMs: number;
  /**
   * Thinking time the engine was allowed for this move, in milliseconds, after
   * the clock was taken into account.
   */
  readonly allowedThinkingMs: number;
  /** Time the engine took to answer, in milliseconds. */
  readonly elapsedMs: number;
}

/**
 * Time the computer still waits before playing a move its engine has found.
 *
 * @remarks
 * The bot's minimum delay runs from the moment it is to move: an answer that
 * took longer is played at once. The wait is capped by the thinking time the
 * move was allowed, which already leaves a margin before the flag falls, so the
 * pace of a bot never costs it a game on time.
 *
 * @param pace The bot's minimum delay, the thinking time allowed and the time
 * already spent.
 * @returns The remaining wait in milliseconds; 0 when the move can be played
 * now.
 *
 * @example
 * ```ts
 * computerMoveHoldMs({ minMoveDelayMs: 800, allowedThinkingMs: 2000, elapsedMs: 150 }); // 650
 * ```
 */
export function computerMoveHoldMs(pace: ComputerMovePace): number {
  const target = Math.min(pace.minMoveDelayMs, pace.allowedThinkingMs);
  const wait = target - pace.elapsedMs;
  return wait > 0 ? Math.ceil(wait) : 0;
}
