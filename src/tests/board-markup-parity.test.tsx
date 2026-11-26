/**
 * Guards byte-for-byte board markup across the SVG-layer extractions.
 *
 * @remarks
 * SHA-256 baselines were recorded on 08c80f3 before the layers were split,
 * including the horse animation from main. They were refreshed on the mobile
 * pass, when intersection hit circles grew from r=26 to half a cell (r=28) so
 * the 90 targets tile the board without dead zones. Static rendering is
 * test-only; the application remains a client-rendered SPA.
 *
 * @packageDocumentation
 */
import { createHash } from 'node:crypto';
import ReactDOMServer from 'react-dom/server';
import { expect, it } from 'vitest';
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
    length: 68_764,
    sha256: 'fef8f2a72b017c73ce158482c7822a93f65b7e76f6b679d70ce2210439cb37d6',
  },
  {
    name: 'child drawing, flipped and custom margins',
    options: {
      boardTheme: BOARD_THEMES['child-drawing-board'],
      isFlipped: true,
      marginX: 80,
      marginY: 72,
    },
    length: 92_771,
    sha256: 'de43ea1569f172ba95f67b8bdac6393b79a95feb95ad922ae61129ea5e92f933',
  },
  {
    name: 'classic without coordinates',
    options: { boardTheme: BOARD_THEMES['classic-wood'], showCoordinates: false },
    length: 63_538,
    sha256: '44b58b986a034f677150897c9f0f908b4e2e02fa6a428fece23ee77afa061ea3',
  },
])(
  'keeps $name board markup identical to the pre-extraction baseline',
  ({ options, length, sha256 }) => {
    const html = ReactDOMServer.renderToStaticMarkup(<XiangqiBoard {...shared} {...options} />);
    expect(html.length).toBe(length);
    expect(createHash('sha256').update(html).digest('hex')).toBe(sha256);
  },
);
