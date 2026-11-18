/**
 * Draws one board piece using the active piece theme and interaction state.
 *
 * @remarks
 * Rendering and pointer affordances are isolated from board mutation and move
 * legality, which are supplied by the board controller.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Piece } from '../xiangqi-core/types';
import { CHINESE_PIECE_NAMES, WESTERN_PIECE_NAMES } from '../xiangqi-core/constants';
import { PieceStyleMode, HorseMovementWaypoints, CannonMovementWaypoints } from './types';
import { PieceTheme } from './themes';
import { PieceIcon } from './PieceIcon';

interface PieceViewProps {
  piece: Piece;
  x: number;
  y: number;
  radius: number;
  styleMode?: PieceStyleMode | undefined;
  pieceTheme?: PieceTheme | undefined;
  isSelected?: boolean | undefined;
  isAnimated?: boolean | undefined;
  isFlipping?: boolean | undefined;
  isMoving?: boolean | undefined;
  isCaptured?: boolean | undefined;
  isSuspended?: boolean | undefined;
  opacity?: number | undefined;
  horseMovement?: HorseMovementWaypoints | undefined;
  cannonMovement?: CannonMovementWaypoints | undefined;
  onClick?: (() => void) | undefined;
  onPointerDown?: ((e: React.PointerEvent<SVGGElement>) => void) | undefined;
}

/** Extended CSS properties supporting dynamic knight and cannon waypoint variables. */
interface PieceViewCustomStyles extends React.CSSProperties {
  '--horse-from-x'?: string;
  '--horse-from-y'?: string;
  '--horse-pivot-x'?: string;
  '--horse-pivot-y'?: string;
  '--horse-to-x'?: string;
  '--horse-to-y'?: string;
  '--cannon-from-x'?: string;
  '--cannon-from-y'?: string;
  '--cannon-w1-x'?: string;
  '--cannon-w1-y'?: string;
  '--cannon-w1-scale'?: string;
  '--cannon-apex-x'?: string;
  '--cannon-apex-y'?: string;
  '--cannon-apex-scale'?: string;
  '--cannon-w2-x'?: string;
  '--cannon-w2-y'?: string;
  '--cannon-w2-scale'?: string;
  '--cannon-to-x'?: string;
  '--cannon-to-y'?: string;
}

/**
 * Deterministically generates points for a hand-cut cardboard circle polygon
 * simulating real scissor-cut kraft paper token contours from child drawings.
 */
