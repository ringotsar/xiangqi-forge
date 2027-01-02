/**
 * Guards byte-for-byte board markup across the SVG-layer extractions.
 *
 * @remarks
 * SHA-256 baselines were recorded on 08c80f3 before the layers were split,
 * including the horse animation from main. They were refreshed on the mobile
 * pass (intersection hit circles r=28), on C-09 lot 2 when semantic
 * WCAG >= 3:1 board overlay tokens replaced hardcoded highlight colors, and
 * for PR #327 review arbitration #4 (piece hover/hit circles aligned to r=28),
 * and on PMB-03, which reduced the picture margin 68 -> 36 (520x576 viewBox),
 * moved coordinates out of the SVG into HTML gutters, single-traced the outer
 * frame (inset 6) and centred the child doodles inside board cells (D5); the
 * frame inset later moved 6 -> 16 after the first captures (2026-12-27) and
 * 16 -> 28 on 2026-12-28, when the file numbers were set player-relative
 * (WXF: top edge 1->9, bottom edge 9->1) and the rank numbers were removed
 * on both sides (gutters included), leaving file numbers only. Refreshed on
 * 2026-12-28 for the unified two-row compartment and its side layout: the
 * board block gained a wrapper div and the container a
 * `data-compartments-layout` marker (+62 chars in every baseline). Refreshed
 * on 2026-12-29 for the flex two-row compartment (grid -> flex rows, row
 * testids) and the board-row wrapper hosting the optional evaluation bar
 * beside the board — explicit Tailwind flex utilities after a custom CSS
 * class left the desktop eval bar stacked above the board in botVsBot
 * (+77 chars in every baseline vs the pre-flex baselines); no SVG geometry or
 * piece content changed. Refreshed on 2027-01-02 for issue #365: the width
 * cap moved from the stacked container (`board-container-stacked`) to the
 * board row alone (`board-row-stacked`), letting both compartments span the
 * full frame width (-7 chars in every baseline), and the PR #366 review
 * follow-up removed the stacked container's now no-op `mx-auto` (-8 more).
 * Static rendering is test-only; the application remains a client-rendered SPA.
 *
 * @packageDocumentation
 */
import { createHash } from 'node:crypto';
import ReactDOMServer from 'react-dom/server';
import { expect, it } from 'bun:test';
import { XiangqiBoard } from '../modules/board-ui/XiangqiBoard';
import { BOARD_THEMES } from '../modules/board-ui/themes';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';

const board = new XiangqiGame().getBoard();
const from = { col: 1, row: 2 };
const to = { col: 4, row: 2 };
const shared = {
  board,
  showCapturedPieces: false,
  lastMove: { from, to, piece: board[2]?.[1] ?? undefined },
  pvMove: { uci: 'b2e2', from, to },
  selectedPos: from,
  legalDestinations: [to, { col: 1, row: 1 }],
  isInCheck: true,
  activeTurn: 'red' as const,
};

it.each([
  {
    name: 'classic',
    options: { boardTheme: BOARD_THEMES['classic-wood'] },
    length: 70_758,
    sha256: 'd517ea1b76d07034ea870caf74b3ddb63f83f6bfa55e6298d16afc6fc192093d',
  },
  {
    name: 'child drawing, flipped and custom margins',
    options: {
      boardTheme: BOARD_THEMES['child-drawing-board'],
      isFlipped: true,
      marginX: 80,
      marginY: 72,
    },
    // Coordinates in `ChildDrawingSun` are formatted with `toFixed(2)` so the
    // rendered SVG is identical across V8 and JavaScriptCore.
    length: 92_873,
    sha256: '0596178590a89a6b4d1976de136234f766d006bd3bb36a186b6c3841c88e8ccd',
  },
  {
    name: 'classic without coordinates',
    options: { boardTheme: BOARD_THEMES['classic-wood'], showCoordinates: false },
    length: 66_019,
    sha256: 'd8923c5709de85becd2774574b13c4cd2ebe2392a8d62ae24b0bb301e7e66018',
  },
])(
  'keeps $name board markup identical to the pre-extraction baseline',
  ({ options, length, sha256 }) => {
    const html = ReactDOMServer.renderToStaticMarkup(<XiangqiBoard {...shared} {...options} />);
    expect(html).toHaveLength(length);
    expect(createHash('sha256').update(html).digest('hex')).toBe(sha256);
  },
);

it('shows the avatar turn ring only while the game is live and not paused', () => {
  // Once the match has ended nobody is to move: gameEnded suppresses the
  // rotating trait ring on both compartments (user report, 2026-12-29).
  const live = ReactDOMServer.renderToStaticMarkup(
    <XiangqiBoard {...shared} showCapturedPieces={true} />,
  );
  expect(live).toContain('avatar-turn-ring');

  const ended = ReactDOMServer.renderToStaticMarkup(
    <XiangqiBoard {...shared} showCapturedPieces={true} gameEnded={true} />,
  );
  expect(ended).not.toContain('avatar-turn-ring');

  // A humanVsBot pause freezes the game: nobody is to move either, so the
  // ring disappears as well (user report, 2026-12-30).
  const paused = ReactDOMServer.renderToStaticMarkup(
    <XiangqiBoard {...shared} showCapturedPieces={true} isPaused={true} />,
  );
  expect(paused).not.toContain('avatar-turn-ring');
});
