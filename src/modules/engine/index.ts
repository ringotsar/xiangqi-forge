/**
 * Exposes the typed engine service, parsers, settings, and evaluation contracts.
 *
 * @remarks
 * Callers should use this barrel rather than depending on worker implementation
 * details; the worker boundary and graceful fallback remain inside the engine module.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './parser';
export * from './fallback-evaluator';
export * from './engine-service';
export * from './settings';
export * from './elo-estimator';
export * from './analysis-display';
export * from './opponent-level';
export * from './opponent-engine';
export * from './uci-debug-log';
export * from './useEngineAnalysis';
