/**
 * Exposes pure game-mode contracts, declarative analysis-aid visibility, move/ending
 * rules, bot move/draw decisions, PGN record factories, and player-display projections.
 *
 * @remarks
 * Free of React, DOM, storage, audio, and UI dependencies so web and native controllers
 * share identical match lifecycle semantics.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './constants';
export * from './app-screen';
export * from './analysis-aids';
export * from './opponent-choice';
export * from './bot-move';
export * from './game-flow';
export * from './game-records';
export * from './player-display';
export * from './human-vs-bot-snapshot';
export * from './simulation-setup';
