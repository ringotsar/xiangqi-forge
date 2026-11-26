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
 * Two things are kept per position: the evaluation shown by the indicators, which
 * changes as seldom as possible, and the latest reliable report of the engine,
 * which is what computations read (`getReliableEvaluations`,
 * `getReliableEvaluationUpTo`). Nothing that decides or computes may read the
 * displayed evaluation.
 *
 * @packageDocumentation
 */
import { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from 'react';
import { engineService } from './engine-service';
import type { EngineSwitchState } from './engine-service';
import {
  ANALYSIS_DISPLAY_MAX_WAIT_MS,
  isReliable,
  isWorthDisplaying,
  mayRefresh,
  mayReplace,
  type EngineEvaluation,
  type EngineSettings,
  type EngineStatus,
} from '@xiangqi-forge/core/engine';
import type { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';

/** Inputs that determine which position the engine hook should evaluate. */
export interface UseEngineAnalysisOptions {
  readonly currentGame: XiangqiGame;
  /**
   * FEN of every main-line position, indexed by ply (entry `0` is the initial
   * position). Used to map per-position evaluations back onto the move list.
   */
  readonly positionFens: readonly string[];
  /**
   * Whether position evaluation is active; defaults to `true`.
   *
   * @remarks
   * Pass `false` on screens without an active board (such as the landing screen)
   * so no WASM engine worker is spawned on initial load and any running analysis
   * is cleanly paused when leaving the board.
   */
  readonly enabled?: boolean | undefined;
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
  /**
   * Evaluations shown for the main-line positions, keyed by ply. Unanalysed plies
   * are absent. For display only: see {@link EngineAnalysisSession.getReliableEvaluations}.
   */
  readonly evalCache: Record<number, EngineEvaluation>;
  /**
   * Latest reliable report of the engine on each main-line position, keyed by ply,
   * whatever the indicators show. Plies without such a report are absent.
   *
   * @remarks
   * Reliable means concluded or deep enough (`isReliable`). This is the input of
   * the game review. Read when needed: the result is a snapshot, not React state.
   */
  readonly getReliableEvaluations: () => Record<number, EngineEvaluation>;
  /**
   * Latest reliable report of the engine on the main-line position at `ply` or,
   * failing that, on the closest earlier position that has one; `null` when the
   * engine has said nothing reliable about the game so far.
   *
   * @remarks
   * This is what the bot opponent reads to accept or claim a draw. It does
   * not depend on what is displayed, nor on which position is being looked at.
   */
  readonly getReliableEvaluationUpTo: (ply: number) => EngineEvaluation | null;
  readonly clearEvalCache: () => void;
  readonly engineSettings: EngineSettings;
  readonly updateEngineSettings: (settings: EngineSettings) => void;
  readonly resetEngineSettings: () => void;
  /**
   * Switch of engine in progress, or `null`.
   *
   * @remarks
   * Follows `EngineService.getSwitchState()`: it is non-null from the moment a
   * validated settings change targets another binary, until the switch settles or
   * is abandoned. The settings dialog renders its waiting window from it.
   */
  readonly engineSwitch: EngineSwitchState | null;
  /** Abandons the switch in progress; the engine that served keeps serving. */
  readonly cancelEngineSwitch: () => void;
  /** Red-relative score of each main-line position by ply; `null` where unanalysed. */
  readonly evalHistory: (number | null)[];
  /**
   * Asks the engine for the displayed position again, from the current game.
   *
   * @remarks
   * Needed after the analysis stopped while the tab was hidden: this hook only
   * reacts to a new game. It reloads workers after a long absence, or reuses the
   * existing workers after a shorter one. It does nothing when analysis is disabled
   * or when no game is loaded.
   */
  readonly restart: () => void;
}

/**
 * Subscribes to engine state and evaluates the active position when appropriate.
 *
 * @param options Current game and the positions of its main line.
 * @returns Engine status, per-position evaluations, and settings controls.
 * @remarks
 * Evaluations are stored by FEN, so a position keeps its evaluation when it is
 * displayed again, when moves are undone, and when it recurs at another ply. One
 * entry is kept per distinct position analysed until `clearEvalCache` is called,
 * which the application does whenever a new game is started or loaded.
 *
 * Not every engine report is shown. On a newly displayed position, reports below
 * `ANALYSIS_DISPLAY_MIN_DEPTH` are withheld for at most
 * `ANALYSIS_DISPLAY_MAX_WAIT_MS` after the engine's first report on it. Once an
 * evaluation is shown, the next one is the conclusion of the search (`mayRefresh`
 * lists the two exceptions), and a report never replaces a deeper one obtained
 * with the same engine settings. Every indicator derived from this hook therefore
 * moves twice on a position, to a first reliable value and to the final one,
 * instead of following the engine depth by depth. When a position is left, the
 * latest reliable report on it becomes its evaluation.
 */
export function useEngineAnalysis(options: UseEngineAnalysisOptions): EngineAnalysisSession {
  const { currentGame, positionFens, enabled = true } = options;

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('uninitialized');
  const [engineSwitch, setEngineSwitch] = useState<EngineSwitchState | null>(null);
  const [isFallbackActive, setIsFallbackActive] = useState<boolean>(() =>
    engineService.isFallbackMode(),
  );
  const [evaluationsByFen, setEvaluationsByFen] = useState<Record<string, EngineEvaluation>>({});
  const [engineSettings, setEngineSettings] = useState<EngineSettings>(() =>
    engineService.getSettings(),
  );
  // Position the engine is known to be working on, for the `isSearching` flags
  const [searchingFen, setSearchingFen] = useState<string | null>(null);

  const displayedFen = currentGame.getFen();

  // Counts engine configurations: evaluations obtained under another count come
  // from other settings and may be replaced by shallower ones.
  const settingsEpochRef = useRef(0);
  const keptEpochByFenRef = useRef<Map<string, number>>(new Map());
  const keptByFenRef = useRef<Map<string, EngineEvaluation>>(new Map());
  const shownAtByFenRef = useRef<Map<string, number>>(new Map());
  // Latest reliable report on each position, shown or not, with the settings
  // count it was obtained under: what computations read.
  const reliableByFenRef = useRef<Map<string, { evaluation: EngineEvaluation; epoch: number }>>(
    new Map(),
  );
  // Read by the engine callbacks, never during render: filled with a layout effect so it
  // is current before any handler can run, and an abandoned render cannot change it.
  const positionFensRef = useRef(positionFens);
  useLayoutEffect(() => {
    positionFensRef.current = positionFens;
  }, [positionFens]);
  // Wait for a report worth showing on the displayed position: when the engine
  // first reported on it (null until then), the latest report withheld meanwhile,
  // and the timer that ends the wait.
  const displayWaitRef = useRef<{ fen: string; firstReportAt: number | null } | null>(null);
  const withheldRef = useRef<EngineEvaluation | null>(null);
  const displayWaitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const keepEvaluation = useCallback((evaluation: EngineEvaluation) => {
    keptByFenRef.current.set(evaluation.fen, evaluation);
    keptEpochByFenRef.current.set(evaluation.fen, settingsEpochRef.current);
    shownAtByFenRef.current.set(evaluation.fen, Date.now());
    if (withheldRef.current?.fen === evaluation.fen) {
      withheldRef.current = null;
    }
    setEvaluationsByFen((prev) => ({
      ...prev,
      [evaluation.fen]: evaluation,
    }));
  }, []);

  // Initialize the local analysis engine lazily on the first active screen so
  // landing on `home` spawns zero WASM workers (roadmap D11 / WA-UX-003).
  const hasInitializedRef = useRef(false);
  useEffect(() => {
    if (!enabled || hasInitializedRef.current) {
      return;
    }
    hasInitializedRef.current = true;
    void engineService.init().catch((err: unknown) => {
      console.error('Failed to initialize Xiangqi engine service:', err);
    });
  }, [enabled]);

  // Subscribe once to status, fallback, evaluation, and settings streams
  useEffect(() => {
    const unsubStatus = engineService.onStatusChange((status) => {
      setEngineStatus(status);
    });

    const unsubSwitch = engineService.onSwitchChange((state) => {
      setEngineSwitch(state);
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

      const epoch = settingsEpochRef.current;
      if (isReliable(evaluation)) {
        const latest = reliableByFenRef.current.get(fen);
        if (mayReplace(evaluation, latest?.evaluation, latest?.epoch === epoch)) {
          reliableByFenRef.current.set(fen, { evaluation, epoch });
        }
      }

      const sameSettings = keptEpochByFenRef.current.get(fen) === epoch;
      const kept = keptByFenRef.current.get(fen);
      if (!mayReplace(evaluation, kept, sameSettings)) {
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

      // An evaluation is already shown for this position: leave it in place until
      // the search concludes, so that the indicators do not follow every depth.
      if (kept && sameSettings) {
        const shownForMs = Date.now() - (shownAtByFenRef.current.get(fen) ?? 0);
        if (!mayRefresh(evaluation, kept, shownForMs)) {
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
      unsubSwitch();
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
    const reliableByFen = reliableByFenRef.current;
    const keptByFen = keptByFenRef.current;

    return () => {
      if (displayWaitTimerRef.current !== null) {
        clearTimeout(displayWaitTimerRef.current);
        displayWaitTimerRef.current = null;
      }
      // The position is being left: what the engine last found about it, which
      // the indicators may have left out, becomes its evaluation. Nothing is
      // done after a settings change, where the report comes from other settings.
      const latest = reliableByFen.get(displayedFen);
      if (
        latest &&
        latest.epoch === settingsEpochRef.current &&
        latest.evaluation !== keptByFen.get(displayedFen)
      ) {
        keepEvaluation(latest.evaluation);
      }
    };
  }, [displayedFen, engineSettings, keepEvaluation]);

  // Tracks whether this hook has issued at least one evaluation so initial render
  // with `enabled: false` stays completely side-effect-free on `engineService`.
  const hasRequestedEvalRef = useRef(false);

  // Every request this hook issues goes through `requestAnalysis`, which records
  // that an analysis was asked for and for which position. `restart` below reuses
  // it: the engine can be released while the tab is hidden, and only this hook
  // knows what was being searched.
  const requestAnalysis = useCallback((fen: string) => {
    hasRequestedEvalRef.current = true;
    // Set before the request: a position already analysed to completion is
    // answered synchronously, and that answer says the engine is idle.
    setSearchingFen(fen);
    engineService.evaluate(fen);
  }, []);

  /**
   * Asks for the displayed position again after the tab returns to the foreground.
   *
   * @remarks
   * `useEngineIdleRelease` stops the search after a minute and releases the workers
   * after a longer absence. This hook only reacts to a new game, so without an
   * explicit request the evaluation bar would stay frozen on a search that no longer
   * runs. `evaluate` resumes on the existing worker after a stop, or loads a new one
   * after a release and reports the engine's `loading` status to the view.
   */
  const restart = useCallback(() => {
    if (!enabled || !currentGame) return;
    requestAnalysis(currentGame.getFen());
  }, [enabled, currentGame, requestAnalysis]);

  // Analyse every position displayed when active. The bot opponent chooses its
  // moves with an engine of its own, so the analysis neither waits for it nor is
  // interrupted by it. When `enabled` is `false` (landing screen), no worker is
  // spawned on load and any previously running search is paused.
  useEffect(() => {
    if (!enabled) {
      setSearchingFen(null);
      if (hasRequestedEvalRef.current) {
        hasRequestedEvalRef.current = false;
        engineService.pause();
      }
      return;
    }
    requestAnalysis(currentGame.getFen());
  }, [currentGame, enabled, requestAnalysis]);

  const isSearchingDisplayedFen = searchingFen === displayedFen;
  const keptPositionEvaluation = evaluationsByFen[displayedFen] ?? null;
  const positionEvaluation = useMemo(
    () => withSearchingFlag(keptPositionEvaluation, isSearchingDisplayedFen),
    [keptPositionEvaluation, isSearchingDisplayedFen],
  );

  // Hold the last evaluation shown while the displayed position has none yet.
  // Written and read in the same render on purpose: the previous value has to survive into
  // the render that follows the move, and an effect would only fill it after that render.
  // This is the one "previous value" mirror of the code base, and
  // `module-boundaries.test.ts` lists it explicitly.
  const heldEvaluationRef = useRef<EngineEvaluation | null>(null);
  if (keptPositionEvaluation) {
    heldEvaluationRef.current = keptPositionEvaluation;
  }
  const heldEvaluation = heldEvaluationRef.current;
  const displayedEvaluation = useMemo(
    () => positionEvaluation ?? withSearchingFlag(heldEvaluation, isSearchingDisplayedFen),
    [positionEvaluation, heldEvaluation, isSearchingDisplayedFen],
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
    [positionFens, evalCache],
  );

  const clearEvalCache = useCallback(() => {
    heldEvaluationRef.current = null;
    keptByFenRef.current.clear();
    keptEpochByFenRef.current.clear();
    shownAtByFenRef.current.clear();
    reliableByFenRef.current.clear();
    withheldRef.current = null;
    setEvaluationsByFen({});
  }, []);

  const getReliableEvaluations = useCallback((): Record<number, EngineEvaluation> => {
    const byPly: Record<number, EngineEvaluation> = {};
    positionFensRef.current.forEach((fen, ply) => {
      const latest = reliableByFenRef.current.get(fen);
      if (latest) {
        byPly[ply] = latest.evaluation;
      }
    });
    return byPly;
  }, []);

  const getReliableEvaluationUpTo = useCallback((ply: number): EngineEvaluation | null => {
    const fens = positionFensRef.current;
    for (let index = Math.min(ply, fens.length - 1); index >= 0; index -= 1) {
      const fen = fens[index];
      const latest = fen === undefined ? undefined : reliableByFenRef.current.get(fen);
      if (latest) {
        return latest.evaluation;
      }
    }
    return null;
  }, []);

  const updateEngineSettings = useCallback((settings: EngineSettings) => {
    engineService.updateSettings(settings);
  }, []);

  const resetEngineSettings = useCallback(() => {
    engineService.resetToDefaults();
  }, []);

  const cancelEngineSwitch = useCallback(() => {
    engineService.cancelSwitch();
  }, []);

  return {
    engineStatus,
    isFallbackActive,
    positionEvaluation,
    displayedEvaluation,
    evalCache,
    restart,
    getReliableEvaluations,
    getReliableEvaluationUpTo,
    clearEvalCache,
    engineSettings,
    updateEngineSettings,
    resetEngineSettings,
    engineSwitch,
    cancelEngineSwitch,
    evalHistory,
  };
}

/** Returns `evaluation` with the given `isSearching` flag, reusing the object when it already matches. */
function withSearchingFlag(
  evaluation: EngineEvaluation | null,
  isSearching: boolean,
): EngineEvaluation | null {
  if (!evaluation || evaluation.isSearching === isSearching) return evaluation;
  return { ...evaluation, isSearching };
}
