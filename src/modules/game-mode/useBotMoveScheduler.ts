/**
 * Schedules opponent moves without letting cancelled searches write to a new game.
 *
 * @remarks
 * The request gate lives ahead of the result hook: game over must be able to
 * cancel a search, while a completed search may report a game result. Keeping
 * the gate separate avoids a circular callback dependency between the hooks.
 *
 * @packageDocumentation
 */
import type { SoloEngineResources, SoloOpponent } from './solo-opponent';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react';
import type { PieceColor, XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { engineService } from '../engine/engine-service';
import {
  opponentEngine,
  opponentResourcesFrom,
  type OpponentEngineKind,
} from '../engine/opponent-engine';
import {
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  getDifficultyConfig,
  getBotPersona,
  type BotCustomSettings,
  type BotPresetDifficulty,
  type GameResult,
} from '@xiangqi-forge/core/solo-game';
import { isUnlimitedTimeControl, type TimeControl } from '@xiangqi-forge/core/time-control';
import {
  botMoveHoldMs,
  claimedDrawResult,
  drawStanceFromScore,
  isSoloMode,
  isUntimedSimulation,
  opponentDifficultyInMode,
  outcomeAfterMove,
  recordMove,
  resolveBotMove,
  type GameMode,
  type SimulationSetup,
} from '@xiangqi-forge/core/game-mode';

/** Owns the in-flight request identity, thinking state and cancellation primitive. */
export function useBotRequestGate() {
  const botRequestIdRef = useRef(0);
  const botInFlightRef = useRef<number | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdResolveRef = useRef<(() => void) | null>(null);
  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);
  // Latched engine kind per camp: 'fallback' while that camp's last played
  // move came from the fallback evaluator (clears when a worker handshake
  // succeeds mid-turn), 'rust' reserved for the future Rust engine. Drives
  // the thinking-indicator colours camp by camp (botVsBot independence).
  const [botMoveEngineKinds, setBotMoveEngineKinds] = useState<
    Record<PieceColor, OpponentEngineKind>
  >(() => ({
    red: opponentEngine.lastMoveEngineKind('red'),
    black: opponentEngine.lastMoveEngineKind('black'),
  }));

  useEffect(
    () =>
      opponentEngine.onMoveEngineKindChange((color, kind) =>
        setBotMoveEngineKinds((previous) =>
          previous[color] === kind ? previous : { ...previous, [color]: kind },
        ),
      ),
    [],
  );

  /** Settles the presentation wait in progress, if any, and clears its timer. */
  const releaseHold = useCallback(() => {
    const resolve = holdResolveRef.current;
    holdResolveRef.current = null;
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    resolve?.();
  }, []);

  /**
   * Waits for the bot's minimum delay before playing a move it already found.
   *
   * @remarks
   * The wait is a timer this gate owns, not a `setTimeout` left in the
   * scheduler: pausing, restarting, timing out, switching mode or unmounting
   * must release it at once instead of leaving a dangling timer that plays a
   * move into the next match.
   */
  const waitForHold = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        releaseHold();
        holdResolveRef.current = resolve;
        holdTimerRef.current = setTimeout(() => {
          holdTimerRef.current = null;
          const settle = holdResolveRef.current;
          holdResolveRef.current = null;
          settle?.();
        }, ms);
      }),
    [releaseHold],
  );

  /** Invalidates the active search token, clears any presentation hold, and cancels the engine. */
  const cancelPendingBot = useCallback(() => {
    botRequestIdRef.current++;
    botInFlightRef.current = null;
    releaseHold();
    opponentEngine.cancel();
  }, [releaseHold]);

  return {
    botRequestIdRef,
    botInFlightRef,
    isBotThinking,
    botMoveEngineKinds,
    setIsBotThinking,
    waitForHold,
    releaseHold,
    cancelPendingBot,
  };
}

