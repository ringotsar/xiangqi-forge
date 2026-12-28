/**
 * Renders a compact visual preview of one board and piece theme preset.
 *
 * @remarks
 * The preview consumes theme data and remains separate from the live board's
 * theme selection state.
 *
 * @packageDocumentation
 */
import React from 'react';
import { BoardTheme, PieceTheme } from './themes';
import { PieceIcon } from '@xiangqi-forge/ui';

interface ThemePreviewMiniProps {
  boardTheme: BoardTheme;
  pieceTheme: PieceTheme;
  size?: number;
  className?: string;
  showDualPiece?: boolean;
}

/** Renders a compact preview of a board and piece theme preset. */
export const ThemePreviewMini: React.FC<ThemePreviewMiniProps> = ({
  boardTheme,
  pieceTheme,
  size = 72,
  className = '',
  showDualPiece = false,
}) => {
  const gradientId = `preview_bg_${boardTheme.id}_${pieceTheme.id}`;
  const redGradId = `preview_red_${pieceTheme.id}`;
  const blackGradId = `preview_black_${pieceTheme.id}`;

  const pieceRadius = showDualPiece ? 14 : 17;
  const cx = size / 2;
  const cy = size / 2;

  const redLabel = pieceTheme.styleMode === 'traditional' ? '帥' : 'K';
  const blackLabel = pieceTheme.styleMode === 'traditional' ? '將' : 'k';

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`rounded-lg overflow-hidden shadow-inner flex-shrink-0 ${className}`}
    >
      <defs>
        {/* Board Background Gradient */}
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={boardTheme.bgGradient[0]} />
          <stop offset="40%" stopColor={boardTheme.bgGradient[1]} />
          <stop offset="70%" stopColor={boardTheme.bgGradient[2]} />
          <stop offset="100%" stopColor={boardTheme.bgGradient[3]} />
        </linearGradient>

        {/* Piece Disc Gradients */}
        <radialGradient id={redGradId} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor={pieceTheme.redDiscGradient[0]} />
          <stop offset="40%" stopColor={pieceTheme.redDiscGradient[1]} />
          <stop offset="85%" stopColor={pieceTheme.redDiscGradient[2]} />
          <stop offset="100%" stopColor={pieceTheme.redDiscGradient[3]} />
        </radialGradient>

        <radialGradient id={blackGradId} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor={pieceTheme.blackDiscGradient[0]} />
          <stop offset="40%" stopColor={pieceTheme.blackDiscGradient[1]} />
          <stop offset="85%" stopColor={pieceTheme.blackDiscGradient[2]} />
          <stop offset="100%" stopColor={pieceTheme.blackDiscGradient[3]} />
        </radialGradient>

        <filter id={`mini_shadow_${pieceTheme.id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1" floodOpacity="0.4" />
        </filter>
      </defs>

      {/* Board Base */}
      <rect x="0" y="0" width={size} height={size} fill={`url(#${gradientId})`} />

      {/* Outer Border */}
      <rect
        x="3"
        y="3"
        width={size - 6}
        height={size - 6}
        fill="none"
        stroke={boardTheme.boardBorder}
        strokeWidth="1.5"
        rx="4"
      />

      {/* Board Grid Lines Preview */}
      <line
        x1="8"
        y1={size * 0.28}
        x2={size - 8}
        y2={size * 0.28}
        stroke={boardTheme.gridLine}
        strokeWidth="0.8"
        opacity="0.8"
      />
      <line
        x1="8"
        y1={size * 0.5}
        x2={size - 8}
        y2={size * 0.5}
        stroke={boardTheme.gridLine}
        strokeWidth="0.8"
        opacity="0.8"
      />
      <line
        x1="8"
        y1={size * 0.72}
        x2={size - 8}
        y2={size * 0.72}
        stroke={boardTheme.gridLine}
        strokeWidth="0.8"
        opacity="0.8"
      />

      <line
        x1={size * 0.25}
        y1="8"
        x2={size * 0.25}
        y2={size - 8}
        stroke={boardTheme.gridLine}
        strokeWidth="0.8"
        opacity="0.8"
      />
      <line
        x1={size * 0.5}
        y1="8"
        x2={size * 0.5}
        y2={size - 8}
        stroke={boardTheme.gridLine}
        strokeWidth="0.8"
        opacity="0.8"
      />
      <line
        x1={size * 0.75}
        y1="8"
        x2={size * 0.75}
        y2={size - 8}
        stroke={boardTheme.gridLine}
        strokeWidth="0.8"
        opacity="0.8"
      />

      {/* Subtle River indication */}
      <text
        x={size / 2}
        y={size * 0.5 + 2.5}
        textAnchor="middle"
        fontSize="6"
        fill={boardTheme.riverText}
        opacity="0.6"
        fontFamily="sans-serif"
        fontWeight="bold"
      >
        {boardTheme.isChildDrawing ? '~ 🐟 ~' : '· · ·'}
      </text>

      {/* Piece(s) Preview */}
      {showDualPiece ? (
        <>
          {/* Black Piece (left/top) */}
          <g transform={`translate(${size * 0.32}, ${size * 0.48})`}>
            <circle
              cx="0"
              cy="0"
              r={pieceRadius}
              fill={`url(#${blackGradId})`}
              stroke={pieceTheme.blackRimColor}
              strokeWidth="1.2"
              filter={`url(#mini_shadow_${pieceTheme.id})`}
            />
            <circle
              cx="0"
              cy="0"
              r={pieceRadius * 0.8}
              fill="none"
              stroke={pieceTheme.blackRimColor}
              strokeWidth="0.6"
              strokeDasharray={pieceTheme.iconSet === 'child-drawing' ? '2.5 1.5' : 'none'}
              opacity="0.7"
            />
            {pieceTheme.styleMode === 'icons' ? (
              <g transform="translate(-7, -7) scale(0.65)">
                <PieceIcon
                  type="k"
                  color={pieceTheme.blackTextColor}
                  highlightColor={pieceTheme.highlightColor}
                  iconSet={pieceTheme.iconSet}
                  pieceColor="black"
                />
              </g>
            ) : (
              <text
                x="0"
                y={pieceRadius * 0.35}
                textAnchor="middle"
                fill={pieceTheme.blackTextColor}
                fontSize={pieceRadius * 1.1}
                fontWeight="900"
                fontFamily={pieceTheme.fontFamily || 'serif'}
              >
                {blackLabel}
              </text>
            )}
          </g>

          {/* Red Piece (right/down) */}
          <g transform={`translate(${size * 0.68}, ${size * 0.54})`}>
            <circle
              cx="0"
              cy="0"
              r={pieceRadius}
              fill={`url(#${redGradId})`}
              stroke={pieceTheme.redRimColor}
              strokeWidth="1.2"
              filter={`url(#mini_shadow_${pieceTheme.id})`}
            />
            <circle
              cx="0"
              cy="0"
              r={pieceRadius * 0.8}
              fill="none"
              stroke={pieceTheme.redRimColor}
              strokeWidth="0.6"
              strokeDasharray={pieceTheme.iconSet === 'child-drawing' ? '2.5 1.5' : 'none'}
              opacity="0.7"
            />
            {pieceTheme.styleMode === 'icons' ? (
              <g transform="translate(-7, -7) scale(0.65)">
                <PieceIcon
                  type="k"
                  color={pieceTheme.redTextColor}
                  highlightColor={pieceTheme.highlightColor}
                  iconSet={pieceTheme.iconSet}
                  pieceColor="red"
                />
              </g>
            ) : (
              <text
                x="0"
                y={pieceRadius * 0.35}
                textAnchor="middle"
                fill={pieceTheme.redTextColor}
                fontSize={pieceRadius * 1.1}
                fontWeight="900"
                fontFamily={pieceTheme.fontFamily || 'serif'}
              >
                {redLabel}
              </text>
            )}
          </g>
        </>
      ) : (
        /* Single Red King Piece Preview centered */
        <g transform={`translate(${cx}, ${cy})`}>
          <circle
            cx="0"
            cy="0"
            r={pieceRadius}
            fill={`url(#${redGradId})`}
            stroke={pieceTheme.redRimColor}
            strokeWidth="1.5"
            filter={`url(#mini_shadow_${pieceTheme.id})`}
          />
          <circle
            cx="0"
            cy="0"
            r={pieceRadius * 0.82}
            fill="none"
            stroke={pieceTheme.redRimColor}
            strokeWidth="0.8"
            strokeDasharray={pieceTheme.iconSet === 'child-drawing' ? '3 1.5' : 'none'}
            opacity="0.8"
          />
          {pieceTheme.styleMode === 'icons' ? (
            <g transform="translate(-8, -8) scale(0.75)">
              <PieceIcon
                type="k"
                color={pieceTheme.redTextColor}
                highlightColor={pieceTheme.highlightColor}
                iconSet={pieceTheme.iconSet}
                pieceColor="red"
              />
            </g>
          ) : (
            <text
              x="0"
              y={pieceRadius * 0.35}
              textAnchor="middle"
              fill={pieceTheme.redTextColor}
              fontSize={pieceRadius * 1.05}
              fontWeight="900"
              fontFamily={pieceTheme.fontFamily || 'serif'}
            >
              {redLabel}
            </text>
          )}
        </g>
      )}
    </svg>
  );
};
