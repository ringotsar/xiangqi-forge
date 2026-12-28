/**
 * Renders board row and column labels in HTML gutters around the board SVG.
 *
 * @remarks
 * Since PMB-03 (decision D1 = B) the labels live OUTSIDE the SVG: the picture
 * margin shrank from 68 to 36 units, which only hosts the grid and pieces,
 * while every number (files 1–9 top and bottom, ranks 1–10 left and right)
 * is HTML positioned by percentage of the neighbouring SVG edge, so
 * alignment survives any render size without measuring. The gutters are
 * decorative for assistive tech (`aria-hidden`): the intersection buttons
 * remain the accessible board representation. Legacy `data-testid`s are
 * preserved on the top files (`coord-col-<c>`) and left ranks
 * (`coord-row-<r>`); the bottom/right copies get `-bottom`/`-right` suffixes.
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
  isFlipped: boolean;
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
  isFlipped,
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
      // Screen column c runs left-to-right. The label identifies the board
      // file, so the SAME number is repeated at top and bottom of a column
      // (user bug report, 2026-12-28); the sequence only mirrors with the
      // board perspective, as the piece positions do.
      const label = isFlipped ? 9 - c : c + 1;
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

  const rankNumbers = (side: 'left' | 'right') =>
    Array.from({ length: 10 }).map((_, r) => {
      const coords = posToCoords(0, r);
      // In Xiangqi / UCI: row 0 (Red's baseline) is rank 1, row 9 (Black's baseline) is rank 10
      return (
        <span
          key={`coord_${side}_${r}`}
          data-testid={side === 'left' ? `coord-row-${r}` : `coord-row-right-${r}`}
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
      style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto' }}
    >
      <span aria-hidden="true" />
      <div data-testid="board-coord-files-top" aria-hidden="true" className={FILES_GUTTER_CLASS}>
        {fileNumbers('top')}
      </div>
      <span aria-hidden="true" />
      <div data-testid="board-coord-ranks-left" aria-hidden="true" className={RANKS_GUTTER_CLASS}>
        {rankNumbers('left')}
      </div>
      <div className="min-w-0">{children}</div>
      <div data-testid="board-coord-ranks-right" aria-hidden="true" className={RANKS_GUTTER_CLASS}>
        {rankNumbers('right')}
      </div>
      <span aria-hidden="true" />
      <div data-testid="board-coord-files-bottom" aria-hidden="true" className={FILES_GUTTER_CLASS}>
        {fileNumbers('bottom')}
      </div>
      <span aria-hidden="true" />
    </div>
  );
});
