/**
 * Exposes platform-independent i18n types, language metadata, the default dictionary and
 * the per-language loaders, startup language resolution, sub-catalog loaders, and
 * locale-aware number/score formatters.
 *
 * @remarks
 * Pure TypeScript with zero React, DOM, SVG, storage, or bundler-specific imports so
 * Vite (web) and Metro (React Native) consume the same dictionaries directly. The eight
 * dictionaries are **not** aggregated here: importing the barrel costs one dictionary,
 * not eight. `@xiangqi-forge/core/i18n/dictionaries` is the subpath that still exposes
 * all of them at once, for tests and for hosts without code splitting.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './language-detection';
export * from './translations';
export * from './dictionary-loaders';
export * from './formatters';
export * from './subcatalog';
