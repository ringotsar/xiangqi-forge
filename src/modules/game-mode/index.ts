/**
 * Exposes game-mode definitions, setup panels, and transition coordination.
 *
 * @remarks
 * Consumers use this barrel for mode-related UI and state; Xiangqi move rules
 * remain in the core module.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './constants';
export * from './GameModeSelector';
export * from './InterruptGameModal';
export * from './PlayVsPlayerPanel';
export * from './useGameModeController';
