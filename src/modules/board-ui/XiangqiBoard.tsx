/**
 * Renders the interactive Xiangqi board and its player-side compartments.
 *
 * @remarks
 * The board UI translates pointer interaction into callbacks; legal move
 * validation and game-state changes remain in the Xiangqi core.
 *
 * @packageDocumentation
 */
import React, { useMemo, useRef, useEffect, useState } from 'react';
import { Piece, Position } from '@xiangqi-forge/core/xiangqi-core';
import { PieceView } from './PieceView';
import {
  PieceStyleMode,
  BoardTheme,
  PieceTheme,
  HorseMovementWaypoints,
  CannonMovementWaypoints,
} from './types';
import { CLASSIC_WOOD_BOARD } from './themes';
import { EnginePvMove } from '@xiangqi-forge/core/engine';
import { PERSPECTIVE_FLIP_DURATION_MS } from './constants';
import { computeMaterialAnalysis } from './captured-pieces';
import {
  CapturedPiecesCompartment,
  PlayerDetails,
  CompartmentClockProps,
} from './CapturedPiecesCompartment';
import { BoardGrid } from './BoardGrid';
import { useBoardDrag } from './useBoardDrag';
import { BoardCoordinates } from './BoardCoordinates';
import { BoardHighlights, type BoardLastMove } from './BoardHighlights';

export { PERSPECTIVE_FLIP_DURATION_MS } from './constants';
export { computeMaterialAnalysis, PIECE_MATERIAL_VALUES } from './captured-pieces';
export { CapturedPiecesCompartment };
export { computePvArrow } from './pv-arrow';
export type { PvArrowGeometry, PvArrowType } from './pv-arrow';
/** Re-exports the player and clock property shapes used by the board compartments. */
export type { PlayerDetails, CompartmentClockProps };

interface XiangqiBoardProps {
  board: (Piece | null)[][];
  isFlipped?: boolean | undefined;
  styleMode?: PieceStyleMode | undefined;
  boardTheme?: BoardTheme | undefined;
  pieceTheme?: PieceTheme | undefined;
  redPlayer?: PlayerDetails | undefined;
  blackPlayer?: PlayerDetails | undefined;
  redClock?: CompartmentClockProps | undefined;
  blackClock?: CompartmentClockProps | undefined;
  lastMove?: BoardLastMove | null | undefined;
  pvMove?: EnginePvMove | null | undefined;
  isInCheck?: boolean | undefined;
  activeTurn?: 'red' | 'black' | undefined;
  selectedPos?: Position | null | undefined;
  legalDestinations?: Position[] | undefined;
  animated?: boolean | undefined;
  showCoordinates?: boolean | undefined;
  marginX?: number | undefined;
  marginY?: number | undefined;
  onSquareClick?: ((pos: Position) => void) | undefined;
  onPieceDrop?: ((from: Position, to: Position) => void) | undefined;
  showCapturedPieces?: boolean | undefined;
}

