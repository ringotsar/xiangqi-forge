/**
 * Renders the child-drawing icon set for Xiangqi pieces.
 *
 * @remarks
 * Authentic, handcrafted naive child illustrations inspired directly by
 * children's marker drawings (feutres et crayons de couleur). Each piece is
 * designed on a 100x100 canvas with full-figure character/object art, bright
 * joyful marker fills, and distinct, unmistakable silhouettes. Visual asset
 * only; piece movement and identity are defined by the Xiangqi core.
 *
 * @packageDocumentation
 */
import React from 'react';
import type { PieceIconProps } from './piece-icon-props';
import { resolveChildDrawingPalette } from './child-drawing-palette';
import { renderChildDrawingCourtPiece } from './ChildDrawingCourtPieces';
import { renderChildDrawingArmyPiece } from './ChildDrawingArmyPieces';

/** Renders one piece of the child-drawing icon set inside a 24x24 box. */
export const ChildDrawingPieceIcon: React.FC<PieceIconProps> = ({ type, color, pieceColor }) => {
  const palette = resolveChildDrawingPalette(color, pieceColor);

  // Render on a 100x100 virtual canvas scaled into the 24x24 box
  return (
    <g transform="scale(0.24)">
      {renderChildDrawingCourtPiece(type, palette) ?? renderChildDrawingArmyPiece(type, palette)}
    </g>
  );
};
