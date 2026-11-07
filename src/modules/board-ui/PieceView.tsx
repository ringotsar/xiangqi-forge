import React from 'react';
import { Piece } from '../xiangqi-core/types';
import { CHINESE_PIECE_NAMES, WESTERN_PIECE_NAMES } from '../xiangqi-core/constants';
import { PieceStyleMode } from './types';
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
  onClick?: (() => void) | undefined;
}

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
  onClick,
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

  return (
    <g
      onClick={isCaptured ? undefined : onClick}
      className={`select-none group xiangqi-piece ${
        !isAnimated && !isFlipping ? 'xiangqi-piece-no-anim' : ''
      } ${isFlipping ? 'xiangqi-piece-flipping' : ''} ${
        isMoving || isFlipping ? 'xiangqi-piece-moving' : ''
      } ${
        isCaptured ? 'pointer-events-none' : 'cursor-pointer'
      }`}
      style={{
        transform: `translate(${x}px, ${y}px)`,
        opacity: isCaptured ? 0 : 1,
      }}
    >
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor={discGradientStops[0]} />
          <stop offset="40%" stopColor={discGradientStops[1]} />
          <stop offset="85%" stopColor={discGradientStops[2]} />
          <stop offset="100%" stopColor={discGradientStops[3]} />
        </radialGradient>
        <filter id={`shadow_${piece.id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow
            dx={isMoving ? 2 : 1}
            dy={isMoving ? 4 : 2}
            stdDeviation={isMoving ? 3.5 : 2}
            floodOpacity={isMoving ? 0.6 : 0.45}
            floodColor="#000"
          />
        </filter>
      </defs>

      {/* Drop Shadow & Disc Base */}
      <circle
        cx={0}
        cy={0}
        r={radius}
        fill={`url(#${gradientId})`}
        stroke={rimColor}
        strokeWidth={radius * 0.08}
        filter={`url(#shadow_${piece.id})`}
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
        strokeDasharray="none"
        opacity={0.8}
      />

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
        <g
          transform={`translate(${-12 * ((radius * 1.25) / 24)}, ${-12 * ((radius * 1.25) / 24)}) scale(${(radius * 1.25) / 24})`}
          style={{ filter: `drop-shadow(0px 1px 1px ${textShadow})` }}
        >
          <PieceIcon type={piece.type} color={textColor} highlightColor={highlightColor} />
        </g>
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
