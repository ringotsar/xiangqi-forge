/**
 * Bridges engine-service events and position changes into React analysis state.
 *
 * @remarks
 * This hook owns subscription cleanup and evaluation orchestration; engine protocol
 * and worker failure handling remain encapsulated by `EngineService`.
 *
 * @packageDocumentation
 */
import { useState, useEffect, useMemo, useCallback, type Dispatch, type SetStateAction } from 'react';
import { engineService } from './engine-service';
import type { EngineEvaluation, EngineStatus } from './types';
import type { EngineSettings } from './settings';
import type { XiangqiGame } from '../xiangqi-core/game';
import type { PieceColor } from '../xiangqi-core/types';
import type { GameMode } from '../game-mode/types';

/** Inputs that determine which position the engine hook should evaluate. */
export interface UseEngineAnalysisOptions {
  readonly currentGame: XiangqiGame;
  readonly currentPly: number;
  readonly totalPlies: number;
  readonly gameMode: GameMode;
  readonly isAiThinking: boolean;
  readonly currentTurn: PieceColor;
  readonly actualHumanColor: PieceColor;
}

/** Engine status, evaluation history, and settings actions returned by the hook. */
export interface EngineAnalysisSession {
  readonly engineStatus: EngineStatus;
  readonly isFallbackActive: boolean;
  readonly currentEvaluation: EngineEvaluation | null;
  readonly evalCache: Record<number, EngineEvaluation>;
  readonly setEvalCache: Dispatch<SetStateAction<Record<number, EngineEvaluation>>>;
  readonly clearEvalCache: () => void;
  readonly engineSettings: EngineSettings;
  readonly updateEngineSettings: (settings: EngineSettings) => void;
  readonly resetEngineSettings: () => void;
  readonly evalHistory: (number | null)[];
}

/**
 * Subscribes to engine state and evaluates the active position when appropriate.
 *
 * @param options Current game, mode, turn, and AI activity that govern evaluation.
 * @returns Engine status, cached evaluations, and settings controls.
 */
export function useEngineAnalysis(options: UseEngineAnalysisOptions): EngineAnalysisSession {
  const {
    currentGame,
    currentPly,
    totalPlies,
    gameMode,
    isAiThinking,
    currentTurn,
    actualHumanColor,
  } = options;

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('uninitialized');
  const [isFallbackActive, setIsFallbackActive] = useState<boolean>(() =>
    engineService.isFallbackMode()
  );
  const [currentEvaluation, setCurrentEvaluation] = useState<EngineEvaluation | null>(null);
  const [evalCache, setEvalCache] = useState<Record<number, EngineEvaluation>>({});
  const [engineSettings, setEngineSettings] = useState<EngineSettings>(() =>
    engineService.getSettings()
  );

  // Initialize engine and subscribe to status, evaluation, and settings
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

    const unsubEval = engineService.onEvaluation((evaluation) => {
      setCurrentEvaluation(evaluation);
      setEvalCache((prev) => ({
        ...prev,
        [currentPly]: evaluation,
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
  }, [currentPly]);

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

  // Chronological evaluation history array for the graph
  const evalHistory = useMemo(() => {
    const history: (number | null)[] = [];
    for (let p = 0; p <= totalPlies; p++) {
      const cached = evalCache[p];
      if (cached && cached.score) {
        history.push(cached.score.scoreRed);
      } else {
        history.push(null);
      }
    }
    return history;
  }, [totalPlies, evalCache]);

  const clearEvalCache = useCallback(() => {
    setEvalCache({});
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
    currentEvaluation,
    evalCache,
    setEvalCache,
    clearEvalCache,
    engineSettings,
    updateEngineSettings,
    resetEngineSettings,
    evalHistory,
  };
}
