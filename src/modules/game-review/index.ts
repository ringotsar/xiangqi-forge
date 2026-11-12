/**
 * Exposes move-review classification, review state, and review UI components.
 *
 * @remarks
 * Evaluation and classification stay in the review domain layer; React components
 * are presentation surfaces and must not alter Xiangqi rules.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './accuracy';
export * from './GameReviewModal';
export * from './GameReviewBanner';
export * from './useGameReviewSession';
