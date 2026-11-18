/**
 * Exposes pure game-catalogue contracts, search/filter logic, and sample-game adaptation.
 *
 * @remarks
 * Keeps catalogue query logic independent of platform storage, UI, and embedded
 * editorial datasets whose provenance is tracked separately (`docs/architecture/provenance.md`).
 *
 * @packageDocumentation
 */
export * from './types';
export * from './catalog';
