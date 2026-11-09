import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { Piece, Position } from '../xiangqi-core/types';
import { PieceView } from './PieceView';
import { PieceStyleMode, BoardTheme, PieceTheme } from './types';
import { CLASSIC_WOOD_BOARD } from './themes';
import { EnginePvMove } from '../engine/types';
import { findKing } from '../xiangqi-core/board';
import { PERSPECTIVE_FLIP_DURATION_MS } from './constants';
import { computeMaterialAnalysis } from './captured-pieces';
import { CapturedPiecesCompartment, PlayerDetails } from './CapturedPiecesCompartment';
import { audioService } from '../audio';

export { PERSPECTIVE_FLIP_DURATION_MS } from './constants';
export { computeMaterialAnalysis, PIECE_MATERIAL_VALUES } from './captured-pieces';
export { CapturedPiecesCompartment };
export type { PlayerDetails };

interface XiangqiBoardProps {
  board: (Piece | null)[][];
  isFlipped?: boolean | undefined;
  styleMode?: PieceStyleMode | undefined;
  boardTheme?: BoardTheme | undefined;
  pieceTheme?: PieceTheme | undefined;
  redPlayer?: PlayerDetails | undefined;
  blackPlayer?: PlayerDetails | undefined;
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
  legalDestinations?: Position[] | undefined;
  animated?: boolean | undefined;
  showCoordinates?: boolean | undefined;
  marginX?: number | undefined;
  marginY?: number | undefined;
  onSquareClick?: ((pos: Position) => void) | undefined;
  onPieceDrop?: ((from: Position, to: Position) => void) | undefined;
  showCapturedPieces?: boolean | undefined;
}

/**
 * Deterministically generates an organic hand-drawn Bézier path between two points.
 * Simulates the natural curvature, micro-wobble and pressure of children's felt-tip markers.
 */
