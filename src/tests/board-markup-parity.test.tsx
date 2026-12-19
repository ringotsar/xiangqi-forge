/**
 * Guards byte-for-byte board markup across the SVG-layer extractions.
 *
 * @remarks
 * SHA-256 baselines were recorded on 08c80f3 before the layers were split,
 * including the horse animation from main. They were refreshed on the mobile
 * pass (intersection hit circles r=28) and on C-09 lot 2 when semantic
 * WCAG >= 3:1 board overlay tokens replaced hardcoded highlight colors. Static
 * rendering is test-only; the application remains a client-rendered SPA.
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
    length: 68_758,
    sha256: '891e92a5c27de30502d403409632632d6008bae411e62aae468cf996ad58a919',
  },
  {
    name: 'child drawing, flipped and custom margins',
    options: {
      boardTheme: BOARD_THEMES['child-drawing-board'],
      isFlipped: true,
      marginX: 80,
      marginY: 72,
    },
    // Recorded under Bun (JavaScriptCore): `Math.sin((45 * Math.PI) / 180) * 9`
    // in `ChildDrawingSun` yields 18 chars in JSC vs 17 in V8 (+2 across 2 suns).
    length: 92_768,
    sha256: '39ee8c338c481b2d800be78b42207d772a292a41de3fffb48b9810858318c09b',
  },
  {
    name: 'classic without coordinates',
    options: { boardTheme: BOARD_THEMES['classic-wood'], showCoordinates: false },
    length: 63_532,
    sha256: 'b97c2e9dec8b6ca37e8047b52da2ab72fb63c57ed4037a003b98616b435eb3ee',
  },
])(
  'keeps $name board markup identical to the pre-extraction baseline',
  ({ options, length, sha256 }) => {
    const html = ReactDOMServer.renderToStaticMarkup(<XiangqiBoard {...shared} {...options} />);
    expect(html).toHaveLength(length);
    expect(createHash('sha256').update(html).digest('hex')).toBe(sha256);
  },
);
