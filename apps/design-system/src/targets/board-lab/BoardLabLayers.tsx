/**
 * Base grid SVG layer for the target board lab (`§6.4 #echiquier`).
 *
 * @remarks
 * Game highlights live in `BoardLabHighlights.tsx` (issue #347, lot 11).
 *
 * @packageDocumentation
 */
import React from 'react';
import type { BoardTheme } from '@xiangqi-forge/design';
import {
  BOARD_CELL,
  BOARD_COLS,
  BOARD_MARGIN,
  BOARD_ROWS,
  xOf,
  yOf,
} from './board-lab-data';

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
