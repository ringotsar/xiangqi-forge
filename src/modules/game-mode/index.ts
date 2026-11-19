/**
 * Exposes game-mode definitions, setup panels, and transition coordination.
 *
 * @remarks
 * Re-exports pure mode definitions, declarative aid visibility, move/ending rules,
 * PGN record builders, and player-display projections from
 * `@xiangqi-forge/core/game-mode` alongside React controllers and web UI panels.
 *
 * @packageDocumentation
 */
export * from '@xiangqi-forge/core/game-mode';
export * from './usePlayerDisplay';
export * from './GameModeSelector';
export * from './InterruptGameModal';
export * from './ResignConfirmModal';
export * from './HumanVsHumanLocalPanel';
export * from './LabAnalysisPanel';
export * from './useGameModeController';
