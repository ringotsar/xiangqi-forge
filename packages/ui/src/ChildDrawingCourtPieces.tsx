/**
 * Draws the court pieces (general, advisor, elephant) of the child-drawing set.
 *
 * @remarks
 * Hand-vectorised marker artwork on a 100x100 canvas. Visual asset only; piece
 * movement and identity are defined by the Xiangqi core.
 *
 * @packageDocumentation
 */
import React from 'react';
import { PieceType } from '@xiangqi-forge/core/xiangqi-core';
import type { ChildDrawingPalette } from './child-drawing-palette';

/**
 * Returns the artwork of a court piece, or `null` when `type` is not one of
 * `k`, `a` or `e`.
 */
export function renderChildDrawingCourtPiece(
  type: PieceType,
  { strokeColor, accentColor, lightTint }: ChildDrawingPalette,
): React.ReactElement | null {
  switch (type) {
    case 'k': {
      // ==========================================
      // ROI / GÉNÉRAL (Crown from the drawing)
      // 3 large rounded peaks, yellow felt fill, jewel base
      // ==========================================
      return (
        <g>
          {/* Velvet Base Cushion */}
          <path
            d="M 16 74 Q 50 78 84 74 L 84 88 Q 50 92 16 88 Z"
            fill={accentColor}
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* 3 Base Band Inlaid Jewels */}
          <circle cx="28" cy="81" r="4" fill="#10b981" stroke="#047857" strokeWidth="1.5" />
          <circle cx="50" cy="83" r="5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
          <circle cx="72" cy="81" r="4" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />

          {/* Main Crown Body with 3 Big Peaks */}
          <path
            d="M 16 74 L 18 32 Q 26 48 35 52 Q 42 34 50 16 Q 58 34 65 52 Q 74 48 82 32 L 84 74 Z"
            fill="#facc15"
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Inner Arch / Lining */}
          <path
            d="M 26 74 Q 50 48 74 74"
            fill={lightTint}
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* 3 Large Pearl Balls on the Peak Tips */}
          <circle cx="18" cy="27" r="6.5" fill="#ffffff" stroke={strokeColor} strokeWidth="3" />
          <circle cx="18" cy="27" r="2" fill={accentColor} />

          <circle cx="50" cy="12" r="8" fill="#ffffff" stroke={strokeColor} strokeWidth="3.5" />
          <circle cx="50" cy="12" r="3" fill="#f59e0b" />

          <circle cx="82" cy="27" r="6.5" fill="#ffffff" stroke={strokeColor} strokeWidth="3" />
          <circle cx="82" cy="27" r="2" fill={accentColor} />

          {/* Joyful Center Star on Crown */}
          <path
            d="M 50 34 L 52.5 40 L 59 40.5 L 54 44.5 L 56 51 L 50 47 L 44 51 L 46 44.5 L 41 40.5 L 47.5 40 Z"
            fill="#ffffff"
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      );
    }

    case 'a': {
      // ==========================================
      // GARDE / CONSEILLER (The Smiling Guard in Armor)
      // Round smiling boy in silver/gold knight helmet with feather & star shield
      // ==========================================
      return (
        <g>
          {/* Waving Plume / Feather on Helmet */}
          <path
            d="M 50 14 Q 54 4 64 6 Q 56 12 50 15"
            fill={accentColor}
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Knight Helmet Dome */}
          <path
            d="M 34 32 Q 50 12 66 32 Z"
            fill="#cbd5e1"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="14" r="3" fill="#facc15" stroke={strokeColor} strokeWidth="2" />

          {/* Round Smiling Face */}
          <circle cx="50" cy="38" r="16" fill="#fde68a" stroke={strokeColor} strokeWidth="3.5" />

          {/* Eyes with Sparkle */}
          <circle cx="44" cy="36" r="2.5" fill="#1e293b" />
          <circle cx="45" cy="35" r="0.8" fill="#ffffff" />
          <circle cx="56" cy="36" r="2.5" fill="#1e293b" />
          <circle cx="57" cy="35" r="0.8" fill="#ffffff" />

          {/* Rosy Crayon Cheeks */}
          <circle cx="39" cy="42" r="3.5" fill="#fb7185" opacity="0.75" />
          <circle cx="61" cy="42" r="3.5" fill="#fb7185" opacity="0.75" />

          {/* Big Smile */}
          <path
            d="M 45 42 Q 50 47 55 42"
            fill="none"
            stroke="#78350f"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Little Armored Tunic */}
          <path
            d="M 36 54 L 64 54 L 68 76 L 32 76 Z"
            fill={lightTint}
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Little Legs & Boots */}
          <rect x="38" y="76" width="9" height="13" rx="3" fill="#1e293b" />
          <rect x="53" y="76" width="9" height="13" rx="3" fill="#1e293b" />

          {/* Guard Shield with Golden Star */}
          <g transform="translate(48, 48)">
            <path
              d="M 12 4 Q 28 4 30 14 Q 30 30 20 38 Q 10 30 10 14 Z"
              fill={accentColor}
              stroke={strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M 20 14 L 22 19 L 27 19.5 L 23 23 L 24.5 28 L 20 25 L 15.5 28 L 17 23 L 13 19.5 L 18 19 Z"
              fill="#facc15"
              stroke="#ffffff"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
        </g>
      );
    }

    case 'e': {
      // ==========================================
      // ÉLÉPHANT (The Adorable Baby Elephant)
      // Round chunky body, 4 feet, big floppy ear, curved trunk & tusk
      // ==========================================
      return (
        <g>
          {/* 4 Sturdy Round Feet */}
          <rect
            x="26"
            y="70"
            width="10"
            height="20"
            rx="4"
            fill="#94a3b8"
            stroke={strokeColor}
            strokeWidth="3"
          />
          <circle cx="31" cy="88" r="2" fill="#ffffff" />

          <rect
            x="40"
            y="68"
            width="10"
            height="22"
            rx="4"
            fill="#cbd5e1"
            stroke={strokeColor}
            strokeWidth="3"
          />
          <circle cx="45" cy="88" r="2" fill="#ffffff" />

          <rect
            x="56"
            y="68"
            width="10"
            height="22"
            rx="4"
            fill="#cbd5e1"
            stroke={strokeColor}
            strokeWidth="3"
          />
          <circle cx="61" cy="88" r="2" fill="#ffffff" />

          <rect
            x="70"
            y="70"
            width="10"
            height="20"
            rx="4"
            fill="#94a3b8"
            stroke={strokeColor}
            strokeWidth="3"
          />
          <circle cx="75" cy="88" r="2" fill="#ffffff" />

          {/* Chunky Round Elephant Body */}
          <ellipse
            cx="50"
            cy="58"
            rx="26"
            ry="20"
            fill="#e2e8f0"
            stroke={strokeColor}
            strokeWidth="3.5"
          />

          {/* Little Tail on Left */}
          <path
            d="M 24 54 Q 14 62 18 72"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="18" cy="72" r="2" fill={strokeColor} />

          {/* Decorative Saddle Blanket */}
          <path
            d="M 38 42 Q 50 38 62 42 L 64 56 Q 50 60 36 56 Z"
            fill={accentColor}
            stroke={strokeColor}
            strokeWidth="2"
          />
          <circle cx="50" cy="49" r="3" fill="#facc15" />

          {/* Curved White Tusk */}
          <path
            d="M 72 58 Q 84 62 82 50"
            fill="#ffffff"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Elephant Head with Big Floppy Ear */}
          <circle cx="68" cy="42" r="16" fill="#e2e8f0" stroke={strokeColor} strokeWidth="3.5" />

          {/* Pink Inner Ear */}
          <ellipse
            cx="58"
            cy="44"
            rx="8"
            ry="11"
            fill="#f472b6"
            opacity="0.8"
            stroke={strokeColor}
            strokeWidth="2.5"
          />

          {/* Happy Eye */}
          <circle cx="73" cy="38" r="2.5" fill="#1e293b" />
          <circle cx="74" cy="37" r="0.8" fill="#ffffff" />

          {/* Happy Curled Trunk Waving Up */}
          <path
            d="M 80 46 C 88 52 94 48 91 36 C 89 28 80 32 82 38"
            fill="none"
            stroke={strokeColor}
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      );
    }

    default:
      return null;
  }
}
