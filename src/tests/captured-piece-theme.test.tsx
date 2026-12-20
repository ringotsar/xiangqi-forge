/**
 * Guards visual parity between on-board pieces and captured-piece miniatures.
 *
 * @packageDocumentation
 */
import ReactDOMServer from 'react-dom/server';
import { Window, type Element } from 'happy-dom';
import { describe, expect, it } from 'bun:test';
import { MiniPieceToken } from '../modules/board-ui/CapturedPiecesCompartment';
import { PieceView } from '../modules/board-ui/PieceView';
import { PIECE_THEMES } from '../modules/board-ui/themes';
import type { PieceTheme } from '../modules/board-ui/themes';
import type { PieceColor, PieceType } from '@xiangqi-forge/core/xiangqi-core';
import type { PieceStyleMode } from '../modules/board-ui/types';

// Parse SVG without installing a browser global: PieceView's static renderer uses useEffect.
const document = new Window().document;

function renderPieces(
  color: PieceColor,
  pieceTheme?: PieceTheme,
  styleMode?: PieceStyleMode,
  type: PieceType = 'h',
) {
  const host = document.createElement('div');
  host.innerHTML = ReactDOMServer.renderToStaticMarkup(
    <MiniPieceToken
      group={{ type, color, count: 2, value: 4, totalValue: 8 }}
      pieceTheme={pieceTheme}
      styleMode={styleMode}
    />,
  );
  const miniature = host.querySelector('svg');
  if (!miniature) throw new Error('The captured-piece SVG must exist');

  // Hand-cut paper edges depend on piece identity: compare the same piece, only scaled.
  const pieceId = miniature.querySelector('filter')?.id.slice('shadow_'.length) ?? 'horse';
  const boardHost = document.createElement('div');
  boardHost.innerHTML = ReactDOMServer.renderToStaticMarkup(
    <svg>
      <PieceView
        piece={{ id: pieceId, type, color }}
        radius={24}
        x={0}
        y={0}
        isAnimated={false}
        pieceTheme={pieceTheme}
        styleMode={styleMode}
      />
    </svg>,
  );
  const boardPiece = boardHost.querySelector('[data-piece-id]');
  if (!boardPiece) throw new Error('The on-board piece must exist');
  return { boardPiece, miniature, host };
}

/** Ignore only per-instance SVG resource IDs, not colours, shapes, fonts or proportions. */
function artwork(element: Element): string {
  let result = element.innerHTML;
  for (const resource of element.querySelectorAll('defs [id]')) {
    result = result.replaceAll(resource.id, `resource-${resource.localName}`);
  }
  return result;
}

describe('Captured-piece themes', () => {
  for (const color of ['red', 'black'] as const) {
    it.each(Object.values(PIECE_THEMES))(
      `uses the complete $id artwork for ${color} captured pieces`,
      (theme) => {
        for (const type of ['r', 'c', 'h', 'e', 'a', 'p'] as const) {
          const { boardPiece, miniature } = renderPieces(color, theme, undefined, type);
          expect(artwork(miniature), `${color} ${theme.id} ${type}`).toBe(artwork(boardPiece));
        }
      },
    );
  }

  it.each(['traditional', 'western', 'icons'] as const)(
    'matches the board in fallback %s mode without an explicit theme',
    (styleMode) => {
      const { boardPiece, miniature } = renderPieces('black', undefined, styleMode);
      expect(artwork(miniature)).toBe(artwork(boardPiece));
    },
  );

  it('uses vector icons when the chess-icons theme has no explicit iconSet', () => {
    const { miniature, host } = renderPieces('red', PIECE_THEMES['chess-icons'], 'western');
    expect(miniature.querySelector('path')).not.toBeNull();
    expect(miniature.querySelector('text')).toBeNull();
    expect(host.querySelector('[data-testid="captured-count-red-h"]')?.textContent).toBe('2');
    // Captured artwork must not add interactive board pieces or pointer affordances.
    expect(miniature.querySelector('[data-piece-id]')).toBeNull();
    expect(miniature.querySelector('.cursor-pointer')).toBeNull();
  });

  it('keeps gradient and shadow resources unique when the same captured group is rendered twice', () => {
    const group = {
      type: 'p' as const,
      color: 'black' as const,
      count: 5,
      value: 1,
      totalValue: 5,
    };
    const host = document.createElement('div');
    host.innerHTML = ReactDOMServer.renderToStaticMarkup(
      <>
        <MiniPieceToken group={group} />
        <MiniPieceToken group={group} />
      </>,
    );
    const ids = Array.from(host.querySelectorAll('defs [id]'), (resource) => resource.id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(ids.length);
    for (const svg of host.querySelectorAll('svg')) {
      const gradient = svg.querySelector('radialGradient');
      const shadow = svg.querySelector('filter');
      expect(svg.querySelector(`[fill="url(#${gradient?.id})"]`)).not.toBeNull();
      expect(svg.querySelector(`[filter="url(#${shadow?.id})"]`)).not.toBeNull();
    }
  });
});