interface UseBotMoveSchedulerOptions {
  requestGate: ReturnType<typeof useBotRequestGate>;
  modeRef: RefObject<GameMode>;
  gameResultRef: RefObject<GameResult | null>;
  /** Synchronous pause flag of the simulation, readable in the same tick as its toggle. */
  isSimulationPausedRef: RefObject<boolean>;
  /** Synchronous pause flag of the humanVsBot match (PMB-06), same-tick like the simulation's. */
  isHumanVsBotPausedRef: RefObject<boolean>;
  latestPlyRef: RefObject<number>;
  pickedDifficulty: BotPresetDifficulty;
  customBotSettings: BotCustomSettings;
  humanColorRef: RefObject<PieceColor>;
  simulationRef: RefObject<SimulationSetup | null>;
  timeControlRef: RefObject<TimeControl>;
  soloOpponentRef: RefObject<SoloOpponent | null>;
  /** Engine build and resources frozen at the start of the current solo match. */
  soloResourcesRef: RefObject<SoloEngineResources | null>;
  checkClock: () => boolean;
  completeClockMove: (color: PieceColor) => boolean;
  getRemainingMs: (color: PieceColor) => number;
  setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  setCurrentPly: Dispatch<SetStateAction<number>>;
  handleGameOver: (result: GameResult, delayMs?: number) => void;
  t: (path: string) => string;
}

/**
 * Resolves which side the active bot is playing for this turn.
 *
 * @param simulation - Locked simulation configuration, or `null` outside `botVsBot`.
 * @param mover - Side to move in the current position.
 * @param actualHumanColor - Side assigned to the human player in solo modes.
 * @returns The bot's side for move evaluation and draw decisions.
 */