/** Renders the interactive Xiangqi board, pieces, and board-side compartments. */
export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  board,
  isFlipped = false,
  styleMode: propStyleMode,
  boardTheme = CLASSIC_WOOD_BOARD,
  pieceTheme,
  redPlayer,
  blackPlayer,
  redClock,
  blackClock,
  lastMove = null,
  pvMove = null,
  isInCheck = false,
  activeTurn = 'red',
  selectedPos = null,
  legalDestinations = [],
  animated = true,
  showCoordinates = true,
  marginX: propMarginX,
  marginY: propMarginY,
  onSquareClick,
  onPieceDrop,
  showCapturedPieces = true,
}) => {
  const effectiveStyleMode = pieceTheme?.styleMode ?? propStyleMode ?? 'traditional';
  // Perspective flip tracking & animation
  const hasMountedRef = useRef<boolean>(false);
  const prevFlippedRef = useRef<boolean>(isFlipped);
  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Detect flip change during render
  const flipJustHappened = hasMountedRef.current && prevFlippedRef.current !== isFlipped;
  const isFlippingActive = flipJustHappened || isFlipping;

  useEffect(() => {
    if (hasMountedRef.current && prevFlippedRef.current !== isFlipped) {
      prevFlippedRef.current = isFlipped;
      setIsFlipping(true);
      if (flipTimerRef.current) {
        clearTimeout(flipTimerRef.current);
      }
      flipTimerRef.current = setTimeout(() => {
        setIsFlipping(false);
      }, PERSPECTIVE_FLIP_DURATION_MS + 20);
    }
  }, [isFlipped]);

  useEffect(() => {
    hasMountedRef.current = true;
    return () => {
      if (flipTimerRef.current) {
        clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  // Animation is active on single-move plies or when flipping perspective ("Vue Rouge" / "Vue Noir")
  const canAnimate = (hasMountedRef.current && animated) || isFlippingActive;
  // Dimensions - Generous lateral side margins (marginX = 68) and vertical margins (marginY = 68) for piece breathing room & coordinate labels
  const marginX = propMarginX ?? 68;
  const marginY = propMarginY ?? 68;
  const cellSize = 56;
  const width = marginX * 2 + 8 * cellSize; // 136 + 448 = 584
  const height = marginY * 2 + 9 * cellSize; // 136 + 504 = 640
  const pieceRadius = 24;

  // Convert (col: 0..8, row: 0..9) to SVG (x, y)
  const posToCoords = useMemo(() => {
    return (col: number, row: number) => {
      const c = isFlipped ? 8 - col : col;
      const r = isFlipped ? row : 9 - row;
      return {
        x: marginX + c * cellSize,
        y: marginY + r * cellSize,
      };
    };
  }, [isFlipped, marginX, marginY, cellSize]);

  // Convert SVG (x, y) back to nearest board (col: 0..8, row: 0..9)
  const coordsToPos = useMemo(() => {
    return (svgX: number, svgY: number): Position => {
      const c = Math.round((svgX - marginX) / cellSize);
      const r = Math.round((svgY - marginY) / cellSize);
      const col = isFlipped ? 8 - c : c;
      const row = isFlipped ? r : 9 - r;
      return { col, row };
    };
  }, [isFlipped, marginX, marginY, cellSize]);

  const {
    svgRef,
    dragState,
    previewModel,
    handlersFor,
    handleBoardPointerMove,
    handleBoardPointerUp,
    handleBoardPointerCancel,
  } = useBoardDrag({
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
  });

  // Persistent registry of all pieces in the current game to guarantee 100% stable DOM node order
  const pieceRegistryRef = useRef<
    Map<string, { piece: Piece; col: number; row: number; isAlive: boolean }>
  >(new Map());
  const prevFirstPieceIdRef = useRef<string | null>(null);
  const isAltHorseKeyframeRef = useRef(false);
  const lastProcessedHorseMoveRef = useRef<string | null>(null);
  const isAltCannonKeyframeRef = useRef(false);
  const lastProcessedCannonMoveRef = useRef<string | null>(null);

  const stablePieceList = useMemo(() => {
    const currentOnBoardIds = new Set<string>();
    let firstId: string | null = null;

    for (let r = 0; r < board.length; r++) {
      const row = board[r];
      if (!row) continue;
      for (let c = 0; c < row.length; c++) {
        const piece = row[c];
        if (piece) {
          if (!firstId) firstId = piece.id;
          currentOnBoardIds.add(piece.id);
        }
      }
    }

    // Reset registry if a different game/FEN was loaded
    if (prevFirstPieceIdRef.current && firstId && !pieceRegistryRef.current.has(firstId)) {
      pieceRegistryRef.current.clear();
    }
    prevFirstPieceIdRef.current = firstId;

    // Update active piece coordinates
    for (let r = 0; r < board.length; r++) {
      const row = board[r];
      if (!row) continue;
      for (let c = 0; c < row.length; c++) {
        const piece = row[c];
        if (piece) {
          pieceRegistryRef.current.set(piece.id, {
            piece,
            col: c,
            row: r,
            isAlive: true,
          });
        }
      }
    }

    // Mark captured pieces
    for (const [id, entry] of pieceRegistryRef.current.entries()) {
      if (!currentOnBoardIds.has(id)) {
        entry.isAlive = false;
      }
    }

    // Return list sorted strictly by piece.id so DOM node order NEVER changes
    return Array.from(pieceRegistryRef.current.values()).sort((a, b) =>
      a.piece.id.localeCompare(b.piece.id),
    );
  }, [board]);

  // Material & captured pieces analysis
  const materialAnalysis = useMemo(() => {
    return computeMaterialAnalysis(board);
  }, [board]);

  const topCamp: 'red' | 'black' = isFlipped ? 'red' : 'black';
  const bottomCamp: 'red' | 'black' = isFlipped ? 'black' : 'red';

  const topPieces =
    topCamp === 'red' ? materialAnalysis.redCaptured : materialAnalysis.blackCaptured;

  const bottomPieces =
    bottomCamp === 'red' ? materialAnalysis.redCaptured : materialAnalysis.blackCaptured;

  const topHasAdvantage = materialAnalysis.advantageCamp === topCamp;
  const bottomHasAdvantage = materialAnalysis.advantageCamp === bottomCamp;

  const topPlayer = topCamp === 'red' ? redPlayer : blackPlayer;
  const bottomPlayer = bottomCamp === 'red' ? redPlayer : blackPlayer;
  const topClock = topCamp === 'red' ? redClock : blackClock;
  const bottomClock = bottomCamp === 'red' ? redClock : blackClock;

  return (
    <div
      data-testid="xiangqi-board-container"
      className="flex flex-col gap-2 w-full max-w-[584px] mx-auto select-none"
    >
      {/* Top Peripheral Compartment (Haut) */}
      {showCapturedPieces && (
        <CapturedPiecesCompartment
          position="top"
          camp={topCamp}
          player={topPlayer}
          clock={topClock}
          pieces={topPieces}
          hasAdvantage={topHasAdvantage}
          advantageValue={materialAnalysis.advantageValue}
          materialTotal={
            topCamp === 'red' ? materialAnalysis.redMaterial : materialAnalysis.blackMaterial
          }
          pieceTheme={pieceTheme}
          styleMode={effectiveStyleMode}
          isActiveTurn={activeTurn === topCamp}
        />
      )}

      {/* Xiangqi Board SVG with Aspect-Ratio */}
      <div className="relative w-full select-none" style={{ aspectRatio: `${width} / ${height}` }}>
        <svg
          ref={svgRef}
          data-testid="xiangqi-board-svg"
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full rounded-xl shadow-2xl drop-shadow-md overflow-hidden touch-none select-none"
          onPointerMove={handleBoardPointerMove}
          onPointerUp={handleBoardPointerUp}
          onPointerCancel={handleBoardPointerCancel}
          onContextMenu={(e) => e.preventDefault()}
          style={
            {
              '--flip-duration': `${PERSPECTIVE_FLIP_DURATION_MS}ms`,
            } as React.CSSProperties
          }
        >
          <defs>
            {/* Board texture background gradient */}
            <linearGradient id="boardWoodGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={boardTheme.bgGradient[0]} />
              <stop offset="40%" stopColor={boardTheme.bgGradient[1]} />
              <stop offset="70%" stopColor={boardTheme.bgGradient[2]} />
              <stop offset="100%" stopColor={boardTheme.bgGradient[3]} />
            </linearGradient>

            {/* PV Tactical Arrow Marker */}
            <marker
              id="pvArrowHead"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#06b6d4" />
            </marker>

            {/* Glow filter for highlights */}
            <filter id="auraGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="4" />
            </filter>

            {/* Authentic Crayon / Felt Pen wobble filter for child drawing */}
            <filter id="handDrawnFilter" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.04"
                numOctaves="3"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="1.6"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>

          <BoardGrid
            boardTheme={boardTheme}
            width={width}
            height={height}
            marginX={marginX}
            posToCoords={posToCoords}
          />

          <BoardHighlights
            board={board}
            lastMove={lastMove}
            pvMove={pvMove}
            isInCheck={isInCheck}
            activeTurn={activeTurn}
            selectedPos={selectedPos}
            legalDestinations={legalDestinations}
            isFlippingActive={isFlippingActive}
            pieceRadius={pieceRadius}
            posToCoords={posToCoords}
          />

          {/* Clickable Intersections Layer (radius = half a cell, so the 90 targets tile the whole board with no dead zones) */}
          {Array.from({ length: 10 }).map((_, r) =>
            Array.from({ length: 9 }).map((__, c) => {
              const { x, y } = posToCoords(c, r);
              return (
                <circle
                  key={`click_${c}_${r}`}
                  data-testid={`intersection-${c}-${r}`}
                  cx={x}
                  cy={y}
                  r={cellSize / 2}
                  fill="transparent"
                  pointerEvents="all"
                  className="cursor-pointer"
                  {...handlersFor(c, r)}
                />
              );
            }),
          )}

          {/* Render Pieces Layer with permanent stable DOM nodes */}
          {(() => {
            const currentHorseMoveSig =
              lastMove && lastMove.piece?.type === 'h'
                ? `${lastMove.from.col},${lastMove.from.row}->${lastMove.to.col},${lastMove.to.row}`
                : null;

            if (currentHorseMoveSig && lastProcessedHorseMoveRef.current !== currentHorseMoveSig) {
              lastProcessedHorseMoveRef.current = currentHorseMoveSig;
              isAltHorseKeyframeRef.current = !isAltHorseKeyframeRef.current;
            }

            const isLastMoveCannonCapture = Boolean(
              lastMove &&
              Boolean(lastMove.captured) &&
              (lastMove.piece?.type === 'c' ||
                board[lastMove.to.row]?.[lastMove.to.col]?.type === 'c'),
            );
            const currentCannonMoveSig =
              isLastMoveCannonCapture && lastMove
                ? `${lastMove.from.col},${lastMove.from.row}->${lastMove.to.col},${lastMove.to.row}`
                : null;

            if (
              currentCannonMoveSig &&
              lastProcessedCannonMoveRef.current !== currentCannonMoveSig
            ) {
              lastProcessedCannonMoveRef.current = currentCannonMoveSig;
              isAltCannonKeyframeRef.current = !isAltCannonKeyframeRef.current;
            }

            let cannonMovementForLastMove: CannonMovementWaypoints | undefined = undefined;
            if (isLastMoveCannonCapture && lastMove && !isFlippingActive && canAnimate) {
              const isHorizontal = lastMove.from.row === lastMove.to.row;
              const isVertical = lastMove.from.col === lastMove.to.col;
              if (isHorizontal || isVertical) {
                const fromCoords = posToCoords(lastMove.from.col, lastMove.from.row);
                const toCoords = posToCoords(lastMove.to.col, lastMove.to.row);
                const altitude = 28;

                let apexX: number;
                let apexY: number;
                let w1X: number;
                let w1Y: number;
                let w2X: number;
                let w2Y: number;

                const w1Scale = Number((1.0 + 0.75 * 0.2).toFixed(4));
                const apexScale = 1.2;
                const w2Scale = Number((1.0 + 0.75 * 0.2).toFixed(4));

                if (isHorizontal) {
                  // Convention A: Vault towards top of screen (-Y in SVG coords)
                  apexX = (fromCoords.x + toCoords.x) / 2;
                  apexY = fromCoords.y - altitude;

                  w1X = fromCoords.x + 0.25 * (toCoords.x - fromCoords.x);
                  w1Y = fromCoords.y - 0.75 * altitude;

                  w2X = fromCoords.x + 0.75 * (toCoords.x - fromCoords.x);
                  w2Y = fromCoords.y - 0.75 * altitude;
                } else {
                  // Vertical capture: always vault towards LEFT of screen (-X)
                  apexX = fromCoords.x - altitude;
                  apexY = (fromCoords.y + toCoords.y) / 2;

                  w1X = fromCoords.x - 0.75 * altitude;
                  w1Y = fromCoords.y + 0.25 * (toCoords.y - fromCoords.y);

                  w2X = fromCoords.x - 0.75 * altitude;
                  w2Y = fromCoords.y + 0.75 * (toCoords.y - fromCoords.y);
                }

                cannonMovementForLastMove = {
                  fromX: fromCoords.x,
                  fromY: fromCoords.y,
                  w1X,
                  w1Y,
                  w1Scale,
                  apexX,
                  apexY,
                  apexScale,
                  w2X,
                  w2Y,
                  w2Scale,
                  toX: toCoords.x,
                  toY: toCoords.y,
                  isAltKeyframe: isAltCannonKeyframeRef.current,
                  moveSig: currentCannonMoveSig ?? undefined,
                };
              }
            }

            return stablePieceList.map(({ piece, col, row, isAlive }) => {
              const { x, y } = posToCoords(col, row);
              const isSelected = selectedPos?.col === col && selectedPos?.row === row;
              const isMovingPiece =
                isFlippingActive ||
                (Boolean(lastMove) && lastMove?.to.col === col && lastMove?.to.row === row);
              const isBeingDragged = dragState?.piece.id === piece.id;

              let horseMovement: HorseMovementWaypoints | undefined = undefined;
              if (
                piece.type === 'h' &&
                lastMove &&
                lastMove.to.col === col &&
                lastMove.to.row === row &&
                !isFlippingActive &&
                canAnimate
              ) {
                const dCol = lastMove.to.col - lastMove.from.col;
                const dRow = lastMove.to.row - lastMove.from.row;
                if (
                  (Math.abs(dCol) === 2 && Math.abs(dRow) === 1) ||
                  (Math.abs(dCol) === 1 && Math.abs(dRow) === 2)
                ) {
                  let pivotCol = lastMove.from.col;
                  let pivotRow = lastMove.from.row;
                  if (Math.abs(dCol) === 2) {
                    pivotCol = lastMove.from.col + Math.sign(dCol);
                  } else {
                    pivotRow = lastMove.from.row + Math.sign(dRow);
                  }
                  const fromCoords = posToCoords(lastMove.from.col, lastMove.from.row);
                  const pivotCoords = posToCoords(pivotCol, pivotRow);
                  const toCoords = posToCoords(lastMove.to.col, lastMove.to.row);
                  horseMovement = {
                    fromX: fromCoords.x,
                    fromY: fromCoords.y,
                    pivotX: pivotCoords.x,
                    pivotY: pivotCoords.y,
                    toX: toCoords.x,
                    toY: toCoords.y,
                    isAltKeyframe: isAltHorseKeyframeRef.current,
                  };
                }
              }

              const cannonMovement =
                piece.type === 'c' && lastMove?.to.col === col && lastMove?.to.row === row
                  ? cannonMovementForLastMove
                  : undefined;

              return (
                <PieceView
                  key={piece.id}
                  piece={piece}
                  x={x}
                  y={y}
                  radius={pieceRadius}
                  styleMode={effectiveStyleMode}
                  pieceTheme={pieceTheme}
                  isSelected={isSelected}
                  isAnimated={canAnimate}
                  isFlipping={isFlippingActive}
                  isMoving={isMovingPiece}
                  isCaptured={!isAlive}
                  opacity={isBeingDragged ? 0.32 : 1}
                  horseMovement={horseMovement}
                  cannonMovement={cannonMovement}
                  {...handlersFor(col, row, piece)}
                />
              );
            });
          })()}

          {/* Coordinates Layer (Rendered on top of pieces layer so pieces NEVER cover numbers) */}
          {showCoordinates && (
            <BoardCoordinates
              width={width}
              height={height}
              marginX={marginX}
              cellSize={cellSize}
              isFlipped={isFlipped}
              boardTheme={boardTheme}
              posToCoords={posToCoords}
            />
          )}

          {/* Drag Origin Square Indicator */}
          {dragState &&
            (() => {
              const fromCoords = posToCoords(dragState.from.col, dragState.from.row);
              return (
                <g data-testid="drag-origin-indicator" className="pointer-events-none select-none">
                  <circle
                    cx={fromCoords.x}
                    cy={fromCoords.y}
                    r={pieceRadius + 3}
                    fill="rgba(56, 189, 248, 0.14)"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                  />
                </g>
              );
            })()}

          {/* Magnetic Snapping & Destination Preview Layer */}
          {dragState &&
            previewModel &&
            (() => {
              const { targetCoords, isOrigin, isLegal, isCapture, tetherOpacity } = previewModel;

              return (
                <g data-testid="magnetic-preview" className="pointer-events-none select-none">
                  {/* 1. Dynamic Magnetic Attraction Tether Line */}
                  <line
                    data-testid="magnetic-tether-line"
                    x1={targetCoords.x}
                    y1={targetCoords.y}
                    x2={dragState.currentX}
                    y2={dragState.currentY}
                    stroke={!isLegal ? '#ef4444' : isCapture ? '#f43f5e' : '#10b981'}
                    strokeWidth="2.4"
                    strokeDasharray="4 3"
                    opacity={tetherOpacity}
                    strokeLinecap="round"
                  />

                  {/* 2. Magnetic Landing Reticle & Snap Halo */}
                  {isOrigin ? (
                    <circle
                      data-testid="magnetic-target-home"
                      cx={targetCoords.x}
                      cy={targetCoords.y}
                      r={pieceRadius + 3}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                    />
                  ) : isLegal ? (
                    isCapture ? (
                      <g
                        data-testid="magnetic-target-capture"
                        transform={`translate(${targetCoords.x}, ${targetCoords.y})`}
                      >
                        <circle
                          r={pieceRadius + 6}
                          fill="rgba(239, 68, 68, 0.24)"
                          stroke="#ef4444"
                          strokeWidth="3"
                          strokeDasharray="5 3"
                          className="animate-pulse"
                        />
                        <circle
                          r={pieceRadius + 2}
                          fill="none"
                          stroke="#f43f5e"
                          strokeWidth="1.8"
                        />
                      </g>
                    ) : (
                      <g
                        data-testid="magnetic-target-legal"
                        transform={`translate(${targetCoords.x}, ${targetCoords.y})`}
                      >
                        <circle
                          r={pieceRadius + 5}
                          fill="rgba(16, 185, 129, 0.22)"
                          stroke="#10b981"
                          strokeWidth="2.8"
                          className="animate-pulse"
                        />
                        <path
                          d="M -30 -16 L -30 -30 L -16 -30 M 16 -30 L 30 -30 L 30 -16 M 30 16 L 30 30 L 16 30 M -16 30 L -30 30 L -30 16"
                          stroke="#10b981"
                          strokeWidth="2"
                          fill="none"
                          strokeLinecap="round"
                        />
                      </g>
                    )
                  ) : (
                    <g
                      data-testid="magnetic-target-illegal"
                      transform={`translate(${targetCoords.x}, ${targetCoords.y})`}
                    >
                      <circle
                        r={pieceRadius + 3}
                        fill="rgba(239, 68, 68, 0.18)"
                        stroke="#ef4444"
                        strokeWidth="2.2"
                        strokeDasharray="4 3"
                      />
                      <line
                        x1="-8"
                        y1="-8"
                        x2="8"
                        y2="8"
                        stroke="#ef4444"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <line
                        x1="8"
                        y1="-8"
                        x2="-8"
                        y2="8"
                        stroke="#ef4444"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {/* 3. Magnetic Ghost Previsualisation (snapped onto the intersection) */}
                  {isLegal && !isOrigin && (
                    <g
                      data-testid="magnetic-ghost-piece"
                      className="pointer-events-none select-none"
                      style={{
                        opacity: isCapture ? 0.65 : 0.5,
                      }}
                    >
                      <PieceView
                        piece={dragState.piece}
                        x={targetCoords.x}
                        y={targetCoords.y}
                        radius={pieceRadius}
                        styleMode={effectiveStyleMode}
                        pieceTheme={pieceTheme}
                        isAnimated={false}
                      />
                    </g>
                  )}
                </g>
              );
            })()}

          {/* Floating Piece in Suspension Layer */}
          {dragState && (
            <g
              data-testid="suspended-drag-piece"
              className="pointer-events-none select-none"
              style={{
                transform: `translate(${dragState.currentX}px, ${dragState.currentY}px)`,
                transition: 'none',
                willChange: 'transform',
              }}
            >
              {/* Ambient levitation halo around floating piece */}
              <circle
                cx={0}
                cy={0}
                r={pieceRadius + 6}
                fill="none"
                stroke={
                  dragState.piece.color === 'red'
                    ? 'rgba(239, 68, 68, 0.45)'
                    : 'rgba(37, 99, 235, 0.45)'
                }
                strokeWidth="2.5"
                className="animate-pulse"
              />
              <PieceView
                piece={dragState.piece}
                x={0}
                y={0}
                radius={pieceRadius}
                styleMode={effectiveStyleMode}
                pieceTheme={pieceTheme}
                isAnimated={false}
                isMoving={true}
                isSuspended={true}
              />
            </g>
          )}
        </svg>
      </div>

      {/* Bottom Peripheral Compartment (Bas) */}
      {showCapturedPieces && (
        <CapturedPiecesCompartment
          position="bottom"
          camp={bottomCamp}
          player={bottomPlayer}
          clock={bottomClock}
          pieces={bottomPieces}
          hasAdvantage={bottomHasAdvantage}
          advantageValue={materialAnalysis.advantageValue}
          materialTotal={
            bottomCamp === 'red' ? materialAnalysis.redMaterial : materialAnalysis.blackMaterial
          }
          pieceTheme={pieceTheme}
          styleMode={effectiveStyleMode}
          isActiveTurn={activeTurn === bottomCamp}
        />
      )}
    </div>
  );
};
