/**
 * Stops the analysis of a hidden tab, then gives the engine's memory back.
 *
 * @remarks
 * A worker reserves its linear memory as soon as it is instantiated and never gives
 * it back while alive. Keeping that memory across a glance at another tab is worth
 * it; keeping it across a long absence is not. Two delays mark the two decisions:
 *
 * - {@link ENGINE_IDLE_STOP_MS}: the analysis stops. Cheap, and undone as soon as the
 *   tab comes back.
 * - {@link ENGINE_IDLE_RELEASE_MS}: the workers of both engines are destroyed, which
 *   returns their memory. A worker that owns a running search must be told to stop
 *   before it is destroyed (see
 *   `docs/explanation/pool-workers-concurrence.md`), hence the stop before the release.
 *
 * Neither delay fires while the tab is visible. Coming back cancels both. If the
 * analysis had stopped, it restarts on that return; if its workers were also
 * released, the restart loads new workers only then. Loading while the tab is still
 * hidden would immediately use the memory the release was meant to give back.
 *
 * @packageDocumentation
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { engineService } from './engine-service';
import { opponentEngine } from './opponent-engine';

/**
 * How long a tab must stay hidden before the analysis in progress is stopped.
 *
 * @remarks
 * One minute, in milliseconds. Below this delay the tab is probably being glanced
 * away from, and interrupting a search would cost more than it saves.
 */
export const ENGINE_IDLE_STOP_MS = 60_000;

/**
 * How long a tab must stay hidden before the engine's workers are destroyed.
 *
 * @remarks
 * Fifteen minutes, in milliseconds. Above this delay the tab is probably abandoned,
 * and the tens of megabytes each worker holds are worth more than the reload the
 * return will pay for.
 */
export const ENGINE_IDLE_RELEASE_MS = 900_000;

/** What the hook needs from its environment, and what tests can replace. */
export interface EngineIdleReleaseOptions {
  /**
   * Asks the analysis for the displayed position again after the tab returns to the
   * foreground, whether it had merely stopped or its workers were released.
   *
   * @remarks
   * The analysis hook only reacts to a new game, so without this call the evaluation
   * bar would stay frozen after a search was stopped. `App` passes
   * `engineAnalysis.restart`, which reuses a live worker after a stop and loads a new
   * one after a release. It stays silent outside the board, so a release on the
   * landing screen does not spawn a worker.
   */
  readonly restartAnalysis?: () => void;
  /** State of the tab, `document.visibilityState` by default. */
  readonly isHidden?: () => boolean;
  /** Subscribes to visibility changes; returns the unsubscription. */
  readonly subscribeVisibility?: (listener: () => void) => () => void;
  /** Stops the analysis in progress; the singleton by default. */
  readonly stopAnalysis?: () => void;
  /** Releases the analysis engine's workers; the singleton by default. */
  readonly releaseAnalysis?: () => void;
  /** Releases the opponent's worker; the singleton by default. */
  readonly releaseOpponent?: () => void;
}

const isDocumentHidden = (): boolean => document.visibilityState === 'hidden';

const subscribeToDocument = (listener: () => void): (() => void) => {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
};

const stopAnalysisByDefault = (): void => engineService.stop();
const releaseAnalysisByDefault = (): void => {
  void engineService.release();
};
const releaseOpponentByDefault = (): void => opponentEngine.releaseIdle();

/**
 * Arms the two delays while the tab is hidden and cancels them when it returns.
 *
 * @param options Visibility source and release actions; replaced by tests.
 * @remarks
 * Each hidden period has its own deadline, re-armed from zero, never accumulated.
 * Both timers are cleared on return and on unmount, so no call is made after the
 * component that mounted the hook is gone. A stop or release in the background is
 * recorded; the next visible event asks the analysis hook to start again.
 */
export function useEngineIdleRelease(options: EngineIdleReleaseOptions = {}): void {
  const isHidden = options.isHidden ?? isDocumentHidden;
  const subscribeVisibility = options.subscribeVisibility ?? subscribeToDocument;
  const stopAnalysis = options.stopAnalysis ?? stopAnalysisByDefault;
  const releaseAnalysis = options.releaseAnalysis ?? releaseAnalysisByDefault;
  const releaseOpponent = options.releaseOpponent ?? releaseOpponentByDefault;

  // Held in a ref so a new callback identity — `restart` is rebuilt with the game —
  // does not re-arm the timers and restart a countdown that was already running.
  const restartRef = useRef(options.restartAnalysis);
  useLayoutEffect(() => {
    restartRef.current = options.restartAnalysis;
  }, [options.restartAnalysis]);

  useEffect(() => {
    let stopTimer: ReturnType<typeof setTimeout> | null = null;
    let releaseTimer: ReturnType<typeof setTimeout> | null = null;
    let analysisStoppedWhileHidden = false;
    let releasedWhileHidden = false;

    const clearTimers = () => {
      if (stopTimer !== null) clearTimeout(stopTimer);
      if (releaseTimer !== null) clearTimeout(releaseTimer);
      stopTimer = null;
      releaseTimer = null;
    };

    const arm = () => {
      clearTimers();
      stopTimer = setTimeout(() => {
        stopTimer = null;
        stopAnalysis();
        analysisStoppedWhileHidden = true;
      }, ENGINE_IDLE_STOP_MS);
      releaseTimer = setTimeout(() => {
        stopTimer = null;
        releaseTimer = null;
        // Stop first: the analysis search is then already cancelled, and the
        // opponent's pending move, if any, is settled before its worker disappears.
        // The two engines release independently, so one held search never blocks
        // the other's memory from coming back.
        stopAnalysis();
        releaseOpponent();
        releaseAnalysis();
        releasedWhileHidden = true;
      }, ENGINE_IDLE_RELEASE_MS);
    };

    const handleVisibilityChange = () => {
      if (isHidden()) {
        arm();
        return;
      }
      clearTimers();
      if (analysisStoppedWhileHidden || releasedWhileHidden) {
        analysisStoppedWhileHidden = false;
        releasedWhileHidden = false;
        restartRef.current?.();
      }
    };

    // A tab mounted hidden (a reload behind another window) starts its countdown at
    // mount rather than at the next change, which may never come.
    if (isHidden()) arm();

    const unsubscribe = subscribeVisibility(handleVisibilityChange);
    return () => {
      unsubscribe();
      clearTimers();
    };
  }, [isHidden, subscribeVisibility, stopAnalysis, releaseAnalysis, releaseOpponent]);
}
