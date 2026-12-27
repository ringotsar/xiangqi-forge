/**
 * Render-cost micro-benchmarks (happy-dom, not a real browser).
 *
 * Measures the React CPU cost of the updates that happen constantly during a
 * game: clock ticks re-rendering the board (100 ms cadence), drag
 * pointermove re-renders, and move-history updates when a move is played.
 * Each scenario reports median/mean/min wall time of `root.render(...)`
 * executions under `act()`, printed as `BENCH ...` lines.
 *
 * These numbers are only meaningful as before/after comparisons produced by
 * this exact file on the same machine: happy-dom has no layout engine (board
 * containers measure 0x0), so absolute values do not transfer to real
 * browsers. For user-perceived timings (FCP/LCP/INP) use a real browser
 * (Lighthouse, Playwright e2e) instead. `compare.sh` next to this file
 * automates the before/after protocol against a baseline git ref.
 *
 * Standalone run (current tree only):
 *   bun test --isolate=global --environment=happy-dom \
 *     --preload ./src/tests/setup.ts scripts/benchmarks/render-bench.test.tsx
 *
 * Scenarios:
 * - board-tick stable-refs: re-render XiangqiBoard with identical props
 *   (clock tick). Memoized layers (grid, coordinates, highlights, pieces)
 *   should bail out.
 * - board-tick recreated-refs (control): same, but prop objects are recreated
 *   every render, defeating piece memoization. Pessimistic bound.
 * - board-mount: first render of a fresh board (memoization cannot help).
 * - table-tick identical: re-render MoveHistoryTable (120 plies) unchanged.
 * - table-append-1-move: sequentially append one node per render (120 -> 160 plies,
 *   shared references, coherent ply/moveNumber/turn so all 60 move pairs render).
 *
 * This file deliberately lives outside src/tests/ so the regular suite never
 * executes it (timings would be noise in CI). Namespace imports with
 * fallbacks (SAMPLE_GAMES / MEMORABLE_GAMES_DATA, LanguageProvider) let the
 * same file run unmodified on older baseline refs that compare.sh copies it
 * into via a git worktree.
 */
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'bun:test';
import { XiangqiBoard } from '../../src/modules/board-ui/XiangqiBoard';
import { MoveHistoryTable } from '../../src/modules/board-ui/MoveHistoryTable';
import * as I18N from '../../src/modules/i18n';
import * as GD from '../../src/modules/game-database';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { parsePgn, type PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

// Stubs for happy-dom APIs that have no useful implementation here.
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}
const g = globalThis as Record<string, unknown>;
if (typeof g.ResizeObserver === 'undefined') {
  g.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const LanguageProviderCandidate = (I18N as Record<string, unknown>).LanguageProvider;
if (typeof LanguageProviderCandidate !== 'function') {
  throw new Error('render-bench: LanguageProvider export missing from src/modules/i18n');
}
const LanguageProvider = LanguageProviderCandidate as React.FC<{
  children: React.ReactNode;
}>;

const gamesCandidate =
  (GD as Record<string, unknown>).SAMPLE_GAMES ??
  (GD as Record<string, unknown>).MEMORABLE_GAMES_DATA;
if (!Array.isArray(gamesCandidate) || gamesCandidate.length === 0) {
  throw new Error('render-bench: no game catalog export found in src/modules/game-database');
}
const GAMES = gamesCandidate as { pgn: string }[];
const noop = () => {};

/** True median (mean of the two central values on an even sample), as in `load-bench.mjs`. */
function median(a: number[]): number {
  const s = [...a].sort((x, y) => x - y);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}
function stats(label: string, samples: number[]): void {
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  console.log(
    `BENCH ${label} median=${median(samples).toFixed(3)}ms mean=${mean.toFixed(3)}ms min=${Math.min(...samples).toFixed(3)}ms n=${samples.length}`,
  );
}
function mkRoot(): {
  container: HTMLDivElement;
  render: (el: React.ReactNode) => void;
  unmount: () => void;
} {
  const div = document.createElement('div');
  document.body.appendChild(div);
  const root = createRoot(div);
  return {
    container: div,
    render: (el) =>
      act(() => {
        root.render(el);
      }),
    unmount: () => {
      act(() => root.unmount());
      div.remove();
    },
  };
}
function measureRerenders(
  label: string,
  render: (el: React.ReactNode) => void,
  makeEl: (i: number) => React.ReactNode,
  iters = 100,
): void {
  for (let i = 0; i < 10; i++) render(makeEl(i));
  const samples: number[] = [];
  for (let i = 0; i < iters; i++) {
    const t0 = performance.now();
    render(makeEl(i));
    samples.push(performance.now() - t0);
  }
  stats(label, samples);
}

describe('render-bench', () => {
  it('board: clock-tick re-renders and mount', () => {
    const board = new XiangqiGame().getBoard();
    const selectedPos = { col: 1, row: 2 };
    const legalDestinations = [{ col: 4, row: 2 }];
    const elStable = () => (
      <XiangqiBoard
        board={board}
        selectedPos={selectedPos}
        legalDestinations={legalDestinations}
        showCapturedPieces={false}
        onSquareClick={noop}
      />
    );
    const freshBoards = Array.from({ length: 20 }, () => new XiangqiGame().getBoard());
    const elFresh = (i: number) => {
      const nextBoard = freshBoards[i % 20] ?? board;
      return (
        <XiangqiBoard
          board={nextBoard}
          selectedPos={{ col: 1, row: 2 }}
          legalDestinations={[{ col: 4, row: 2 }]}
          showCapturedPieces={false}
          onSquareClick={noop}
        />
      );
    };

    const a = mkRoot();
    a.render(elStable());
    measureRerenders('board-tick stable-refs', a.render, elStable, 100);
    measureRerenders('board-tick recreated-refs (control)', a.render, elFresh, 100);
    a.unmount();

    const mountSamples: number[] = [];
    for (let i = 0; i < 15; i++) {
      const m = mkRoot();
      const t0 = performance.now();
      m.render(elStable());
      mountSamples.push(performance.now() - t0);
      m.unmount();
    }
    stats('board-mount', mountSamples);
  });

  it('table: identical re-render and single-move append', () => {
    const firstGame = GAMES[0];
    if (!firstGame) throw new Error('render-bench: missing first sample game');
    const src = parsePgn(firstGame.pgn).mainLine;
    // Unique sequential nodes: the table groups by moveNumber and tracks ply for the
    // active row — cyclic clones would collapse pairs and leave no active ply.
    const makeNode = (ply: number): PgnMoveNode => {
      const baseNode = src[(ply - 1) % src.length];
      if (!baseNode) throw new Error(`render-bench: missing source node for ply ${ply}`);
      return {
        ...baseNode,
        id: `bench-ply-${ply}`,
        ply,
        moveNumber: Math.ceil(ply / 2),
        turn: ply % 2 === 1 ? 'red' : 'black',
      };
    };
    const base = Array.from({ length: 120 }, (_, i) => makeNode(i + 1));
    // Real append chain: each array adds exactly one new node (shared leading
    // references), never alternating between two fixed arrays.
    const appendChain: (typeof base)[] = [base];
    for (let ply = 121; ply <= 160; ply++) {
      const prev = appendChain[appendChain.length - 1] ?? base;
      appendChain.push([...prev, makeNode(ply)]);
    }
    console.log(`BENCH table nodes=${base.length}`);

    const mk = (nodes: typeof base) => (
      <LanguageProvider>
        <MoveHistoryTable
          mainLine={nodes}
          currentPly={nodes[nodes.length - 1]?.ply ?? 0}
          styleMode="traditional"
          onSelectPly={noop}
        />
      </LanguageProvider>
    );

    const t = mkRoot();
    t.render(mk(base));
    // Fixture guardrail: 120 sequential nodes must render 60 pairs, active row
    // included. Without this check, a fixture collapsing pairs by moveNumber
    // (a bug already fixed once) would silently skew BENCH timings.
    expect(t.container.querySelectorAll('[data-testid^="move-pair-"]')).toHaveLength(60);
    expect(t.container.querySelector('[data-testid="move-black-60"]')).not.toBeNull();
    measureRerenders('table-tick identical', t.render, () => mk(base), 100);
    const samples: number[] = [];
    for (let i = 1; i < appendChain.length; i++) {
      const nextNodes = appendChain[i];
      if (!nextNodes) continue;
      const t0 = performance.now();
      t.render(mk(nextNodes));
      samples.push(performance.now() - t0);
    }
    // Same guardrail at the end of the chain: 160 sequential nodes => 80 pairs.
    expect(t.container.querySelectorAll('[data-testid^="move-pair-"]')).toHaveLength(80);
    stats('table-append-1-move', samples);
    t.unmount();
  });
});
