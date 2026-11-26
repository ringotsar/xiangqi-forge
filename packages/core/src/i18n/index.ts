/**
 * Exposes platform-independent i18n types, 8-language dictionaries, startup language
 * resolution, sub-catalog loaders, and locale-aware number/score formatters.
 *
 * @remarks
 * Pure TypeScript with zero React, DOM, SVG, storage, or bundler-specific imports so
 * Vite (web) and Metro (React Native) consume the same dictionaries directly.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './language-detection';
export * from './translations';
export * from './formatters';
export * from './subcatalog';
