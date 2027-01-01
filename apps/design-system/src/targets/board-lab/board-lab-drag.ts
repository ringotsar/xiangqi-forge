/**
 * Piece drag-and-drop state of the board lab SVG: pointer capture,
 * coordinate conversion, intersection snapping and drop legality.
 *
 * @remarks
 * Extracted from `BoardLabSvg.tsx` (issue #347, lot 11). Legality and
 * capture detection are computed from the same snapshots the renderer
 * displays, so the target cue and the drop decision cannot disagree.
 *
 * @packageDocumentation
 */
import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { isMoveLegal } from '@xiangqi-forge/core/xiangqi-core';
import {
  BOARD_CELL,
  BOARD_COLS,
  BOARD_MARGIN,
  BOARD_ROWS,
  toCoreBoard,
  xOf,
  yOf,
  type LabPiece,
} from './board-lab-data';

/** Piece being dragged, with its pointer anchor and current SVG position. */
export interface ActiveDrag {
  readonly piece: LabPiece;
  readonly pointerId: number;
  readonly dx: number;
  readonly dy: number;
  readonly x: number;
  readonly y: number;
}

/** Inputs of the board lab drag hook. */
export interface UseBoardLabDragOptions {
  readonly svgRef: RefObject<SVGSVGElement | null>;
  readonly pieces: readonly LabPiece[];
  readonly onMovePiece: (pieceId: string, col: number, row: number) => void;
}

/** State and handlers of one piece drag in the board lab. */
export function useBoardLabDrag({ svgRef, pieces, onMovePiece }: UseBoardLabDragOptions) {
  const [drag, setDrag] = useState<ActiveDrag | null>(null);

  const toSvgCoords = (
    clientX: number,
    clientY: number,
  ): { readonly x: number; readonly y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    try {
      const transformed = pt.matrixTransform(ctm.inverse());
      return { x: transformed.x, y: transformed.y };
    } catch {
      // Singular matrices (hidden or zero-sized SVG) throw `InvalidStateError`.
      return { x: 0, y: 0 };
    }
  };

  const snapTarget = (x: number, y: number): { readonly c: number; readonly r: number } | null => {
    const c = Math.round((x - BOARD_MARGIN) / BOARD_CELL);
    const r = Math.round((y - BOARD_MARGIN) / BOARD_CELL);
    if (c < 0 || c >= BOARD_COLS || r < 0 || r >= BOARD_ROWS) return null;
    return Math.hypot(x - xOf(c), y - yOf(r)) <= BOARD_CELL * 0.88 ? { c, r } : null;
  };

  const canDrop = (piece: LabPiece, target: { readonly c: number; readonly r: number }): boolean =>
    isMoveLegal(
      toCoreBoard(pieces),
      { col: piece.c, row: BOARD_ROWS - 1 - piece.r },
      { col: target.c, row: BOARD_ROWS - 1 - target.r },
      piece.red ? 'red' : 'black',
    );

  const handlePiecePointerDown = (piece: LabPiece, event: ReactPointerEvent<SVGGElement>): void => {
    if (drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const pt = toSvgCoords(event.clientX, event.clientY);
    const px = xOf(piece.c);
    const py = yOf(piece.r);
    // Attempt pointer capture before arming drag state so a `NotFoundError` from a
    // synthetic event or browser-cancelled touch never leaves a stuck drag.
    try {
      svgRef.current?.setPointerCapture?.(event.pointerId);
    } catch {
      return;
    }
    setDrag({ piece, pointerId: event.pointerId, dx: pt.x - px, dy: pt.y - py, x: px, y: py });
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>): void => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const pt = toSvgCoords(event.clientX, event.clientY);
    setDrag({ ...drag, x: pt.x - drag.dx, y: pt.y - drag.dy });
  };

  const handlePointerEnd = (event: ReactPointerEvent<SVGSVGElement>): void => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const pt = toSvgCoords(event.clientX, event.clientY);
    const target = snapTarget(pt.x - drag.dx, pt.y - drag.dy);
    if (
      event.type !== 'pointercancel' &&
      event.type !== 'lostpointercapture' &&
      target &&
      canDrop(drag.piece, target)
    ) {
      onMovePiece(drag.piece.id, target.c, target.r);
    }
    setDrag(null);
  };

  const dragTarget = drag ? snapTarget(drag.x, drag.y) : null;
  const dragOrigin = Boolean(
    drag && dragTarget && dragTarget.c === drag.piece.c && dragTarget.r === drag.piece.r,
  );
  const dragLegal = drag && dragTarget ? dragOrigin || canDrop(drag.piece, dragTarget) : false;
  const dragCapture = Boolean(
    drag &&
    dragTarget &&
    dragLegal &&
    !dragOrigin &&
    pieces.some((p) => p.c === dragTarget.c && p.r === dragTarget.r),
  );

  return {
    drag,
    dragTarget,
    dragOrigin,
    dragLegal,
    dragCapture,
    handlePiecePointerDown,
    handlePointerMove,
    handlePointerEnd,
  };
}
