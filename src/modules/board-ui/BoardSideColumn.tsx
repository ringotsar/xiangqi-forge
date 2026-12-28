/**
 * Right-hand column holding both player compartments beside the board in
 * side layout (height-limited landscape), with optional workspace content
 * (mobile action rail, compact eval strip) between them: on landscape
 * phones everything that is not the board shares this single column
 * (user capture, 2026-12-28). The top camp sits at the board's top edge,
 * the bottom camp at its bottom edge.
 *
 * @packageDocumentation
 */
import type { ReactNode } from 'react';

/** Props of {@link BoardSideColumn}. */
export interface BoardSideColumnProps {
  /** Top camp compartment element. */
  top: ReactNode;
  /** Bottom camp compartment element. */
  bottom: ReactNode;
  /** Optional middle content (workspace rail) between the compartments. */
  children?: ReactNode | undefined;
}

/** Renders the side-layout compartments column beside the board. */
export function BoardSideColumn({ top, bottom, children }: BoardSideColumnProps) {
  return (
    <div
      data-testid="player-compartments-side"
      className="flex w-64 shrink-0 flex-col justify-between gap-2"
    >
      {top}
      {children && <div className="flex min-h-0 flex-col gap-2">{children}</div>}
      {bottom}
    </div>
  );
}
