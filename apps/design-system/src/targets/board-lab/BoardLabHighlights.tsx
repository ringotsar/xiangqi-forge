/**
 * Game highlight SVG layer for the target board lab (`§6.4 #echiquier`):
 * last move, capture sparks, dotted trail, check aura, selection and legal
 * moves.
 *
 * @remarks
 * Extracted from `BoardLabLayers.tsx` (issue #347, lot 11); rendering
 * unchanged.
 *
 * @packageDocumentation
 */
import React from 'react';
import type { PieceTheme } from '@xiangqi-forge/design';
import {
  PIECE_RADIUS,
  hexToRgba,
  xOf,
  yOf,
  type BoardLabState,
  type LabPiece,
} from './board-lab-data';
import { renderPieceGraphic } from './board-lab-svg-helpers';

const SPARK_PATH =
  'M 31 1.2 Q 29.6 0 31 -1.2 L 40.5 -4.4 Q 43.2 -5.1 43.5 -2.3 Q 43.8 0 43.5 2.3 Q 43.2 5.1 40.5 4.4 Z';
const SPARK_ANGLES = [-28, 28, -152, 152] as const;

/** Layer 2: game highlights (last move, sparks, trail, aura, selection, legal moves). */
export const BoardHighlightsLayer: React.FC<{
  readonly state: BoardLabState;
  readonly pieceTheme: PieceTheme;
  readonly lastPiece: LabPiece | undefined;
  readonly threatenedPawn: LabPiece | undefined;
}> = ({ state, pieceTheme, lastPiece, threatenedPawn }) => {
  const ts = { x: xOf(1), y: yOf(9) - (PIECE_RADIUS + 2) };
  const te = { x: xOf(1), y: yOf(7) + (PIECE_RADIUS - 2) };
  return (
    <g>
      {state.lastFrom.on && (
        <circle
          data-layer="lastFrom"
          cx={xOf(1)}
          cy={yOf(9)}
          r={PIECE_RADIUS + 1}
          fill={hexToRgba(state.lastFrom.color, state.lastFrom.alpha)}
          stroke={state.lastFrom.color}
          strokeWidth={1.7}
          strokeDasharray="4 3"
        />
      )}
      {state.lastTo.on && (
        <g data-layer="lastTo">
          <circle
            cx={xOf(1)}
            cy={yOf(7)}
            r={PIECE_RADIUS + 3}
            fill="none"
            stroke={state.lastTo.color}
            strokeWidth={10}
            opacity={state.lastTo.alpha}
          />
          <circle
            cx={xOf(1)}
            cy={yOf(7)}
            r={PIECE_RADIUS + 1}
            fill="none"
            stroke={state.lastTo.color}
            strokeWidth={4.3}
          />
        </g>
      )}
      {state.lastCapture.on && (
        <g data-layer="lastCapture" transform={`translate(${xOf(7)},${yOf(2)})`}>
          <circle
            cx={0}
            cy={0}
            r={PIECE_RADIUS + 3}
            fill="none"
            stroke={state.lastCapture.color}
            strokeWidth={10}
            opacity={state.lastCapture.alpha}
          />
          <circle
            cx={0}
            cy={0}
            r={PIECE_RADIUS + 1}
            fill="none"
            stroke={state.lastCapture.color}
            strokeWidth={4.3}
          />
          {SPARK_ANGLES.map((angle) => (
            <g key={angle} data-capture-spark="" transform={`rotate(${angle})`}>
              <path
                d={SPARK_PATH}
                fill={state.lastCapture.color}
                stroke={state.lastCapture.color}
                strokeWidth={4}
                strokeLinejoin="round"
                opacity={state.lastCapture.alpha}
              />
              <path d={SPARK_PATH} fill={state.lastCapture.color} />
            </g>
          ))}
        </g>
      )}
      {state.lastTrail.on && (
        <g data-layer="lastTrail" opacity={state.lastTrail.alpha}>
          <path
            d={`M ${ts.x} ${ts.y} L ${te.x} ${te.y}`}
            fill="none"
            stroke={state.lastTrail.color}
            strokeWidth={8.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="0 11"
          />
          <path
            d={`M ${ts.x} ${ts.y} L ${te.x} ${te.y}`}
            fill="none"
            stroke="#fff9e6"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="0 11"
          />
          <polygon
            points={`${te.x},${te.y} ${te.x - 5},${te.y + 12} ${te.x + 5},${te.y + 12}`}
            fill={state.lastTrail.color}
            stroke="#fff9e6"
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
        </g>
      )}
      {state.aura.on && (
        <>
          <circle
            cx={xOf(4)}
            cy={yOf(0)}
            r={PIECE_RADIUS + 6}
            fill={hexToRgba(state.aura.color, state.aura.alpha)}
            stroke={state.aura.color}
            strokeWidth={1}
          />
          <circle
            cx={xOf(4)}
            cy={yOf(0)}
            r={PIECE_RADIUS + 3}
            fill="none"
            stroke={state.aura.color}
            strokeWidth={3}
          />
        </>
      )}
      {state.selection.on && (
        <g data-layer="selection">
          <circle
            cx={xOf(7)}
            cy={yOf(9)}
            r={PIECE_RADIUS + 8}
            fill="none"
            stroke="#fff9e6"
            strokeWidth={8.5}
          />
          <circle
            cx={xOf(7)}
            cy={yOf(9)}
            r={PIECE_RADIUS + 8}
            fill="none"
            stroke={state.selection.color}
            strokeWidth={4.3}
          />
        </g>
      )}
      {state.legalEmpty.on && (
        <>
          <circle
            cx={xOf(6)}
            cy={yOf(7)}
            r={12}
            fill={hexToRgba(state.legalEmpty.color, state.legalEmpty.alpha)}
            stroke={state.legalEmpty.color}
            strokeWidth={2}
            strokeDasharray="3 3"
          />
          <circle
            cx={xOf(8)}
            cy={yOf(7)}
            r={12}
            fill={hexToRgba(state.legalEmpty.color, state.legalEmpty.alpha)}
            stroke={state.legalEmpty.color}
            strokeWidth={2}
            strokeDasharray="3 3"
          />
        </>
      )}
      {state.legalCapture.on && (
        <circle
          cx={xOf(1)}
          cy={yOf(2)}
          r={PIECE_RADIUS + 4}
          fill={hexToRgba(state.legalCapture.color, state.legalCapture.alpha)}
          stroke={state.legalCapture.color}
          strokeWidth={2.5}
        />
      )}
      {state.threatenedPieces.on && threatenedPawn && (
        <circle
          cx={xOf(threatenedPawn.c)}
          cy={yOf(threatenedPawn.r)}
          r={PIECE_RADIUS + 5}
          fill={hexToRgba(state.threatenedPieces.color, 0.14)}
          stroke={state.threatenedPieces.color}
          strokeWidth={3}
          strokeDasharray="5 3"
        />
      )}
      {state.lastFrom.on &&
        lastPiece &&
        renderPieceGraphic(lastPiece, pieceTheme, `translate(${xOf(1)},${yOf(9)})`, {
          dataLayer: 'lastFromPiece',
          opacity: 0.35,
        })}
    </g>
  );
};
