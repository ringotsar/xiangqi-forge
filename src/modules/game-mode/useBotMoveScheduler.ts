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
import { opponentEngine, type OpponentEngineKind } from '../engine/opponent-engine';
import {
  getBotPersona,
  type BotCustomSettings,
  type BotPresetDifficulty,
  type GameResult,
} from '@xiangqi-forge/core/solo-game';
import { type TimeControl } from '@xiangqi-forge/core/time-control';
import {
  botMoveHoldMs,
  claimedDrawResult,
  isSoloMode,
  opponentDifficultyInMode,
  type GameMode,
  type SimulationSetup,
} from '@xiangqi-forge/core/game-mode';
import {
  isUntimedBotTurn,
  pickValidatedBotMove,
  recordAndFinalizeBotMove,
  resolveBotColor,
  resolveBotRequestResources,
  resolveBotSearchConfig,
  resolveDrawThresholdCp,
  shouldAbortBotTurn,
  shouldClaimDrawBy60Moves,
  shouldSkipBotTurn,
  timedClockBudgetMs,
} from './bot-move-helpers';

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
