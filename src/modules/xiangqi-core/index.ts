/**
 * Exposes the public Xiangqi rules, board, notation, and game-session API.
 *
 * @remarks
 * Consumers import through this barrel; pure domain exports must remain free of
 * browser and UI dependencies except for the explicitly stateful session hook.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './termination';
export * from './constants';
export * from './board';
export * from './coordinates';
export * from './rules';
export * from './game';
export * from './useXiangqiGameSession';
