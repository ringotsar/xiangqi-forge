/**
 * Renders board background, grid, river, palaces and cross markers inside the shared SVG.
 *
 * @remarks
 * Purely presentational. Its fragment preserves the SVG element order and the
 * parent board owns the shared filters, pointer layers and piece rendering.
 *
 * @packageDocumentation
 */
import { memo } from 'react';
import type { BoardTheme } from './types';
import { ChildDrawingDoodles, ChildDrawingRiver, getHandDrawnLinePath } from './board-drawing';
import {
  CrossMarker,
  STAR_POINTS,
  palaceDiagonalLines,
  type PosToCoords,
} from './board-grid-markings';
import { ChildDrawingChateaux, ChildGridOuterBorders } from './child-drawing-grid';

interface BoardGridProps {
  boardTheme: BoardTheme;
  width: number;
  height: number;
  marginX: number;
  posToCoords: PosToCoords;
}

/**
 * Provides the inert board layers below highlights and pieces.
 *
 * @remarks
 * Memoized: theme and geometry props are referentially stable, so the grid
 * (lines, river, palaces, markers) is drawn once per board configuration
 * instead of on every clock tick or drag frame.
 */
export const BoardGrid = memo(function BoardGrid({
  boardTheme,
  width,
  height,
  marginX,
  posToCoords,
}: BoardGridProps) {
  // Nine Palaces diagonals
  const redPalaceLines = palaceDiagonalLines(posToCoords, 'red');
  const blackPalaceLines = palaceDiagonalLines(posToCoords, 'black');

  return (
    <>
      {/* Board Background */}
      <rect x="0" y="0" width={width} height={height} fill="url(#boardWoodGradient)" rx="12" />

      {/* Outer Frame (Traditional wood boards only) */}
      {!boardTheme.isChildDrawing && (
        <>
          <rect
            x="12"
            y="12"
            width={width - 24}
            height={height - 24}
            fill="none"
            stroke={boardTheme.boardBorder}
            strokeWidth="3.5"
            rx="8"
          />
          <rect
            x="18"
            y="18"
            width={width - 36}
            height={height - 36}
            fill="none"
            stroke={boardTheme.borderTrim || boardTheme.boardBorder}
            strokeWidth="1"
            rx="6"
          />
        </>
      )}

      {/* Child Drawing Board Margin Doodles */}
      {boardTheme.isChildDrawing && <ChildDrawingDoodles width={width} marginX={marginX} />}

      {/* Horizontal Traverse Lines (10 lines) */}
      {Array.from({ length: 10 }).map((_, r) => {
        const left = posToCoords(0, r);
        const right = posToCoords(8, r);

        if (boardTheme.isChildDrawing) {
          // Rows 0 and 9 are the outer borders on which pieces sit,
          // handled with the thick double border (blue doubled by red)!
          if (r === 0 || r === 9) {
            return null;
          }
          const markerColor = r <= 4 ? '#dc2626' : '#2563eb';
          return (
            <path
              key={`row_${r}`}
              d={getHandDrawnLinePath(left.x, left.y, right.x, right.y, r * 17 + 5)}
              stroke={markerColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              filter="url(#handDrawnFilter)"
            />
          );
        }

        return (
          <line
            key={`row_${r}`}
            x1={left.x}
            y1={left.y}
            x2={right.x}
            y2={right.y}
            stroke={boardTheme.gridLine}
            strokeWidth="1.5"
          />
        );
      })}

      {/* Vertical Column Lines (9 columns) */}
      {Array.from({ length: 9 }).map((_, c) => {
        // Border columns (0 and 8) cross the river
        if (c === 0 || c === 8) {
          if (boardTheme.isChildDrawing) {
            // Cols 0 and 8 are the outer borders on which pieces sit,
            // handled with the thick double border (blue doubled by red)!
            return null;
          }

          const top = posToCoords(c, 9);
          const bottom = posToCoords(c, 0);

          return (
            <line
              key={`col_${c}`}
              x1={top.x}
              y1={top.y}
              x2={bottom.x}
              y2={bottom.y}
              stroke={boardTheme.gridLine}
              strokeWidth="1.5"
            />
          );
        }

        // Inner columns: broken at the river (row 4 to 5)
        const southBank = posToCoords(c, 4);
        const southBottom = posToCoords(c, 0);
        const northBank = posToCoords(c, 5);
        const northTop = posToCoords(c, 9);

        if (boardTheme.isChildDrawing) {
          return (
            <g key={`col_${c}`} filter="url(#handDrawnFilter)">
              <path
                d={getHandDrawnLinePath(
                  southBottom.x,
                  southBottom.y,
                  southBank.x,
                  southBank.y,
                  c * 29 + 7,
                )}
                stroke="#dc2626"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={getHandDrawnLinePath(
                  northBank.x,
                  northBank.y,
                  northTop.x,
                  northTop.y,
                  c * 29 + 11,
                )}
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          );
        }

        return (
          <g key={`col_${c}`}>
            <line
              x1={southBottom.x}
              y1={southBottom.y}
              x2={southBank.x}
              y2={southBank.y}
              stroke={boardTheme.gridLine}
              strokeWidth="1.5"
            />
            <line
              x1={northBank.x}
              y1={northBank.y}
              x2={northTop.x}
              y2={northTop.y}
              stroke={boardTheme.gridLine}
              strokeWidth="1.5"
            />
          </g>
        );
      })}

      {/* Child Drawing: Bordures externes de la grille sur lesquelles reposent les pièces au début */}
      {boardTheme.isChildDrawing && <ChildGridOuterBorders posToCoords={posToCoords} />}

      {/* River (楚河 漢界 or custom) */}
      {(() => {
        const row4Y = posToCoords(0, 4).y;
        const row5Y = posToCoords(0, 5).y;
        const riverMidY = (row4Y + row5Y) / 2;
        const col2X = posToCoords(2, 4).x;
        const col6X = posToCoords(6, 4).x;
        const centerX = (col2X + col6X) / 2;

        const riverLeft = boardTheme.riverLabel?.left ?? '楚 河';
        const riverRight = boardTheme.riverLabel?.right ?? '漢 界';

        if (boardTheme.isChildDrawing) {
          return (
            <ChildDrawingRiver
              centerX={centerX}
              riverMidY={riverMidY}
              col2X={col2X}
              col6X={col6X}
              marginX={marginX}
              width={width}
            />
          );
        }

        return (
          <g className="select-none font-chinese pointer-events-none" opacity="0.85">
            <text
              x={col2X}
              y={riverMidY + 7}
              textAnchor="middle"
              fontSize="22"
              fontWeight="700"
              fill={boardTheme.riverText}
              letterSpacing={riverLeft.length <= 3 ? '12' : '4'}
            >
              {riverLeft}
            </text>
            <text
              x={col6X}
              y={riverMidY + 7}
              textAnchor="middle"
              fontSize="22"
              fontWeight="700"
              fill={boardTheme.riverText}
              letterSpacing={riverRight.length <= 3 ? '12' : '4'}
            >
              {riverRight}
            </text>
          </g>
        );
      })()}

      {/* Nine Palaces Diagonals & Multi-Colored Castle ("Le château") */}
      {boardTheme.isChildDrawing ? (
        <ChildDrawingChateaux posToCoords={posToCoords} />
      ) : (
        <>
          {redPalaceLines.map((line, idx) => (
            <line
              key={`red_palace_${idx}`}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={boardTheme.palaceLine}
              strokeWidth="1.5"
            />
          ))}
          {blackPalaceLines.map((line, idx) => (
            <line
              key={`black_palace_${idx}`}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={boardTheme.palaceLine}
              strokeWidth="1.5"
            />
          ))}
        </>
      )}

      {/* Star / Cross Markers */}
      {STAR_POINTS.map((pt) => (
        <CrossMarker
          key={`marker_${pt.col}_${pt.row}`}
          col={pt.col}
          row={pt.row}
          corners={pt.corners}
          posToCoords={posToCoords}
          stroke={boardTheme.markerColor || boardTheme.gridLine}
        />
      ))}
    </>
  );
});