function getHandDrawnLinePath(x1: number, y1: number, x2: number, y2: number, seed: number = 0): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len === 0) return `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;

  const nx = -dy / len;
  const ny = dx / len;

  const segments = 4;
  let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const prevT = (i - 1) / segments;
    const midT = (prevT + t) / 2;

    const wobble = Math.sin(seed * 2.7 + i * 2.3) * 1.5 + Math.cos(seed * 1.3 + i * 3.7) * 0.8;

    const midX = x1 + dx * midT + nx * wobble;
    const midY = y1 + dy * midT + ny * wobble;
    const endWobble = i === segments ? 0 : wobble * 0.4;
    const targetX = x1 + dx * t + nx * endWobble;
    const targetY = y1 + dy * t + ny * endWobble;

    d += ` Q ${midX.toFixed(1)} ${midY.toFixed(1)}, ${targetX.toFixed(1)} ${targetY.toFixed(1)}`;
  }
  return d;
}

/**
 * Hand-drawn River component with vector lettering "R I V I È R E", ripples and swimming fish.
 */
const ChildDrawingRiver: React.FC<{
  centerX: number;
  riverMidY: number;
  col2X: number;
  col6X: number;
  marginX: number;
  width: number;
}> = ({ centerX, riverMidY, col2X, col6X, marginX, width }) => {
  const startX = centerX - 68;
  const y = riverMidY - 10;

  return (
    <g className="select-none pointer-events-none" opacity="0.95" filter="url(#handDrawnFilter)">
      {/* Wavy River Water Currents */}
      <path
        d={`M ${marginX + 6} ${riverMidY - 15} Q ${marginX + 28} ${riverMidY - 21} ${marginX + 52} ${riverMidY - 15} T ${marginX + 102} ${riverMidY - 15} M ${width - marginX - 102} ${riverMidY - 15} Q ${width - marginX - 78} ${riverMidY - 21} ${width - marginX - 52} ${riverMidY - 15} T ${width - marginX - 6} ${riverMidY - 15}`}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d={`M ${marginX + 16} ${riverMidY + 16} Q ${marginX + 42} ${riverMidY + 22} ${marginX + 68} ${riverMidY + 16} T ${marginX + 118} ${riverMidY + 16} M ${width - marginX - 118} ${riverMidY + 16} Q ${width - marginX - 92} ${riverMidY + 22} ${width - marginX - 68} ${riverMidY + 16} T ${width - marginX - 16} ${riverMidY + 16}`}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Left Swimming Fish Doodle */}
      <g transform={`translate(${col2X - 32}, ${riverMidY})`}>
        <path
          d="M -14 0 C -10 -6 0 -5 6 0 C 0 5 -10 6 -14 0 Z M -14 0 L -21 -5 L -21 5 Z"
          fill="#e0f2fe"
          stroke="#0284c7"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="2" cy="-1" r="1.2" fill="#0284c7" />
        <path d="M -4 -2 Q -2 0 -4 2" fill="none" stroke="#0284c7" strokeWidth="1" />
      </g>

      {/* Right Swimming Fish Doodle */}
      <g transform={`translate(${col6X + 32}, ${riverMidY})`}>
        <path
          d="M 14 0 C 10 -6 0 -5 -6 0 C 0 5 10 6 14 0 Z M 14 0 L 21 -5 L 21 5 Z"
          fill="#e0f2fe"
          stroke="#0284c7"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="-2" cy="-1" r="1.2" fill="#0284c7" />
        <path d="M 4 -2 Q 2 0 4 2" fill="none" stroke="#0284c7" strokeWidth="1" />
      </g>

      {/* Hand-drawn vector lettering "R I V I È R E" */}
      <g stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* R */}
        <path d={`M ${startX + 1} ${y} Q ${startX + 0.5} ${y + 10} ${startX + 1} ${y + 20}`} />
        <path d={`M ${startX + 1} ${y} Q ${startX + 11} ${y - 1} ${startX + 11} ${y + 7.5} Q ${startX + 11} ${y + 11.5} ${startX + 1} ${y + 11.5}`} />
        <path d={`M ${startX + 3} ${y + 11.5} Q ${startX + 7.5} ${y + 15} ${startX + 12} ${y + 20}`} />

        {/* I */}
        <path d={`M ${startX + 19} ${y} L ${startX + 26} ${y}`} />
        <path d={`M ${startX + 22.5} ${y} Q ${startX + 23} ${y + 10} ${startX + 22.5} ${y + 20}`} />
        <path d={`M ${startX + 19} ${y + 20} L ${startX + 26} ${y + 20}`} />

        {/* V */}
        <path d={`M ${startX + 34} ${y} Q ${startX + 37.5} ${y + 11} ${startX + 40.5} ${y + 20}`} />
        <path d={`M ${startX + 40.5} ${y + 20} Q ${startX + 43.5} ${y + 10} ${startX + 47} ${y}`} />

        {/* I */}
        <path d={`M ${startX + 55} ${y} L ${startX + 62} ${y}`} />
        <path d={`M ${startX + 58.5} ${y} Q ${startX + 58} ${y + 10} ${startX + 58.5} ${y + 20}`} />
        <path d={`M ${startX + 55} ${y + 20} L ${startX + 62} ${y + 20}`} />

        {/* È (accent grave: tilted from upper-left down to lower-right) */}
        <path d={`M ${startX + 70} ${y} Q ${startX + 69.5} ${y + 10} ${startX + 70} ${y + 20}`} />
        <path d={`M ${startX + 70} ${y} Q ${startX + 76} ${y - 0.5} ${startX + 80} ${y}`} />
        <path d={`M ${startX + 70} ${y + 10} Q ${startX + 75} ${y + 9.5} ${startX + 78} ${y + 10}`} />
        <path d={`M ${startX + 70} ${y + 20} Q ${startX + 76} ${y + 19.5} ${startX + 81} ${y + 20}`} />
        <path d={`M ${startX + 72} ${y - 6} Q ${startX + 74.5} ${y - 3} ${startX + 77} ${y - 0.5}`} strokeWidth="2.8" />

        {/* R */}
        <path d={`M ${startX + 89} ${y} Q ${startX + 88.5} ${y + 10} ${startX + 89} ${y + 20}`} />
        <path d={`M ${startX + 89} ${y} Q ${startX + 99} ${y - 1} ${startX + 99} ${y + 7.5} Q ${startX + 99} ${y + 11.5} ${startX + 89} ${y + 11.5}`} />
        <path d={`M ${startX + 91} ${y + 11.5} Q ${startX + 95.5} ${y + 15} ${startX + 100} ${y + 20}`} />

        {/* E */}
        <path d={`M ${startX + 108} ${y} Q ${startX + 107.5} ${y + 10} ${startX + 108} ${y + 20}`} />
        <path d={`M ${startX + 108} ${y} Q ${startX + 114} ${y - 0.5} ${startX + 118} ${y}`} />
        <path d={`M ${startX + 108} ${y + 10} Q ${startX + 113} ${y + 9.5} ${startX + 116} ${y + 10}`} />
        <path d={`M ${startX + 108} ${y + 20} Q ${startX + 114} ${y + 19.5} ${startX + 119} ${y + 20}`} />
      </g>
    </g>
  );
};

/**
 * Hand-drawn margin decorations: happy suns, fluffy clouds, stars, and hearts.
 */
const ChildDrawingDoodles: React.FC<{ width: number; marginX: number }> = ({ width }) => {
  const rightOffset = width - 540;
  return (
    <g className="select-none pointer-events-none" filter="url(#handDrawnFilter)">
      {/* Top-Left Happy Sun */}
      <g transform="translate(32, 22)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
          const rad = (angle * Math.PI) / 180;
          return (
            <line
              key={`sun_ray_${angle}`}
              x1={Math.cos(rad) * 9}
              y1={Math.sin(rad) * 9}
              x2={Math.cos(rad) * 14}
              y2={Math.sin(rad) * 14}
              stroke="#f59e0b"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="0" cy="0" r="8" fill="#facc15" stroke="#f59e0b" strokeWidth="1.4" />
        <circle cx="-2.5" cy="-2" r="0.9" fill="#78350f" />
        <circle cx="2.5" cy="-2" r="0.9" fill="#78350f" />
        <path d="M -3 1.5 Q 0 4.5 3 1.5" fill="none" stroke="#78350f" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* Top-Right Happy Sun */}
      <g transform={`translate(${width - 32}, 22)`}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
          const rad = (angle * Math.PI) / 180;
          return (
            <line
              key={`sun2_ray_${angle}`}
              x1={Math.cos(rad) * 9}
              y1={Math.sin(rad) * 9}
              x2={Math.cos(rad) * 14}
              y2={Math.sin(rad) * 14}
              stroke="#f59e0b"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="0" cy="0" r="8" fill="#facc15" stroke="#f59e0b" strokeWidth="1.4" />
        <circle cx="-2.5" cy="-2" r="0.9" fill="#78350f" />
        <circle cx="2.5" cy="-2" r="0.9" fill="#78350f" />
        <path d="M -3 1.5 Q 0 4.5 3 1.5" fill="none" stroke="#78350f" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* Top Margin Clouds */}
      <g transform={`translate(${Math.round(width * 0.33)}, 16)`}>
        <path
          d="M -9 2 C -11 -2 -8 -5 -5 -4 C -3 -7 3 -7 5 -4 C 9 -5 11 -2 9 2 C 12 5 9 7 6 6 L -6 6 C -10 7 -12 5 -9 2 Z"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </g>
      <g transform={`translate(${Math.round(width * 0.67)}, 16)`}>
        <path
          d="M -9 2 C -11 -2 -8 -5 -5 -4 C -3 -7 3 -7 5 -4 C 9 -5 11 -2 9 2 C 12 5 9 7 6 6 L -6 6 C -10 7 -12 5 -9 2 Z"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </g>

      {/* Colorful Five-Pointed Left Margin Stars */}
      <path
        d="M 24 95 L 25.5 98.5 L 29.5 99 L 26.5 101.8 L 27.5 105.8 L 24 103.5 L 20.5 105.8 L 21.5 101.8 L 18.5 99 L 22.5 98.5 Z"
        fill="#10b981"
        stroke="#047857"
        strokeWidth="1"
      />
      <path
        d="M 26 135 L 27.5 138.5 L 31.5 139 L 28.5 141.8 L 29.5 145.8 L 26 143.5 L 22.5 145.8 L 23.5 141.8 L 20.5 139 L 24.5 138.5 Z"
        fill="#fbbf24"
        stroke="#f59e0b"
        strokeWidth="1"
      />
      <path
        d="M 22 415 L 23.5 418.5 L 27.5 419 L 24.5 421.8 L 25.5 425.8 L 22 423.5 L 18.5 425.8 L 19.5 421.8 L 16.5 419 L 20.5 418.5 Z"
        fill="#fbbf24"
        stroke="#f59e0b"
        strokeWidth="1"
      />
      <path
        d="M 25 555 L 26.5 558.5 L 30.5 559 L 27.5 561.8 L 28.5 565.8 L 25 563.5 L 21.5 565.8 L 22.5 561.8 L 19.5 559 L 23.5 558.5 Z"
        fill="#f97316"
        stroke="#ea580c"
        strokeWidth="1"
      />

      {/* Little Hearts in Left Margin */}
      <path
        d="M 24 245 C 24 242 20 240 18 243 C 16 240 12 242 12 245 C 12 250 18 254 18 254 C 18 254 24 250 24 245 Z"
        fill="#fb7185"
        stroke="#e11d48"
        strokeWidth="1.1"
      />
      <path
        d="M 22 485 C 22 482 18 480 16 483 C 14 480 10 482 10 485 C 10 490 16 494 16 494 C 16 494 22 490 22 485 Z"
        fill="#34d399"
        stroke="#059669"
        strokeWidth="1.1"
      />

      {/* Right Margin Stars & Hearts - dynamically translated with rightOffset */}
      <g transform={`translate(${rightOffset}, 0)`}>
        <path
          d="M 520 220 C 520 217 516 215 514 218 C 512 215 508 217 508 220 C 508 225 514 229 514 229 C 514 229 520 225 520 220 Z"
          fill="#e11d48"
          stroke="#be123c"
          strokeWidth="1.1"
        />
        <path
          d="M 522 255 C 522 252 518 250 516 253 C 514 250 510 252 510 255 C 510 260 516 264 516 264 C 516 264 522 260 522 255 Z"
          fill="#f97316"
          stroke="#ea580c"
          strokeWidth="1.1"
        />
        <path
          d="M 522 415 L 523.5 418.5 L 527.5 419 L 524.5 421.8 L 525.5 425.8 L 522 423.5 L 518.5 425.8 L 519.5 421.8 L 516.5 419 L 520.5 418.5 Z"
          fill="#fbbf24"
          stroke="#f59e0b"
          strokeWidth="1"
        />
        <path
          d="M 522 465 C 522 462 518 460 516 463 C 514 460 510 462 510 465 C 510 470 516 474 516 474 C 516 474 522 470 522 465 Z"
          fill="#60a5fa"
          stroke="#2563eb"
          strokeWidth="1.1"
        />
        <path
          d="M 522 520 L 523.5 523.5 L 527.5 524 L 524.5 526.8 L 525.5 530.8 L 522 528.5 L 518.5 530.8 L 519.5 526.8 L 516.5 524 L 520.5 523.5 Z"
          fill="#10b981"
          stroke="#047857"
          strokeWidth="1"
        />
      </g>
    </g>
  );
};

export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  board,
  isFlipped = false,
  styleMode: propStyleMode,
  boardTheme = CLASSIC_WOOD_BOARD,
  pieceTheme,
  redPlayer,
  blackPlayer,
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

  const svgRef = useRef<SVGSVGElement | null>(null);

  const getSvgCoordinates = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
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
    [width, height]
  );

  // Drag & drop state for fluid mouse and touch interactions with magnetic snapping
  interface DragState {
    piece: Piece;
    from: Position;
    currentX: number;
    currentY: number;
    magneticTarget: Position | null;
    pointerType: string;
  }

  const [dragState, setDragState] = useState<DragState | null>(null);

  // Active interaction tracking for click-to-move (souris & tactile) and drag-and-drop
  const interactionRef = useRef<{
    pointerId: number;
    pointerType: string;
    from: Position;
    piece: Piece | null;
    startClientX: number;
    startClientY: number;
    startSvgX: number;
    startSvgY: number;
    currentSvgX: number;
    currentSvgY: number;
    isDragging: boolean;
  } | null>(null);

  // Guard to prevent synthetic or delayed native click events from firing a duplicate action
  const suppressClickRef = useRef<boolean>(false);

  const triggerSquareClick = (col: number, row: number) => {
    suppressClickRef.current = true;
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 150);
    onSquareClick?.({ col, row });
  };

  const handleSquareClick = (col: number, row: number) => {
    audioService.ensureAudioContext();
    if (suppressClickRef.current) return;
    onSquareClick?.({ col, row });
  };

  const handlePointerDownSquare = (
    col: number,
    row: number,
    piece: Piece | null,
    e: React.PointerEvent
  ) => {
    audioService.ensureAudioContext();
    // Only primary pointer button (left mouse click: 0) or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const pt = getSvgCoordinates(e.clientX, e.clientY);
    const isDraggablePiece =
      piece !== null && (!activeTurn || piece.color === activeTurn);

    interactionRef.current = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      from: { col, row },
      piece: isDraggablePiece ? piece : null,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startSvgX: pt.x,
      startSvgY: pt.y,
      currentSvgX: pt.x,
      currentSvgY: pt.y,
      isDragging: false,
    };
  };

  const handleBoardPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const interaction = interactionRef.current;
    if (!interaction || interaction.pointerId !== e.pointerId) return;

    const pt = getSvgCoordinates(e.clientX, e.clientY);
    interaction.currentSvgX = pt.x;
    interaction.currentSvgY = pt.y;

    const dist = Math.hypot(
      e.clientX - interaction.startClientX,
      e.clientY - interaction.startClientY
    );

    // Generous threshold to protect finger taps from tremor: 10px on touch, 5px on mouse
    const dragThreshold = interaction.pointerType === 'touch' ? 10 : 5;

    // Only engage drag mode if there is an active piece and threshold is crossed
    if (!interaction.isDragging && dist >= dragThreshold && interaction.piece) {
      interaction.isDragging = true;

      // Capture pointer on SVG container only once actual dragging begins
      const svg = svgRef.current;
      if (svg && typeof svg.setPointerCapture === 'function') {
        try {
          svg.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

      // Pre-select the piece as drag initiates so candidate destinations light up
      onSquareClick?.(interaction.from);
    }

    if (interaction.isDragging && interaction.piece) {
      const touchOffsetY = interaction.pointerType === 'touch' ? 28 : 0;
      const effectiveY = pt.y - touchOffsetY;

      const nearest = coordsToPos(pt.x, effectiveY);
      let magneticTarget: Position | null = null;

      if (
        nearest.col >= 0 &&
        nearest.col <= 8 &&
        nearest.row >= 0 &&
        nearest.row <= 9
      ) {
        const center = posToCoords(nearest.col, nearest.row);
        const d = Math.hypot(pt.x - center.x, effectiveY - center.y);
        if (d <= cellSize * 0.88) {
          magneticTarget = nearest;
        }
      }

      setDragState({
        piece: interaction.piece,
        from: interaction.from,
        currentX: pt.x,
        currentY: effectiveY,
        magneticTarget,
        pointerType: interaction.pointerType,
      });
    }
  };

  const handleBoardPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const interaction = interactionRef.current;
    if (!interaction || interaction.pointerId !== e.pointerId) return;

    const svg = svgRef.current;
    if (svg && typeof svg.releasePointerCapture === 'function') {
      try {
        svg.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    const wasDragging = interaction.isDragging;
    const fromPos = interaction.from;
    const pointerType = interaction.pointerType;

    interactionRef.current = null;
    setDragState(null);

    if (wasDragging) {
      // Suppress any delayed native click after dragging
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 150);

      const touchOffsetY = pointerType === 'touch' ? 28 : 0;
      const effectiveY = interaction.currentSvgY - touchOffsetY;
      const nearest = coordsToPos(interaction.currentSvgX, effectiveY);

      let targetPos: Position | null = null;
      if (
        nearest.col >= 0 &&
        nearest.col <= 8 &&
        nearest.row >= 0 &&
        nearest.row <= 9
      ) {
        const center = posToCoords(nearest.col, nearest.row);
        const d = Math.hypot(interaction.currentSvgX - center.x, effectiveY - center.y);
        if (d <= cellSize * 0.88) {
          targetPos = nearest;
        }
      }

      if (targetPos) {
        if (targetPos.col === fromPos.col && targetPos.row === fromPos.row) {
          // Dropped on origin square: keep selected without moving
        } else {
          const isLegal =
            !legalDestinations ||
            legalDestinations.length === 0 ||
            legalDestinations.some(
              (d) => d.col === targetPos!.col && d.row === targetPos!.row
            );

          if (isLegal) {
            if (onPieceDrop) {
              onPieceDrop(fromPos, targetPos);
            } else {
              onSquareClick?.(targetPos);
            }
          }
        }
      }
    } else {
      // THIS WAS A CLEAN CLICK OR TAP!
      // Instantly trigger click for the clicked square (works 100% on mouse & touch)
      triggerSquareClick(fromPos.col, fromPos.row);
    }
  };

  const handleBoardPointerCancel = (e: React.PointerEvent<SVGSVGElement>) => {
    if (interactionRef.current && interactionRef.current.pointerId === e.pointerId) {
      const svg = svgRef.current;
      if (svg && typeof svg.releasePointerCapture === 'function') {
        try {
          svg.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      interactionRef.current = null;
      setDragState(null);
    }
  };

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

  // Material & captured pieces analysis
  const materialAnalysis = useMemo(() => {
    return computeMaterialAnalysis(board);
  }, [board]);

  // Display mode for compartments: 'captured' (prises) or 'eliminated' (pertes)
  const [displayMode, setDisplayMode] = useState<'captured' | 'eliminated'>(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem('xiangqi_captured_display_mode');
        if (stored === 'captured' || stored === 'eliminated') return stored;
      }
    } catch {
      // ignore localStorage errors in restricted environments
    }
    return 'captured';
  });

  const toggleDisplayMode = useCallback(() => {
    setDisplayMode((prev) => {
      const next = prev === 'captured' ? 'eliminated' : 'captured';
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem('xiangqi_captured_display_mode', next);
        }
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const topCamp: 'red' | 'black' = isFlipped ? 'red' : 'black';
  const bottomCamp: 'red' | 'black' = isFlipped ? 'black' : 'red';

  const topPieces =
    displayMode === 'captured'
      ? topCamp === 'red'
        ? materialAnalysis.redCaptured
        : materialAnalysis.blackCaptured
      : topCamp === 'red'
      ? materialAnalysis.redEliminated
      : materialAnalysis.blackEliminated;

  const bottomPieces =
    displayMode === 'captured'
      ? bottomCamp === 'red'
        ? materialAnalysis.redCaptured
        : materialAnalysis.blackCaptured
      : bottomCamp === 'red'
      ? materialAnalysis.redEliminated
      : materialAnalysis.blackEliminated;

  const topHasAdvantage = materialAnalysis.advantageCamp === topCamp;
  const bottomHasAdvantage = materialAnalysis.advantageCamp === bottomCamp;

  const topPlayer = topCamp === 'red' ? redPlayer : blackPlayer;
  const bottomPlayer = bottomCamp === 'red' ? redPlayer : blackPlayer;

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
          pieces={topPieces}
          hasAdvantage={topHasAdvantage}
          advantageValue={materialAnalysis.advantageValue}
          formattedAdvantage={materialAnalysis.formattedAdvantage}
          materialTotal={
            topCamp === 'red' ? materialAnalysis.redMaterial : materialAnalysis.blackMaterial
          }
          displayMode={displayMode}
          onToggleDisplayMode={toggleDisplayMode}
          pieceTheme={pieceTheme}
          styleMode={effectiveStyleMode}
          isActiveTurn={activeTurn === topCamp}
        />
      )}

      {/* Xiangqi Board SVG with Aspect-Ratio */}
      <div
        className="relative w-full select-none"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
      <svg
        ref={svgRef}
        data-testid="xiangqi-board-svg"
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full rounded-xl shadow-2xl drop-shadow-md overflow-hidden touch-none select-none"
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={handleBoardPointerCancel}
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
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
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

        {/* Outer Frame (Traditional wood boards only) */}
        {!boardTheme.isChildDrawing && (
          <>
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
          </>
        )}

        {/* Child Drawing Board Margin Doodles */}
        {boardTheme.isChildDrawing && (
          <ChildDrawingDoodles width={width} marginX={marginX} />
        )}

        {/* Horizontal Traverse Lines (10 lines) */}
        {Array.from({ length: 10 }).map((_, r) => {
          const left = posToCoords(0, r);
          const right = posToCoords(8, r);

          if (boardTheme.isChildDrawing) {
            // Rows 0 and 9 are the outer borders on which pieces sit,
            // handled with the thick double border (blue doubled by red)!
            if (r === 0 || r === 9) {
              return null;
            }
            const markerColor = r <= 4 ? '#dc2626' : '#2563eb';
            return (
              <path
                key={`row_${r}`}
                d={getHandDrawnLinePath(left.x, left.y, right.x, right.y, r * 17 + 5)}
                stroke={markerColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
                filter="url(#handDrawnFilter)"
              />
            );
          }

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
            if (boardTheme.isChildDrawing) {
              // Cols 0 and 8 are the outer borders on which pieces sit,
              // handled with the thick double border (blue doubled by red)!
              return null;
            }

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

          if (boardTheme.isChildDrawing) {
            return (
              <g key={`col_${c}`} filter="url(#handDrawnFilter)">
                <path
                  d={getHandDrawnLinePath(southBottom.x, southBottom.y, southBank.x, southBank.y, c * 29 + 7)}
                  stroke="#dc2626"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={getHandDrawnLinePath(northBank.x, northBank.y, northTop.x, northTop.y, c * 29 + 11)}
                  stroke="#2563eb"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            );
          }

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

        {/* Child Drawing: Bordures externes de la grille sur lesquelles reposent les pièces au début */}
        {boardTheme.isChildDrawing && (() => {
          const pTL = posToCoords(0, 9);
          const pTR = posToCoords(8, 9);
          const pBR = posToCoords(8, 0);
          const pBL = posToCoords(0, 0);

          const xLeft = Math.min(pTL.x, pTR.x, pBR.x, pBL.x);
          const xRight = Math.max(pTL.x, pTR.x, pBR.x, pBL.x);
          const yTop = Math.min(pTL.y, pTR.y, pBR.y, pBL.y);
          const yBottom = Math.max(pTL.y, pTR.y, pBR.y, pBL.y);

          const dOut = 4.0; // Ligne rouge extérieure décalée de 4px vers l'extérieur

          return (
            <g filter="url(#handDrawnFilter)" className="pointer-events-none" key="child_grid_outer_borders">
              {/* === LIGNE EXTÉRIEURE ROUGE (doublant le bleu vers l'extérieur, strokeWidth 3.8) === */}
              {/* Bordure supérieure rouge (Row 9) */}
              <path
                d={getHandDrawnLinePath(xLeft - dOut, yTop - dOut, xRight + dOut, yTop - dOut, 101)}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure droite rouge (Col 8) */}
              <path
                d={getHandDrawnLinePath(xRight + dOut, yTop - dOut, xRight + dOut, yBottom + dOut, 102)}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure inférieure rouge (Row 0) */}
              <path
                d={getHandDrawnLinePath(xRight + dOut, yBottom + dOut, xLeft - dOut, yBottom + dOut, 103)}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure gauche rouge (Col 0) */}
              <path
                d={getHandDrawnLinePath(xLeft - dOut, yBottom + dOut, xLeft - dOut, yTop - dOut, 104)}
                stroke="#dc2626"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />

              {/* === LIGNE PRINCIPALE BLEUE (axe de la grille sur lequel reposent les pièces, strokeWidth 3.8) === */}
              {/* Bordure supérieure bleue (Row 9, sous les pièces du haut) */}
              <path
                d={getHandDrawnLinePath(xLeft, yTop, xRight, yTop, 105)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure droite bleue (Col 8, sous les pièces de droite) */}
              <path
                d={getHandDrawnLinePath(xRight, yTop, xRight, yBottom, 106)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure inférieure bleue (Row 0, sous les pièces du bas) */}
              <path
                d={getHandDrawnLinePath(xRight, yBottom, xLeft, yBottom, 107)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Bordure gauche bleue (Col 0, sous les pièces de gauche) */}
              <path
                d={getHandDrawnLinePath(xLeft, yBottom, xLeft, yTop, 108)}
                stroke="#2563eb"
                strokeWidth="3.8"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          );
        })()}

        {/* River (楚河 漢界 or custom) */}
        {(() => {
          const row4Y = posToCoords(0, 4).y;
          const row5Y = posToCoords(0, 5).y;
          const riverMidY = (row4Y + row5Y) / 2;
          const col2X = posToCoords(2, 4).x;
          const col6X = posToCoords(6, 4).x;
          const centerX = (col2X + col6X) / 2;

          const riverLeft = boardTheme.riverLabel?.left ?? '楚 河';
          const riverRight = boardTheme.riverLabel?.right ?? '漢 界';

          if (boardTheme.isChildDrawing) {
            return (
              <ChildDrawingRiver
                centerX={centerX}
                riverMidY={riverMidY}
                col2X={col2X}
                col6X={col6X}
                marginX={marginX}
                width={width}
              />
            );
          }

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

        {/* Nine Palaces Diagonals & Multi-Colored Castle ("Le château") */}
        {boardTheme.isChildDrawing ? (
          <g filter="url(#handDrawnFilter)" className="pointer-events-none">
            {/* Helper to render the multi-colored palace for Child Drawing theme */}
            {[
              { c1: { col: 3, row: 0 }, c2: { col: 5, row: 2 }, seedBase: 300, key: 'south_chateau' },
              { c1: { col: 3, row: 7 }, c2: { col: 5, row: 9 }, seedBase: 400, key: 'north_chateau' },
            ].map(({ c1, c2, seedBase, key }) => {
              const pTL = posToCoords(c1.col, c1.row);
              const pBR = posToCoords(c2.col, c2.row);
              const xMin = Math.min(pTL.x, pBR.x);
              const xMax = Math.max(pTL.x, pBR.x);
              const yMin = Math.min(pTL.y, pBR.y);
              const yMax = Math.max(pTL.y, pBR.y);

              // 5 saturated, distinct colored stripes for the diagonals as on the drawing:
              // Forest Green, Golden Yellow, Bright Orange, Fiery Red, Royal Blue
              const diagStripes = [
                { stroke: '#15803d', width: '2.8', offset: -4.0 },
                { stroke: '#facc15', width: '3.2', offset: -2.0 },
                { stroke: '#f97316', width: '3.0', offset:  0.0 },
                { stroke: '#dc2626', width: '3.0', offset:  2.0 },
                { stroke: '#2563eb', width: '2.6', offset:  4.0 },
              ];

              return (
                <g key={key}>
                  {/* 1. Thick colorful walls framing the palace castle box (Green, Red, Yellow) */}
                  {/* Foundation Thick Green Wall */}
                  <path
                    d={getHandDrawnLinePath(xMin, yMin, xMax, yMin, seedBase + 1)}
                    stroke="#16a34a"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMax, yMin, xMax, yMax, seedBase + 2)}
                    stroke="#16a34a"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMax, yMax, xMin, yMax, seedBase + 3)}
                    stroke="#16a34a"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMin, yMax, xMin, yMin, seedBase + 4)}
                    stroke="#16a34a"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Inner Red Wall Lining */}
                  <path
                    d={getHandDrawnLinePath(xMin + 2, yMin + 2.5, xMax - 2, yMin + 2.5, seedBase + 5)}
                    stroke="#dc2626"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMax - 2.5, yMin + 2, xMax - 2.5, yMax - 2, seedBase + 6)}
                    stroke="#dc2626"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMax - 2, yMax - 2.5, xMin + 2, yMax - 2.5, seedBase + 7)}
                    stroke="#dc2626"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMin + 2.5, yMax - 2, xMin + 2.5, yMin + 2, seedBase + 8)}
                    stroke="#dc2626"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Outer Yellow Accent Lining */}
                  <path
                    d={getHandDrawnLinePath(xMin - 2, yMin - 2, xMax + 2, yMin - 2, seedBase + 9)}
                    stroke="#facc15"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMax + 2, yMin - 2, xMax + 2, yMax + 2, seedBase + 10)}
                    stroke="#facc15"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMax + 2, yMax + 2, xMin - 2, yMax + 2, seedBase + 11)}
                    stroke="#facc15"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={getHandDrawnLinePath(xMin - 2, yMax + 2, xMin - 2, yMin - 2, seedBase + 12)}
                    stroke="#facc15"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* 2. Diagonal 1 ('\'): Multiple rich colorful stripes */}
                  {diagStripes.map((stripe, idx) => {
                    const x1 = xMin - 0.707 * stripe.offset;
                    const y1 = yMin + 0.707 * stripe.offset;
                    const x2 = xMax - 0.707 * stripe.offset;
                    const y2 = yMax + 0.707 * stripe.offset;
                    return (
                      <path
                        key={`diag1_stripe_${seedBase}_${idx}`}
                        d={getHandDrawnLinePath(x1, y1, x2, y2, seedBase + 20 + idx)}
                        stroke={stripe.stroke}
                        strokeWidth={stripe.width}
                        strokeLinecap="round"
                        fill="none"
                      />
                    );
                  })}

                  {/* 3. Diagonal 2 ('/'): Multiple rich colorful stripes */}
                  {diagStripes.map((stripe, idx) => {
                    const x1 = xMin + 0.707 * stripe.offset;
                    const y1 = yMax + 0.707 * stripe.offset;
                    const x2 = xMax + 0.707 * stripe.offset;
                    const y2 = yMin + 0.707 * stripe.offset;
                    return (
                      <path
                        key={`diag2_stripe_${seedBase}_${idx}`}
                        d={getHandDrawnLinePath(x1, y1, x2, y2, seedBase + 30 + idx)}
                        stroke={stripe.stroke}
                        strokeWidth={stripe.width}
                        strokeLinecap="round"
                        fill="none"
                      />
                    );
                  })}
                </g>
              );
            })}
          </g>
        ) : (
          <>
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
          </>
        )}

        {/* Star / Cross Markers */}
        {starPoints.map(pt => renderCrossMarker(pt.col, pt.row, pt.corners))}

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
            data-testid="king-in-check-warning"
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
              data-testid="selected-square-highlight"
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

        {/* Clickable Intersections Layer (Large 52px hit area for effortless mouse & touch clicking) */}
        {Array.from({ length: 10 }).map((_, r) =>
          Array.from({ length: 9 }).map((__, c) => {
            const { x, y } = posToCoords(c, r);
            return (
              <circle
                key={`click_${c}_${r}`}
                data-testid={`intersection-${c}-${r}`}
                cx={x}
                cy={y}
                r={26}
                fill="transparent"
                pointerEvents="all"
                className="cursor-pointer"
                onPointerDown={(e) => handlePointerDownSquare(c, r, null, e)}
                onClick={() => handleSquareClick(c, r)}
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
          const isBeingDragged = dragState?.piece.id === piece.id;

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
              onClick={() => handleSquareClick(col, row)}
              onPointerDown={(e) => handlePointerDownSquare(col, row, piece, e)}
            />
          );
        })}

        {/* Coordinates Layer (Rendered on top of pieces layer so pieces NEVER cover numbers) */}
        {showCoordinates && (
          <g data-testid="board-coordinates" className="pointer-events-none select-none">
            {/* Column Coordinates (1 to 9) Top and Bottom Margins */}
            {Array.from({ length: 9 }).map((_, c) => {
              const x = marginX + c * cellSize;
              const topY = 35;
              const bottomY = height - 29;
              const labelBottom = isFlipped ? 9 - c : c + 1;
              const labelTop = isFlipped ? c + 1 : 9 - c;
              return (
                <g
                  key={`coord_col_${c}`}
                  data-testid={`coord-col-${c}`}
                  className="text-xs font-semibold select-none"
                  fill={boardTheme.coordColor}
                  opacity="0.9"
                >
                  <text
                    x={x}
                    y={bottomY}
                    textAnchor="middle"
                    fontSize={boardTheme.isChildDrawing ? '13' : '12'}
                    fontFamily={boardTheme.isChildDrawing ? '"Comic Sans MS", "Chalkboard SE", sans-serif' : undefined}
                    fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
                  >
                    {labelBottom}
                  </text>
                  <text
                    x={x}
                    y={topY}
                    textAnchor="middle"
                    fontSize={boardTheme.isChildDrawing ? '13' : '12'}
                    fontFamily={boardTheme.isChildDrawing ? '"Comic Sans MS", "Chalkboard SE", sans-serif' : undefined}
                    fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
                  >
                    {labelTop}
                  </text>
                </g>
              );
            })}

            {/* Row Coordinates (1 to 10) Left and Right Margins */}
            {Array.from({ length: 10 }).map((_, r) => {
              const coords = posToCoords(0, r);
              // In Xiangqi / UCI: row 0 (Red's baseline) is rank 1, row 9 (Black's baseline) is rank 10
              const label = r + 1;
              const leftX = 31;
              const rightX = width - 31;
              return (
                <g
                  key={`coord_row_${r}`}
                  data-testid={`coord-row-${r}`}
                  className="text-xs font-semibold select-none"
                  fill={boardTheme.coordColor}
                  opacity="0.9"
                >
                  <text
                    x={leftX}
                    y={coords.y + 4}
                    textAnchor="middle"
                    fontSize={boardTheme.isChildDrawing ? '13' : '12'}
                    fontFamily={boardTheme.isChildDrawing ? '"Comic Sans MS", "Chalkboard SE", sans-serif' : undefined}
                    fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
                  >
                    {label}
                  </text>
                  <text
                    x={rightX}
                    y={coords.y + 4}
                    textAnchor="middle"
                    fontSize={boardTheme.isChildDrawing ? '13' : '12'}
                    fontFamily={boardTheme.isChildDrawing ? '"Comic Sans MS", "Chalkboard SE", sans-serif' : undefined}
                    fontWeight={boardTheme.isChildDrawing ? '900' : '600'}
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Drag Origin Square Indicator */}
        {dragState && (() => {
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
        {dragState && dragState.magneticTarget && (() => {
          const target = dragState.magneticTarget;
          const targetCoords = posToCoords(target.col, target.row);
          const isOrigin = target.col === dragState.from.col && target.row === dragState.from.row;
          const isLegal =
            isOrigin ||
            !legalDestinations ||
            legalDestinations.length === 0 ||
            legalDestinations.some((d) => d.col === target.col && d.row === target.row);
          const targetPiece = board[target.row]?.[target.col];
          const isCapture = Boolean(targetPiece && targetPiece.color !== dragState.piece.color);
          const distToCenter = Math.hypot(dragState.currentX - targetCoords.x, dragState.currentY - targetCoords.y);
          const tetherOpacity = Math.max(0.3, Math.min(0.85, 1 - distToCenter / (cellSize * 1.2)));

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
                  <g data-testid="magnetic-target-capture" transform={`translate(${targetCoords.x}, ${targetCoords.y})`}>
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
                  <g data-testid="magnetic-target-legal" transform={`translate(${targetCoords.x}, ${targetCoords.y})`}>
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
                <g data-testid="magnetic-target-illegal" transform={`translate(${targetCoords.x}, ${targetCoords.y})`}>
                  <circle
                    r={pieceRadius + 3}
                    fill="rgba(239, 68, 68, 0.18)"
                    stroke="#ef4444"
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                  />
                  <line x1="-8" y1="-8" x2="8" y2="8" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="8" y1="-8" x2="-8" y2="8" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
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
          pieces={bottomPieces}
          hasAdvantage={bottomHasAdvantage}
          advantageValue={materialAnalysis.advantageValue}
          formattedAdvantage={materialAnalysis.formattedAdvantage}
          materialTotal={
            bottomCamp === 'red' ? materialAnalysis.redMaterial : materialAnalysis.blackMaterial
          }
          displayMode={displayMode}
          onToggleDisplayMode={toggleDisplayMode}
          pieceTheme={pieceTheme}
          styleMode={effectiveStyleMode}
          isActiveTurn={activeTurn === bottomCamp}
        />
      )}
    </div>
  );
};
