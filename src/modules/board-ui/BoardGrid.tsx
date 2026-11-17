/**
 * Renders board background, grid, river, palaces and cross markers inside the shared SVG.
 *
 * @remarks
 * Purely presentational. Its fragment preserves the SVG element order and the
 * parent board owns the shared filters, pointer layers and piece rendering.
 *
 * @packageDocumentation
 */
import { useMemo } from 'react';
import type { BoardTheme } from './types';
import { ChildDrawingDoodles, ChildDrawingRiver, getHandDrawnLinePath } from './board-drawing';

interface BoardGridProps {
  boardTheme: BoardTheme;
  width: number;
  height: number;
  marginX: number;
  posToCoords: (col: number, row: number) => { x: number; y: number };
}

/** Provides the inert board layers below highlights and pieces. */
export function BoardGrid({ boardTheme, width, height, marginX, posToCoords }: BoardGridProps) {
  // Cross-markers corner drawings
  const renderCrossMarker = (col: number, row: number, corners: ('tl' | 'tr' | 'bl' | 'br')[]) => {
    const { x, y } = posToCoords(col, row);
    const d = 4;
    const len = 7;
    const stroke = boardTheme.markerColor || boardTheme.gridLine;

    return (
      <g key={`marker_${col}_${row}`}>
        {corners.includes('tl') && (
          <path
            d={`M ${x - d - len} ${y - d} H ${x - d} V ${y - d - len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
        {corners.includes('tr') && (
          <path
            d={`M ${x + d + len} ${y - d} H ${x + d} V ${y - d - len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
        {corners.includes('bl') && (
          <path
            d={`M ${x - d - len} ${y + d} H ${x - d} V ${y + d + len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
        {corners.includes('br') && (
          <path
            d={`M ${x + d + len} ${y + d} H ${x + d} V ${y + d + len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
      </g>
    );
  };

  // Cross markers definition
  const starPoints: { col: number; row: number; corners: ('tl' | 'tr' | 'bl' | 'br')[] }[] = [
    // Cannons
    { col: 1, row: 2, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 7, row: 2, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 1, row: 7, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 7, row: 7, corners: ['tl', 'tr', 'bl', 'br'] },
    // Soldiers Red
    { col: 0, row: 3, corners: ['tr', 'br'] },
    { col: 2, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 4, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 6, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 8, row: 3, corners: ['tl', 'bl'] },
    // Soldiers Black
    { col: 0, row: 6, corners: ['tr', 'br'] },
    { col: 2, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 4, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 6, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 8, row: 6, corners: ['tl', 'bl'] },
  ];

  // Nine Palaces diagonals
  const redPalaceLines = useMemo(() => {
    const p1 = posToCoords(3, 0);
    const p2 = posToCoords(5, 2);
    const p3 = posToCoords(5, 0);
    const p4 = posToCoords(3, 2);
    return [
      { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y },
      { x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y },
    ];
  }, [posToCoords]);

  const blackPalaceLines = useMemo(() => {
    const p1 = posToCoords(3, 7);
    const p2 = posToCoords(5, 9);
    const p3 = posToCoords(5, 7);
    const p4 = posToCoords(3, 9);
    return [
      { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y },
      { x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y },
    ];
  }, [posToCoords]);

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
      {boardTheme.isChildDrawing &&
        (() => {
          const pTL = posToCoords(0, 9);
          const pTR = posToCoords(8, 9);
          const pBR = posToCoords(8, 0);
          const pBL = posToCoords(0, 0);

          const xLeft = Math.min(pTL.x, pTR.x, pBR.x, pBL.x);
          const xRight = Math.max(pTL.x, pTR.x, pBR.x, pBL.x);
          const yTop = Math.min(pTL.y, pTR.y, pBR.y, pBL.y);
          const yBottom = Math.max(pTL.y, pTR.y, pBR.y, pBL.y);

          const dOut = 4.0; // Ligne rouge extérieure décalée de 4px vers l'extérieur

          return (
            <g
              filter="url(#handDrawnFilter)"
              className="pointer-events-none"
              key="child_grid_outer_borders"
            >
              {/* === LIGNE EXTÉRIEURE ROUGE (doublant le bleu vers l'extérieur, strokeWidth 3.8) === */}
              {/* Bordure supérieure rouge (Row 9) */}
              <path
                d={getHandDrawnLinePath(xLeft - dOut, yTop - dOut, xRight + dOut, yTop - dOut, 101)}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure droite rouge (Col 8) */}
              <path
                d={getHandDrawnLinePath(
                  xRight + dOut,
                  yTop - dOut,
                  xRight + dOut,
                  yBottom + dOut,
                  102,
                )}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure inférieure rouge (Row 0) */}
              <path
                d={getHandDrawnLinePath(
                  xRight + dOut,
                  yBottom + dOut,
                  xLeft - dOut,
                  yBottom + dOut,
                  103,
                )}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure gauche rouge (Col 0) */}
              <path
                d={getHandDrawnLinePath(
                  xLeft - dOut,
                  yBottom + dOut,
                  xLeft - dOut,
                  yTop - dOut,
                  104,
                )}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />

              {/* === LIGNE PRINCIPALE BLEUE (axe de la grille sur lequel reposent les pièces, strokeWidth 3.8) === */}
              {/* Bordure supérieure bleue (Row 9, sous les pièces du haut) */}
              <path
                d={getHandDrawnLinePath(xLeft, yTop, xRight, yTop, 105)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure droite bleue (Col 8, sous les pièces de droite) */}
              <path
                d={getHandDrawnLinePath(xRight, yTop, xRight, yBottom, 106)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure inférieure bleue (Row 0, sous les pièces du bas) */}
              <path
                d={getHandDrawnLinePath(xRight, yBottom, xLeft, yBottom, 107)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure gauche bleue (Col 0, sous les pièces de gauche) */}
              <path
                d={getHandDrawnLinePath(xLeft, yBottom, xLeft, yTop, 108)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          );
        })()}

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
        <g filter="url(#handDrawnFilter)" className="pointer-events-none">
          {/* Helper to render the multi-colored palace for Child Drawing theme */}
          {[
            { c1: { col: 3, row: 0 }, c2: { col: 5, row: 2 }, seedBase: 300, key: 'south_chateau' },
            { c1: { col: 3, row: 7 }, c2: { col: 5, row: 9 }, seedBase: 400, key: 'north_chateau' },
          ].map(({ c1, c2, seedBase, key }) => {
            const pTL = posToCoords(c1.col, c1.row);
            const pBR = posToCoords(c2.col, c2.row);
            const xMin = Math.min(pTL.x, pBR.x);
            const xMax = Math.max(pTL.x, pBR.x);
            const yMin = Math.min(pTL.y, pBR.y);
            const yMax = Math.max(pTL.y, pBR.y);

            // 5 saturated, distinct colored stripes for the diagonals as on the drawing:
            // Forest Green, Golden Yellow, Bright Orange, Fiery Red, Royal Blue
            const diagStripes = [
              { stroke: '#15803d', width: '2.8', offset: -4.0 },
              { stroke: '#facc15', width: '3.2', offset: -2.0 },
              { stroke: '#f97316', width: '3.0', offset: 0.0 },
              { stroke: '#dc2626', width: '3.0', offset: 2.0 },
              { stroke: '#2563eb', width: '2.6', offset: 4.0 },
            ];

            return (
              <g key={key}>
                {/* 1. Thick colorful walls framing the palace castle box (Green, Red, Yellow) */}
                {/* Foundation Thick Green Wall */}
                <path
                  d={getHandDrawnLinePath(xMin, yMin, xMax, yMin, seedBase + 1)}
                  stroke="#16a34a"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMax, yMin, xMax, yMax, seedBase + 2)}
                  stroke="#16a34a"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMax, yMax, xMin, yMax, seedBase + 3)}
                  stroke="#16a34a"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMin, yMax, xMin, yMin, seedBase + 4)}
                  stroke="#16a34a"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Inner Red Wall Lining */}
                <path
                  d={getHandDrawnLinePath(xMin + 2, yMin + 2.5, xMax - 2, yMin + 2.5, seedBase + 5)}
                  stroke="#dc2626"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMax - 2.5, yMin + 2, xMax - 2.5, yMax - 2, seedBase + 6)}
                  stroke="#dc2626"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMax - 2, yMax - 2.5, xMin + 2, yMax - 2.5, seedBase + 7)}
                  stroke="#dc2626"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMin + 2.5, yMax - 2, xMin + 2.5, yMin + 2, seedBase + 8)}
                  stroke="#dc2626"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Outer Yellow Accent Lining */}
                <path
                  d={getHandDrawnLinePath(xMin - 2, yMin - 2, xMax + 2, yMin - 2, seedBase + 9)}
                  stroke="#facc15"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMax + 2, yMin - 2, xMax + 2, yMax + 2, seedBase + 10)}
                  stroke="#facc15"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMax + 2, yMax + 2, xMin - 2, yMax + 2, seedBase + 11)}
                  stroke="#facc15"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(xMin - 2, yMax + 2, xMin - 2, yMin - 2, seedBase + 12)}
                  stroke="#facc15"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* 2. Diagonal 1 ('\'): Multiple rich colorful stripes */}
                {diagStripes.map((stripe, idx) => {
                  const x1 = xMin - 0.707 * stripe.offset;
                  const y1 = yMin + 0.707 * stripe.offset;
                  const x2 = xMax - 0.707 * stripe.offset;
                  const y2 = yMax + 0.707 * stripe.offset;
                  return (
                    <path
                      key={`diag1_stripe_${seedBase}_${idx}`}
                      d={getHandDrawnLinePath(x1, y1, x2, y2, seedBase + 20 + idx)}
                      stroke={stripe.stroke}
                      strokeWidth={stripe.width}
                      strokeLinecap="round"
                      fill="none"
                    />
                  );
                })}

                {/* 3. Diagonal 2 ('/'): Multiple rich colorful stripes */}
                {diagStripes.map((stripe, idx) => {
                  const x1 = xMin + 0.707 * stripe.offset;
                  const y1 = yMax + 0.707 * stripe.offset;
                  const x2 = xMax + 0.707 * stripe.offset;
                  const y2 = yMin + 0.707 * stripe.offset;
                  return (
                    <path
                      key={`diag2_stripe_${seedBase}_${idx}`}
                      d={getHandDrawnLinePath(x1, y1, x2, y2, seedBase + 30 + idx)}
                      stroke={stripe.stroke}
                      strokeWidth={stripe.width}
                      strokeLinecap="round"
                      fill="none"
                    />
                  );
                })}
              </g>
            );
          })}
        </g>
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
      {starPoints.map((pt) => renderCrossMarker(pt.col, pt.row, pt.corners))}
    </>
  );
}
