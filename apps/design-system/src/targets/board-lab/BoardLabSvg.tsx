/**
 * Target interactive SVG renderer for `§6.4 #echiquier`.
 *
 * @remarks
 * Deliberately preserves the full target visual direction from the design
 * charter (ghost last-move piece, capture sparks, dotted `lastTrail`, Multi-PV
 * ranked arrows with connected heads and legibility casing, drag previews with
 * magnetic target cues) while consuming `@xiangqi-forge/core/xiangqi-core`
 * (`isMoveLegal`) and `@xiangqi-forge/design` (`resolveArrowCasing`) directly.
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';
import { isMoveLegal } from '@xiangqi-forge/core/xiangqi-core';
import { resolveArrowCasing, type BoardTheme, type PieceTheme } from '@xiangqi-forge/design';
import {
  BOARD_CELL,
  BOARD_COLS,
  BOARD_FILES,
  BOARD_MARGIN,
  BOARD_ROWS,
  LABEL_BOTTOM,
  LABEL_TOP,
  PIECE_RADIUS,
  toCoreBoard,
  xOf,
  yOf,
  type BoardLabState,
  type LabPiece,
} from './board-lab-data';
import { BoardArrowsLayer, BoardBadgesLayer, buildAnalysisArrows } from './BoardLabArrows';
import { BoardBaseLayer, BoardHighlightsLayer } from './BoardLabLayers';
import { renderPieceGraphic } from './board-lab-svg-helpers';

interface ActiveDrag {
  readonly piece: LabPiece;
  readonly pointerId: number;
  readonly dx: number;
  readonly dy: number;
  readonly x: number;
  readonly y: number;
}

/** Props accepted by {@link BoardLabSvg}. */
export interface BoardLabSvgProps {
  readonly pieces: readonly LabPiece[];
  readonly boardTheme: BoardTheme;
  readonly pieceTheme: PieceTheme;
  readonly state: BoardLabState;
  readonly useCasing: boolean;
  readonly onMovePiece: (pieceId: string, col: number, row: number) => void;
}

