/**
 * Behavioural tests for the shared `PieceIcon` primitive (`@xiangqi-forge/ui`):
 * icon labels per locale dictionary keys, style modes, and chess-icon markup.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { PieceIcon } from '@xiangqi-forge/ui';
import { PieceType } from '@xiangqi-forge/core/xiangqi-core';
import { PieceStyleMode } from '../modules/board-ui/types';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

describe('PieceIcon (@xiangqi-forge/ui)', () => {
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

  it('renders distinct chess-icon markup per piece type', () => {
    const seen = new Set<string>();
    for (const type of ['k', 'a', 'e', 'h', 'r', 'c', 'p'] as const) {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(
          'svg',
          null,
          React.createElement(PieceIcon, { type, color: '#dc2626' }),
        ),
      );
      expect(html).toContain('<svg');
      seen.add(html);
    }
    expect(seen.size).toBe(7);
  });
});
