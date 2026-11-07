import React, { useMemo, useRef, useEffect, useState } from 'react';
import { Piece, Position } from '../xiangqi-core/types';
import { PieceView } from './PieceView';
import { PieceStyleMode, BoardTheme, PieceTheme } from './types';
import { CLASSIC_WOOD_BOARD } from './themes';
import { EnginePvMove } from '../engine/types';
import { findKing } from '../xiangqi-core/board';
import { PERSPECTIVE_FLIP_DURATION_MS } from './constants';

export { PERSPECTIVE_FLIP_DURATION_MS } from './constants';

interface XiangqiBoardProps {
  board: (Piece | null)[][];
  isFlipped?: boolean | undefined;
  styleMode?: PieceStyleMode | undefined;
  boardTheme?: BoardTheme | undefined;
  pieceTheme?: PieceTheme | undefined;
  lastMove?: {
    from: Position;
    to: Position;
    piece?: Piece | undefined;
    captured?: Piece | undefined;
  } | null | undefined;
  pvMove?: EnginePvMove | null | undefined;
  isInCheck?: boolean | undefined;
  activeTurn?: 'red' | 'black' | undefined;
  selectedPos?: Position | null | undefined;
  animated?: boolean | undefined;
  onSquareClick?: ((pos: Position) => void) | undefined;
}

