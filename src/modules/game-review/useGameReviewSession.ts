/**
 * Coordinates game-review input, evaluation progress, and session actions.
 *
 * @remarks
 * This hook owns React review state, while move evaluation and classification
 * remain delegated to their domain services.
 *
 * @packageDocumentation
 */
import { useState, useCallback, type Dispatch, type SetStateAction } from 'react';
import type { ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import { useI18n } from '../i18n';
import { type GameReviewData, type MoveClassification, generateGameReview } from './index';

/** Options controlling the game review data and evaluation input. */
export interface UseGameReviewSessionOptions {
  readonly parsedPgn: ParsedPgn;
  /**
   * Returns the engine evaluations to review the game with, keyed by ply. Called
   * when a review starts, so that it reads what the engine knows at that moment
   * rather than what the indicators were showing at the last rendering.
   */
  readonly getEvaluations: () => Record<number, EngineEvaluation>;
  readonly setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  readonly setCurrentPly: (ply: number) => void;
  readonly onReviewStarted?: (() => void) | undefined;
}

/** Review data, progress state, and actions exposed to game-review UI. */
export interface GameReviewSession {
  readonly gameReviewData: GameReviewData | null;
  readonly setGameReviewData: Dispatch<SetStateAction<GameReviewData | null>>;
  readonly isGameReviewModalOpen: boolean;
  readonly setIsGameReviewModalOpen: (open: boolean) => void;
  readonly isGameReviewBannerVisible: boolean;
  readonly setIsGameReviewBannerVisible: (visible: boolean) => void;
  readonly isReviewLoading: boolean;
  readonly startGameReview: () => void;
  readonly resetGameReview: () => void;
}

const NAG_MAP: Record<MoveClassification, string | null> = {
  brilliant: '!!',
  best: '!',
  excellent: null,
  good: null,
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
};

/**
 * Custom hook managing automated game review generation, review modal, and review banner.
 */
export function useGameReviewSession(options: UseGameReviewSessionOptions): GameReviewSession {
  const { parsedPgn, getEvaluations, setParsedPgn, setCurrentPly, onReviewStarted } = options;
  const { language, translations } = useI18n();

  const [gameReviewData, setGameReviewData] = useState<GameReviewData | null>(null);
  const [isGameReviewModalOpen, setIsGameReviewModalOpen] = useState<boolean>(false);
  const [isGameReviewBannerVisible, setIsGameReviewBannerVisible] = useState<boolean>(false);
  const [isReviewLoading, setIsReviewLoading] = useState<boolean>(false);

  const startGameReview = useCallback(() => {
    if (isReviewLoading) {
      return;
    }
    if (parsedPgn.mainLine.length === 0) {
      if (onReviewStarted) {
        onReviewStarted();
      }
      return;
    }

    setIsReviewLoading(true);
    // Generate off the current render tick so the loading state can paint before
    // the (synchronous) review computation resolves.
    void Promise.resolve()
      .then(() => {
        // 1. Generate full accuracy and move classification analysis
        const review = generateGameReview(
          parsedPgn.mainLine,
          getEvaluations(),
          parsedPgn.initialFen,
          language,
          translations,
        );

        // 2. Map classifications to standard Xiangqi/Chess NAG symbols for move table
        const annotatedMainLine = parsedPgn.mainLine.map((node, idx) => {
          const reviewed = review.reviewedMoves[idx];
          if (!reviewed) return node;

          const nags = [...(node.nags || [])];
          const nag = NAG_MAP[reviewed.classification];
          if (nag && !nags.includes(nag)) {
            nags.push(nag);
          }

          return {
            ...node,
            nags,
            comment: reviewed.explanation ?? node.comment,
          };
        });

        setParsedPgn((prev) => ({
          ...prev,
          mainLine: annotatedMainLine,
        }));

        setGameReviewData(review);
        setCurrentPly(0);
        setIsGameReviewModalOpen(true);
        setIsGameReviewBannerVisible(true);

        if (onReviewStarted) {
          onReviewStarted();
        }
      })
      .catch(() => {
        // Swallow unexpected review errors; `finally` clears the loading flag below.
      })
      .finally(() => {
        setIsReviewLoading(false);
      });
  }, [
    isReviewLoading,
    parsedPgn,
    getEvaluations,
    language,
    translations,
    setParsedPgn,
    setCurrentPly,
    onReviewStarted,
  ]);

  const resetGameReview = useCallback(() => {
    setGameReviewData(null);
    setIsGameReviewModalOpen(false);
    setIsGameReviewBannerVisible(false);
    setIsReviewLoading(false);
  }, []);

  return {
    gameReviewData,
    setGameReviewData,
    isGameReviewModalOpen,
    setIsGameReviewModalOpen,
    isGameReviewBannerVisible,
    setIsGameReviewBannerVisible,
    isReviewLoading,
    startGameReview,
    resetGameReview,
  };
}
