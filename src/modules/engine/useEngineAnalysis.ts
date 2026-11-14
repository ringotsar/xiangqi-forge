/**
 * Bridges engine-service events and position changes into React analysis state.
 *
 * @remarks
 * This hook owns subscription cleanup and evaluation orchestration; engine protocol
 * and worker failure handling remain encapsulated by `EngineService`. Evaluations
 * are filed under the FEN they were computed for, never under the position that
 * happens to be displayed when they arrive. Which reports are worth showing is
 * decided by `analysis-display.ts`; this hook supplies the clock and the storage.
 *
 * @packageDocumentation
 */
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { engineService } from './engine-service';
import {
  ANALYSIS_DISPLAY_MAX_WAIT_MS,
  isWorthDisplaying,
  mayReplace,
} from './analysis-display';
import type { EngineEvaluation, EngineStatus } from './types';
import type { EngineSettings } from './settings';
import type { XiangqiGame } from '../xiangqi-core/game';
import type { PieceColor } from '../xiangqi-core/types';
import type { GameMode } from '../game-mode/types';

/** Inputs that determine which position the engine hook should evaluate. */
export interface UseEngineAnalysisOptions {
  readonly currentGame: XiangqiGame;
  /**
   * FEN of every main-line position, indexed by ply (entry `0` is the initial
   * position). Used to map per-position evaluations back onto the move list.
   */
  readonly positionFens: readonly string[];
  readonly gameMode: GameMode;
  readonly isAiThinking: boolean;
  readonly currentTurn: PieceColor;
  readonly actualHumanColor: PieceColor;
}

/** Engine status, evaluation history, and settings actions returned by the hook. */
export interface EngineAnalysisSession {
  readonly engineStatus: EngineStatus;
  readonly isFallbackActive: boolean;
  /**
   * Evaluation of the displayed position, or `null` until the engine has produced
   * a report worth showing on it (see `isWorthDisplaying`). Use this for anything
   * that is only meaningful for that exact position, such as the best-move arrow.
   *
   * @remarks
   * Its `isSearching` flag tells whether the engine is working on the displayed
   * position right now, which the stored report alone cannot tell once shallower
   * reports of a restarted search are being left out.
   */
  readonly positionEvaluation: EngineEvaluation | null;
  /**
   * Evaluation to show in continuous indicators such as the advantage bar.
   *
   * @remarks
   * Equals {@link EngineAnalysisSession.positionEvaluation} when it is known.
   * Otherwise the last evaluation shown is held, so the indicators do not snap
   * back to a neutral reading during the short wait for the first engine report
   * on a new position. A held value therefore describes an earlier position,
   * except for its `isSearching` flag, which always describes the displayed one.
   */
  readonly displayedEvaluation: EngineEvaluation | null;
  /** Evaluations of the main-line positions, keyed by ply. Unanalysed plies are absent. */
  readonly evalCache: Record<number, EngineEvaluation>;
  readonly clearEvalCache: () => void;
  readonly engineSettings: EngineSettings;
  readonly updateEngineSettings: (settings: EngineSettings) => void;
  readonly resetEngineSettings: () => void;
  /** Red-relative score of each main-line position by ply; `null` where unanalysed. */
  readonly evalHistory: (number | null)[];
}

/**
 * Subscribes to engine state and evaluates the active position when appropriate.
 *
 * @param options Current game, mode, turn, and AI activity that govern evaluation.
 * @returns Engine status, per-position evaluations, and settings controls.
 * @remarks
 * Evaluations are stored by FEN, so a position keeps its evaluation when it is
 * displayed again, when moves are undone, and when it recurs at another ply. One
 * entry is kept per distinct position analysed until `clearEvalCache` is called,
 * which the application does whenever a new game is started or loaded.
 *
 * Not every engine report is stored. On a newly displayed position, reports below
 * `ANALYSIS_DISPLAY_MIN_DEPTH` are withheld for at most
 * `ANALYSIS_DISPLAY_MAX_WAIT_MS` after the engine's first report on it, and a
 * report never replaces a deeper one obtained with the same engine settings. Every indicator derived from this hook therefore
 * moves to a settled value instead of following the engine depth by depth.
 */
