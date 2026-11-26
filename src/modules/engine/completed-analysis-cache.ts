/**
 * Memory of the final evaluations of analyses that ran to their own limit.
 *
 * @remarks
 * Owned by `engine-service.ts`, which decides what is admitted, reads entries
 * back and clears the list on settings changes; this module only holds the
 * entries. Keeping the eviction rule here keeps the capacity guarantee in one
 * place.
 *
 * @packageDocumentation
 */
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';

/**
 * Number of completed analyses remembered so that `EngineService.evaluate` does
 * not search those positions again.
 *
 * @remarks
 * One entry per position, each holding one {@link EngineEvaluation} (a few
 * kilobytes with its principal variations). When the limit is reached the oldest
 * entry is dropped, and that position is simply searched again on its next visit.
 */
export const COMPLETED_ANALYSIS_CAPACITY = 2000;

/** Completed analyses by FEN, oldest first. */
export class CompletedAnalysisCache {
  private readonly entries = new Map<string, EngineEvaluation>();

  /** The remembered final evaluation of `fen`, if it was admitted. */
  get(fen: string): EngineEvaluation | undefined {
    return this.entries.get(fen);
  }

  /**
   * Remembers `evaluation` as the final state of its position, dropping the
   * oldest entry when the cache is full.
   */
  remember(evaluation: EngineEvaluation): void {
    if (!this.entries.has(evaluation.fen) && this.entries.size >= COMPLETED_ANALYSIS_CAPACITY) {
      const oldest = this.entries.keys().next();
      if (!oldest.done) this.entries.delete(oldest.value);
    }
    this.entries.set(evaluation.fen, evaluation);
  }

  /** Forgets everything: the entries answer to settings that no longer hold. */
  clear(): void {
    this.entries.clear();
  }
}
