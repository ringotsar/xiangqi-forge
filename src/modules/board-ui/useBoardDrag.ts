/**
 * Manages board pointer gestures, click suppression, and magnetic drag previews.
 *
 * @remarks
 * The board provides its perspective-aware coordinate conversions and renders
 * the returned state; move legality and game mutation remain with its callers.
 *
 * @packageDocumentation
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Piece, PieceColor, Position } from '@xiangqi-forge/core/xiangqi-core';
import { audioService } from '../audio';

export interface DragState {
  piece: Piece;
  from: Position;
  currentX: number;
  currentY: number;
  magneticTarget: Position | null;
}

/** View data for the magnetic destination preview; see `BoardDragPreviews`. */
export interface DragPreviewModel {
  target: Position;
  targetCoords: { x: number; y: number };
  isOrigin: boolean;
  isLegal: boolean;
  isCapture: boolean;
  tetherOpacity: number;
}

interface Interaction {
  pointerId: number;
  pointerType: string;
  from: Position;
  piece: Piece | null;
  startClientX: number;
  startClientY: number;
  currentSvgX: number;
  currentSvgY: number;
  isDragging: boolean;
}

interface Coordinates {
  x: number;
  y: number;
}

/** Pointer handlers of one board square or piece, stable while drag inputs are. */
interface SquareHandlers {
  onClick: () => void;
  onPointerDown: (e: ReactPointerEvent<SVGElement>) => void;
}

/** Shared no-op handlers for squares outside the board (defensive fallback). */
const EMPTY_SQUARE_HANDLERS: SquareHandlers = {
  onClick: () => undefined,
  onPointerDown: () => undefined,
};

interface UseBoardDragOptions {
  board: (Piece | null)[][];
  activeTurn: PieceColor | undefined;
  legalDestinations: Position[] | undefined;
  onSquareClick: ((pos: Position) => void) | undefined;
  onPieceDrop: ((from: Position, to: Position) => void) | undefined;
  width: number;
  height: number;
  cellSize: number;
  posToCoords: (col: number, row: number) => Coordinates;
  coordsToPos: (x: number, y: number) => Position;
}

