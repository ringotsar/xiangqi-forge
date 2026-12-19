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

describe('board drawing geometry', () => {
  it('draws four stable organic segments between the requested endpoints', () => {
    const path = getHandDrawnLinePath(68, 516, 516, 516, 22);
    expect(path).toBe(getHandDrawnLinePath(68, 516, 516, 516, 22));
    expect(path).toMatch(/^M 68\.0 516\.0(?: Q [\d.-]+ [\d.-]+, [\d.-]+ [\d.-]+){4}$/);
    expect(path.endsWith('516.0 516.0')).toBe(true);
    expect(path).not.toBe(getHandDrawnLinePath(68, 516, 516, 516, 23));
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

  it('positions right-margin doodles from the board width', () => {
    const draw = (width: number) =>
      ReactDOMServer.renderToStaticMarkup(
        <svg>
          <ChildDrawingDoodles width={width} marginX={68} />
        </svg>,
      );
    const normal = draw(584);
    expect(normal).toContain('filter="url(#handDrawnFilter)"');
    expect(normal).toContain('pointer-events-none');
    expect(normal).toContain('transform="translate(32, 22)"');
    expect(normal).toContain('transform="translate(552, 22)"');
    expect(normal.match(/stroke="#f59e0b" stroke-width="1.8"/g)).toHaveLength(16); // Eight rays per sun.
    expect(normal).toContain('transform="translate(44, 0)"');
    expect(draw(600)).toContain('transform="translate(60, 0)"');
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
    expect(child).toContain(`d="${getHandDrawnLinePath(68, 516, 516, 516, 22)}"`);
    expect(classic).not.toContain('filter="url(#handDrawnFilter)"');
    for (const html of [child, classic]) {
      expect(html).toContain('data-testid="xiangqi-board-svg"');
      expect(html).toContain('data-testid="intersection-0-0"');
      expect(html).toContain('data-testid="intersection-8-9"');
    }
  });
});
