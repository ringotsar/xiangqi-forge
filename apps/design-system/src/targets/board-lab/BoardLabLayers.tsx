/**
 * Base grid and game highlight SVG layers for the target board lab
 * (`§6.4 #echiquier`).
 *
 * @packageDocumentation
 */
import React from 'react';
import type { BoardTheme, PieceTheme } from '@xiangqi-forge/design';
import {
  BOARD_CELL,
  BOARD_COLS,
  BOARD_MARGIN,
  BOARD_ROWS,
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
const PALACE_DIAGONALS: readonly (readonly [number, number, number, number])[] = [
  [3, 0, 5, 2],
  [5, 0, 3, 2],
  [3, 7, 5, 9],
  [5, 7, 3, 9],
];

/** Layer 1: themed board surface, grid lines, palaces, and river inscription. */
export const BoardBaseLayer: React.FC<{ readonly boardTheme: BoardTheme }> = ({ boardTheme }) => {
  const riverY = (yOf(4) + yOf(5)) / 2 + 7;
  return (
    <g>
      <rect x={0} y={0} width={584} height={640} rx={10} fill="url(#board-lab-bg-grad)" />
      <rect
        x={BOARD_MARGIN - 6}
        y={BOARD_MARGIN - 6}
        width={(BOARD_COLS - 1) * BOARD_CELL + 12}
        height={(BOARD_ROWS - 1) * BOARD_CELL + 12}
        fill="none"
        stroke={boardTheme.boardBorder}
        strokeWidth={2.5}
      />
      <rect
        x={BOARD_MARGIN}
        y={BOARD_MARGIN}
        width={(BOARD_COLS - 1) * BOARD_CELL}
        height={(BOARD_ROWS - 1) * BOARD_CELL}
        fill="none"
        stroke={boardTheme.gridLine}
        strokeWidth={1.5}
      />
      {Array.from({ length: BOARD_ROWS - 2 }, (_, idx) => idx + 1).map((r) => (
        <line
          key={`h-${r}`}
          x1={BOARD_MARGIN}
          y1={yOf(r)}
          x2={xOf(BOARD_COLS - 1)}
          y2={yOf(r)}
          stroke={boardTheme.gridLine}
          strokeWidth={1}
        />
      ))}
      {Array.from({ length: BOARD_COLS - 2 }, (_, idx) => idx + 1).map((c) => (
        <React.Fragment key={`v-${c}`}>
          <line
            x1={xOf(c)}
            y1={BOARD_MARGIN}
            x2={xOf(c)}
            y2={yOf(4)}
            stroke={boardTheme.gridLine}
            strokeWidth={1}
          />
          <line
            x1={xOf(c)}
            y1={yOf(5)}
            x2={xOf(c)}
            y2={yOf(BOARD_ROWS - 1)}
            stroke={boardTheme.gridLine}
            strokeWidth={1}
          />
        </React.Fragment>
      ))}
      {PALACE_DIAGONALS.map(([c1, r1, c2, r2]) => (
        <line
          key={`${c1}-${r1}-${c2}-${r2}`}
          x1={xOf(c1)}
          y1={yOf(r1)}
          x2={xOf(c2)}
          y2={yOf(r2)}
          stroke={boardTheme.palaceLine}
          strokeWidth={1}
        />
      ))}
      <text
        x={xOf(2)}
        y={riverY}
        textAnchor="middle"
        fontSize={20}
        fontFamily="serif"
        fill={boardTheme.riverText}
        opacity={0.8}
      >
        {boardTheme.riverLabel?.left ?? '楚 河'}
      </text>
      <text
        x={xOf(6)}
        y={riverY}
        textAnchor="middle"
        fontSize={20}
        fontFamily="serif"
        fill={boardTheme.riverText}
        opacity={0.8}
      >
        {boardTheme.riverLabel?.right ?? '漢 界'}
      </text>
    </g>
  );
};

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
