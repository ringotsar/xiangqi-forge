/**
 * Exposes language types, dictionaries, flags, context, and locale formatters.
 *
 * @remarks
 * UI consumers import this public surface; dictionary content stays centralized
 * and language persistence is managed by the context provider.
 *
 * @packageDocumentation
 */
export * from './types';
export * from './flags';
export * from './translations';
export * from './i18n-context';
export * from './formatters';

