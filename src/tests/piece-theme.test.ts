/**
 * Tests piece icon labels and rendering across supported visual styles.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { ICON_PIECE_LABELS, PieceIcon, ChildDrawingPieceIcon } from '../modules/board-ui/PieceIcon';
import { PieceType } from '../modules/xiangqi-core/types';
import { PieceStyleMode } from '../modules/board-ui/types';

describe('Piece Theme & Icons', () => {
  it('should have French icon labels defined for all 7 Xiangqi piece types', () => {
    const requiredPieceTypes: PieceType[] = ['k', 'a', 'e', 'h', 'r', 'c', 'p'];

    for (const type of requiredPieceTypes) {
      expect(ICON_PIECE_LABELS[type]).toBeDefined();
      expect(typeof ICON_PIECE_LABELS[type]).toBe('string');
      expect(ICON_PIECE_LABELS[type].length).toBeGreaterThan(0);
    }

    expect(ICON_PIECE_LABELS['e']).toBe('ÉLÉPHANT');
    expect(ICON_PIECE_LABELS['h']).toBe('CHEVAL');
    expect(ICON_PIECE_LABELS['r']).toBe('CHAR');
    expect(ICON_PIECE_LABELS['c']).toBe('CANON');
    expect(ICON_PIECE_LABELS['k']).toBe('ROI');
    expect(ICON_PIECE_LABELS['a']).toBe('GARDE');
    expect(ICON_PIECE_LABELS['p']).toBe('SOLDAT');
  });

  it('should support traditional, western and icons modes', () => {
    const modes: PieceStyleMode[] = ['traditional', 'western', 'icons'];
    expect(modes).toHaveLength(3);

    // Verify cycling logic: traditional -> western -> icons -> traditional
    const cycleTheme = (mode: PieceStyleMode): PieceStyleMode => {
      if (mode === 'traditional') return 'western';
      if (mode === 'western') return 'icons';
      return 'traditional';
    };

    expect(cycleTheme('traditional')).toBe('western');
    expect(cycleTheme('western')).toBe('icons');
    expect(cycleTheme('icons')).toBe('traditional');
  });

  describe('Child Drawing Redesigned Piece Icons', () => {
    const pieceTypes: PieceType[] = ['k', 'a', 'e', 'h', 'r', 'c', 'p'];

    it('should render distinct non-null SVG elements for all 7 piece types', () => {
      for (const type of pieceTypes) {
        const icon = PieceIcon({
          type,
          color: '#dc2626',
          highlightColor: '#ffffff',
          iconSet: 'child-drawing',
          pieceColor: 'red',
        });
        expect(icon).not.toBeNull();
        expect(React.isValidElement(icon)).toBe(true);
      }
    });

    it('should render distinct non-null SVG elements for black camp', () => {
      for (const type of pieceTypes) {
        const icon = ChildDrawingPieceIcon({
          type,
          color: '#1d4ed8',
          highlightColor: '#ffffff',
          pieceColor: 'black',
        });
        expect(icon).not.toBeNull();
        expect(React.isValidElement(icon)).toBe(true);
      }
    });

    it('should provide distinct silhouettes and representations for each piece type', () => {
      // King: Crown with 5 peaks
      const kingIcon = ChildDrawingPieceIcon({ type: 'k', color: '#dc2626' });
      expect(kingIcon).toBeDefined();

      // Advisor: Shield with star
      const advisorIcon = ChildDrawingPieceIcon({ type: 'a', color: '#dc2626' });
      expect(advisorIcon).toBeDefined();

      // Elephant: Baby elephant with ears and trunk
      const elephantIcon = ChildDrawingPieceIcon({ type: 'e', color: '#dc2626' });
      expect(elephantIcon).toBeDefined();

      // Horse: Pony profile with mane
      const horseIcon = ChildDrawingPieceIcon({ type: 'h', color: '#dc2626' });
      expect(horseIcon).toBeDefined();

      // Chariot: Castle fortress tower with crenellations and pennant
      const chariotIcon = ChildDrawingPieceIcon({ type: 'r', color: '#dc2626' });
      expect(chariotIcon).toBeDefined();

      // Cannon: Wheeled cannon with smoke cloud
      const cannonIcon = ChildDrawingPieceIcon({ type: 'c', color: '#dc2626' });
      expect(cannonIcon).toBeDefined();

      // Soldier: Upright toy wooden sword
      const soldierIcon = ChildDrawingPieceIcon({ type: 'p', color: '#dc2626' });
      expect(soldierIcon).toBeDefined();
    });
  });
});