/** Provides pointer handlers and a view model; it never renders SVG or changes the game. */
export function useBoardDrag({
  board,
  activeTurn,
  legalDestinations,
  onSquareClick,
  onPieceDrop,
  width,
  height,
  cellSize,
  posToCoords,
  coordsToPos,
}: UseBoardDragOptions) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const interactionRef = useRef<Interaction | null>(null);

  // Delayed native clicks must not repeat a tap or drop handled on pointer-up.
  const suppressClickRef = useRef(false);
  // Mirror the latest board after commit so stable square handlers read fresh pieces
  // on pointerdown even if a caller mutates the board array in place.
  const boardRef = useRef(board);
  useLayoutEffect(() => {
    boardRef.current = board;
  }, [board]);

  const getSvgCoordinates = useCallback(
    (clientX: number, clientY: number): Coordinates => {
      const svg = svgRef.current;
      if (!svg) return { x: clientX, y: clientY };
      const rect = svg.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) {
        return { x: clientX, y: clientY };
      }
      return {
        x: ((clientX - rect.left) / rect.width) * width,
        y: ((clientY - rect.top) / rect.height) * height,
      };
    },
    [width, height],
  );

  const magneticTargetAt = (x: number, y: number): Position | null => {
    const nearest = coordsToPos(x, y);
    if (nearest.col < 0 || nearest.col > 8 || nearest.row < 0 || nearest.row > 9) {
      return null;
    }
    const center = posToCoords(nearest.col, nearest.row);
    return Math.hypot(x - center.x, y - center.y) <= cellSize * 0.88 ? nearest : null;
  };

  const isLegalDestination = (target: Position) =>
    !legalDestinations ||
    legalDestinations.length === 0 ||
    legalDestinations.some((d) => d.col === target.col && d.row === target.row);

  const triggerSquareClick = (col: number, row: number) => {
    suppressClickRef.current = true;
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 150);
    onSquareClick?.({ col, row });
  };

  const handleSquareClick = useCallback(
    (col: number, row: number) => {
      audioService.ensureAudioContext();
      if (suppressClickRef.current) return;
      onSquareClick?.({ col, row });
    },
    [onSquareClick],
  );

  const handlePointerDownSquare = useCallback(
    (col: number, row: number, piece: Piece | null, e: ReactPointerEvent<SVGElement>) => {
      audioService.ensureAudioContext();
      // Only primary pointer button (left mouse click: 0) or touch/pen.
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // A second finger must not steal the gesture owned by the first one.
      if (interactionRef.current) return;

      const pt = getSvgCoordinates(e.clientX, e.clientY);
      const isDraggablePiece = piece !== null && (!activeTurn || piece.color === activeTurn);

      interactionRef.current = {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        from: { col, row },
        piece: isDraggablePiece ? piece : null,
        startClientX: e.clientX,
        startClientY: e.clientY,
        currentSvgX: pt.x,
        currentSvgY: pt.y,
        isDragging: false,
      };
    },
    [getSvgCoordinates, activeTurn],
  );

  const handleBoardPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const interaction = interactionRef.current;
    if (!interaction || interaction.pointerId !== e.pointerId) return;

    const pt = getSvgCoordinates(e.clientX, e.clientY);
    interaction.currentSvgX = pt.x;
    interaction.currentSvgY = pt.y;

    const dist = Math.hypot(
      e.clientX - interaction.startClientX,
      e.clientY - interaction.startClientY,
    );
    const dragThreshold = interaction.pointerType === 'touch' ? 10 : 5;

    if (!interaction.isDragging && dist >= dragThreshold && interaction.piece) {
      interaction.isDragging = true;
      // Capture only after crossing the drag threshold, not on a tap.
      const svg = svgRef.current;
      if (svg && typeof svg.setPointerCapture === 'function') {
        try {
          svg.setPointerCapture(e.pointerId);
        } catch {
          // Ignore browsers that refuse capture.
        }
      }
      // Selecting the piece lights up its legal destinations.
      onSquareClick?.(interaction.from);
    }

    if (interaction.isDragging && interaction.piece) {
      const touchOffsetY = touchLiftSvg(interaction.pointerType);
      const effectiveY = pt.y - touchOffsetY;
      setDragState({
        piece: interaction.piece,
        from: interaction.from,
        currentX: pt.x,
        currentY: effectiveY,
        magneticTarget: magneticTargetAt(pt.x, effectiveY),
      });
    }
  };

  /**
   * Lifts the dragged piece above the finger so it stays visible.
   *
   * The offset is a physical 44 CSS px, converted to SVG units for the current
   * rendered width. Falls back to 28 SVG units when layout is unavailable
   * (server rendering, tests).
   */
  function touchLiftSvg(pointerType: string): number {
    if (pointerType !== 'touch') return 0;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 28;
    return (44 / rect.width) * width;
  }

  const releasePointer = (pointerId: number) => {
    const svg = svgRef.current;
    if (svg && typeof svg.releasePointerCapture === 'function') {
      try {
        svg.releasePointerCapture(pointerId);
      } catch {
        // Ignore browsers that refuse release.
      }
    }
  };

  const handleBoardPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const interaction = interactionRef.current;
    if (!interaction || interaction.pointerId !== e.pointerId) return;

    releasePointer(e.pointerId);

    const wasDragging = interaction.isDragging;
    const fromPos = interaction.from;
    const pointerType = interaction.pointerType;
    interactionRef.current = null;
    setDragState(null);

    if (wasDragging) {
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 150);

      const touchOffsetY = touchLiftSvg(pointerType);
      const effectiveY = interaction.currentSvgY - touchOffsetY;
      const targetPos = magneticTargetAt(interaction.currentSvgX, effectiveY);

      if (targetPos) {
        if (targetPos.col === fromPos.col && targetPos.row === fromPos.row) {
          // Dropped on origin square: keep selected without moving.
        } else if (isLegalDestination(targetPos)) {
          if (onPieceDrop) {
            onPieceDrop(fromPos, targetPos);
          } else {
            onSquareClick?.(targetPos);
          }
        }
      }
    } else {
      // Clean click or tap, including a non-draggable square or opponent piece.
      triggerSquareClick(fromPos.col, fromPos.row);
    }
  };

  const handleBoardPointerCancel = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (interactionRef.current && interactionRef.current.pointerId === e.pointerId) {
      releasePointer(e.pointerId);
      interactionRef.current = null;
      setDragState(null);
    }
  };

  /*
   * Stable per-square handlers that capture only `(col, row)`: pointermove fires
   * at display rate and each `setDragState` re-renders the board, so freshly
   * allocated closures on the 90 click targets and 32 pieces would defeat the
   * `React.memo` layers below them. Reading the piece from `boardRef` (updated
   * in `useLayoutEffect`, never during render) keeps handlers stable across moves
   * and avoids stale pieces even if a caller mutates `board` in place.
   */
  const handlersBySquare = useMemo(() => {
    const bySquare = new Map<string, SquareHandlers>();
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 9; col++) {
        bySquare.set(`${col},${row}`, {
          onClick: () => handleSquareClick(col, row),
          onPointerDown: (e: ReactPointerEvent<SVGElement>) => {
            const piece = boardRef.current[row]?.[col] ?? null;
            handlePointerDownSquare(col, row, piece, e);
          },
        });
      }
    }
    return bySquare;
  }, [handleSquareClick, handlePointerDownSquare]);

  // These are view data only; board-ui keeps the SVG layers and their test ids.
  const previewModel: DragPreviewModel | null = dragState?.magneticTarget
    ? (() => {
        const target = dragState.magneticTarget;
        const targetCoords = posToCoords(target.col, target.row);
        const isOrigin = target.col === dragState.from.col && target.row === dragState.from.row;
        const isLegal = isOrigin || isLegalDestination(target);
        const targetPiece = board[target.row]?.[target.col];
        const isCapture = Boolean(targetPiece && targetPiece.color !== dragState.piece.color);
        const distToCenter = Math.hypot(
          dragState.currentX - targetCoords.x,
          dragState.currentY - targetCoords.y,
        );
        const tetherOpacity = Math.max(0.3, Math.min(0.85, 1 - distToCenter / (cellSize * 1.2)));
        return { target, targetCoords, isOrigin, isLegal, isCapture, tetherOpacity };
      })()
    : null;

  const handlersFor = (col: number, row: number): SquareHandlers =>
    handlersBySquare.get(`${col},${row}`) ?? EMPTY_SQUARE_HANDLERS;

  return {
    svgRef,
    dragState,
    previewModel,
    handlersFor,
    handleBoardPointerMove,
    handleBoardPointerUp,
    handleBoardPointerCancel,
  };
}
