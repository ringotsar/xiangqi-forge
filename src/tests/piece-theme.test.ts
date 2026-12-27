/**
 * Tests piece icon labels and rendering across supported visual styles.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { PieceIcon, ChildDrawingPieceIcon } from '../modules/board-ui/PieceIcon';
import { PieceType } from '@xiangqi-forge/core/xiangqi-core';
import { PieceStyleMode } from '../modules/board-ui/types';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

describe('Piece Theme & Icons', () => {
  it('should have localized piece names for all 7 Xiangqi piece types in every locale', () => {
    // The same keys feed the captured-pieces tooltip (`ui.pieces.*`).
    const keyByType: Record<
      PieceType,
      'king' | 'advisor' | 'elephant' | 'horse' | 'chariot' | 'cannon' | 'soldier'
    > = {
      k: 'king',
      a: 'advisor',
      e: 'elephant',
      h: 'horse',
      r: 'chariot',
      c: 'cannon',
      p: 'soldier',
    };

    for (const [lang, dictionary] of Object.entries(TRANSLATIONS)) {
      for (const type of Object.keys(keyByType) as PieceType[]) {
        const value = dictionary.ui.pieces[keyByType[type]];
        expect(typeof value, `${lang} ui.pieces.${keyByType[type]}`).toBe('string');
        expect(value.length, `${lang} ui.pieces.${keyByType[type]}`).toBeGreaterThan(0);
      }
    }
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
      const seen = new Set<string>();
      for (const type of pieceTypes) {
        // `PieceIcon` is memoized, so it is rendered as a component rather than called.
        // Render to markup: createElement alone would pass even if the component returned null.
        const html = ReactDOMServer.renderToStaticMarkup(
          React.createElement(
            'svg',
            null,
            React.createElement(PieceIcon, {
              type,
              color: '#dc2626',
              highlightColor: '#ffffff',
              iconSet: 'child-drawing',
              pieceColor: 'red',
            }),
          ),
        );
        expect(html).toContain('<svg');
        expect(html.length).toBeGreaterThan(20);
        seen.add(html);
      }
      expect(seen.size).toBe(pieceTypes.length);
    });

    it('should render distinct non-null SVG elements for black camp', () => {
      const seen = new Set<string>();
      for (const type of pieceTypes) {
        const html = ReactDOMServer.renderToStaticMarkup(
          React.createElement(
            'svg',
            null,
            React.createElement(ChildDrawingPieceIcon, {
              type,
              color: '#1d4ed8',
              highlightColor: '#ffffff',
              pieceColor: 'black',
            }),
          ),
        );
        expect(html).toContain('<svg');
        seen.add(html);
      }
      expect(seen.size).toBe(pieceTypes.length);
    });

    it('should provide distinct silhouettes and representations for each piece type', () => {
      // Each piece must have a unique drawing: compare SVG path outlines (`d=`) without colors
      // or attributes. The previous version called the component as a plain function and only
      // asserted `toBeDefined()`, which passed even if nothing was rendered.
      const silhouettes = pieceTypes.map((type) => {
        const html = ReactDOMServer.renderToStaticMarkup(
          React.createElement(
            'svg',
            null,
            React.createElement(ChildDrawingPieceIcon, { type, color: '#dc2626' }),
          ),
        );
        const outlines = [...html.matchAll(/ d="([^"]+)"/g)].map((match) => match[1] ?? '');
        expect(outlines.length, `piece ${type} draws no outline`).toBeGreaterThan(0);
        return outlines.join('|');
      });
      expect(new Set(silhouettes).size).toBe(pieceTypes.length);
    });
  });
});
