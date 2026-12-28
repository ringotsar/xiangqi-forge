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
 * on both sides (gutters included), leaving file numbers only.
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
    length: 70_634,
    sha256: '888f4036af18fb57df81aceb09b40ca9deec18e5fe7e5d13f4868c61dd2e0809',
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
    length: 92_749,
    sha256: '9c826bfca64439fdb9800d5a739c0e466de68e725c12532a9e68e72d0322264a',
  },
  {
    name: 'classic without coordinates',
    options: { boardTheme: BOARD_THEMES['classic-wood'], showCoordinates: false },
    length: 65_895,
    sha256: 'a6c6796792aeede70a746f00b49acccc66af3130aa802f60ab587b3d58f27302',
  },
])(
  'keeps $name board markup identical to the pre-extraction baseline',
  ({ options, length, sha256 }) => {
    const html = ReactDOMServer.renderToStaticMarkup(<XiangqiBoard {...shared} {...options} />);
    expect(html).toHaveLength(length);
    expect(createHash('sha256').update(html).digest('hex')).toBe(sha256);
  },
);
