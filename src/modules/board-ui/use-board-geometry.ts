/**
 * Board geometry: picture dimensions and the two conversions between board
 * positions and SVG coordinates.
 *
 * @remarks
 * Pure builders plus a thin hook; `XiangqiBoard.tsx` renders from the returned
 * values. Keeping the conversions here makes them unit-testable without a DOM.
 *
 * @packageDocumentation
 */
import { useMemo } from 'react';
import type { Position } from '@xiangqi-forge/core/xiangqi-core';

/** SVG coordinates of a point on the board picture. */
export interface BoardCoords {
  x: number;
  y: number;
}

/** The board picture dimensions and its two conversion functions. */
export interface BoardGeometry {
  marginX: number;
  marginY: number;
  cellSize: number;
  width: number;
  height: number;
  pieceRadius: number;
  posToCoords: (col: number, row: number) => BoardCoords;
  coordsToPos: (svgX: number, svgY: number) => Position;
}

const CELL_SIZE = 56;
const PIECE_RADIUS = 24;
/**
 * Default picture margin (PMB-03, decision D1 = B) : 36 SVG units around the
 * 8x9 grid, coordinates rendered OUTSIDE the SVG in HTML gutters. The piece
 * disc has radius 24 (~25 with its stroke) and the single board frame sits at
 * inset 25, ~8.5 units from the outer grid lines edge-to-edge (~6 CSS px at
 * the 390 px reference, user correction 2026-12-28). The former margin of 68
 * only existed to host
 * the SVG coordinate labels.
 */
const DEFAULT_MARGIN = 36;

/**
 * Builds the geometry of a board picture.
 *
 * @param isFlipped When true, the board is seen from the black side: every
 * conversion mirrors the column and the row.
 * @param propMarginX Lateral margin override; 36 by default (PMB-03): the
 * coordinate labels live in HTML gutters outside the SVG, not in this margin.
 * @param propMarginY Vertical margin override.
 */
export function createBoardGeometry(
  isFlipped: boolean,
  propMarginX?: number,
  propMarginY?: number,
): BoardGeometry {
  const marginX = propMarginX ?? DEFAULT_MARGIN;
  const marginY = propMarginY ?? DEFAULT_MARGIN;
  const cellSize = CELL_SIZE;
  const width = marginX * 2 + 8 * cellSize; // 72 + 448 = 520 at the default margin
  const height = marginY * 2 + 9 * cellSize; // 72 + 504 = 576 at the default margin
  const pieceRadius = PIECE_RADIUS;

  // Convert (col: 0..8, row: 0..9) to SVG (x, y)
  const posToCoords = (col: number, row: number): BoardCoords => {
    const c = isFlipped ? 8 - col : col;
    const r = isFlipped ? row : 9 - row;
    return {
      x: marginX + c * cellSize,
      y: marginY + r * cellSize,
    };
  };

  // Convert SVG (x, y) back to nearest board (col: 0..8, row: 0..9)
  const coordsToPos = (svgX: number, svgY: number): Position => {
    const c = Math.round((svgX - marginX) / cellSize);
    const r = Math.round((svgY - marginY) / cellSize);
    const col = isFlipped ? 8 - c : c;
    const row = isFlipped ? r : 9 - r;
    return { col, row };
  };

  return { marginX, marginY, cellSize, width, height, pieceRadius, posToCoords, coordsToPos };
}

/** Board geometry memoized for the current view. */
export function useBoardGeometry(
  isFlipped: boolean,
  propMarginX?: number,
  propMarginY?: number,
): BoardGeometry {
  return useMemo(
    () => createBoardGeometry(isFlipped, propMarginX, propMarginY),
    [isFlipped, propMarginX, propMarginY],
  );
}
