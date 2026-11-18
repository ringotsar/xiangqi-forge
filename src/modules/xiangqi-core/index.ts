/**
 * Exposes the public Xiangqi rules, board, material, notation, and game-session API.
 *
 * @remarks
 * Re-exports pure domain logic from `@xiangqi-forge/core/xiangqi-core` together
 * with the stateful React replay/selection session hook.
 *
 * @packageDocumentation
 */
export * from '@xiangqi-forge/core/xiangqi-core';
export * from './useXiangqiGameSession';
