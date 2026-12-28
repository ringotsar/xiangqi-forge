/**
 * Shares the static SVG artwork of on-board pieces and captured-piece miniatures.
 *
 * @remarks
 * Theme colours, discs, lettering and vector icons have a single renderer. This
 * component owns no pointer handlers, move animation, board state or storage;
 * PieceView supplies interaction and MiniPieceToken supplies a compact viewport.
 * Shared by the app (`PieceView`, captured-piece tokens) and the design
 * system (§6.5.26 mounts the compartment that renders these tokens).
 *
 * @packageDocumentation
 */
import React from 'react';
import type { Piece } from '@xiangqi-forge/core/xiangqi-core';
import { CHINESE_PIECE_NAMES, WESTERN_PIECE_NAMES } from '@xiangqi-forge/core/xiangqi-core';
import type { PieceStyleMode, PieceTheme } from '@xiangqi-forge/design/themes';
import { PieceIcon } from './PieceIcon';

export interface PieceArtworkProps {
  piece: Piece;
  radius: number;
  styleMode?: PieceStyleMode | undefined;
  pieceTheme?: PieceTheme | undefined;
  isSelected?: boolean | undefined;
  isMoving?: boolean | undefined;
  isSuspended?: boolean | undefined;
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

/**
 * Draws a piece at the SVG origin, without board interaction or animation.
 *
 * @remarks
 * Memoized for the same reason as `PieceView`: the artwork (gradients,
 * filters, scissor-cut polygons) is the expensive subtree a board re-render
 * would otherwise rebuild for every piece on every clock tick.
 */
export const PieceArtwork = React.memo(function PieceArtwork({
  piece,
  radius,
  styleMode: propStyleMode,
  pieceTheme,
  isSelected,
  isMoving = false,
  isSuspended = false,
}: PieceArtworkProps) {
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

  let shadow = { dx: 1, dy: 2, stdDeviation: 2, floodOpacity: 0.45 };
  if (isSuspended) {
    shadow = { dx: 0, dy: 10, stdDeviation: 6, floodOpacity: 0.65 };
  } else if (isMoving) {
    shadow = { dx: 2, dy: 4, stdDeviation: 3.5, floodOpacity: 0.6 };
  }
  return (
    <>
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor={discGradientStops[0]} />
          <stop offset="40%" stopColor={discGradientStops[1]} />
          <stop offset="85%" stopColor={discGradientStops[2]} />
          <stop offset="100%" stopColor={discGradientStops[3]} />
        </radialGradient>
        <filter id={shadowFilterId} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow
            dx={shadow.dx}
            dy={shadow.dy}
            stdDeviation={shadow.stdDeviation}
            floodOpacity={shadow.floodOpacity}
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
    </>
  );
});
