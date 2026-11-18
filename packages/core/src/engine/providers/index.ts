/**
 * Exposes remote analysis providers, their shared evaluation assembler, and contracts.
 *
 * @remarks
 * Uses only portable WHATWG `fetch`, `AbortController`, and `URL` primitives validated
 * through `safe-url.ts`; local worker/native UCI transports remain platform-specific.
 *
 * @packageDocumentation
 */
export * from './analysis-provider';
export * from './provider-evaluation';
export * from './chess-db-response';
export * from './chess-db-provider';
export * from './remote-api-provider';
