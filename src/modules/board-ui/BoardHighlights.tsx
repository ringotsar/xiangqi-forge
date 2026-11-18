/**
 * Renders last-move, selection, check, legal-target and PV overlays on the board.
 *
 * @remarks
 * All SVG groups are pointer-transparent; move legality comes from the caller.
 *
 * @packageDocumentation
 */
import { useMemo } from 'react';
import type { Piece, PieceColor, Position } from '@xiangqi-forge/core/xiangqi-core';
import type { EnginePvMove } from '@xiangqi-forge/core/engine';
import { findKing } from '@xiangqi-forge/core/xiangqi-core';
import { computePvArrow } from './pv-arrow';

/** Board-side highlight information for the last played move. */
export interface BoardLastMove {
  from: Position;
  to: Position;
  piece?: Piece | undefined;
  captured?: Piece | undefined;
}

interface BoardHighlightsProps {
  board: (Piece | null)[][];
  lastMove: BoardLastMove | null;
  pvMove: EnginePvMove | null;
  isInCheck: boolean;
  activeTurn: PieceColor;
  selectedPos: Position | null;
  legalDestinations: Position[] | undefined;
  isFlippingActive: boolean;
  pieceRadius: number;
  posToCoords: (col: number, row: number) => { x: number; y: number };
}