function resolveBotColor(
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
function resolveBotRequestResources(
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
function shouldSkipBotTurn(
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
function shouldClaimDrawBy60Moves(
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
function pickValidatedBotMove(gameInstance: XiangqiGame, uci: string) {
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
function resolveNextViewedPly(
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
function timedClockBudgetMs(remainingMs: number): number {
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
function resolveBotSearchConfig(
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
function recordAndFinalizeBotMove({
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
function shouldAbortBotTurn(isCurrentRequest: () => boolean, isClockValid: () => boolean): boolean {
  return !isCurrentRequest() || !isClockValid();
}

/**
 * Resolves the draw-acceptance threshold in centipawns for the active opponent.
 *
 * @param saved - Saved opponent snapshot when resuming a humanVsBot game.
 * @param personaThresholdCp - Persona default threshold in centipawns, if defined.
 * @returns Centipawn threshold below which the bot accepts a 60-move draw.
 */
function resolveDrawThresholdCp(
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
function isUntimedBotTurn(
  mode: GameMode,
  simulation: SimulationSetup | null,
  timeControl: TimeControl,
): boolean {
  if (mode === 'botVsBot' && simulation !== null) {
    return isUntimedSimulation(simulation);
  }
  return isUnlimitedTimeControl(timeControl);
}

/** Owns the bot's request, pacing, move recording and post-move outcome check. */
export function useBotMoveScheduler({
  requestGate,
  modeRef,
  gameResultRef,
  isSimulationPausedRef,
  isHumanVsBotPausedRef,
  latestPlyRef,
  pickedDifficulty,
  customBotSettings,
  humanColorRef,
  simulationRef,
  timeControlRef,
  soloOpponentRef,
  soloResourcesRef,
  checkClock,
  completeClockMove,
  getRemainingMs,
  setParsedPgn,
  setCurrentPly,
  handleGameOver,
  t,
}: UseBotMoveSchedulerOptions) {
  const { botRequestIdRef, botInFlightRef, setIsBotThinking, waitForHold } = requestGate;

  /**
   * Has the bot play in `gameInstance`: it first claims the draw the
   * 60-move rule allows unless it is clearly ahead, otherwise asks the
   * opponent's engine for a move, plays it and checks whether it ended the game.
   */
  const triggerBotMove = useCallback(
    async (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => {
      // The mode may have changed in the same tick as this call (a game that starts).
      // A paused humanVsBot match never starts a search (PMB-06): the pause toggle
      // also cancels the search in flight, this guard covers re-triggers.
      if (isHumanVsBotPausedRef.current) return;
      const simulation = modeRef.current === 'botVsBot' ? simulationRef.current : null;
      const untimed = isUntimedBotTurn(modeRef.current, simulation, timeControlRef.current);
      const isClockValid = () => untimed || checkClock();
      if (
        shouldSkipBotTurn(
          modeRef.current,
          untimed,
          Boolean(gameResultRef.current),
          botInFlightRef.current !== null,
          isSimulationPausedRef.current,
          checkClock,
        )
      ) {
        return;
      }

      const mover = gameInstance.getTurn();
      const saved = modeRef.current === 'humanVsBot' ? soloOpponentRef.current : null;
      const actualHumanColor = humanColorRef.current;
      const difficulty =
        saved?.persona ?? opponentDifficultyInMode(modeRef.current, pickedDifficulty);
      const persona = getBotPersona(difficulty, customBotSettings);
      const botName = t(`soloGame.bots.${difficulty}.name`);
      const botColor = resolveBotColor(simulation, mover, actualHumanColor);
      const canClaimDraw = gameInstance.canClaim60MovesDraw();
      const thresholdCp = resolveDrawThresholdCp(saved, persona.drawAcceptanceThresholdCp);

      const requestId = ++botRequestIdRef.current;
      botInFlightRef.current = requestId;
      const isCurrentRequest = () =>
        requestId === botRequestIdRef.current &&
        !gameResultRef.current &&
        !isHumanVsBotPausedRef.current;
      setIsBotThinking(true);
      try {
        const diffConfig = resolveBotSearchConfig(
          simulation,
          mover,
          saved,
          difficulty,
          customBotSettings,
        );
        // Keep a safety margin for delivering the move before the flag falls.
        const clockBudgetMs = untimed ? Infinity : timedClockBudgetMs(getRemainingMs(mover));
        const allowedThinkingMs = Math.max(1, Math.min(diffConfig.movetimeMs, clockBudgetMs));
        const askedAtMs = Date.now();
        const requestResources = resolveBotRequestResources(
          simulation,
          mover,
          soloResourcesRef.current,
          saved,
        );
        const res = await opponentEngine.requestMove({
          fen: gameInstance.getFen(),
          nodes: diffConfig.nodes,
          depth: diffConfig.depth,
          multiPv: diffConfig.multiPv,
          level: diffConfig.skillLevel,
          movetimeMs: allowedThinkingMs,
          ...requestResources,
        });
        if (shouldAbortBotTurn(isCurrentRequest, isClockValid)) return;

        // The bot's own engine judged the position it played from, so the draw
        // claim never reads the analysis instance (`AGENTS.md` §5.2).
        if (
          shouldClaimDrawBy60Moves(gameInstance, canClaimDraw, res.scoreRed, botColor, thresholdCp)
        ) {
          handleGameOver(
            claimedDrawResult(isSoloMode(modeRef.current) ? botName : null, {
              totalPlies: mainLine.length,
            }),
          );
          return;
        }

        // A move found sooner than the bot's pace is held back; the game may be
        // cancelled or lost on time meanwhile. Cap the presentation wait by the
        // clock budget (not the engine's max search time), so delays like 2s or
        // 5s are honoured even for fast personas while a low clock still cuts them.
        const holdMs = botMoveHoldMs({
          minMoveDelayMs: diffConfig.minMoveDelayMs,
          allowedThinkingMs: clockBudgetMs,
          elapsedMs: Date.now() - askedAtMs,
        });
        if (holdMs > 0) {
          await waitForHold(holdMs);
          if (shouldAbortBotTurn(isCurrentRequest, isClockValid)) return;
        }

        // An empty or illegal answer is replaced, so that the game goes on.
        const chosen = pickValidatedBotMove(gameInstance, res.uci);
        if (!chosen) {
          setIsBotThinking(false);
          return;
        }

        const isCommitAllowed = () => untimed || completeClockMove(mover);
        if (!isCommitAllowed()) return;
        recordAndFinalizeBotMove({
          gameInstance,
          mainLine,
          chosen,
          mover,
          mode: modeRef.current,
          actualHumanColor,
          latestPlyRef,
          setParsedPgn,
          setCurrentPly,
          handleGameOver,
        });
      } catch (err) {
        console.error('Error during bot move request:', err);
      } finally {
        if (requestId === botRequestIdRef.current) {
          botInFlightRef.current = null;
          setIsBotThinking(false);
        }
      }
    },
    [
      modeRef,
      gameResultRef,
      isSimulationPausedRef,
      isHumanVsBotPausedRef,
      latestPlyRef,
      botInFlightRef,
      botRequestIdRef,
      setIsBotThinking,
      pickedDifficulty,
      customBotSettings,
      soloResourcesRef,
      handleGameOver,
      setParsedPgn,
      setCurrentPly,
      checkClock,
      completeClockMove,
      getRemainingMs,
      humanColorRef,
      simulationRef,
      timeControlRef,
      soloOpponentRef,
      waitForHold,
      t,
    ],
  );

  return { triggerBotMove };
}
