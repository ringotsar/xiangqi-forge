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
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import { engineService } from '../engine/engine-service';
import { opponentEngine, opponentResourcesFrom } from '../engine/opponent-engine';
import type {
  BotCustomSettings,
  BotPresetDifficulty,
  GameResult,
} from '@xiangqi-forge/core/solo-game';
import {
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  getDifficultyConfig,
  getBotPersona,
} from '@xiangqi-forge/core/solo-game';
import {
  botDrawStance,
  claimedDrawResult,
  isUntimedSimulation,
  outcomeAfterMove,
  recordMove,
  type SimulationSetup,
} from '@xiangqi-forge/core/game-mode';
import { botMoveHoldMs, resolveBotMove } from '@xiangqi-forge/core/game-mode';
import { opponentDifficultyInMode } from '@xiangqi-forge/core/game-mode';
import { isSoloMode, type GameMode } from '@xiangqi-forge/core/game-mode';

/** Owns the in-flight request identity, thinking state and cancellation primitive. */
export function useBotRequestGate() {
  const botRequestIdRef = useRef(0);
  const botInFlightRef = useRef<number | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdResolveRef = useRef<(() => void) | null>(null);
  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);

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
    setIsBotThinking,
    waitForHold,
    releaseHold,
    cancelPendingBot,
  };
}

interface UseBotMoveSchedulerOptions {
  requestGate: ReturnType<typeof useBotRequestGate>;
  modeRef: MutableRefObject<GameMode>;
  gameResultRef: MutableRefObject<GameResult | null>;
  /** Synchronous pause flag of the simulation, readable in the same tick as its toggle. */
  isSimulationPausedRef: MutableRefObject<boolean>;
  latestPlyRef: MutableRefObject<number>;
  pickedDifficulty: BotPresetDifficulty;
  customBotSettings: BotCustomSettings;
  humanColorRef: MutableRefObject<PieceColor>;
  simulationRef: MutableRefObject<SimulationSetup | null>;
  soloOpponentRef: MutableRefObject<SoloOpponent | null>;
  /** Engine build and resources frozen at the start of the current solo match. */
  soloResourcesRef: MutableRefObject<SoloEngineResources | null>;
  currentEvaluation: EngineEvaluation | null | undefined;
  getEvaluationUpTo: ((ply: number) => EngineEvaluation | null) | undefined;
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
  latestPlyRef,
  pickedDifficulty,
  customBotSettings,
  humanColorRef,
  simulationRef,
  soloOpponentRef,
  soloResourcesRef,
  currentEvaluation,
  getEvaluationUpTo,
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
      const simulation = modeRef.current === 'botVsBot' ? simulationRef.current : null;
      const untimed = modeRef.current === 'botVsBot' && isUntimedSimulation(simulation);
      if (gameResultRef.current || botInFlightRef.current !== null) return;
      if (modeRef.current === 'botVsBot' && isSimulationPausedRef.current) return;
      // Untimed simulations keep no clock, so a stale flag must not stop them.
      if (!untimed && !checkClock()) return;

      const mover = gameInstance.getTurn();
      const saved = modeRef.current === 'humanVsBot' ? soloOpponentRef.current : null;
      const actualHumanColor = humanColorRef.current;
      const difficulty =
        saved?.persona ?? opponentDifficultyInMode(modeRef.current, pickedDifficulty);
      const persona = getBotPersona(difficulty, customBotSettings);
      const botName = t(`soloGame.bots.${difficulty}.name`);

      // Check if 60-moves rule (自然限着) can be claimed by the bot
      if (gameInstance.canClaim60MovesDraw()) {
        const thresholdCp =
          (saved ? saved.drawAcceptanceThresholdCp : persona.drawAcceptanceThresholdCp) ??
          DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;
        const evalObj = getEvaluationUpTo
          ? getEvaluationUpTo(mainLine.length)
          : (currentEvaluation ?? null);
        const botColor: PieceColor = simulation
          ? mover
          : actualHumanColor === 'red'
            ? 'black'
            : 'red';

        if (botDrawStance(evalObj, botColor, thresholdCp).accepts) {
          gameInstance.claim60MovesDraw();
          handleGameOver(
            claimedDrawResult(isSoloMode(modeRef.current) ? botName : null, {
              totalPlies: mainLine.length,
            }),
          );
          return;
        }
      }

      const requestId = ++botRequestIdRef.current;
      botInFlightRef.current = requestId;
      const isCurrentRequest = () =>
        requestId === botRequestIdRef.current && !gameResultRef.current;
      setIsBotThinking(true);
      try {
        const diffConfig =
          simulation?.bots[mover] ?? saved ?? getDifficultyConfig(difficulty, customBotSettings);
        // Keep a safety margin for delivering the move before the flag falls.
        const clockBudgetMs = untimed ? Infinity : Math.floor(getRemainingMs(mover) * 0.8);
        const allowedThinkingMs = Math.max(1, Math.min(diffConfig.movetimeMs, clockBudgetMs));
        const askedAtMs = Date.now();
        const res = await opponentEngine.requestMove({
          fen: gameInstance.getFen(),
          nodes: diffConfig.nodes,
          depth: diffConfig.depth,
          multiPv: diffConfig.multiPv,
          level: diffConfig.skillLevel,
          movetimeMs: allowedThinkingMs,
          ...(simulation
            ? { engine: simulation.bots[mover].engine, threads: 1, hashSizeMb: 16 }
            : {
                // Frozen at match start: applying new settings mid-game must not
                // reconfigure the opponent that is already playing. The live
                // settings only serve a bot move outside a solo match.
                ...(soloResourcesRef.current ?? opponentResourcesFrom(engineService.getSettings())),
                ...(saved?.engine ? { engine: saved.engine } : {}),
              }),
        });
        if (!isCurrentRequest() || !checkClock()) return;

        // A move found sooner than the bot's pace is held back; the game may be
        // cancelled or lost on time meanwhile.
        // The thinking time allowed already leaves a margin before the flag, and
        // it caps the pace in every mode, so a slow persona never loses on time.
        const holdMs = botMoveHoldMs({
          minMoveDelayMs: diffConfig.minMoveDelayMs,
          allowedThinkingMs,
          elapsedMs: Date.now() - askedAtMs,
        });
        if (holdMs > 0) {
          await waitForHold(holdMs);
          if (!isCurrentRequest() || (!untimed && !checkClock())) return;
        }

        // An empty or illegal answer is replaced, so that the game goes on.
        const chosen = resolveBotMove(gameInstance, res.uci);
        if (chosen?.source !== 'engine') {
          console.warn(
            `[Bot move] Engine move invalid or empty (${res.uci}), replaced by a fallback move`,
          );
          opponentEngine.reportInvalidMove(res.uci, gameInstance.getFen());
        }
        if (!chosen) {
          setIsBotThinking(false);
          return;
        }

        if (!untimed && !completeClockMove(mover)) return;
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
        setCurrentPly((viewedPly) =>
          modeRef.current === 'botVsBot' && viewedPly < mainLine.length ? viewedPly : plyAfter,
        );

        const nextGame = gameInstance.clone();
        nextGame.makeMove(chosen.move.from, chosen.move.to);
        const outcome = outcomeAfterMove(nextGame, {
          mode: modeRef.current,
          mover,
          author: 'bot',
          humanColor: actualHumanColor,
          totalPlies: plyAfter,
        });
        if (outcome) handleGameOver(outcome);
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
      getEvaluationUpTo,
      currentEvaluation,
      humanColorRef,
      simulationRef,
      soloOpponentRef,
      waitForHold,
      t,
    ],
  );

  return { triggerBotMove };
}
