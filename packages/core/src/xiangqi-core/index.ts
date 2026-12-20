/**
 * Exposes the pure, platform-independent Xiangqi rules, board, material, FEN, and game model.
 *
 * @remarks
 * Strictly framework-agnostic: contains no React, DOM, Web Worker, storage, audio,
 * or network dependencies so web, native mobile, and Node test suites share one
 * source of truth.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './constants';
export * from './material';
export * from './coordinates';
export {
  boardToFen,
  cloneBoard,
  createEmptyBoard,
  findKing,
  isAcrossRiver,
  isInPalace,
  isInsideBoard,
  parseFen,
} from './board';
export * from './rules';
export * from './termination';
export * from './repetition';
export * from './game';
