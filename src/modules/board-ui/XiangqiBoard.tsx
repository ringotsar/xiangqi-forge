/**
 * Renders the interactive Xiangqi board and its player-side compartments.
 *
 * @remarks
 * The board UI translates pointer interaction into callbacks; legal move
 * validation and game-state changes remain in the Xiangqi core.
 *
 * @packageDocumentation
 */
import React, { useMemo, useRef } from 'react';
import { Piece, Position } from '@xiangqi-forge/core/xiangqi-core';
import { PieceView } from './PieceView';
import {
  PieceStyleMode,
  BoardTheme,
  PieceTheme,
  HorseMovementWaypoints,
  CannonMovementWaypoints,
} from './types';
import { CLASSIC_WOOD_BOARD, resolveBoardOverlayTokens } from './themes';
import { PERSPECTIVE_FLIP_DURATION_MS } from './constants';
import { EnginePvMove } from '@xiangqi-forge/core/engine';
import { computeMaterialAnalysis } from './captured-pieces';
import { PlayerCompartment, PlayerDetails, CompartmentClockProps } from './PlayerCompartment';
import { BoardSideColumn } from './BoardSideColumn';
import { BoardGrid } from './BoardGrid';
import { useBoardDrag } from './useBoardDrag';
import { BoardCoordinates } from './BoardCoordinates';
import { BoardHighlights, type BoardLastMove } from './BoardHighlights';
import { useBoardGeometry } from './use-board-geometry';
import { usePerspectiveFlip } from './use-perspective-flip';
import { BoardDragPreviews } from './BoardDragPreviews';
import { calculateCannonWaypoints, calculateHorsePivot } from './piece-movement';
import { useStablePieceList } from './use-stable-piece-list';
import { BoardDefs } from './BoardDefs';

export { PERSPECTIVE_FLIP_DURATION_MS } from './constants';
export { computeMaterialAnalysis, PIECE_MATERIAL_VALUES } from './captured-pieces';
export { PlayerCompartment };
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
  /**
   * Whether the match has ended. When true, neither compartment shows the
   * turn ring (or "au trait"): nobody is to move, so signalling a trait
   * would be meaningless (user report, 2026-12-29). Drag/highlight turn
   * semantics stay driven by `activeTurn` alone.
   */
  gameEnded?: boolean | undefined;
  /**
   * Whether a humanVsBot pause is in effect. While paused, neither
   * compartment shows the turn ring: the game is inert, nobody is to move
   * (user report, 2026-12-30).
   */
  isPaused?: boolean | undefined;
  selectedPos?: Position | null | undefined;
  legalDestinations?: Position[] | undefined;
  animated?: boolean | undefined;
  showCoordinates?: boolean | undefined;
  marginX?: number | undefined;
  marginY?: number | undefined;
  onSquareClick?: ((pos: Position) => void) | undefined;
  onPieceDrop?: ((from: Position, to: Position) => void) | undefined;
  showCapturedPieces?: boolean | undefined;
  /**
   * Where the two player compartments sit: stacked above/below the board
   * (`'stacked'`, default) or in a right-hand column beside it (`'side'`),
   * used when the viewport height is limited so the board keeps every
   * pixel of height (user request, 2026-12-28).
   */
  compartmentsLayout?: 'stacked' | 'side' | undefined;
  /** Workspace rail content between the compartments in side layout (landscape phones: one right-hand column for everything but the board). */
  sideColumnContent?: React.ReactNode | undefined;
  /**
   * Optional vertical evaluation bar rendered beside the board only (never
   * beside the compartments), inside the board row whose width is capped
   * to board + eval. Stacked compartments span the full frame width
   * instead (issue #365; before it they spanned board + eval, worst-case
   * captures clipping, user report 2026-12-29). The stage fit subtracts
   * its width from the board like the side column.
   */
  evaluationBar?: React.ReactNode | undefined;
}

