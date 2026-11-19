/**
 * Exposes pure UCI decoding, evaluation assembly, settings schemas, URL sanitization,
 * fallback evaluation, Elo estimation, bot move sampling, and remote providers.
 *
 * @remarks
 * Contains no Web Worker, DOM, React, or `localStorage` dependencies so web and native
 * engine coordinators share the exact same UCI logic and security perimeters.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './safe-url';
export * from './settings';
export * from './parser';
export * from './uci-evaluation';
export * from './fallback-evaluator';
export * from './elo-estimator';
export * from './analysis-display';
export * from './opponent-level';
export * from './providers';
export * from './local-engine-names';
