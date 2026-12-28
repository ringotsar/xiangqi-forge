/**
 * Behavioural tests for the shared `ChildDrawingPieceIcon` primitive
 * (`@xiangqi-forge/ui`): distinct hand-drawn silhouettes per piece and camp.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { PieceIcon, ChildDrawingPieceIcon } from '@xiangqi-forge/ui';
import { PieceType } from '@xiangqi-forge/core/xiangqi-core';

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
