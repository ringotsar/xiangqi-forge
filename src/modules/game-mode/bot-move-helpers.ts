/**
 * Pure helpers of the bot move scheduler: turn skipping, draw claims, move
 * validation, clock budgets and move recording.
 *
 * @remarks
 * Extracted from `useBotMoveScheduler.ts` (issue #356, lot 4): these
 * functions are pure (no hooks, no component state) and are shared by the
 * scheduler hook. The request gate and the scheduler hook stay in
 * `useBotMoveScheduler.ts`.
 *
 * @packageDocumentation
 */
import type { SoloEngineResources, SoloOpponent } from './solo-opponent';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { PieceColor, XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { engineService } from '../engine/engine-service';
import { opponentEngine, opponentResourcesFrom } from '../engine/opponent-engine';
import {
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  getDifficultyConfig,
  type BotCustomSettings,
  type GameResult,
} from '@xiangqi-forge/core/solo-game';
import { isUnlimitedTimeControl, type TimeControl } from '@xiangqi-forge/core/time-control';
import {
  drawStanceFromScore,
  isUntimedSimulation,
  opponentDifficultyInMode,
  outcomeAfterMove,
  recordMove,
  resolveBotMove,
  type GameMode,
  type SimulationSetup,
} from '@xiangqi-forge/core/game-mode';

/**
 * Resolves which side the active bot is playing for this turn.
 *
 * @param simulation - Locked simulation configuration, or `null` outside `botVsBot`.
 * @param mover - Side to move in the current position.
 * @param actualHumanColor - Side assigned to the human player in solo modes.
 * @returns The bot's side for move evaluation and draw decisions.
 */
export function resolveBotColor(
  simulation: SimulationSetup | null,
  mover: PieceColor,
  actualHumanColor: PieceColor,
): PieceColor {
  if (simulation) return mover;
  return actualHumanColor === 'red' ? 'black' : 'red';
}

/**
 * Resolves engine build and resource limits for a single bot search request.
 *
 * @remarks
 * Frozen resources captured at match start prevent mid-game settings edits from
 * reconfiguring a running solo opponent.
 *
 * @param simulation - Locked simulation configuration, or `null` outside `botVsBot`.
 * @param mover - Side to move in the current position.
 * @param soloResources - Engine resources frozen when the solo match started.
 * @param saved - Saved opponent snapshot when resuming a humanVsBot game.
 * @returns Engine build, thread count, and hash size in MB for the request.
 */
export function resolveBotRequestResources(
  simulation: SimulationSetup | null,
  mover: PieceColor,
  soloResources: SoloEngineResources | null,
  saved: SoloOpponent | null,
): SoloEngineResources {
  if (simulation) {
    return { engine: simulation.bots[mover].engine, threads: 1, hashSizeMb: 16 };
  }
  const baseResources = soloResources ?? opponentResourcesFrom(engineService.getSettings());
  return saved?.engine ? { ...baseResources, engine: saved.engine } : baseResources;
}

/**
 * Checks whether scheduling a new bot move must be skipped for the current state.
 *
 * @param mode - Current game mode.
 * @param untimed - Whether the active match runs without a Fischer clock.
 * @param hasResult - Whether the match already has a final outcome.
 * @param isInFlight - Whether another bot request is still pending.
 * @param isPaused - Synchronous pause flag used by `botVsBot` simulations.
 * @param checkClock - Callback that refreshes the clock and detects timeouts.
 * @returns `true` when no search request should start.
 */
export function shouldSkipBotTurn(
  mode: GameMode,
  untimed: boolean,
  hasResult: boolean,
  isInFlight: boolean,
  isPaused: boolean,
  checkClock: () => boolean,
): boolean {
  if (hasResult || isInFlight) return true;
  if (mode === 'botVsBot' && isPaused) return true;
  // Untimed games keep no clock, so a stale flag must not stop them.
  return !untimed && !checkClock();
}

/**
 * Evaluates and attempts a 60-move draw claim using the opponent engine's own score.
 *
 * @param gameInstance - Mutable game state queried and mutated when claiming the draw.
 * @param canClaimDraw - Whether the position is eligible for a 60-move draw claim.
 * @param scoreRed - Opponent evaluation from Red's perspective in centipawns.
 * @param botColor - Side controlled by the bot making the claim decision.
 * @param thresholdCp - Centipawn threshold below which the bot accepts the draw.
 * @returns `true` when the draw claim succeeded and ended the game.
 */
export function shouldClaimDrawBy60Moves(
  gameInstance: XiangqiGame,
  canClaimDraw: boolean,
  scoreRed: number | null | undefined,
  botColor: PieceColor,
  thresholdCp: number,
): boolean {
  if (!canClaimDraw) return false;
  if (!drawStanceFromScore(scoreRed ?? null, botColor, thresholdCp).accepts) return false;
  return gameInstance.claim60MovesDraw() !== null;
}

/**
 * Validates the engine's UCI answer and reports invalid or empty moves before falling back.
 *
 * @param gameInstance - Position from which the move must be legal.
 * @param uci - Raw UCI move string returned by the opponent engine.
 * @returns The legal move to play, or `null` when no fallback move exists.
 */
export function pickValidatedBotMove(gameInstance: XiangqiGame, uci: string) {
  const chosen = resolveBotMove(gameInstance, uci);
  if (chosen?.source !== 'engine') {
    console.warn(`[Bot move] Engine move invalid or empty (${uci}), replaced by a fallback move`);
    opponentEngine.reportInvalidMove(uci, gameInstance.getFen());
  }
  return chosen;
}

/**
 * Computes the ply displayed after recording a bot move without interrupting history browsing.
 *
 * @param mode - Current game mode.
 * @param viewedPly - Ply index currently shown in the UI.
 * @param previousLength - Number of plies recorded before this move.
 * @param plyAfter - Total number of plies after recording this move.
 * @returns The next ply index to display.
 */
export function resolveNextViewedPly(
  mode: GameMode,
  viewedPly: number,
  previousLength: number,
  plyAfter: number,
): number {
  return mode === 'botVsBot' && viewedPly < previousLength ? viewedPly : plyAfter;
}

/**
 * Computes the safe clock budget in milliseconds, leaving a margin before the flag falls.
 *
 * @param remainingMs - Remaining time on the mover's clock in milliseconds.
 * @returns 80% of the remaining clock, rounded down.
 */
export function timedClockBudgetMs(remainingMs: number): number {
  return Math.floor(remainingMs * 0.8);
}

/**
 * Picks the active search limits for this turn from the simulation, saved snapshot, or preset.
 *
 * @param simulation - Locked simulation setup, or `null` outside `botVsBot`.
 * @param mover - Side to move in the current position.
 * @param saved - Saved opponent snapshot when resuming a humanVsBot game.
 * @param difficulty - Active bot difficulty identifier.
 * @param customBotSettings - Custom bot search parameters used in the laboratory.
 * @returns Search limits and minimum response delay for the move request.
 */
export function resolveBotSearchConfig(
  simulation: SimulationSetup | null,
  mover: PieceColor,
  saved: SoloOpponent | null,
  difficulty: ReturnType<typeof opponentDifficultyInMode>,
  customBotSettings: BotCustomSettings,
) {
  if (simulation) return simulation.bots[mover];
  if (saved) return saved;
  return getDifficultyConfig(difficulty, customBotSettings);
}

interface RecordBotMoveParams {
  readonly gameInstance: XiangqiGame;
  readonly mainLine: PgnMoveNode[];
  readonly chosen: NonNullable<ReturnType<typeof resolveBotMove>>;
  readonly mover: PieceColor;
  readonly mode: GameMode;
  readonly actualHumanColor: PieceColor;
  readonly latestPlyRef: RefObject<number>;
  readonly setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  readonly setCurrentPly: Dispatch<SetStateAction<number>>;
  readonly handleGameOver: (result: GameResult, delayMs?: number) => void;
}

/**
 * Records a validated bot move in the PGN, updates the viewed ply, and triggers game over if needed.
 *
 * @param params - Move payload, state setters, and game-over callback.
 */
export function recordAndFinalizeBotMove({
  gameInstance,
  mainLine,
  chosen,
  mover,
  mode,
  actualHumanColor,
  latestPlyRef,
  setParsedPgn,
  setCurrentPly,
  handleGameOver,
}: RecordBotMoveParams): void {
  const { mainLine: newMainLine } = recordMove(mainLine, {
    move: chosen.move,
    uci: chosen.uci,
    turn: mover,
    author: 'bot',
  });
  const plyAfter = newMainLine.length;
  latestPlyRef.current = plyAfter;
  setParsedPgn((prev) => ({
    ...prev,
    mainLine: newMainLine,
  }));
  setCurrentPly((viewedPly) => resolveNextViewedPly(mode, viewedPly, mainLine.length, plyAfter));

  const nextGame = gameInstance.clone();
  nextGame.makeMove(chosen.move.from, chosen.move.to);
  const outcome = outcomeAfterMove(nextGame, {
    mode,
    mover,
    author: 'bot',
    humanColor: actualHumanColor,
    totalPlies: plyAfter,
  });
  if (outcome) handleGameOver(outcome);
}

/**
 * Checks whether an in-flight bot turn must stop after its async request or presentation wait.
 *
 * @param isCurrentRequest - Guard verifying the request still belongs to the active game.
 * @param isClockValid - Guard returning `true` when the clock still allows play (or for untimed games).
 * @returns `true` when the turn must be discarded without playing a move.
 */
export function shouldAbortBotTurn(
  isCurrentRequest: () => boolean,
  isClockValid: () => boolean,
): boolean {
  return !isCurrentRequest() || !isClockValid();
}

/**
 * Resolves the draw-acceptance threshold in centipawns for the active opponent.
 *
 * @param saved - Saved opponent snapshot when resuming a humanVsBot game.
 * @param personaThresholdCp - Persona default threshold in centipawns, if defined.
 * @returns Centipawn threshold below which the bot accepts a 60-move draw.
 */
export function resolveDrawThresholdCp(
  saved: SoloOpponent | null,
  personaThresholdCp: number | undefined,
): number {
  const configured = saved ? saved.drawAcceptanceThresholdCp : personaThresholdCp;
  return configured ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;
}

/**
 * Computes whether the current turn runs without a Fischer clock.
 *
 * @param mode - Active game mode.
 * @param simulation - Locked simulation setup, or `null` outside `botVsBot`.
 * @param timeControl - Selected match time control.
 * @returns `true` for untimed simulations or unlimited time control.
 */
export function isUntimedBotTurn(
  mode: GameMode,
  simulation: SimulationSetup | null,
  timeControl: TimeControl,
): boolean {
  if (mode === 'botVsBot' && simulation !== null) {
    return isUntimedSimulation(simulation);
  }
  return isUnlimitedTimeControl(timeControl);
}