export function useEngineAnalysis(options: UseEngineAnalysisOptions): EngineAnalysisSession {
  const {
    currentGame,
    positionFens,
    gameMode,
    isAiThinking,
    currentTurn,
    actualHumanColor,
  } = options;

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('uninitialized');
  const [isFallbackActive, setIsFallbackActive] = useState<boolean>(() =>
    engineService.isFallbackMode()
  );
  const [evaluationsByFen, setEvaluationsByFen] = useState<Record<string, EngineEvaluation>>({});
  const [engineSettings, setEngineSettings] = useState<EngineSettings>(() =>
    engineService.getSettings()
  );
  // Position the engine is known to be working on, for the `isSearching` flags
  const [searchingFen, setSearchingFen] = useState<string | null>(null);

  const displayedFen = currentGame.getFen();

  // Counts engine configurations: evaluations obtained under another count come
  // from other settings and may be replaced by shallower ones.
  const settingsEpochRef = useRef(0);
  const keptEpochByFenRef = useRef<Map<string, number>>(new Map());
  const keptByFenRef = useRef<Map<string, EngineEvaluation>>(new Map());
  // Wait for a report worth showing on the displayed position: when the engine
  // first reported on it (null until then), the latest report withheld meanwhile,
  // and the timer that ends the wait.
  const displayWaitRef = useRef<{ fen: string; firstReportAt: number | null } | null>(null);
  const withheldRef = useRef<EngineEvaluation | null>(null);
  const displayWaitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const keepEvaluation = useCallback((evaluation: EngineEvaluation) => {
    keptByFenRef.current.set(evaluation.fen, evaluation);
    keptEpochByFenRef.current.set(evaluation.fen, settingsEpochRef.current);
    if (withheldRef.current?.fen === evaluation.fen) {
      withheldRef.current = null;
    }
    setEvaluationsByFen((prev) => ({
      ...prev,
      [evaluation.fen]: evaluation,
    }));
  }, []);

  // Initialize the engine and subscribe once to status, evaluation, and settings
  useEffect(() => {
    void engineService.init().catch((err: unknown) => {
      console.error('Failed to initialize Xiangqi engine service:', err);
    });

    const unsubStatus = engineService.onStatusChange((status) => {
      setEngineStatus(status);
    });

    const unsubFallback = engineService.onFallbackChange((fallback) => {
      setIsFallbackActive(fallback);
    });

    // Each evaluation names the position it describes: file it under that FEN
    const unsubEval = engineService.onEvaluation((evaluation) => {
      const { fen } = evaluation;
      setSearchingFen((current) => {
        if (evaluation.isSearching) return fen;
        return current === fen ? null : current;
      });

      const sameSettings = keptEpochByFenRef.current.get(fen) === settingsEpochRef.current;
      if (!mayReplace(evaluation, keptByFenRef.current.get(fen), sameSettings)) {
        return;
      }

      const wait = displayWaitRef.current;
      if (wait?.fen === fen) {
        const now = Date.now();
        if (wait.firstReportAt === null) {
          // The wait is counted from here, not from the moment the position was
          // displayed: an engine that is still loading, or still ending its
          // previous search, must not use the delay up before it has said anything.
          wait.firstReportAt = now;
          displayWaitTimerRef.current = setTimeout(() => {
            const withheld = withheldRef.current;
            if (withheld?.fen === fen) {
              keepEvaluation(withheld);
            }
          }, ANALYSIS_DISPLAY_MAX_WAIT_MS);
        }
        if (!isWorthDisplaying(evaluation, now - wait.firstReportAt)) {
          withheldRef.current = evaluation;
          return;
        }
      }
      keepEvaluation(evaluation);
    });

    const unsubSettings = engineService.onSettingsChange((settings) => {
      settingsEpochRef.current += 1;
      setEngineSettings(settings);
    });

    return () => {
      unsubStatus();
      unsubFallback();
      unsubEval();
      unsubSettings();
    };
  }, [keepEvaluation]);

  // Start waiting for a report worth showing whenever another position is
  // displayed or the engine settings change. The wait ends, and the latest
  // report withheld is shown whatever its depth, ANALYSIS_DISPLAY_MAX_WAIT_MS
  // after the engine's first report on that position (see the listener above).
  useEffect(() => {
    displayWaitRef.current = { fen: displayedFen, firstReportAt: null };
    withheldRef.current = null;

    return () => {
      if (displayWaitTimerRef.current !== null) {
        clearTimeout(displayWaitTimerRef.current);
        displayWaitTimerRef.current = null;
      }
    };
  }, [displayedFen, engineSettings]);

  // Trigger engine evaluation whenever position changes
  useEffect(() => {
    // In live games with AI, do not trigger background evaluation while AI is thinking
    // or when it is AI's turn
    if (gameMode === 'pve' && (isAiThinking || currentTurn !== actualHumanColor)) {
      return;
    }
    if (gameMode === 'ai_vs_ai' && isAiThinking) {
      return;
    }
    const fen = currentGame.getFen();
    // Set before the request: a position already analysed to completion is
    // answered synchronously, and that answer says the engine is idle.
    setSearchingFen(fen);
    engineService.evaluate(fen);
  }, [currentGame, gameMode, isAiThinking, currentTurn, actualHumanColor]);

  const isSearchingDisplayedFen = searchingFen === displayedFen;
  const keptPositionEvaluation = evaluationsByFen[displayedFen] ?? null;
  const positionEvaluation = useMemo(
    () => withSearchingFlag(keptPositionEvaluation, isSearchingDisplayedFen),
    [keptPositionEvaluation, isSearchingDisplayedFen]
  );

  // Hold the last evaluation shown while the displayed position has none yet
  const heldEvaluationRef = useRef<EngineEvaluation | null>(null);
  if (keptPositionEvaluation) {
    heldEvaluationRef.current = keptPositionEvaluation;
  }
  const heldEvaluation = heldEvaluationRef.current;
  const displayedEvaluation = useMemo(
    () => positionEvaluation ?? withSearchingFlag(heldEvaluation, isSearchingDisplayedFen),
    [positionEvaluation, heldEvaluation, isSearchingDisplayedFen]
  );

  // Per-ply view of the per-position evaluations, for the move list consumers
  const evalCache = useMemo(() => {
    const byPly: Record<number, EngineEvaluation> = {};
    positionFens.forEach((fen, ply) => {
      const evaluation = evaluationsByFen[fen];
      if (evaluation) {
        byPly[ply] = evaluation;
      }
    });
    return byPly;
  }, [positionFens, evaluationsByFen]);

  // Chronological evaluation history array for the graph
  const evalHistory = useMemo(
    () => positionFens.map((_, ply) => evalCache[ply]?.score?.scoreRed ?? null),
    [positionFens, evalCache]
  );

  const clearEvalCache = useCallback(() => {
    heldEvaluationRef.current = null;
    keptByFenRef.current.clear();
    keptEpochByFenRef.current.clear();
    withheldRef.current = null;
    setEvaluationsByFen({});
  }, []);

  const updateEngineSettings = useCallback((settings: EngineSettings) => {
    engineService.updateSettings(settings);
  }, []);

  const resetEngineSettings = useCallback(() => {
    engineService.resetToDefaults();
  }, []);

  return {
    engineStatus,
    isFallbackActive,
    positionEvaluation,
    displayedEvaluation,
    evalCache,
    clearEvalCache,
    engineSettings,
    updateEngineSettings,
    resetEngineSettings,
    evalHistory,
  };
}

/** Returns `evaluation` with the given `isSearching` flag, reusing the object when it already matches. */
function withSearchingFlag(
  evaluation: EngineEvaluation | null,
  isSearching: boolean
): EngineEvaluation | null {
  if (!evaluation || evaluation.isSearching === isSearching) return evaluation;
  return { ...evaluation, isSearching };
}
