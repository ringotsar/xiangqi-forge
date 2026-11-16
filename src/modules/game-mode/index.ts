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
export * from './game-flow';
export * from './game-records';
export * from './bot-move';
export * from './opponent-choice';
export * from './analysis-aids';
export * from './player-display';
export * from './usePlayerDisplay';
export * from './GameModeSelector';
export * from './InterruptGameModal';
export * from './HumanVsHumanLocalPanel';
export * from './LabAnalysisPanel';
export * from './useGameModeController';
