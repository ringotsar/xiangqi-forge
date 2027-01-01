/**
 * Per-camp latch of which motor supplied the bot's last played move.
 *
 * @remarks
 * Extracted from `opponent-engine.ts` (issue #356, lot 8). One latch per
 * camp, so in `botVsBot` a single degraded bot does not redden the other
 * camp's badge — kept as an extensible status (`ok` | `fallback` | `rust`)
 * rather than a boolean, so the future Rust engine joins without an API
 * change. Latched across turns on purpose: after a worker failure the slot
 * is discarded and the next turn retries a fresh worker, which can take
 * seconds (load timeout) before failing again. Colouring the thinking
 * indicators from this latch keeps the red fallback colour visible for the
 * whole retry instead of flashing it for the fraction of a second the
 * fallback itself computes. It returns to the worker's kind as soon as a
 * handshake completes (`uciok` → `readyok`) or a worker move plays.
 *
 * @packageDocumentation
 */
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { OpponentEngineKind } from './opponent-engine.shared';

/** Listener notified with the camp and its new kind on every latch change. */
export type MoveEngineKindListener = (color: PieceColor, kind: OpponentEngineKind) => void;

/**
 * Remembers which motor supplied each camp's last played move and notifies
 * subscribers when it changes.
 */
export class MoveEngineKindLatch {
  private latch: Record<PieceColor, OpponentEngineKind> = { red: 'ok', black: 'ok' };
  private readonly listeners = new Set<MoveEngineKindListener>();

  /**
   * Tells which motor supplied one camp's last played move.
   *
   * @param color Camp whose bot move is being reported.
   * @returns `'ok'` for a standard worker, `'fallback'` from the moment a
   * fallback move settles until a worker handshake succeeds or a worker
   * move is played, and `'rust'` once the future Rust engine produces moves.
   */
  public lastMoveEngineKind(color: PieceColor): OpponentEngineKind {
    return this.latch[color];
  }

  /**
   * Subscribes to changes of {@link MoveEngineKindLatch.lastMoveEngineKind}.
   *
   * @param listener Called with the camp and its new kind on every latch change.
   * @returns Unsubscribe function.
   */
  public onMoveEngineKindChange(listener: MoveEngineKindListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Records which motor supplied one camp's last played move and notifies
   * subscribers, unless the kind is unchanged.
   *
   * @param color Camp whose bot move is being reported.
   * @param kind Motor that supplied the move.
   */
  public setMoveEngineKind(color: PieceColor, kind: OpponentEngineKind): void {
    if (this.latch[color] === kind) return;
    this.latch[color] = kind;
    for (const listener of this.listeners) listener(color, kind);
  }

  /**
   * Clears both camps' latched kinds back to `'ok'`.
   *
   * @remarks
   * Called when a match ends and its worker is released, so the next match
   * starts green instead of inheriting the previous match's fallback colour
   * until the first successful handshake of the new game.
   */
  public resetMoveEngineKinds(): void {
    this.setMoveEngineKind('red', 'ok');
    this.setMoveEngineKind('black', 'ok');
  }
}
