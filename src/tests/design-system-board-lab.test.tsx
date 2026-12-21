// @vitest-environment happy-dom
/**
 * Integration tests for the target interactive board lab (`§6.4 #echiquier`).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { isMoveLegal } from '@xiangqi-forge/core/xiangqi-core';
import { BoardLabSection } from '../../apps/design-system/src/targets/board-lab/BoardLabSection';
import {
  BOARD_ROWS,
  PIECES_START,
  findCoordinateOverlaps,
  toCoreBoard,
} from '../../apps/design-system/src/targets/board-lab/board-lab-data';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(<BoardLabSection />);
  });
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
});

function setNativeInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('Target board lab (§6.4 #echiquier)', () => {
  it('validates legal horse move, illegal move, and cannon capture using @xiangqi-forge/core', () => {
    const board = toCoreBoard(PIECES_START);
    const horse = PIECES_START.find((p) => p.id === 'r-horse')!;
    const cannon = PIECES_START.find((p) => p.id === 'r-cannon')!;

    expect(
      isMoveLegal(
        board,
        { col: horse.c, row: BOARD_ROWS - 1 - horse.r },
        { col: 6, row: BOARD_ROWS - 1 - 7 },
        'red',
      ),
    ).toBe(true);
    expect(
      isMoveLegal(
        board,
        { col: horse.c, row: BOARD_ROWS - 1 - horse.r },
        { col: 7, row: BOARD_ROWS - 1 - 8 },
        'red',
      ),
    ).toBe(false);
    expect(
      isMoveLegal(
        board,
        { col: cannon.c, row: BOARD_ROWS - 1 - cannon.r },
        { col: 1, row: BOARD_ROWS - 1 - 2 },
        'red',
      ),
    ).toBe(true);
  });

  it('reports zero coordinate overlaps for the starting formation', () => {
    expect(findCoordinateOverlaps(PIECES_START)).toEqual([]);
    expect(host.querySelector('#board-lab-overlap')?.className).toBe('overlap-ok');
  });

  it('synchronizes Multi-PV scenario, shared arrow colour, third-variant alpha, and reset', () => {
    const multipvBtn = host.querySelector<HTMLButtonElement>('[data-board-scenario="multipv"]');
    act(() => {
      multipvBtn?.click();
    });

    const board = host.querySelector('#board-lab-svg')!;
    expect(board.querySelector('[data-analysis-arrow="1"]')?.getAttribute('opacity')).toBe('0.9');
    expect(board.querySelector('[data-analysis-arrow="2"]')?.getAttribute('opacity')).toBe('0.75');
    expect(board.querySelector('[data-analysis-arrow="3"]')?.getAttribute('opacity')).toBe('0.6');
    expect(board.querySelectorAll('[data-analysis-badge]')).toHaveLength(1);
    expect(board.querySelector('[data-analysis-badge="1"] text')?.textContent).toBe('1');

    const altColor = host.querySelector<HTMLInputElement>('[data-layer-color="multiPv"]')!;
    const bestColor = host.querySelector<HTMLInputElement>('[data-layer-color="bestMove"]')!;
    act(() => {
      setNativeInputValue(altColor, '#123456');
    });
    expect(bestColor.value).toBe('#123456');
    expect(
      board.querySelector('[data-analysis-arrow="3"] path:last-of-type')?.getAttribute('stroke'),
    ).toBe('#123456');

    const alphaInput = host.querySelector<HTMLInputElement>(
      'input[aria-label="Opacité : Variantes secondaires (Multi-PV)"]',
    )!;
    act(() => {
      setNativeInputValue(alphaInput, '0.5');
    });
    expect(board.querySelector('[data-analysis-arrow="2"]')?.getAttribute('opacity')).toBe('0.5');
    expect(board.querySelector('[data-analysis-arrow="3"]')?.getAttribute('opacity')).toBe('0.4');
    expect(host.querySelector('[data-board-ratio="multiPv"] span')?.getAttribute('title')).toMatch(
      /Variante #3 \(40 %\).*Variante #2 \(50 %\)/,
    );

    const resetBtn = host.querySelector<HTMLButtonElement>('#board-lab-reset-all')!;
    act(() => {
      resetBtn.click();
    });
    expect(bestColor.value).toBe('#06b6d4');
    expect(altColor.value).toBe('#06b6d4');
  });

  it('fills the last-move departure marker with its configured colour', () => {
    const board = host.querySelector('#board-lab-svg')!;
    const marker = board.querySelector('[data-layer="lastFrom"]')!;
    expect(marker.getAttribute('stroke')).toBe('#007f9a');
    expect(marker.getAttribute('fill')).toBe('rgba(0,127,154,0.12)');

    // Customising the layer colour must move the fill together with the stroke.
    const colorInput = host.querySelector<HTMLInputElement>('[data-layer-color="lastFrom"]')!;
    act(() => {
      setNativeInputValue(colorInput, '#123456');
    });

    expect(marker.getAttribute('stroke')).toBe('#123456');
    expect(marker.getAttribute('fill')).toBe('rgba(18,52,86,0.12)');
  });

  it('uses custom Select comboboxes instead of native select elements', () => {
    expect(host.querySelectorAll('select')).toHaveLength(0);
    expect(host.querySelectorAll('[role="combobox"]')).toHaveLength(3);
  });
});