/** Stable default empty list so omitting `legalDestinations` preserves `BoardHighlights` memoization. */
const EMPTY_POSITIONS: Position[] = [];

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
  gameEnded = false,
  isPaused = false,
  selectedPos = null,
  legalDestinations = EMPTY_POSITIONS,
  animated = true,
  showCoordinates = true,
  marginX: propMarginX,
  marginY: propMarginY,
  onSquareClick,
  onPieceDrop,
  showCapturedPieces = true,
  compartmentsLayout = 'stacked',
  sideColumnContent,
  evaluationBar,
}) => {
  const effectiveStyleMode = pieceTheme?.styleMode ?? propStyleMode ?? 'traditional';
  const overlayTokens = useMemo(() => resolveBoardOverlayTokens(boardTheme), [boardTheme]);
  const { isFlippingActive, canAnimate } = usePerspectiveFlip(isFlipped, animated);
  const { marginX, cellSize, width, height, pieceRadius, posToCoords, coordsToPos } =
    useBoardGeometry(isFlipped, propMarginX, propMarginY);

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

  const stablePieceList = useStablePieceList(board);

  const isAltHorseKeyframeRef = useRef(false);
  const lastProcessedHorseMoveRef = useRef<string | null>(null);
  const isAltCannonKeyframeRef = useRef(false);
  const lastProcessedCannonMoveRef = useRef<string | null>(null);

  // Material & captured pieces analysis
  const materialAnalysis = useMemo(() => computeMaterialAnalysis(board), [board]);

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

  const topCompartment = showCapturedPieces ? (
    <PlayerCompartment
      position="top"
      camp={topCamp}
      player={topPlayer}
      clock={topClock}
      pieces={topPieces}
      hasAdvantage={topHasAdvantage}
      advantageValue={materialAnalysis.advantageValue}
      pieceTheme={pieceTheme}
      styleMode={effectiveStyleMode}
      isActiveTurn={activeTurn === topCamp && !gameEnded && !isPaused}
    />
  ) : null;
  const bottomCompartment = showCapturedPieces ? (
    <PlayerCompartment
      position="bottom"
      camp={bottomCamp}
      player={bottomPlayer}
      clock={bottomClock}
      pieces={bottomPieces}
      hasAdvantage={bottomHasAdvantage}
      advantageValue={materialAnalysis.advantageValue}
      pieceTheme={pieceTheme}
      styleMode={effectiveStyleMode}
      isActiveTurn={activeTurn === bottomCamp && !gameEnded && !isPaused}
    />
  ) : null;

  return (
    <div
      data-testid="xiangqi-board-container"
      data-compartments-layout={compartmentsLayout}
      className={`flex gap-2 w-full select-none ${compartmentsLayout === 'side' ? 'flex-row items-stretch' : 'flex-col'}`}
    >
      {/* Top compartment (stacked layout only; side layout moves it to the
          right-hand column below so the board keeps all the height). */}
      {compartmentsLayout !== 'side' && topCompartment}

      {/* Xiangqi Board SVG with Aspect-Ratio, wrapped by the HTML coordinate
          gutters (PMB-03/D1=B): files above/below only (ranks removed). In
          stacked layout only the board row is capped to the fitted board +
          eval width, so both compartments span the full frame width without
          affecting the zero-scroll vertical fit (issue #365). */}
      <div
        data-testid="board-row"
        className={`flex min-w-0 flex-row items-center gap-2 sm:gap-3 ${
          compartmentsLayout === 'side' ? 'flex-1' : 'board-row-stacked'
        }`}
      >
        {evaluationBar}
        <BoardCoordinates
          width={width}
          marginX={marginX}
          cellSize={cellSize}
          boardTheme={boardTheme}
          enabled={showCoordinates}
        >
          <svg
            ref={svgRef}
            data-testid="xiangqi-board-svg"
            viewBox={`0 0 ${width} ${height}`}
            className="block h-auto w-full rounded-xl shadow-2xl drop-shadow-md overflow-hidden touch-none select-none"
            onPointerMove={handleBoardPointerMove}
            onPointerUp={handleBoardPointerUp}
            onPointerCancel={handleBoardPointerCancel}
            onContextMenu={(e) => e.preventDefault()}
            style={
              {
                aspectRatio: `${width} / ${height}`,
                '--flip-duration': `${PERSPECTIVE_FLIP_DURATION_MS}ms`,
              } as React.CSSProperties
            }
          >
            <BoardDefs boardTheme={boardTheme} overlayTokens={overlayTokens} />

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
              overlayTokens={overlayTokens}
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

              if (
                currentHorseMoveSig &&
                lastProcessedHorseMoveRef.current !== currentHorseMoveSig
              ) {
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
                  cannonMovementForLastMove = {
                    ...calculateCannonWaypoints(
                      posToCoords(lastMove.from.col, lastMove.from.row),
                      posToCoords(lastMove.to.col, lastMove.to.row),
                      isHorizontal,
                    ),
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
                    const pivot = calculateHorsePivot(lastMove.from, lastMove.to);
                    const fromCoords = posToCoords(lastMove.from.col, lastMove.from.row);
                    const pivotCoords = posToCoords(pivot.col, pivot.row);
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
                    hitRadius={cellSize / 2}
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
                    {...handlersFor(col, row)}
                  />
                );
              });
            })()}

            <BoardDragPreviews
              dragState={dragState}
              previewModel={previewModel}
              posToCoords={posToCoords}
              pieceRadius={pieceRadius}
              effectiveStyleMode={effectiveStyleMode}
              pieceTheme={pieceTheme}
            />
          </svg>
        </BoardCoordinates>
      </div>

      {/* Bottom compartment (stacked layout only). */}
      {compartmentsLayout !== 'side' && bottomCompartment}

      {/* Side layout (height-limited landscape): both compartments stacked
          in a right-hand column, top camp at the board's top edge and
          bottom camp at its bottom edge, freeing the full stage height
          for the board itself. */}
      {compartmentsLayout === 'side' && showCapturedPieces && (
        <BoardSideColumn top={topCompartment} bottom={bottomCompartment}>
          {sideColumnContent}
        </BoardSideColumn>
      )}
    </div>
  );
};
