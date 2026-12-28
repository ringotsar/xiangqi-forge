/**
 * Declares the props shared by every Xiangqi piece icon renderer.
 *
 * @packageDocumentation
 */
import { PieceType } from '@xiangqi-forge/core/xiangqi-core';

/** Options for rendering an Xiangqi piece as an icon. */
export interface PieceIconProps {
  type: PieceType;
  color: string;
  highlightColor?: string | undefined;
  iconSet?: 'chess' | 'child-drawing' | undefined;
  pieceColor?: 'red' | 'black' | undefined;
}
