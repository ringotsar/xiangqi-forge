/**
 * Guards byte-for-byte board markup across the SVG-layer extractions.
 *
 * @remarks
 * SHA-256 baselines were recorded on 08c80f3 before the layers were split,
 * including the horse animation from main. They were refreshed on the mobile
 * pass (intersection hit circles r=28), on C-09 lot 2 when semantic
 * WCAG >= 3:1 board overlay tokens replaced hardcoded highlight colors, and
 * for PR #327 review arbitration #4 (piece hover/hit circles aligned to r=28).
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
    length: 71_254,
    sha256: '839e45a8037028d414fc6c787270acc0e75dfbbae10f73999c31a7a9627d00f2',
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
    length: 94_694,
    sha256: '71ca4c9c9450b7bd504d2883a7afd31c81dea3b0402596fc0aeea1050c12bb34',
  },
  {
    name: 'classic without coordinates',
    options: { boardTheme: BOARD_THEMES['classic-wood'], showCoordinates: false },
    length: 66_028,
    sha256: 'e2f551df4340a16e4c47b808bc596d3723dffdf20ffbe453afe4e91cb87e77a3',
  },
])(
  'keeps $name board markup identical to the pre-extraction baseline',
  ({ options, length, sha256 }) => {
    const html = ReactDOMServer.renderToStaticMarkup(<XiangqiBoard {...shared} {...options} />);
    expect(html).toHaveLength(length);
    expect(createHash('sha256').update(html).digest('hex')).toBe(sha256);
  },
);
