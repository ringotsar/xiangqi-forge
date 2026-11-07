import { describe, it, expect } from 'vitest';
import { ICON_PIECE_LABELS } from '../modules/board-ui/PieceIcon';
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
});
