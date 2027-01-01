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
import React, { useRef } from 'react';
import { resolveArrowCasing, type BoardTheme, type PieceTheme } from '@xiangqi-forge/design';
import {
  BOARD_CELL,
  BOARD_COLS,
  BOARD_FILES,
  LABEL_BOTTOM,
  LABEL_TOP,
  PIECE_RADIUS,
  xOf,
  yOf,
  type BoardLabState,
  type LabPiece,
} from './board-lab-data';
import { BoardArrowsLayer, BoardBadgesLayer } from './BoardLabArrows';
import { buildAnalysisArrows } from './build-analysis-arrows';
import { BoardBaseLayer } from './BoardLabLayers';
import { BoardHighlightsLayer } from './BoardLabHighlights';
import { renderPieceGraphic } from './board-lab-svg-helpers';
import { useBoardLabDrag } from './board-lab-drag';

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

  const casingCss = resolveArrowCasing(boardTheme.boardBg).css;
  const arrows = buildAnalysisArrows(state);
  const lastPiece = pieces.find((p) => p.id === 'r-cannon');
  const threatenedPawn = pieces.find((p) => p.id === 'r-pawn');
  const redGrad0 = pieceTheme.redDiscGradient[0];
  const redGradEnd = pieceTheme.redDiscGradient[pieceTheme.redDiscGradient.length - 1] ?? redGrad0;
  const blackGrad0 = pieceTheme.blackDiscGradient[0];
  const blackGradEnd =
    pieceTheme.blackDiscGradient[pieceTheme.blackDiscGradient.length - 1] ?? blackGrad0;

  const {
    drag,
    dragTarget,
    dragOrigin,
    dragLegal,
    dragCapture,
    handlePiecePointerDown,
    handlePointerMove,
    handlePointerEnd,
  } = useBoardLabDrag({ svgRef, pieces, onMovePiece });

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
