import React from 'react';
import { PieceType } from '../xiangqi-core/types';

export interface PieceIconProps {
  type: PieceType;
  color: string;
  highlightColor?: string | undefined;
  iconSet?: 'chess' | 'child-drawing' | undefined;
  pieceColor?: 'red' | 'black' | undefined;
}

export const ICON_PIECE_LABELS: Record<PieceType, string> = {
  k: 'ROI',
  a: 'GARDE',
  e: 'ÉLÉPHANT',
  h: 'CHEVAL',
  r: 'CHAR',
  c: 'CANON',
  p: 'SOLDAT',
};

/**
 * Child Drawing Icon Set:
 * Authentic, handcrafted naive child illustrations inspired directly by
 * children's marker drawings (feutres et crayons de couleur).
 * Each piece is designed on a 100x100 canvas with full-figure character/object art,
 * bright joyful marker fills, and distinct, unmistakable silhouettes.
 */
export const ChildDrawingPieceIcon: React.FC<PieceIconProps> = ({
  type,
  color,
  pieceColor,
}) => {
  const isRed =
    pieceColor === 'red' ||
    color.includes('dc') ||
    color.includes('e1') ||
    color.includes('b9') ||
    color.includes('99') ||
    color.includes('a8');

  const strokeColor = isRed ? '#dc2626' : '#2563eb';
  const accentColor = isRed ? '#ef4444' : '#3b82f6';
  const lightTint = isRed ? '#fee2e2' : '#dbeafe';

  // Render on a 100x100 virtual canvas scaled into the 24x24 box
  return (
    <g transform="scale(0.24)">
      {(() => {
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
                <path d="M 45 42 Q 50 47 55 42" fill="none" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />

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
                <rect x="26" y="70" width="10" height="20" rx="4" fill="#94a3b8" stroke={strokeColor} strokeWidth="3" />
                <circle cx="31" cy="88" r="2" fill="#ffffff" />

                <rect x="40" y="68" width="10" height="22" rx="4" fill="#cbd5e1" stroke={strokeColor} strokeWidth="3" />
                <circle cx="45" cy="88" r="2" fill="#ffffff" />

                <rect x="56" y="68" width="10" height="22" rx="4" fill="#cbd5e1" stroke={strokeColor} strokeWidth="3" />
                <circle cx="61" cy="88" r="2" fill="#ffffff" />

                <rect x="70" y="70" width="10" height="20" rx="4" fill="#94a3b8" stroke={strokeColor} strokeWidth="3" />
                <circle cx="75" cy="88" r="2" fill="#ffffff" />

                {/* Chunky Round Elephant Body */}
                <ellipse cx="50" cy="58" rx="26" ry="20" fill="#e2e8f0" stroke={strokeColor} strokeWidth="3.5" />

                {/* Little Tail on Left */}
                <path d="M 24 54 Q 14 62 18 72" fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="18" cy="72" r="2" fill={strokeColor} />

                {/* Decorative Saddle Blanket */}
                <path d="M 38 42 Q 50 38 62 42 L 64 56 Q 50 60 36 56 Z" fill={accentColor} stroke={strokeColor} strokeWidth="2" />
                <circle cx="50" cy="49" r="3" fill="#facc15" />

                {/* Curved White Tusk */}
                <path d="M 72 58 Q 84 62 82 50" fill="#ffffff" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />

                {/* Elephant Head with Big Floppy Ear */}
                <circle cx="68" cy="42" r="16" fill="#e2e8f0" stroke={strokeColor} strokeWidth="3.5" />

                {/* Pink Inner Ear */}
                <ellipse cx="58" cy="44" rx="8" ry="11" fill="#f472b6" opacity="0.8" stroke={strokeColor} strokeWidth="2.5" />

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

          case 'h': {
            // ==========================================
            // CHEVAL (The Galloping Pony from the drawing)
            // Round body, 4 galloping legs, pony head, bushy tail & yellow mane
            // ==========================================
            return (
              <g>
                {/* 4 Galloping Legs with Hooves */}
                <path d="M 28 66 L 20 86" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
                <circle cx="20" cy="86" r="3" fill="#1e293b" />

                <path d="M 38 66 L 36 88" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
                <circle cx="36" cy="88" r="3" fill="#1e293b" />

                <path d="M 60 66 L 66 88" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
                <circle cx="66" cy="88" r="3" fill="#1e293b" />

                <path d="M 70 66 L 82 86" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
                <circle cx="82" cy="86" r="3" fill="#1e293b" />

                {/* Bushy Pony Tail */}
                <path
                  d="M 26 52 Q 10 60 12 76 Q 18 68 24 64"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Chunky Round Pony Body */}
                <ellipse cx="48" cy="58" rx="23" ry="15" fill="#fffbeb" stroke={strokeColor} strokeWidth="3.5" />

                {/* Saddle on Back */}
                <path d="M 40 46 Q 48 54 56 46" fill="none" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />

                {/* Pony Neck and Head */}
                <path
                  d="M 58 54 L 72 30 L 86 34 Q 90 40 84 46 L 70 58 Z"
                  fill="#fffbeb"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* 2 Cute Pricked Ears */}
                <path d="M 68 28 L 71 16 L 76 24 Z" fill="#fffbeb" stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M 74 26 L 78 14 L 82 22 Z" fill="#fffbeb" stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round" />

                {/* Bright Golden Yarn Mane */}
                <path d="M 66 32 Q 60 30 62 24" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M 62 40 Q 56 38 58 32" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M 58 48 Q 52 46 54 40" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

                {/* Button Eye & Friendly Snout */}
                <circle cx="80" cy="34" r="2.5" fill="#1e293b" />
                <circle cx="81" cy="33" r="0.8" fill="#ffffff" />
                <circle cx="85" cy="42" r="1.5" fill={accentColor} />

                {/* Red/Blue Bridle Line */}
                <path d="M 76 36 L 82 44" fill="none" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
              </g>
            );
          }

          case 'r': {
            // ==========================================
            // CHAR / TOUR (The Castle Tower from the drawing)
            // Stone battlements, brick lines, wooden door, fluttering flag
            // ==========================================
            return (
              <g>
                {/* Stone Base Platform */}
                <rect x="18" y="78" width="64" height="12" rx="3" fill="#cbd5e1" stroke={strokeColor} strokeWidth="3.5" />

                {/* Main Castle Tower Body */}
                <path
                  d="M 24 78 L 28 38 L 72 38 L 76 78 Z"
                  fill="#f8fafc"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />

                {/* Hand-drawn Brick Pattern Lines */}
                <line x1="30" y1="48" x2="70" y2="48" stroke="#94a3b8" strokeWidth="2" strokeDasharray="8 6" />
                <line x1="28" y1="58" x2="72" y2="58" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 8" />
                <line x1="26" y1="68" x2="74" y2="68" stroke="#94a3b8" strokeWidth="2" strokeDasharray="8 6" />

                {/* Arched Castle Gateway Door */}
                <path
                  d="M 40 78 V 62 Q 50 54 60 62 V 78 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="56" cy="68" r="1.8" fill="#facc15" />

                {/* Crenellated Parapet with 3 Teeth */}
                <path
                  d="M 20 38 H 32 V 24 H 42 V 34 H 58 V 24 H 68 V 38 H 80 V 42 H 20 Z"
                  fill="#f8fafc"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* High Flagpole & Fluttering Pennant */}
                <line x1="50" y1="24" x2="50" y2="6" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" />
                <path
                  d="M 50 6 L 74 13 L 50 20 Z"
                  fill="#facc15"
                  stroke={strokeColor}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
            );
          }

          case 'c': {
            // ==========================================
            // CANON (The Wheeled Toy Cannon from the drawing)
            // Tilted barrel on spoked cart wheel, smoke cloud & star spark
            // ==========================================
            return (
              <g>
                {/* Tilted Cannon Barrel */}
                <path
                  d="M 24 64 L 62 34 L 70 44 L 32 74 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />

                {/* Muzzle Rim */}
                <ellipse cx="66" cy="39" rx="5" ry="7" transform="rotate(-36 66 39)" fill="#facc15" stroke={strokeColor} strokeWidth="3" />

                {/* Breech Round Knob */}
                <circle cx="24" cy="72" r="5" fill="#facc15" stroke={strokeColor} strokeWidth="3" />

                {/* Puffy White Smoke Cloud Emerging from Muzzle */}
                <path
                  d="M 72 32 C 72 20 86 18 90 26 C 96 24 100 32 96 38 C 100 46 88 52 82 46 C 76 50 70 42 74 36 Z"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Golden Spark Star Inside Smoke */}
                <path
                  d="M 85 28 L 86.5 32 L 91 32.5 L 87.5 35.5 L 88.5 40 L 85 37 L 81.5 40 L 82.5 35.5 L 79 32.5 L 83.5 32 Z"
                  fill="#facc15"
                  stroke="#f59e0b"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />

                {/* Carriage Trail Frame on Ground */}
                <path d="M 32 72 L 14 86 H 24" stroke={strokeColor} strokeWidth="3.5" strokeLinecap="round" />

                {/* Large Round Spoked Carriage Wheel */}
                <circle cx="44" cy="68" r="18" fill="#ffffff" stroke={strokeColor} strokeWidth="4" />

                {/* 6 Wheel Spokes */}
                <line x1="44" y1="50" x2="44" y2="86" stroke={strokeColor} strokeWidth="2.5" />
                <line x1="28" y1="59" x2="60" y2="77" stroke={strokeColor} strokeWidth="2.5" />
                <line x1="28" y1="77" x2="60" y2="59" stroke={strokeColor} strokeWidth="2.5" />

                {/* Wheel Center Hub */}
                <circle cx="44" cy="68" r="5" fill="#facc15" stroke={strokeColor} strokeWidth="2.5" />
              </g>
            );
          }

          case 'p': {
            // ==========================================
            // SOLDAT / PION (The Smiling Boy from the drawing)
            // Spiky brown hair, smiling face, bright t-shirt, shorts, waving hand
            // ==========================================
            return (
              <g>
                {/* Spiky Brown Hair */}
                <path
                  d="M 32 26 Q 36 12 44 14 Q 50 8 56 12 Q 64 10 68 24 Z"
                  fill="#78350f"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Round Smiling Face */}
                <circle cx="50" cy="30" r="16" fill="#fde68a" stroke={strokeColor} strokeWidth="3.5" />

                {/* Two Happy Dot Eyes with Sparkle */}
                <circle cx="44" cy="28" r="2.5" fill="#1e293b" />
                <circle cx="45" cy="27" r="0.8" fill="#ffffff" />
                <circle cx="56" cy="28" r="2.5" fill="#1e293b" />
                <circle cx="57" cy="27" r="0.8" fill="#ffffff" />

                {/* Rosy Cheeks */}
                <circle cx="38" cy="34" r="3" fill="#fb7185" opacity="0.8" />
                <circle cx="62" cy="34" r="3" fill="#fb7185" opacity="0.8" />

                {/* Big Joyful Open Smile */}
                <path
                  d="M 44 34 Q 50 42 56 34 Z"
                  fill="#ef4444"
                  stroke="#78350f"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                {/* Waving Arm (Left in viewer's view) */}
                <path
                  d="M 34 50 Q 20 40 18 28 Q 22 28 26 34"
                  fill="#fde68a"
                  stroke={strokeColor}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Waving hand fingers */}
                <circle cx="18" cy="27" r="3" fill="#fde68a" stroke={strokeColor} strokeWidth="1.5" />

                {/* Other Arm Resting Down */}
                <path d="M 66 50 Q 76 60 74 70" stroke={strokeColor} strokeWidth="3.5" strokeLinecap="round" />

                {/* Colorful T-shirt */}
                <path
                  d="M 34 46 L 66 46 L 68 68 L 32 68 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                {/* T-shirt Collar */}
                <path d="M 44 46 Q 50 52 56 46" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />

                {/* Little Shorts */}
                <path
                  d="M 34 68 H 66 V 78 H 52 V 74 H 48 V 78 H 34 Z"
                  fill="#059669"
                  stroke={strokeColor}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />

                {/* Two Little Legs & Shoes */}
                <line x1="42" y1="78" x2="42" y2="88" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
                <ellipse cx="40" cy="89" rx="5" ry="3" fill="#ffffff" stroke={strokeColor} strokeWidth="2" />

                <line x1="58" y1="78" x2="58" y2="88" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
                <ellipse cx="60" cy="89" rx="5" ry="3" fill="#ffffff" stroke={strokeColor} strokeWidth="2" />
              </g>
            );
          }

          default:
            return null;
        }
      })()}
    </g>
  );
};

