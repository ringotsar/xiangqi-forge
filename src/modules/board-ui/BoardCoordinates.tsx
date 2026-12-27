/**
 * Renders board row and column labels above the pieces without handling input.
 *
 * @packageDocumentation
 */
import { memo } from 'react';
import type { BoardTheme } from './types';

interface BoardCoordinatesProps {
  width: number;
  height: number;
  marginX: number;
  cellSize: number;
  isFlipped: boolean;
  boardTheme: BoardTheme;
  posToCoords: (col: number, row: number) => { x: number; y: number };
}

/** Keeps row/column labels and E2E coordinate selectors in one SVG layer. Memoized like `BoardGrid`. */
export const BoardCoordinates = memo(function BoardCoordinates({
  width,
  height,
  marginX,
  cellSize,
  isFlipped,
  boardTheme,
  posToCoords,
}: BoardCoordinatesProps) {
  return (
    <g data-testid="board-coordinates" className="pointer-events-none select-none">
      {/* Column Coordinates (1 to 9) Top and Bottom Margins */}
      {Array.from({ length: 9 }).map((_, c) => {
        const x = marginX + c * cellSize;
        const topY = 35;
        const bottomY = height - 29;
        const labelBottom = isFlipped ? 9 - c : c + 1;
        const labelTop = isFlipped ? c + 1 : 9 - c;
        return (
          <g
            key={`coord_col_${c}`}
            data-testid={`coord-col-${c}`}
            className="text-xs font-semibold select-none"
            fill={boardTheme.coordColor}
            opacity="0.9"
          >
            <text
              x={x}
              y={bottomY}
              textAnchor="middle"
              fontSize={boardTheme.isChildDrawing ? '13' : '12'}
              fontFamily={
                boardTheme.isChildDrawing
                  ? '"Comic Sans MS", "Chalkboard SE", sans-serif'
                  : undefined
              }
              fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
            >
              {labelBottom}
            </text>
            <text
              x={x}
              y={topY}
              textAnchor="middle"
              fontSize={boardTheme.isChildDrawing ? '13' : '12'}
              fontFamily={
                boardTheme.isChildDrawing
                  ? '"Comic Sans MS", "Chalkboard SE", sans-serif'
                  : undefined
              }
              fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
            >
              {labelTop}
            </text>
          </g>
        );
      })}

      {/* Row Coordinates (1 to 10) Left and Right Margins */}
      {Array.from({ length: 10 }).map((_, r) => {
        const coords = posToCoords(0, r);
        // In Xiangqi / UCI: row 0 (Red's baseline) is rank 1, row 9 (Black's baseline) is rank 10
        const label = r + 1;
        const leftX = 31;
        const rightX = width - 31;
        return (
          <g
            key={`coord_row_${r}`}
            data-testid={`coord-row-${r}`}
            className="text-xs font-semibold select-none"
            fill={boardTheme.coordColor}
            opacity="0.9"
          >
            <text
              x={leftX}
              y={coords.y + 4}
              textAnchor="middle"
              fontSize={boardTheme.isChildDrawing ? '13' : '12'}
              fontFamily={
                boardTheme.isChildDrawing
                  ? '"Comic Sans MS", "Chalkboard SE", sans-serif'
                  : undefined
              }
              fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
            >
              {label}
            </text>
            <text
              x={rightX}
              y={coords.y + 4}
              textAnchor="middle"
              fontSize={boardTheme.isChildDrawing ? '13' : '12'}
              fontFamily={
                boardTheme.isChildDrawing
                  ? '"Comic Sans MS", "Chalkboard SE", sans-serif'
                  : undefined
              }
              fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
            >
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
});