export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  board,
  isFlipped = false,
  styleMode: propStyleMode,
  boardTheme = CLASSIC_WOOD_BOARD,
  pieceTheme,
  lastMove = null,
  pvMove = null,
  isInCheck = false,
  activeTurn = 'red',
  selectedPos = null,
  animated = true,
  onSquareClick,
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
  // Dimensions
  const marginX = 46;
  const marginY = 46;
  const cellSize = 56;
  const width = marginX * 2 + 8 * cellSize; // 92 + 448 = 540
  const height = marginY * 2 + 9 * cellSize; // 92 + 504 = 596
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

  // King position for check aura
  const checkedKingPos = useMemo(() => {
    if (!isInCheck) return null;
    return findKing(board, activeTurn);
  }, [board, isInCheck, activeTurn]);

  // Cross-markers corner drawings
  const renderCrossMarker = (col: number, row: number, corners: ('tl' | 'tr' | 'bl' | 'br')[]) => {
    const { x, y } = posToCoords(col, row);
    const d = 4;
    const len = 7;
    const stroke = boardTheme.markerColor || boardTheme.gridLine;

    return (
      <g key={`marker_${col}_${row}`}>
        {corners.includes('tl') && (
          <path
            d={`M ${x - d - len} ${y - d} H ${x - d} V ${y - d - len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
        {corners.includes('tr') && (
          <path
            d={`M ${x + d + len} ${y - d} H ${x + d} V ${y - d - len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
        {corners.includes('bl') && (
          <path
            d={`M ${x - d - len} ${y + d} H ${x - d} V ${y + d + len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
        {corners.includes('br') && (
          <path
            d={`M ${x + d + len} ${y + d} H ${x + d} V ${y + d + len}`}
            stroke={stroke}
            strokeWidth="1.5"
            fill="none"
          />
        )}
      </g>
    );
  };

  // Cross markers definition
  const starPoints: { col: number; row: number; corners: ('tl' | 'tr' | 'bl' | 'br')[] }[] = [
    // Cannons
    { col: 1, row: 2, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 7, row: 2, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 1, row: 7, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 7, row: 7, corners: ['tl', 'tr', 'bl', 'br'] },
    // Soldiers Red
    { col: 0, row: 3, corners: ['tr', 'br'] },
    { col: 2, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 4, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 6, row: 3, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 8, row: 3, corners: ['tl', 'bl'] },
    // Soldiers Black
    { col: 0, row: 6, corners: ['tr', 'br'] },
    { col: 2, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 4, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 6, row: 6, corners: ['tl', 'tr', 'bl', 'br'] },
    { col: 8, row: 6, corners: ['tl', 'bl'] },
  ];

  // Nine Palaces diagonals
  const redPalaceLines = useMemo(() => {
    const p1 = posToCoords(3, 0);
    const p2 = posToCoords(5, 2);
    const p3 = posToCoords(5, 0);
    const p4 = posToCoords(3, 2);
    return [
      { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y },
      { x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y },
    ];
  }, [posToCoords]);

  const blackPalaceLines = useMemo(() => {
    const p1 = posToCoords(3, 7);
    const p2 = posToCoords(5, 9);
    const p3 = posToCoords(5, 7);
    const p4 = posToCoords(3, 9);
    return [
      { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y },
      { x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y },
    ];
  }, [posToCoords]);

  // PV Arrow coordinates
  const pvArrowData = useMemo(() => {
    if (!pvMove) return null;
    const start = posToCoords(pvMove.from.col, pvMove.from.row);
    const end = posToCoords(pvMove.to.col, pvMove.to.row);

    // Shorten line slightly so arrow head doesn't overlap piece center
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) return null;

    const shortenEnd = 16;
    const x2 = end.x - (dx / dist) * shortenEnd;
    const y2 = end.y - (dy / dist) * shortenEnd;

    return {
      x1: start.x,
      y1: start.y,
      x2,
      y2,
      targetX: end.x,
      targetY: end.y,
    };
  }, [pvMove, posToCoords]);

  // Persistent registry of all pieces in the current game to guarantee 100% stable DOM node order
  const pieceRegistryRef = useRef<Map<string, { piece: Piece; col: number; row: number; isAlive: boolean }>>(new Map());
  const prevFirstPieceIdRef = useRef<string | null>(null);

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
      a.piece.id.localeCompare(b.piece.id)
    );
  }, [board]);

  return (
    <div className="relative w-full max-w-[560px] mx-auto select-none aspect-[540/596]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full rounded-xl shadow-2xl drop-shadow-md overflow-hidden"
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
        </defs>

        {/* Board Background */}
        <rect
          x="0"
          y="0"
          width={width}
          height={height}
          fill="url(#boardWoodGradient)"
          rx="12"
        />

        {/* Outer Border with double trim */}
        <rect
          x="12"
          y="12"
          width={width - 24}
          height={height - 24}
          fill="none"
          stroke={boardTheme.boardBorder}
          strokeWidth="3.5"
          rx="8"
        />
        <rect
          x="18"
          y="18"
          width={width - 36}
          height={height - 36}
          fill="none"
          stroke={boardTheme.borderTrim || boardTheme.boardBorder}
          strokeWidth="1"
          rx="6"
        />

        {/* Horizontal Traverse Lines (10 lines) */}
        {Array.from({ length: 10 }).map((_, r) => {
          const left = posToCoords(0, r);
          const right = posToCoords(8, r);
          return (
            <line
              key={`row_${r}`}
              x1={left.x}
              y1={left.y}
              x2={right.x}
              y2={right.y}
              stroke={boardTheme.gridLine}
              strokeWidth="1.5"
            />
          );
        })}

        {/* Vertical Column Lines (9 columns) */}
        {Array.from({ length: 9 }).map((_, c) => {
          // Border columns (0 and 8) cross the river
          if (c === 0 || c === 8) {
            const top = posToCoords(c, 9);
            const bottom = posToCoords(c, 0);
            return (
              <line
                key={`col_${c}`}
                x1={top.x}
                y1={top.y}
                x2={bottom.x}
                y2={bottom.y}
                stroke={boardTheme.gridLine}
                strokeWidth="1.5"
              />
            );
          }

          // Inner columns: broken at the river (row 4 to 5)
          const southBank = posToCoords(c, 4);
          const southBottom = posToCoords(c, 0);
          const northBank = posToCoords(c, 5);
          const northTop = posToCoords(c, 9);

          return (
            <g key={`col_${c}`}>
              <line
                x1={southBottom.x}
                y1={southBottom.y}
                x2={southBank.x}
                y2={southBank.y}
                stroke={boardTheme.gridLine}
                strokeWidth="1.5"
              />
              <line
                x1={northBank.x}
                y1={northBank.y}
                x2={northTop.x}
                y2={northTop.y}
                stroke={boardTheme.gridLine}
                strokeWidth="1.5"
              />
            </g>
          );
        })}

        {/* River (楚河 漢界 or custom) */}
        {(() => {
          const row4Y = posToCoords(0, 4).y;
          const row5Y = posToCoords(0, 5).y;
          const riverMidY = (row4Y + row5Y) / 2;
          const col2X = posToCoords(2, 4).x;
          const col6X = posToCoords(6, 4).x;

          const riverLeft = boardTheme.riverLabel?.left ?? '楚 河';
          const riverRight = boardTheme.riverLabel?.right ?? '漢 界';

          return (
            <g className="select-none font-chinese pointer-events-none" opacity="0.85">
              <text
                x={col2X}
                y={riverMidY + 7}
                textAnchor="middle"
                fontSize="22"
                fontWeight="700"
                fill={boardTheme.riverText}
                letterSpacing={riverLeft.length <= 3 ? '12' : '4'}
              >
                {riverLeft}
              </text>
              <text
                x={col6X}
                y={riverMidY + 7}
                textAnchor="middle"
                fontSize="22"
                fontWeight="700"
                fill={boardTheme.riverText}
                letterSpacing={riverRight.length <= 3 ? '12' : '4'}
              >
                {riverRight}
              </text>
            </g>
          );
        })()}

        {/* Nine Palaces Diagonals */}
        {redPalaceLines.map((line, idx) => (
          <line
            key={`red_palace_${idx}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={boardTheme.palaceLine}
            strokeWidth="1.5"
          />
        ))}
        {blackPalaceLines.map((line, idx) => (
          <line
            key={`black_palace_${idx}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={boardTheme.palaceLine}
            strokeWidth="1.5"
          />
        ))}

        {/* Star / Cross Markers */}
        {starPoints.map(pt => renderCrossMarker(pt.col, pt.row, pt.corners))}

        {/* Coordinates indices outside grid */}
        {Array.from({ length: 9 }).map((_, c) => {
          const coordsBottom = posToCoords(c, 0);
          const coordsTop = posToCoords(c, 9);
          const labelBottom = isFlipped ? 9 - c : c + 1;
          const labelTop = isFlipped ? c + 1 : 9 - c;
          return (
            <g key={`coord_col_${c}`} className="text-xs font-semibold select-none" fill={boardTheme.coordColor} opacity="0.8">
              <text x={coordsBottom.x} y={coordsBottom.y + 26} textAnchor="middle" fontSize="12">
                {labelBottom}
              </text>
              <text x={coordsTop.x} y={coordsTop.y - 18} textAnchor="middle" fontSize="12">
                {labelTop}
              </text>
            </g>
          );
        })}

        {/* Last Move Highlighting */}
        {lastMove && (
          <g className="pointer-events-none">
            {/* From square highlight */}
            {(() => {
              const { x, y } = posToCoords(lastMove.from.col, lastMove.from.row);
              return (
                <g
                  className={
                    isFlippingActive
                      ? 'xiangqi-piece-flipping'
                      : canAnimate
                      ? 'xiangqi-piece'
                      : 'xiangqi-piece-no-anim'
                  }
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
                  className={
                    isFlippingActive
                      ? 'xiangqi-piece-flipping'
                      : canAnimate
                      ? 'xiangqi-piece'
                      : 'xiangqi-piece-no-anim'
                  }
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
            className={`pointer-events-none ${
              isFlippingActive
                ? 'xiangqi-piece-flipping'
                : canAnimate
                ? 'xiangqi-piece'
                : 'xiangqi-piece-no-anim'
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
        {selectedPos && (() => {
          const { x, y } = posToCoords(selectedPos.col, selectedPos.row);
          return (
            <g
              className={`pointer-events-none ${
                isFlippingActive
                  ? 'xiangqi-piece-flipping'
                  : canAnimate
                  ? 'xiangqi-piece'
                  : 'xiangqi-piece-no-anim'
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

        {/* Tactical Best Move PV Arrow Overlay */}
        {pvArrowData && (
          <g
            className="pointer-events-none transition-opacity duration-200"
            style={{ opacity: isFlippingActive ? 0 : 1 }}
          >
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

        {/* Clickable Intersections Layer */}
        {Array.from({ length: 10 }).map((_, r) =>
          Array.from({ length: 9 }).map((__, c) => {
            const { x, y } = posToCoords(c, r);
            return (
              <circle
                key={`click_${c}_${r}`}
                cx={x}
                cy={y}
                r={pieceRadius}
                fill="transparent"
                className="cursor-pointer"
                onClick={() => onSquareClick?.({ col: c, row: r })}
              />
            );
          })
        )}

        {/* Render Pieces Layer with permanent stable DOM nodes */}
        {stablePieceList.map(({ piece, col, row, isAlive }) => {
          const { x, y } = posToCoords(col, row);
          const isSelected = selectedPos?.col === col && selectedPos?.row === row;
          const isMovingPiece =
            isFlippingActive ||
            (Boolean(lastMove) &&
              lastMove?.to.col === col &&
              lastMove?.to.row === row);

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
              onClick={() => onSquareClick?.({ col, row })}
            />
          );
        })}
      </svg>
    </div>
  );
};
