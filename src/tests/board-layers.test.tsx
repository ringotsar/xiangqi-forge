/**
 * Guards the split board's SVG geometry, overlays and layering order.
 *
 * @packageDocumentation
 */
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it } from 'bun:test';
import { BoardGrid } from '../modules/board-ui/BoardGrid';
import { BoardHighlights } from '../modules/board-ui/BoardHighlights';
import { BoardCoordinates } from '../modules/board-ui/BoardCoordinates';
import { XiangqiBoard } from '../modules/board-ui/XiangqiBoard';
import { getHandDrawnLinePath } from '../modules/board-ui/board-drawing';
import {
  BOARD_THEMES,
  DEFAULT_BOARD_OVERLAY_TOKENS,
  resolveBoardOverlayTokens,
} from '../modules/board-ui/themes';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';

const from = { col: 1, row: 2 };
const to = { col: 4, row: 2 };

function geometry(flipped = false, marginX = 68, marginY = 68) {
  return {
    width: 2 * marginX + 8 * 56,
    height: 2 * marginY + 9 * 56,
    marginX,
    posToCoords: (col: number, row: number) => ({
      x: marginX + (flipped ? 8 - col : col) * 56,
      y: marginY + (flipped ? row : 9 - row) * 56,
    }),
  };
}

describe('BoardGrid', () => {
  it('retains the classic wooden frame, palace diagonals, river text and cross markers', () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <BoardGrid boardTheme={BOARD_THEMES['classic-wood']} {...geometry()} />
      </svg>,
    );
    expect(html).toContain('fill="url(#boardWoodGradient)"');
    expect(html).toContain('width="528" height="584"'); // Single inset-28 frame (correction 2026-12-28).
    expect(html).toContain(`stroke="${BOARD_THEMES['classic-wood']?.palaceLine}"`);
    expect(html).toContain('>楚 河<');
    expect(html).toContain('>漢 界<');
    expect(html).not.toContain('filter="url(#handDrawnFilter)"');
    expect(html).not.toContain('data-testid="intersection-0-0"'); // No interactive layer.
  });

  it('keeps the child-drawn double border, river paths and margins under a flipped perspective', () => {
    const child = BOARD_THEMES['child-drawing-board'];
    const html = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <BoardGrid boardTheme={child} {...geometry(true, 80, 72)} />
      </svg>,
    );
    expect(html).toContain('filter="url(#handDrawnFilter)"');
    expect(html).toContain('transform="translate(108, 548) scale(0.8)"'); // Sun centred in its cell (flipped geometry).
    expect(html).toContain(`d="${getHandDrawnLinePath(76, 68, 532, 68, 101)}"`);
    expect(html).not.toContain('>楚 河<'); // The child river uses vector strokes instead of text.
  });
});

describe('BoardCoordinates', () => {
  // PMB-03 (D1 = B): coordinates are HTML gutters around the SVG, not an SVG
  // layer above the pieces. Legacy testids survive on the top files; the
  // bottom file copies carry the `-bottom` suffix. Rank numbers were removed
  // on both sides by user request (2026-12-28): files only, no side gutters.
  it('renders HTML file gutters with legacy testids and WXF numbering on flip', () => {
    const render = (isFlipped: boolean) => {
      const g = geometry(isFlipped);
      return ReactDOMServer.renderToStaticMarkup(
        <BoardCoordinates
          width={g.width}
          marginX={g.marginX}
          cellSize={56}
          boardTheme={BOARD_THEMES['classic-wood']}
        >
          <svg />
        </BoardCoordinates>,
      );
    };
    const red = render(false);
    const black = render(true);
    expect(red.match(/data-testid="coord-col-\d+"/g)).toHaveLength(9);
    expect(red.match(/data-testid="coord-row-\d+"/g) ?? []).toHaveLength(0);
    expect(red).toContain('data-testid="coord-col-0"');
    expect(red).toContain('>1</span>');
    expect(black).toContain('>9</span>');
    expect(black).not.toContain('data-testid="coord-row-');
    expect(red).toContain('data-testid="board-coord-files-top"');
    expect(red).not.toContain('board-coord-ranks-');
    expect(black).not.toContain('board-coord-ranks-');
    expect(red).toContain('aria-hidden="true"');
  });
});

