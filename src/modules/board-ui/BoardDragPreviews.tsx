/**
 * The in-progress drag's visual layers: origin marker, magnetic destination
 * preview, and the suspended piece.
 *
 * @remarks
 * Extracted from `XiangqiBoard.tsx`; the markup and its test ids are unchanged,
 * so the SVG node order is preserved. The layers are view data only; board-ui
 * keeps the SVG layers and their test ids.
 *
 * @packageDocumentation
 */
import { PieceView } from './PieceView';
import type { PieceStyleMode, PieceTheme } from './types';
import type { DragPreviewModel, DragState } from './useBoardDrag';

interface BoardDragPreviewsProps {
  dragState: DragState | null;
  previewModel: DragPreviewModel | null;
  posToCoords: (col: number, row: number) => { x: number; y: number };
  pieceRadius: number;
  effectiveStyleMode: PieceStyleMode;
  pieceTheme?: PieceTheme | undefined;
}

/** Visual layers of a drag in progress, drawn over the board. */
export function BoardDragPreviews({
  dragState,
  previewModel,
  posToCoords,
  pieceRadius,
  effectiveStyleMode,
  pieceTheme,
}: BoardDragPreviewsProps) {
  return (
    <>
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
          let tetherStroke = '#10b981';
          if (!isLegal) {
            tetherStroke = '#ef4444';
          } else if (isCapture) {
            tetherStroke = '#f43f5e';
          }

          return (
            <g data-testid="magnetic-preview" className="pointer-events-none select-none">
              {/* 1. Dynamic Magnetic Attraction Tether Line */}
              <line
                data-testid="magnetic-tether-line"
                x1={targetCoords.x}
                y1={targetCoords.y}
                x2={dragState.currentX}
                y2={dragState.currentY}
                stroke={tetherStroke}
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
                    <circle r={pieceRadius + 2} fill="none" stroke="#f43f5e" strokeWidth="1.8" />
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
    </>
  );
}
