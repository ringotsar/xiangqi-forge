/**
 * Behavioural tests for the shared `PieceArtwork` primitive
 * (`@xiangqi-forge/ui`): traditional/western lettering, icon mode,
 * child-drawing disc, and theme gradient identity.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { CHINESE_PIECE_NAMES, WESTERN_PIECE_NAMES } from '@xiangqi-forge/core/xiangqi-core';
import { PIECE_THEMES } from '@xiangqi-forge/design/themes';
import { PieceArtwork } from '@xiangqi-forge/ui';

function renderArtwork(props: Parameters<typeof PieceArtwork>[0]): string {
  return ReactDOMServer.renderToStaticMarkup(
    React.createElement('svg', null, React.createElement(PieceArtwork, props)),
  );
}

describe('PieceArtwork (@xiangqi-forge/ui)', () => {
  it('draws the traditional character for the piece type and camp', () => {
    const html = renderArtwork({
      piece: { id: 'p1', type: 'r', color: 'red' },
      radius: 24,
    });
    expect(html).toContain(CHINESE_PIECE_NAMES.red.r);
    expect(html).toContain('grad_red_default_p1');
  });

  it('draws the western letter in western mode', () => {
    const html = renderArtwork({
      piece: { id: 'p2', type: 'c', color: 'black' },
      radius: 24,
      styleMode: 'western',
    });
    expect(html).toContain(`>${WESTERN_PIECE_NAMES.c}<`);
  });

  it('draws vector icons instead of letters in icons mode', () => {
    const html = renderArtwork({
      piece: { id: 'p3', type: 'h', color: 'red' },
      radius: 24,
      styleMode: 'icons',
    });
    expect(html).not.toContain('<text');
    expect(html).toContain('<path');
  });

  it('draws the scissor-cut cardboard disc for child-drawing themes', () => {
    const theme = Object.values(PIECE_THEMES).find((t) => t.iconSet === 'child-drawing');
    expect(theme, 'a child-drawing piece theme exists').toBeDefined();
    if (!theme) return;
    const html = renderArtwork({
      piece: { id: 'p4', type: 'p', color: 'black' },
      radius: 24,
      pieceTheme: theme,
    });
    expect(html).toContain('<polygon');
    expect(html).toContain(`grad_black_${theme.id}_p4`);
  });

  it('marks the selected piece with a sky glow ring', () => {
    const html = renderArtwork({
      piece: { id: 'p5', type: 'k', color: 'red' },
      radius: 24,
      isSelected: true,
    });
    expect(html).toContain('#38bdf8');
    expect(html).toContain('animate-pulse');
  });
});
