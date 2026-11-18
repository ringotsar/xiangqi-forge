/**
 * Exposes the typed engine service, parsers, settings, storage, and evaluation contracts.
 *
 * @remarks
 * Re-exports pure UCI decoding, schemas, URL validation, fallback evaluation, and remote
 * providers from `@xiangqi-forge/core/engine` alongside web worker orchestration,
 * `localStorage` persistence, and the React analysis hook.
 *
 * @packageDocumentation
 */
export * from '@xiangqi-forge/core/engine';
export * from './settings-storage';
export * from './engine-service';
export * from './opponent-engine';
export * from './uci-debug-log';
export * from './useEngineAnalysis';
