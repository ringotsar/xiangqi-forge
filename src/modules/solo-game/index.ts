/**
 * Exposes bot-game configuration types, setup UI, and result presentation.
 *
 * @remarks
 * Re-exports pure difficulty presets, personas, and termination contracts from
 * `@xiangqi-forge/core/solo-game` alongside the web panels and modals.
 *
 * @packageDocumentation
 */
export * from '@xiangqi-forge/core/solo-game';
export * from './SoloGamePanel';
export * from './GameOverModal';
export * from './CustomDifficultyModal';
