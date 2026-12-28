/**
 * Renders Xiangqi pieces as accessible SVG/icon representations.
 *
 * @remarks
 * This module contains visual assets only; piece movement and identity are
 * defined by the Xiangqi core.
 *
 * @packageDocumentation
 */
import React from 'react';
import type { PieceIconProps } from './piece-icon-props';
import { ChildDrawingPieceIcon } from './ChildDrawingPieceIcon';

export type { PieceIconProps } from './piece-icon-props';
export { ChildDrawingPieceIcon } from './ChildDrawingPieceIcon';

/** Renders a piece with the selected icon style and accessible label. Memoized with `PieceArtwork`. */
export const PieceIcon = React.memo(function PieceIcon({
  type,
  color,
  highlightColor = '#fffdfa',
  iconSet = 'chess',
  pieceColor,
}: PieceIconProps) {
  if (iconSet === 'child-drawing') {
    return (
      <ChildDrawingPieceIcon
        type={type}
        color={color}
        highlightColor={highlightColor}
        pieceColor={pieceColor}
      />
    );
  }

  switch (type) {
    case 'k': // Roi / Général (Imperial Crown)
      return (
        <g>
          {/* Crown Base Rim */}
          <path d="M 5 18 H 19 V 20 H 5 Z" fill={color} />
          {/* Crown Spikes */}
          <path
            d="M 5 17 L 4 10 L 8.5 13.5 L 12 6 L 15.5 13.5 L 20 10 L 19 17 Z"
            fill={color}
            stroke={color}
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
          {/* Pearl finials */}
          <circle cx="4" cy="9.5" r="1.3" fill={color} />
          <circle cx="12" cy="5" r="1.5" fill={color} />
          <circle cx="20" cy="9.5" r="1.3" fill={color} />
          {/* Inlaid Jewels */}
          <circle cx="12" cy="12" r="1.2" fill={highlightColor} />
          <circle cx="8" cy="14" r="1" fill={highlightColor} />
          <circle cx="16" cy="14" r="1" fill={highlightColor} />
        </g>
      );

    case 'a': // Garde / Conseiller (Imperial Guard Shield)
      return (
        <g>
          {/* Outer Shield */}
          <path
            d="M 12 3.5 L 19 6 V 12.5 C 19 16.8 16 19.8 12 21 C 8 19.8 5 16.8 5 12.5 V 6 Z"
            fill={color}
          />
          {/* Inner Shield Inlay */}
          <path
            d="M 12 5.5 L 17.5 7.6 V 12.3 C 17.5 15.6 15.1 18.1 12 19.2 C 8.9 18.1 6.5 15.6 6.5 12.3 V 7.6 Z"
            fill={highlightColor}
          />
          {/* Guard Emblem */}
          <path
            d="M 12 8 V 16.5 M 8.5 11.5 H 15.5"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="12" cy="11.5" r="1.4" fill={color} />
        </g>
      );

    case 'e': // Éléphant (Elephant Head, Ears & Tusks)
      return (
        <g>
          {/* Elephant Head with Broad Ears & Trunk */}
          <path
            d="M 7 9 C 4 8 2.5 10.5 2.5 13 C 2.5 15.5 4.5 17 7 16 C 7 18 8.5 19.5 10 20 C 10.8 20.3 11.5 20.8 12 21.5 C 12.5 20.8 13.2 20.3 14 20 C 15.5 19.5 17 18 17 16 C 19.5 17 21.5 15.5 21.5 13 C 21.5 10.5 20 8 17 9 C 16 6 14 4.5 12 4.5 C 10 4.5 8 6 7 9 Z"
            fill={color}
          />
          {/* Inlaid Eyes */}
          <circle cx="9.5" cy="10" r="1" fill={highlightColor} />
          <circle cx="14.5" cy="10" r="1" fill={highlightColor} />
          {/* Left Tusk */}
          <path
            d="M 9.5 14 C 8 14.5 6.5 16 6 18 C 7.5 17.5 9 16.5 9.8 15 Z"
            fill={highlightColor}
          />
          {/* Right Tusk */}
          <path
            d="M 14.5 14 C 16 14.5 17.5 16 18 18 C 16.5 17.5 15 16.5 14.2 15 Z"
            fill={highlightColor}
          />
          {/* Trunk Center Definition */}
          <path
            d="M 12 12 V 19 C 12 19.8 12.8 20.2 13.5 19.8"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );

    case 'h': // Cheval (Horse / Knight Profile)
      return (
        <g>
          {/* Horse / Knight Bust - Slender arched neck and sculpted profile */}
          <path
            d="M 6.5 21 C 6.5 18.2 7.5 16 9.2 14.2 C 10 13.5 9.8 12.4 8.5 11.5 C 6.8 10.4 4.8 11.2 3.8 10.5 C 3 9.8 3.2 8.6 4.5 7.8 C 6.2 6.8 8.8 6.5 10.5 6.8 L 11 3.2 C 11.4 2.5 12.4 2.5 13 3.2 L 13.5 4.4 C 14.4 3.5 15.4 3.8 16 4.6 C 16.4 5.2 16.2 6.2 15.6 7 C 17 9.2 17.8 12.2 17.6 15.5 C 17.4 18 17 20 16.8 21 Z"
            fill={color}
          />
          {/* Eye */}
          <circle cx="9.8" cy="8.2" r="1" fill={highlightColor} />
          {/* Muzzle / Bridle curve */}
          <path
            d="M 5.2 9.8 C 6.8 10.5 8.5 10.2 9.5 9"
            stroke={highlightColor}
            strokeWidth="1"
            strokeLinecap="round"
            fill="none"
          />
          {/* Flowing Mane Highlights */}
          <path
            d="M 15 7.8 C 16 10.5 16 13.2 15.4 15.8"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 15.8 15.5 C 16.2 17.5 16 19.5 15.5 20.8"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );

    case 'r': // Char / Tour (Fortress / Chariot)
      return (
        <g>
          {/* Base Platform */}
          <path d="M 5 18 H 19 V 21 H 5 Z" fill={color} />
          {/* Tower Body */}
          <path d="M 6.5 18 L 7.5 10 H 16.5 L 17.5 18 Z" fill={color} />
          {/* Crenellated Battlements */}
          <path d="M 5 5 H 8 V 8 H 10.5 V 5 H 13.5 V 8 H 16 V 5 H 19 V 10 H 5 Z" fill={color} />
          {/* Center Arrow-Slit Window */}
          <rect x="11" y="11" width="2" height="3.5" rx="1" fill={highlightColor} />
          {/* Gateway Archway */}
          <path d="M 10 18 C 10 16 14 16 14 18 Z" fill={highlightColor} />
        </g>
      );

    case 'c': // Canon (Artillery Cannon)
      return (
        <g>
          {/* Cannon Barrel */}
          <path d="M 6 15 L 17 7.5 L 18.5 9.5 L 7.5 17 Z" fill={color} />
          {/* Muzzle Rim */}
          <path d="M 16.5 6 L 20 8.5 L 18.5 10.5 L 15 8 Z" fill={color} />
          {/* Breech Knob */}
          <circle cx="6" cy="16.5" r="1.8" fill={color} />
          {/* Carriage Wheel */}
          <circle cx="10" cy="16" r="4.5" fill={highlightColor} stroke={color} strokeWidth="1.8" />
          <circle cx="10" cy="16" r="1.3" fill={color} />
          <line x1="10" y1="11.8" x2="10" y2="20.2" stroke={color} strokeWidth="1.2" />
          <line x1="5.8" y1="16" x2="14.2" y2="16" stroke={color} strokeWidth="1.2" />
          {/* Carriage Trail Frame */}
          <path d="M 6 17 L 3 20 H 6 L 8.5 18" fill={color} />
        </g>
      );

    case 'p': // Soldat / Pion (Spear / Halberd Blade)
      return (
        <g>
          {/* Halberd / Spear Tip */}
          <path
            d="M 12 2.5 L 16 8.5 C 16 10.5 14.5 12 13.5 12.5 L 16.5 15 L 15 16.5 L 12.8 14.5 V 21 H 11.2 V 14.5 L 9 16.5 L 7.5 15 L 10.5 12.5 C 9.5 12 8 10.5 8 8.5 Z"
            fill={color}
          />
          {/* Center Spine Inlay */}
          <line
            x1="12"
            y1="3.5"
            x2="12"
            y2="13"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="9" r="1" fill={highlightColor} />
        </g>
      );

    default:
      return null;
  }
});