describe('BoardHighlights', () => {
  const board = new XiangqiGame().getBoard();
  const base = {
    board,
    lastMove: { from, to },
    pvMove: { uci: 'b2e2', from, to },
    isInCheck: true,
    activeTurn: 'red' as const,
    selectedPos: from,
    legalDestinations: [to, { col: 4, row: 9 }], // An empty square and Black's king.
    isFlippingActive: false,
    pieceRadius: 24,
    posToCoords: geometry().posToCoords,
  };

  it('retains move, check, selection, legal/capture and shortened PV overlays', () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <BoardHighlights {...base} />
      </svg>,
    );
    for (const testId of [
      'king-in-check-warning',
      'selected-square-highlight',
      'legal-target-4-2',
      'legal-target-4-9',
      'engine-best-move-arrow',
    ]) {
      expect(html).toContain(`data-testid="${testId}"`);
    }
    expect(html).toContain('data-uci="b2e2"');
    expect(html).toContain('x1="124" y1="460" x2="276" y2="460"');
    expect(html).toContain(`stroke="${DEFAULT_BOARD_OVERLAY_TOKENS.checkWarning.stroke}"`);
    expect(html).toContain(`stroke="${DEFAULT_BOARD_OVERLAY_TOKENS.pvArrow.stroke}"`);
    expect(html).toContain('xiangqi-piece-no-anim');
    expect(html).not.toContain('data-testid="magnetic-preview"');
  });

  it('applies resolved board-theme overlay tokens to highlights and PV marker', () => {
    const lacquer = BOARD_THEMES['red-lacquer']!;
    const lacquerTokens = resolveBoardOverlayTokens(lacquer);
    const html = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <BoardHighlights {...base} overlayTokens={lacquerTokens} />
      </svg>,
    );
    expect(html).toContain(`stroke="${lacquerTokens.checkWarning.stroke}"`);
    expect(html).toContain(`stroke="${lacquerTokens.pvArrow.stroke}"`);

    const boardHtml = ReactDOMServer.renderToStaticMarkup(
      <XiangqiBoard
        board={board}
        boardTheme={lacquer}
        pvMove={{ uci: 'b2e2', from, to }}
        isInCheck
      />,
    );
    expect(boardHtml).toContain(`fill="${lacquerTokens.pvArrow.fill}"`);
    expect(boardHtml).toContain(`stroke="${lacquerTokens.checkWarning.stroke}"`);
  });

  it('hides PV arrows for zero-length moves, then shows flip classes and a hidden arrow when flipped', () => {
    const still = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <BoardHighlights {...base} pvMove={{ uci: 'b2b2', from, to: from }} />
      </svg>,
    );
    expect(still).not.toContain('data-testid="engine-best-move-arrow"');

    const flipped = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <BoardHighlights {...base} isFlippingActive />
      </svg>,
    );
    expect(flipped).toContain('xiangqi-piece-flipping');
    expect(flipped).toContain(
      'data-testid="engine-best-move-arrow" data-uci="b2e2" class="pointer-events-none transition-opacity duration-200" style="opacity:0"',
    );
  });

  it('renders no optional overlays without check, last move, selection or PV', () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <BoardHighlights
          {...base}
          lastMove={null}
          pvMove={null}
          isInCheck={false}
          selectedPos={null}
          legalDestinations={[]}
        />
      </svg>,
    );
    expect(html).toBe('<svg></svg>');
  });
});

describe('board layer composition', () => {
  it('keeps the grid and highlights below hit targets, pieces and coordinate labels', () => {
    const board = new XiangqiGame().getBoard();
    const html = ReactDOMServer.renderToStaticMarkup(
      <XiangqiBoard
        board={board}
        selectedPos={from}
        legalDestinations={[to]}
        showCapturedPieces={false}
      />,
    );
    const indices = [
      'fill="url(#boardWoodGradient)"',
      'data-testid="selected-square-highlight"',
      'data-testid="intersection-0-0"',
      'data-piece-id=',
    ].map((marker) => html.indexOf(marker));
    // Coordinate gutters (PMB-03) wrap the SVG, so their testid opens before
    // it; presence is asserted separately from the layering order.
    expect(html).toContain('data-testid="board-coordinates"');
    expect(indices.every((index) => index >= 0)).toBe(true);
    expect(indices).toEqual([...indices].sort((a, b) => a - b));
  });
});
