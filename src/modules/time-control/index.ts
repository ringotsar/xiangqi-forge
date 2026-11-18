/**
 * Exposes time-control models, clock state hook, and time-control configuration UI.
 *
 * @remarks
 * Re-exports the pure deterministic clock from `@xiangqi-forge/core/time-control`
 * alongside the web timer hook and React panel.
 *
 * @packageDocumentation
 */
export * from '@xiangqi-forge/core/time-control';
export * from './useGameClock';
export * from './TimeControlPanel';