function getScissorCutPoints(r: number, seedStr: string): string {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash << 5) - hash + seedStr.charCodeAt(i);
    hash = Math.trunc(hash);
  }
  const points: string[] = [];
  const count = 20;
  for (let i = 0; i < count; i++) {
    const angle = (i * 2 * Math.PI) / count;
    const pseudo = Math.sin(hash + i * 4.7) * 0.9 + Math.cos(hash * 0.5 + i * 2.3) * 0.5;
    const curR = r + pseudo;
    const px = Math.cos(angle) * curR;
    const py = Math.sin(angle) * curR;
    points.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return points.join(' ');
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

/** Renders a board piece using the active visual theme and interaction state. */
export const PieceView: React.FC<PieceViewProps> = ({
  piece,
  x,
  y,
  radius,
  styleMode: propStyleMode,
  pieceTheme,
  isSelected,
  isAnimated = true,
  isFlipping = false,
  isMoving = false,
  isCaptured = false,
  isSuspended = false,
  opacity,
  horseMovement,
  cannonMovement,
  onClick,
  onPointerDown,
}) => {
  const isRed = piece.color === 'red';
  const effectiveStyleMode: PieceStyleMode =
    pieceTheme?.styleMode ?? propStyleMode ?? 'traditional';

  const label =
    effectiveStyleMode === 'traditional'
      ? CHINESE_PIECE_NAMES[piece.color][piece.type]
      : WESTERN_PIECE_NAMES[piece.type];

  // Gradients and colors derived from pieceTheme or fallback defaults
  const themeId = pieceTheme?.id ?? 'default';
  const gradientId = `grad_${piece.color}_${themeId}_${piece.id}`;

  const discGradientStops = pieceTheme
    ? isRed
      ? pieceTheme.redDiscGradient
      : pieceTheme.blackDiscGradient
    : ['#fffdfa', '#f7eedb', '#e2caa2', '#c8ad81'];

  const rimColor = pieceTheme
    ? isRed
      ? pieceTheme.redRimColor
      : pieceTheme.blackRimColor
    : isRed
      ? '#a83232'
      : '#334155';

  const textColor = pieceTheme
    ? isRed
      ? pieceTheme.redTextColor
      : pieceTheme.blackTextColor
    : isRed
      ? '#dc2626'
      : '#0f172a';

  const textShadow = pieceTheme
    ? isRed
      ? pieceTheme.redTextShadow
      : pieceTheme.blackTextShadow
    : isRed
      ? 'rgba(239, 68, 68, 0.4)'
      : 'rgba(15, 23, 42, 0.3)';

  const fontFamily =
    pieceTheme?.fontFamily ??
    (effectiveStyleMode === 'traditional'
      ? '"Noto Serif SC", serif'
      : '"Cinzel", "Inter", sans-serif');

  const highlightColor = pieceTheme?.highlightColor ?? '#fffdfa';

  const shadowFilterId = `shadow_${piece.id}${isSuspended ? '_suspended' : ''}`;

  const isHorseLMove = Boolean(
    piece.type === 'h' &&
    horseMovement &&
    isMoving &&
    !isFlipping &&
    isAnimated &&
    !isCaptured &&
    !isSuspended,
  );

  const isCannonJump = Boolean(
    piece.type === 'c' &&
    cannonMovement &&
    isMoving &&
    !isFlipping &&
    isAnimated &&
    !isCaptured &&
    !isSuspended,
  );

  const groupRef = React.useRef<SVGGElement | null>(null);
  const animRafIdRef = React.useRef<number | null>(null);
  const lastAnimatedSigRef = React.useRef<string | null>(null);
  const cannonMovementRef = React.useRef<CannonMovementWaypoints | undefined>(cannonMovement);
  cannonMovementRef.current = cannonMovement;

  const cannonMoveSig =
    isCannonJump && cannonMovement
      ? (cannonMovement.moveSig ??
        `${cannonMovement.fromX},${cannonMovement.fromY}->${cannonMovement.toX},${cannonMovement.toY}`)
      : null;

  useIsomorphicLayoutEffect(() => {
    if (!isCannonJump || !cannonMoveSig || !groupRef.current) {
      if (animRafIdRef.current !== null) {
        cancelAnimationFrame(animRafIdRef.current);
        animRafIdRef.current = null;
      }
      lastAnimatedSigRef.current = null;
      return;
    }

    const movement = cannonMovementRef.current;
    if (!movement) return;

    const el = groupRef.current;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      el.style.transform = `translate(${movement.toX}px, ${movement.toY}px) scale(1)`;
      return;
    }

    // If an animation is already actively in-flight for this move, never restart it on re-render
    if (lastAnimatedSigRef.current === cannonMoveSig && animRafIdRef.current !== null) {
      return;
    }
    lastAnimatedSigRef.current = cannonMoveSig;

    if (animRafIdRef.current !== null) {
      cancelAnimationFrame(animRafIdRef.current);
      animRafIdRef.current = null;
    }

    // Exact cubic bezier ease(t) approximation from mockup (0.35, 0, 0.15, 1)
    const ease = (t: number): number => {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    const fromX = movement.fromX;
    const fromY = movement.fromY;
    const toX = movement.toX;
    const toY = movement.toY;
    const apexX = movement.apexX;
    const apexY = movement.apexY;
    const deltaApexX = apexX - (fromX + toX) / 2;
    const deltaApexY = apexY - (fromY + toY) / 2;
    const deltaScale = movement.apexScale - 1.0;

    const duration = 340;
    const startTime = performance.now();

    // Synchronously place at origin before paint
    el.style.transform = `translate(${fromX}px, ${fromY}px) scale(1)`;

    if (typeof requestAnimationFrame !== 'function') {
      el.style.transform = `translate(${toX}px, ${toY}px) scale(1)`;
      return;
    }

    const step = (now: number): void => {
      const elapsed = now - startTime;
      const t = Math.min(1, Math.max(0, elapsed / duration));
      const u = ease(t);
      const elevation = 4 * u * (1 - u);

      const curX = fromX + u * (toX - fromX) + deltaApexX * elevation;
      const curY = fromY + u * (toY - fromY) + deltaApexY * elevation;
      const curScale = 1.0 + deltaScale * elevation;

      if (groupRef.current) {
        groupRef.current.style.transform = `translate(${curX.toFixed(2)}px, ${curY.toFixed(2)}px) scale(${curScale.toFixed(4)})`;
      }

      if (t < 1) {
        animRafIdRef.current = requestAnimationFrame(step);
      } else {
        if (groupRef.current) {
          groupRef.current.style.transform = `translate(${toX}px, ${toY}px) scale(1)`;
        }
        animRafIdRef.current = null;
      }
    };

    animRafIdRef.current = requestAnimationFrame(step);

    return () => {
      if (animRafIdRef.current !== null) {
        cancelAnimationFrame(animRafIdRef.current);
        animRafIdRef.current = null;
      }
    };
  }, [isCannonJump, cannonMoveSig]);

  const dynamicStyles: PieceViewCustomStyles = {
    transform:
      isHorseLMove || isCannonJump
        ? undefined
        : `translate(${x}px, ${y}px) ${isSuspended ? 'scale(1.14)' : ''}`,
    opacity: isCaptured ? 0 : opacity !== undefined ? opacity : 1,
    transition: isSuspended || isHorseLMove || isCannonJump ? 'none' : undefined,
    ...(isHorseLMove && horseMovement
      ? {
          '--horse-from-x': `${horseMovement.fromX}px`,
          '--horse-from-y': `${horseMovement.fromY}px`,
          '--horse-pivot-x': `${horseMovement.pivotX}px`,
          '--horse-pivot-y': `${horseMovement.pivotY}px`,
          '--horse-to-x': `${horseMovement.toX}px`,
          '--horse-to-y': `${horseMovement.toY}px`,
        }
      : {}),
    ...(isCannonJump && cannonMovement
      ? {
          '--cannon-from-x': `${cannonMovement.fromX}px`,
          '--cannon-from-y': `${cannonMovement.fromY}px`,
          '--cannon-w1-x': `${cannonMovement.w1X}px`,
          '--cannon-w1-y': `${cannonMovement.w1Y}px`,
          '--cannon-w1-scale': `${cannonMovement.w1Scale}`,
          '--cannon-apex-x': `${cannonMovement.apexX}px`,
          '--cannon-apex-y': `${cannonMovement.apexY}px`,
          '--cannon-apex-scale': `${cannonMovement.apexScale}`,
          '--cannon-w2-x': `${cannonMovement.w2X}px`,
          '--cannon-w2-y': `${cannonMovement.w2Y}px`,
          '--cannon-w2-scale': `${cannonMovement.w2Scale}`,
          '--cannon-to-x': `${cannonMovement.toX}px`,
          '--cannon-to-y': `${cannonMovement.toY}px`,
        }
      : {}),
  };

  return (
    <g
      ref={groupRef}
      data-testid={`piece-${piece.color}-${piece.type}`}
      data-piece-color={piece.color}
      data-piece-type={piece.type}
      data-piece-id={piece.id}
      onClick={isCaptured ? undefined : onClick}
      onPointerDown={isCaptured ? undefined : onPointerDown}
      className={`select-none group xiangqi-piece ${
        !isAnimated && !isFlipping ? 'xiangqi-piece-no-anim' : ''
      } ${isFlipping ? 'xiangqi-piece-flipping' : ''} ${
        isMoving || isFlipping ? 'xiangqi-piece-moving' : ''
      } ${
        isHorseLMove
          ? horseMovement?.isAltKeyframe
            ? 'xiangqi-piece-horse-l-b'
            : 'xiangqi-piece-horse-l-a'
          : isCannonJump
            ? cannonMovement?.isAltKeyframe
              ? 'xiangqi-piece-cannon-jump-b'
              : 'xiangqi-piece-cannon-jump-a'
            : ''
      } ${isCaptured || isSuspended ? 'pointer-events-none' : 'cursor-pointer'}`}
      style={dynamicStyles}
    >
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor={discGradientStops[0]} />
          <stop offset="40%" stopColor={discGradientStops[1]} />
          <stop offset="85%" stopColor={discGradientStops[2]} />
          <stop offset="100%" stopColor={discGradientStops[3]} />
        </radialGradient>
        <filter id={shadowFilterId} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow
            dx={isSuspended ? 0 : isMoving ? 2 : 1}
            dy={isSuspended ? 10 : isMoving ? 4 : 2}
            stdDeviation={isSuspended ? 6 : isMoving ? 3.5 : 2}
            floodOpacity={isSuspended ? 0.65 : isMoving ? 0.6 : 0.45}
            floodColor="#000"
          />
        </filter>
      </defs>

      {/* Drop Shadow & Disc Base */}
      {pieceTheme?.iconSet === 'child-drawing' ? (
        <g filter={`url(#${shadowFilterId})`}>
          {/* Packaging craft cardboard edge with hand-cut scissor facets */}
          <polygon
            points={getScissorCutPoints(radius, piece.id)}
            fill="#c89d72"
            stroke="#9b7348"
            strokeWidth="1.4"
          />
          {/* Glued white drawing paper top face */}
          <polygon
            points={getScissorCutPoints(radius * 0.92, piece.id + '_paper')}
            fill="#fffdfa"
          />
          {/* Hand-drawn felt-pen border ring (Red or Blue marker) */}
          <circle
            cx={0}
            cy={0}
            r={radius * 0.81}
            fill="none"
            stroke={isRed ? '#dc2626' : '#2563eb'}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray="36 1.8 24 1.2"
          />
        </g>
      ) : (
        <>
          <circle
            cx={0}
            cy={0}
            r={radius}
            fill={`url(#${gradientId})`}
            stroke={rimColor}
            strokeWidth={radius * 0.08}
            filter={`url(#${shadowFilterId})`}
            className="transition-all duration-150 group-hover:brightness-105"
          />

          {/* Inner Concentric Ring */}
          <circle
            cx={0}
            cy={0}
            r={radius * 0.82}
            fill="none"
            stroke={rimColor}
            strokeWidth={radius * 0.04}
            opacity={0.8}
          />
        </>
      )}

      {/* Selection Glow */}
      {isSelected && (
        <circle
          cx={0}
          cy={0}
          r={radius + 3}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="3"
          strokeDasharray="4 2"
          className="animate-pulse"
        />
      )}

      {/* Piece Graphics */}
      {effectiveStyleMode === 'icons' ? (
        (() => {
          const iconScale =
            pieceTheme?.iconSet === 'child-drawing' ? (radius * 1.55) / 24 : (radius * 1.25) / 24;
          return (
            <g
              transform={`translate(${-12 * iconScale}, ${-12 * iconScale}) scale(${iconScale})`}
              style={{ filter: `drop-shadow(0px 1px 1px ${textShadow})` }}
            >
              <PieceIcon
                type={piece.type}
                color={textColor}
                highlightColor={highlightColor}
                iconSet={pieceTheme?.iconSet}
                pieceColor={piece.color}
              />
            </g>
          );
        })()
      ) : (
        <>
          {/* Piece Character */}
          <text
            x={0}
            y={radius * 0.34}
            textAnchor="middle"
            fill={textColor}
            fontSize={effectiveStyleMode === 'traditional' ? radius * 1.05 : radius * 0.95}
            fontWeight={effectiveStyleMode === 'traditional' ? 900 : 700}
            fontFamily={fontFamily}
            style={{
              filter: `drop-shadow(0px 1px 1px ${textShadow})`,
            }}
          >
            {label}
          </text>

          {/* Western subtitle if western mode */}
          {effectiveStyleMode === 'western' && (
            <text
              x={0}
              y={-radius * 0.42}
              textAnchor="middle"
              fill={textColor}
              fontSize={radius * 0.32}
              fontWeight={600}
              opacity={0.65}
            >
              {CHINESE_PIECE_NAMES[piece.color][piece.type]}
            </text>
          )}
        </>
      )}
    </g>
  );
};
