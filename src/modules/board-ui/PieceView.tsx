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
import { Piece } from '@xiangqi-forge/core/xiangqi-core';
import { PieceStyleMode, HorseMovementWaypoints, CannonMovementWaypoints } from './types';
import { PieceTheme } from './themes';
import { PieceArtwork } from '@xiangqi-forge/ui';

interface PieceViewProps {
  piece: Piece;
  x: number;
  y: number;
  radius: number;
  hitRadius?: number | undefined;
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

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

/**
 * Renders a board piece using the active visual theme and interaction state.
 *
 * @remarks
 * Memoized: the 100 ms clock tick and every drag `pointermove` re-render the
 * board, but a piece's props here (geometry, theme, stable drag handlers)
 * only change for the moved, selected or dragged piece — the other pieces
 * keep their already-drawn SVG instead of rebuilding it at display rate.
 */
export const PieceView = React.memo(function PieceView({
  piece,
  x,
  y,
  radius,
  hitRadius,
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
}: PieceViewProps) {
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

    // Read the movement once, when the flight starts: the effect only re-runs on a
    // new move signature, and the animation keeps its own copies for the whole flight.
    const movement = cannonMovement;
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
    opacity: isCaptured ? 0 : (opacity ?? 1),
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
      {!isCaptured && !isSuspended && hitRadius !== undefined && hitRadius > radius && (
        <circle cx={0} cy={0} r={hitRadius} fill="transparent" pointerEvents="all" />
      )}
      <PieceArtwork
        piece={piece}
        radius={radius}
        styleMode={propStyleMode}
        pieceTheme={pieceTheme}
        isSelected={isSelected}
        isMoving={isMoving}
        isSuspended={isSuspended}
      />
    </g>
  );
});