export const PieceIcon: React.FC<PieceIconProps> = ({
  type,
  color,
  highlightColor = '#fffdfa',
  iconSet = 'chess',
  pieceColor,
}) => {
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
          {/* Horse / Knight Bust */}
          <path
            d="M 7 21 C 7 21 7.5 17.5 8 16 C 6.8 15.5 5 13.8 5 12 C 5 10.5 6 9.5 7.5 9.5 C 8 9.5 8.5 9.8 9 10 L 9.8 6.5 C 10 5.8 10.8 5.5 11.5 5.8 L 12.5 6.5 C 13 5.5 13.8 5 14.5 5 C 15.2 5 15.5 5.5 15.5 6.2 C 16.5 7.5 18.5 10.5 19 14 C 19.5 17.5 18 21 18 21 Z"
            fill={color}
          />
          {/* Eye */}
          <circle cx="8.5" cy="11.5" r="1" fill={highlightColor} />
          {/* Flowing Mane Highlights */}
          <path
            d="M 16 8 C 15 9.5 14.5 11 15 12.5"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 17 12 C 16 13.5 15.5 15 16 16.5"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Muzzle / Bridle Line */}
          <path
            d="M 8 14.5 C 9 14.5 10.5 14 11.5 13"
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
          <path
            d="M 5 5 H 8 V 8 H 10.5 V 5 H 13.5 V 8 H 16 V 5 H 19 V 10 H 5 Z"
            fill={color}
          />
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
          <circle
            cx="10"
            cy="16"
            r="4.5"
            fill={highlightColor}
            stroke={color}
            strokeWidth="1.8"
          />
          <circle cx="10" cy="16" r="1.3" fill={color} />
          <line
            x1="10"
            y1="11.8"
            x2="10"
            y2="20.2"
            stroke={color}
            strokeWidth="1.2"
          />
          <line
            x1="5.8"
            y1="16"
            x2="14.2"
            y2="16"
            stroke={color}
            strokeWidth="1.2"
          />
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
};