/** Interactive SVG board preserving all charter target layers and drag rules. */
export const BoardLabSvg: React.FC<BoardLabSvgProps> = ({
  pieces,
  boardTheme,
  pieceTheme,
  state,
  useCasing,
  onMovePiece,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<ActiveDrag | null>(null);

  const casingCss = resolveArrowCasing(boardTheme.boardBg).css;
  const arrows = buildAnalysisArrows(state);
  const lastPiece = pieces.find((p) => p.id === 'r-cannon');
  const threatenedPawn = pieces.find((p) => p.id === 'r-pawn');
  const redGrad0 = pieceTheme.redDiscGradient[0];
  const redGradEnd = pieceTheme.redDiscGradient[pieceTheme.redDiscGradient.length - 1] ?? redGrad0;
  const blackGrad0 = pieceTheme.blackDiscGradient[0];
  const blackGradEnd =
    pieceTheme.blackDiscGradient[pieceTheme.blackDiscGradient.length - 1] ?? blackGrad0;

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

  const handlePiecePointerDown = (
    piece: LabPiece,
    event: React.PointerEvent<SVGGElement>,
  ): void => {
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

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>): void => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const pt = toSvgCoords(event.clientX, event.clientY);
    setDrag({ ...drag, x: pt.x - drag.dx, y: pt.y - drag.dy });
  };

  const handlePointerEnd = (event: React.PointerEvent<SVGSVGElement>): void => {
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

  return (
    <svg
      ref={svgRef}
      id="board-lab-svg"
      className="board-lab-svg"
      width={584}
      height={640}
      viewBox="0 0 584 640"
      role="img"
      aria-label="Échiquier interactif de la charte graphique"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
    >
      <defs id="board-lab-defs">
        <linearGradient id="board-lab-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          {boardTheme.bgGradient.map((stop, index) => (
            <stop
              key={`${stop}-${index}`}
              offset={`${Math.round((index / Math.max(1, boardTheme.bgGradient.length - 1)) * 100)}%`}
              stopColor={stop}
            />
          ))}
        </linearGradient>
        <radialGradient id="board-lab-disc-red" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={redGrad0} />
          <stop offset="100%" stopColor={redGradEnd} />
        </radialGradient>
        <radialGradient id="board-lab-disc-black" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={blackGrad0} />
          <stop offset="100%" stopColor={blackGradEnd} />
        </radialGradient>
      </defs>

      <BoardBaseLayer boardTheme={boardTheme} />
      <BoardHighlightsLayer
        state={state}
        pieceTheme={pieceTheme}
        lastPiece={lastPiece}
        threatenedPawn={threatenedPawn}
      />
      <BoardArrowsLayer arrows={arrows} useCasing={useCasing} casingCss={casingCss} />

      <g>
        {pieces.map((piece) => {
          const isDraggingThis = drag?.piece.id === piece.id;
          return renderPieceGraphic(
            piece,
            pieceTheme,
            `translate(${xOf(piece.c)},${yOf(piece.r)})`,
            isDraggingThis
              ? { key: piece.id, opacity: 0.32 }
              : {
                  key: piece.id,
                  className: 'piece',
                  dataId: piece.id,
                  opacity: 1,
                  onPointerDown: (event) => handlePiecePointerDown(piece, event),
                },
          );
        })}
      </g>

      <BoardBadgesLayer arrows={arrows} state={state} threatenedPawn={threatenedPawn} />

      <g>
        {Array.from({ length: BOARD_COLS }, (_, c) => {
          const label = BOARD_FILES[c] ?? '';
          return (
            <React.Fragment key={`coord-${label}`}>
              <text
                x={xOf(c)}
                y={LABEL_TOP}
                textAnchor="middle"
                fontSize={12}
                fontWeight={600}
                fill={boardTheme.coordColor}
              >
                {label}
              </text>
              <text
                x={xOf(c)}
                y={LABEL_BOTTOM}
                textAnchor="middle"
                fontSize={12}
                fontWeight={600}
                fill={boardTheme.coordColor}
              >
                {label}
              </text>
            </React.Fragment>
          );
        })}
      </g>

      {drag && (
        <g pointerEvents="none">
          <circle
            cx={xOf(drag.piece.c)}
            cy={yOf(drag.piece.r)}
            r={PIECE_RADIUS + 3}
            fill="rgba(56,189,248,0.14)"
            stroke="#38bdf8"
            strokeWidth={2}
            strokeDasharray="4 2"
          />
          {dragTarget &&
            (() => {
              const tx = xOf(dragTarget.c);
              const ty = yOf(dragTarget.r);
              const color = !dragLegal ? '#ef4444' : dragCapture ? '#f43f5e' : '#10b981';
              const opacity = Math.max(
                0.3,
                Math.min(0.85, 1 - Math.hypot(drag.x - tx, drag.y - ty) / (BOARD_CELL * 1.2)),
              );
              const markerKind = dragOrigin
                ? 'origin'
                : dragLegal
                  ? dragCapture
                    ? 'capture'
                    : 'legal'
                  : 'illegal';
              return (
                <>
                  <line
                    x1={tx}
                    y1={ty}
                    x2={drag.x}
                    y2={drag.y}
                    stroke={color}
                    strokeWidth={2.4}
                    strokeDasharray="4 3"
                    opacity={opacity}
                    strokeLinecap="round"
                  />
                  <g data-drag-target={markerKind} transform={`translate(${tx},${ty})`}>
                    {markerKind === 'origin' && (
                      <circle
                        r={PIECE_RADIUS + 3}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth={2.5}
                        strokeDasharray="4 2"
                      />
                    )}
                    {markerKind === 'capture' && (
                      <>
                        <circle
                          r={PIECE_RADIUS + 6}
                          fill="rgba(239,68,68,0.24)"
                          stroke="#ef4444"
                          strokeWidth={3}
                          strokeDasharray="5 3"
                          className="board-lab-pulse"
                        />
                        <circle
                          r={PIECE_RADIUS + 2}
                          fill="none"
                          stroke="#f43f5e"
                          strokeWidth={1.8}
                        />
                      </>
                    )}
                    {markerKind === 'legal' && (
                      <>
                        <circle
                          r={PIECE_RADIUS + 5}
                          fill="rgba(16,185,129,0.22)"
                          stroke="#10b981"
                          strokeWidth={2.8}
                          className="board-lab-pulse"
                        />
                        <path
                          d="M -30 -16 L -30 -30 L -16 -30 M 16 -30 L 30 -30 L 30 -16 M 30 16 L 30 30 L 16 30 M -16 30 L -30 30 L -30 16"
                          stroke="#10b981"
                          strokeWidth={2}
                          fill="none"
                          strokeLinecap="round"
                        />
                      </>
                    )}
                    {markerKind === 'illegal' && (
                      <>
                        <circle
                          r={PIECE_RADIUS + 3}
                          fill="rgba(239,68,68,0.18)"
                          stroke="#ef4444"
                          strokeWidth={2.2}
                          strokeDasharray="4 3"
                        />
                        <line
                          x1={-8}
                          y1={-8}
                          x2={8}
                          y2={8}
                          stroke="#ef4444"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                        />
                        <line
                          x1={8}
                          y1={-8}
                          x2={-8}
                          y2={8}
                          stroke="#ef4444"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                        />
                      </>
                    )}
                  </g>
                  {dragLegal &&
                    !dragOrigin &&
                    renderPieceGraphic(drag.piece, pieceTheme, `translate(${tx},${ty})`, {
                      dataDragGhost: true,
                      opacity: dragCapture ? 0.65 : 0.5,
                    })}
                </>
              );
            })()}
          {renderPieceGraphic(drag.piece, pieceTheme, `translate(${drag.x},${drag.y})`, {
            className: 'piece',
            dataId: drag.piece.id,
          })}
        </g>
      )}
    </svg>
  );
};
