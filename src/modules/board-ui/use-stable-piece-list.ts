/**
 * Stable DOM order for the board pieces of the current game.
 *
 * @remarks
 * Extracted from `XiangqiBoard.tsx` (issue #347, lot 4). The registry is
 * mutated while the memoised list is computed, exactly as before the
 * extraction: pieces keep a permanent entry sorted strictly by id, so the
 * DOM node order never changes while React reuses the same nodes across
 * moves. Do not "fix" this into an effect without re-proving node identity
 * (see `board-animation.test.ts`).
 *
 * @packageDocumentation
 */
import { useMemo, useRef } from 'react';
import type { Piece } from '@xiangqi-forge/core/xiangqi-core';

/** One registered piece: identity, current coordinates and captured state. */
export interface StablePieceEntry {
  readonly piece: Piece;
  readonly col: number;
  readonly row: number;
  isAlive: boolean;
}

/**
 * Returns every piece of the current game in a permanent, id-sorted order.
 *
 * @param board Current board rows.
 * @returns Registered pieces, captured ones included with `isAlive` false.
 */
export function useStablePieceList(board: (Piece | null)[][]): StablePieceEntry[] {
  const pieceRegistryRef = useRef<Map<string, StablePieceEntry>>(new Map());
  const prevFirstPieceIdRef = useRef<string | null>(null);

  return useMemo(() => {
    const currentOnBoardIds = new Set<string>();
    let firstId: string | null = null;

    for (let r = 0; r < board.length; r++) {
      const row = board[r];
      if (!row) continue;
      for (let c = 0; c < row.length; c++) {
        const piece = row[c];
        if (piece) {
          if (!firstId) firstId = piece.id;
          currentOnBoardIds.add(piece.id);
        }
      }
    }

    // Reset registry if a different game/FEN was loaded
    if (prevFirstPieceIdRef.current && firstId && !pieceRegistryRef.current.has(firstId)) {
      pieceRegistryRef.current.clear();
    }
    prevFirstPieceIdRef.current = firstId;

    // Update active piece coordinates
    for (let r = 0; r < board.length; r++) {
      const row = board[r];
      if (!row) continue;
      for (let c = 0; c < row.length; c++) {
        const piece = row[c];
        if (piece) {
          pieceRegistryRef.current.set(piece.id, { piece, col: c, row: r, isAlive: true });
        }
      }
    }

    // Mark captured pieces
    for (const [id, entry] of pieceRegistryRef.current.entries()) {
      if (!currentOnBoardIds.has(id)) entry.isAlive = false;
    }

    // Return list sorted strictly by piece.id so DOM node order NEVER changes
    return Array.from(pieceRegistryRef.current.values()).sort((a, b) =>
      a.piece.id.localeCompare(b.piece.id),
    );
  }, [board]);
}
