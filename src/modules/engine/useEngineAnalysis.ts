/**
 * Bridges engine-service events and position changes into React analysis state.
 *
 * @remarks
 * This hook owns subscription cleanup and evaluation orchestration; engine protocol
 * and worker failure handling remain encapsulated by `EngineService`. Evaluations
 * are filed under the FEN they were computed for, never under the position that
 * happens to be displayed when they arrive.
 *
 * @packageDocumentation
 */
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { engineService } from './engine-service';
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
   * Evaluation of the displayed position, or `null` until the engine has reported
   * on it. Use this for anything that is only meaningful for that exact position,
   * such as the best-move arrow.
   */
  readonly positionEvaluation: EngineEvaluation | null;
  /**
   * Evaluation to show in continuous indicators such as the advantage bar.
   *
   * @remarks
   * Equals {@link EngineAnalysisSession.positionEvaluation} when it is known.
   * Otherwise the last evaluation shown is held, so the indicators do not snap
   * back to a neutral reading during the short wait for the first engine report
   * on a new position. A held value therefore describes an earlier position.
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
      setEvaluationsByFen((prev) => ({
        ...prev,
        [evaluation.fen]: evaluation,
      }));
    });

    const unsubSettings = engineService.onSettingsChange((settings) => {
      setEngineSettings(settings);
    });

    return () => {
      unsubStatus();
      unsubFallback();
      unsubEval();
      unsubSettings();
    };
  }, []);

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
    engineService.evaluate(fen);
  }, [currentGame, gameMode, isAiThinking, currentTurn, actualHumanColor]);

  const positionEvaluation = evaluationsByFen[currentGame.getFen()] ?? null;

  // Hold the last evaluation shown while the displayed position has none yet
  const heldEvaluationRef = useRef<EngineEvaluation | null>(null);
  if (positionEvaluation) {
    heldEvaluationRef.current = positionEvaluation;
  }
  const displayedEvaluation = positionEvaluation ?? heldEvaluationRef.current;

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