/** Keeps highlight DOM and test ids stable across themes and perspective changes. */
export function BoardHighlights({
  board,
  lastMove,
  pvMove,
  isInCheck,
  activeTurn,
  selectedPos,
  legalDestinations,
  isFlippingActive,
  pieceRadius,
  posToCoords,
}: BoardHighlightsProps) {
  // King position for check aura
  const checkedKingPos = useMemo(() => {
    if (!isInCheck) return null;
    return findKing(board, activeTurn);
  }, [board, isInCheck, activeTurn]);

  // PV Arrow coordinates
  const pvArrowData = useMemo(() => {
    return computePvArrow(pvMove, board, posToCoords);
  }, [pvMove, board, posToCoords]);

  return (
    <>
      {/* Last Move Highlighting */}
      {lastMove && (
        <g className="pointer-events-none">
          {/* From square highlight */}
          {(() => {
            const { x, y } = posToCoords(lastMove.from.col, lastMove.from.row);
            return (
              <g
                key={`last-move-from-${lastMove.from.col}-${lastMove.from.row}`}
                className={isFlippingActive ? 'xiangqi-piece-flipping' : 'xiangqi-piece-no-anim'}
                style={{ transform: `translate(${x}px, ${y}px)` }}
              >
                <circle
                  cx={0}
                  cy={0}
                  r={pieceRadius + 2}
                  fill="rgba(59, 130, 246, 0.28)"
                  stroke="#3b82f6"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />
              </g>
            );
          })()}

          {/* To square highlight */}
          {(() => {
            const { x, y } = posToCoords(lastMove.to.col, lastMove.to.row);
            return (
              <g
                key={`last-move-to-${lastMove.to.col}-${lastMove.to.row}`}
                className={isFlippingActive ? 'xiangqi-piece-flipping' : 'xiangqi-piece-no-anim'}
                style={{ transform: `translate(${x}px, ${y}px)` }}
              >
                <circle
                  cx={0}
                  cy={0}
                  r={pieceRadius + 3}
                  fill="rgba(245, 158, 11, 0.35)"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                />
              </g>
            );
          })()}
        </g>
      )}

      {/* King In-Check Warning Aura */}
      {checkedKingPos && (
        <g
          key={`king-in-check-${checkedKingPos.col}-${checkedKingPos.row}`}
          data-testid="king-in-check-warning"
          className={`pointer-events-none ${
            isFlippingActive ? 'xiangqi-piece-flipping' : 'xiangqi-piece-no-anim'
          }`}
          style={{
            transform: `translate(${posToCoords(checkedKingPos.col, checkedKingPos.row).x}px, ${posToCoords(checkedKingPos.col, checkedKingPos.row).y}px)`,
          }}
        >
          <circle
            cx={0}
            cy={0}
            r={pieceRadius + 8}
            fill="rgba(239, 68, 68, 0.35)"
            filter="url(#auraGlow)"
            className="animate-pulse"
          />
          <circle
            cx={0}
            cy={0}
            r={pieceRadius + 5}
            fill="none"
            stroke="#ef4444"
            strokeWidth="3"
            className="animate-ping"
          />
        </g>
      )}

      {/* Selected Square Highlight */}
      {selectedPos &&
        (() => {
          const { x, y } = posToCoords(selectedPos.col, selectedPos.row);
          return (
            <g
              key={`selected-square-${selectedPos.col}-${selectedPos.row}`}
              data-testid="selected-square-highlight"
              className={`pointer-events-none ${
                isFlippingActive ? 'xiangqi-piece-flipping' : 'xiangqi-piece-no-anim'
              }`}
              style={{ transform: `translate(${x}px, ${y}px)` }}
            >
              <circle
                cx={0}
                cy={0}
                r={pieceRadius + 4}
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                className="animate-pulse"
              />
            </g>
          );
        })()}

      {/* Legal Moves Destination Targets (Mockup Style) */}
      {legalDestinations &&
        legalDestinations.map((dest, idx) => {
          const { x, y } = posToCoords(dest.col, dest.row);
          const targetPiece = board[dest.row]?.[dest.col];
          const isCapture = Boolean(targetPiece);

          return (
            <g
              key={`dest_${dest.col}_${dest.row}_${idx}`}
              data-testid={`legal-target-${dest.col}-${dest.row}`}
              className="pointer-events-none"
              style={{ transform: `translate(${x}px, ${y}px)` }}
            >
              {isCapture ? (
                <circle
                  cx={0}
                  cy={0}
                  r={pieceRadius + 2}
                  fill="rgba(239, 68, 68, 0.2)"
                  stroke="#ef4444"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                  className="animate-pulse"
                />
              ) : (
                <circle
                  cx={0}
                  cy={0}
                  r={13}
                  fill="rgba(56, 189, 248, 0.25)"
                  stroke="#0284c7"
                  strokeWidth="2"
                  strokeDasharray="3 3"
                />
              )}
            </g>
          );
        })}

      {/* Tactical Best Move PV Arrow Overlay */}
      {pvArrowData && (
        <g
          data-testid="engine-best-move-arrow"
          data-uci={pvMove?.uci ?? ''}
          className="pointer-events-none transition-opacity duration-200"
          style={{ opacity: isFlippingActive ? 0 : 1 }}
        >
          {pvArrowData.type === 'straight' ? (
            <>
              {/* Outer Glow */}
              <line
                x1={pvArrowData.x1}
                y1={pvArrowData.y1}
                x2={pvArrowData.x2}
                y2={pvArrowData.y2}
                stroke="#06b6d4"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.35"
                filter="url(#auraGlow)"
              />
              {/* Core Arrow */}
              <line
                x1={pvArrowData.x1}
                y1={pvArrowData.y1}
                x2={pvArrowData.x2}
                y2={pvArrowData.y2}
                stroke="#06b6d4"
                strokeWidth="4"
                strokeLinecap="round"
                markerEnd="url(#pvArrowHead)"
                opacity="0.9"
              />
            </>
          ) : (
            <>
              {/* Outer Glow */}
              <path
                d={pvArrowData.d}
                stroke="#06b6d4"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity="0.35"
                filter="url(#auraGlow)"
              />
              {/* Core Arrow */}
              <path
                d={pvArrowData.d}
                stroke="#06b6d4"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                markerEnd="url(#pvArrowHead)"
                opacity="0.9"
              />
            </>
          )}
          {/* Target highlight ring */}
          <circle
            cx={pvArrowData.targetX}
            cy={pvArrowData.targetY}
            r={pieceRadius + 2}
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2.5"
            strokeDasharray="3 3"
            opacity="0.8"
          />
        </g>
      )}
    </>
  );
}
