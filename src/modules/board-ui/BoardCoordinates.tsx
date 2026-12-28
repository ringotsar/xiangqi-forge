/**
 * Renders board row and column labels in HTML gutters around the board SVG.
 *
 * @remarks
 * Since PMB-03 (decision D1 = B) the labels live OUTSIDE the SVG: the picture
 * margin shrank from 68 to 36 units, which only hosts the grid and pieces,
 * while every number (files 1–9 top edge and bottom edge, ranks 1–10 on the
 * left only since the 2026-12-28 user correction removed the right-hand
 * ranks and their gutter) is HTML positioned by percentage of the neighbouring SVG
 * edge, so alignment survives any render size without measuring. The gutters
 * are decorative for assistive tech (`aria-hidden`): the intersection buttons
 * remain the accessible board representation. Legacy `data-testid`s are
 * preserved on the top files (`coord-col-<c>`) and left ranks
 * (`coord-row-<r>`); the bottom file copies get the `-bottom` suffix.
 *
 * @packageDocumentation
 */
import { memo, type CSSProperties, type ReactNode } from 'react';
import type { BoardTheme } from './types';

interface BoardCoordinatesProps {
  width: number;
  height: number;
  marginX: number;
  cellSize: number;
  boardTheme: BoardTheme;
  posToCoords: (col: number, row: number) => { x: number; y: number };
  /** When false, renders the bare board block with no gutters (numbers hidden). */
  enabled?: boolean;
  /** The board SVG cell content, centred between the gutters. */
  children?: ReactNode;
}

const FILES_GUTTER_CLASS = 'relative h-4 opacity-90 sm:h-[18px]';
const RANKS_GUTTER_CLASS = 'relative w-4 opacity-90 sm:w-5';
const NUMBER_BASE_CLASS =
  'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[11px] leading-none whitespace-nowrap select-none sm:text-xs';

/** Keeps row/column labels and E2E coordinate selectors in HTML gutters. Memoized like `BoardGrid`. */
export const BoardCoordinates = memo(function BoardCoordinates({
  width,
  height,
  marginX,
  cellSize,
  boardTheme,
  posToCoords,
  enabled = true,
  children,
}: BoardCoordinatesProps) {
  if (!enabled) {
    return <div className="board-block relative mx-auto w-full select-none">{children}</div>;
  }

  const numberStyle: CSSProperties = {
    color: boardTheme.coordColor,
    ...(boardTheme.isChildDrawing
      ? { fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }
      : undefined),
  };
  const numberClass = `${NUMBER_BASE_CLASS} ${boardTheme.isChildDrawing ? 'font-black' : 'font-semibold'}`;

  const fileNumbers = (side: 'top' | 'bottom') =>
    Array.from({ length: 9 }).map((_, c) => {
      // Screen column c runs left-to-right. File numbers are PLAYER-RELATIVE
      // (WXF, as in the move history): the edge player numbers files from
      // their own right, so the top edge reads 1->9 and the bottom edge 9->1
      // left-to-right in both perspectives (the flip swaps both the edge
      // player and the column mapping, which cancel out). This matches
      // `getWxfCol` in the core: e.g. Red's H2+3 horse sits under the bottom
      // "2". The 2026-12-28 equalisation (same number top/bottom) was wrong
      // for notation and is superseded by this regression fix.
      const label = side === 'top' ? c + 1 : 9 - c;
      return (
        <span
          key={`coord_${side}_${c}`}
          data-testid={side === 'top' ? `coord-col-${c}` : `coord-col-bottom-${c}`}
          className={`${numberClass} top-1/2`}
          style={{ ...numberStyle, left: `${((marginX + c * cellSize) / width) * 100}%` }}
        >
          {label}
        </span>
      );
    });

  // Left ranks only: the right-hand rank numbers (and gutter) were removed
  // by explicit user request on 2026-12-28.
  const rankNumbers = () =>
    Array.from({ length: 10 }).map((_, r) => {
      const coords = posToCoords(0, r);
      // In Xiangqi / UCI: row 0 (Red's baseline) is rank 1, row 9 (Black's baseline) is rank 10
      return (
        <span
          key={`coord_${r}`}
          data-testid={`coord-row-${r}`}
          className={numberClass}
          style={{ ...numberStyle, top: `${(coords.y / height) * 100}%`, left: '50%' }}
        >
          {r + 1}
        </span>
      );
    });

  return (
    <div
      data-testid="board-coordinates"
      className="board-block relative mx-auto grid w-full select-none"
      style={{ gridTemplateColumns: 'auto minmax(0,1fr)' }}
    >
      <span aria-hidden="true" />
      <div data-testid="board-coord-files-top" aria-hidden="true" className={FILES_GUTTER_CLASS}>
        {fileNumbers('top')}
      </div>
      <div data-testid="board-coord-ranks-left" aria-hidden="true" className={RANKS_GUTTER_CLASS}>
        {rankNumbers()}
      </div>
      <div className="min-w-0">{children}</div>
      <span aria-hidden="true" />
      <div data-testid="board-coord-files-bottom" aria-hidden="true" className={FILES_GUTTER_CLASS}>
        {fileNumbers('bottom')}
      </div>
    </div>
  );
});
