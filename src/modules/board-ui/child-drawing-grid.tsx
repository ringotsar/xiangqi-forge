/**
 * Hand-drawn grid decorations of the child-drawing board theme.
 *
 * @remarks
 * Pure SVG decoration below highlights and pieces: the thick double border
 * the pieces sit on at game start, and the multi-colored palace castles. The
 * parent grid owns element order; seeds of the hand-drawn filter are fixed
 * literals so the wobble never changes between renders.
 *
 * @packageDocumentation
 */
import { getHandDrawnLinePath } from './board-drawing';
import type { PosToCoords } from './board-grid-markings';

/** Decorations of the child-drawing grid. */
interface ChildGridDecorProps {
  posToCoords: PosToCoords;
}

/** Thick double border (red outside, blue inside) the pieces sit on at game start. */
export function ChildGridOuterBorders({ posToCoords }: ChildGridDecorProps) {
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
        d={getHandDrawnLinePath(xRight + dOut, yTop - dOut, xRight + dOut, yBottom + dOut, 102)}
        stroke="#dc2626"
        strokeWidth="3.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Bordure inférieure rouge (Row 0) */}
      <path
        d={getHandDrawnLinePath(xRight + dOut, yBottom + dOut, xLeft - dOut, yBottom + dOut, 103)}
        stroke="#dc2626"
        strokeWidth="3.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Bordure gauche rouge (Col 0) */}
      <path
        d={getHandDrawnLinePath(xLeft - dOut, yBottom + dOut, xLeft - dOut, yTop - dOut, 104)}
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
}

/** Multi-colored palace castles ("le château") of the child-drawing theme. */
export function ChildDrawingChateaux({ posToCoords }: ChildGridDecorProps) {
  return (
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
  );
}
