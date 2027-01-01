/**
 * Single source of truth tracking alignment between the target design system
 * (future redesign reference) and the current application implementation.
 *
 * @remarks
 * Per `ADR-030`, target visuals are never downgraded to match older
 * application screens. Each entry explicitly classifies whether it is:
 * - `'aligned'`: 1:1 shared reuse from `@xiangqi-forge/*`.
 * - `'partial'`: shared primitive reused with documented visual/API gaps.
 * - `'target'`: target redesign spec preserved under `apps/design-system/src/targets/`.
 *
 * @packageDocumentation
 */

import { PARITY_ENTRIES_EARLY } from './parity-entries-early';
import { PARITY_ENTRIES_LATE } from './parity-entries-late';

/** Three-tier sharing classification between charter target and current app. */
export type ParityStatus = 'aligned' | 'partial' | 'target';

/** One tracked design-system entry and its corresponding application files. */
export interface ParityEntry {
  /** HTML anchor matching the charter section or component sheet (`#comp-*`, `#echiquier`). */
  readonly id: string;
  /** Numbered section identifier (e.g. `6.4`, `6.6`). */
  readonly section: string;
  /** French display title shown in the charter and governance table. */
  readonly title: string;
  /** Current sharing status between the charter and the game application. */
  readonly status: ParityStatus;
  /** Repository-relative paths of the corresponding app/package files. */
  readonly appFiles: readonly string[];
  /** Shared workspace package when reused directly by both apps. */
  readonly sharedPackage?: string;
  /** Explicit divergences kept open for the future app redesign. */
  readonly divergences: readonly string[];
}

/**
 * Complete parity catalog for §6.4 (`#echiquier`) and component sheets §6.6–§6.31.
 * Every path in `appFiles` is verified to exist on disk by unit tests.
 *
 * @remarks
 * Entries live in `parity-entries-early.ts` (§6.4–§6.19) and
 * `parity-entries-late.ts` (§6.20–§6.31) (issue #347, lot 11).
 */
export const PARITY_REGISTRY: readonly ParityEntry[] = [
  ...PARITY_ENTRIES_EARLY,
  ...PARITY_ENTRIES_LATE,
];

/**
 * Returns the parity status registered for `id` (`#comp-*`, `#echiquier`).
 *
 * @remarks
 * This registry is the single source of truth: component sheets derive their badge from
 * here instead of repeating a hard-coded `parity` prop that can drift from the governance
 * table. An unknown `id` is a programming error, so this throws rather than guessing.
 */
export function parityStatusForId(id: string): ParityStatus {
  const entry = PARITY_REGISTRY.find((candidate) => candidate.id === id);
  if (!entry) {
    throw new Error(`Unknown parity registry entry: ${id}`);
  }
  return entry.status;
}
