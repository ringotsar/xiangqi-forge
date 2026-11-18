/**
 * Exposes move-review classification, review state, and review UI components.
 *
 * @remarks
 * Re-exports pure move classification, accuracy scoring, and structured explanation
 * contracts from `@xiangqi-forge/core/game-review` alongside the React hook and web UI.
 *
 * @packageDocumentation
 */
export * from '@xiangqi-forge/core/game-review';
export * from './GameReviewModal';
export * from './GameReviewBanner';
export * from './useGameReviewSession';
