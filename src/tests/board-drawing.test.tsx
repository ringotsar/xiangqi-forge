/**
 * Guards the extracted decorative SVG without coupling it to board interaction.
 *
 * @packageDocumentation
 */
import ReactDOMServer from 'react-dom/server';
import { describe, expect, it } from 'bun:test';
import {
  ChildDrawingDoodles,
  ChildDrawingRiver,
  getHandDrawnLinePath,
} from '../modules/board-ui/board-drawing';
import { XiangqiBoard } from '../modules/board-ui/XiangqiBoard';
import { BOARD_THEMES } from '../modules/board-ui/themes';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { createBoardGeometry } from '../modules/board-ui/use-board-geometry';

describe('board drawing geometry', () => {
  it('draws four stable organic segments between the requested endpoints', () => {
    const path = getHandDrawnLinePath(36, 484, 484, 484, 22);
    expect(path).toBe(getHandDrawnLinePath(36, 484, 484, 484, 22));
    expect(path).toMatch(/^M 36\.0 484\.0(?: Q [\d.-]+ [\d.-]+, [\d.-]+ [\d.-]+){4}$/);
    expect(path.endsWith('484.0 484.0')).toBe(true);
    expect(path).not.toBe(getHandDrawnLinePath(36, 484, 484, 484, 23));
  });

  it('keeps the zero-length path and the default seed behavior', () => {
    expect(getHandDrawnLinePath(10, 12, 10, 12)).toBe('M 10.0 12.0');
    expect(getHandDrawnLinePath(10, 12, 15, 18)).toBe(getHandDrawnLinePath(10, 12, 15, 18, 0));
  });
});

describe('child drawing SVG decorations', () => {
  it('renders the vector river, two fish and the shared hand-drawn filter reference', () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      <svg>
        <ChildDrawingRiver
          centerX={292}
          riverMidY={320}
          col2X={180}
          col6X={404}
          marginX={68}
          width={584}
        />
      </svg>,
    );
    expect(html).toContain('filter="url(#handDrawnFilter)"');
    expect(html).toContain('pointer-events-none');
    expect(html).toContain('transform="translate(148, 320)"');
    expect(html).toContain('transform="translate(436, 320)"');
    expect(html).toContain('d="M 74 305 Q 96 299');
    expect(html).not.toContain('<text'); // The label is drawn from paths, not a font.
  });

  it('centres doodles inside grid cells (PMB-03/D5), in both perspectives', () => {
    const draw = (isFlipped: boolean) =>
      ReactDOMServer.renderToStaticMarkup(
        <svg>
          <ChildDrawingDoodles posToCoords={createBoardGeometry(isFlipped).posToCoords} />
        </svg>,
      );
    const normal = draw(false);
    expect(normal).toContain('filter="url(#handDrawnFilter)"');
    expect(normal).toContain('pointer-events-none');
    // Top-left sun: centre of cell (0,8), between intersections (36,92) and (92,36).
    expect(normal).toContain('transform="translate(64, 64) scale(0.8)"');
    // Top-right sun: centre of cell (7,8) is (456, 64); rays reach 11.2 units out.
    expect(normal).toContain('transform="translate(456, 64) scale(0.8)"');
    expect(normal.match(/stroke="#f59e0b" stroke-width="1.8"/g)).toHaveLength(16); // Eight rays per sun.
    // Top cloud: centre of cell (2,8) is (176, 64), motif scaled to the gap.
    expect(normal).toContain('transform="translate(176, 64) scale(0.85)"');
    // Flipping rotates the whole decoration 180 degrees with the board:
    // both suns land on the far edge cells (456, 512) and (64, 512).
    expect(draw(true)).toContain('transform="translate(456, 512) scale(0.8)"');
    expect(draw(true)).toContain('transform="translate(64, 512) scale(0.8)"');
  });

  it('keeps decorations on the child board and not on the classic board, without changing hit areas', () => {
    const board = new XiangqiGame().getBoard();
    const draw = (theme: (typeof BOARD_THEMES)[string]) =>
      ReactDOMServer.renderToStaticMarkup(
        <XiangqiBoard board={board} boardTheme={theme} showCapturedPieces={false} />,
      );
    const child = draw(BOARD_THEMES['child-drawing-board']);
    const classic = draw(BOARD_THEMES['classic-wood']);
    expect(child).toContain('filter="url(#handDrawnFilter)"');
    expect(child).toContain(`d="${getHandDrawnLinePath(36, 484, 484, 484, 22)}"`);
    expect(classic).not.toContain('filter="url(#handDrawnFilter)"');
    for (const html of [child, classic]) {
      expect(html).toContain('data-testid="xiangqi-board-svg"');
      expect(html).toContain('data-testid="intersection-0-0"');
      expect(html).toContain('data-testid="intersection-8-9"');
    }
  });
});
