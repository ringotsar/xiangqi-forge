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
  hexToRgba,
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

function requireElement<T extends Element>(parent: ParentNode, selector: string): T {
  const element = parent.querySelector<T>(selector);
  expect(element, `Expected element matching ${selector}`).not.toBeNull();
  if (!element) throw new Error(`Missing element matching ${selector}`);
  return element;
}

describe('Target board lab (§6.4 #echiquier)', () => {
  it('validates legal horse move, illegal move, and cannon capture using @xiangqi-forge/core', () => {
    const board = toCoreBoard(PIECES_START);
    const horse = PIECES_START.find((p) => p.id === 'r-horse');
    const cannon = PIECES_START.find((p) => p.id === 'r-cannon');
    expect(horse).toBeDefined();
    expect(cannon).toBeDefined();
    if (!horse || !cannon) return;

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

  it('normalizes shorthand hex values and falls back cleanly on invalid input in hexToRgba', () => {
    expect(hexToRgba('#0f8', 0.5)).toBe('rgba(0,255,136,0.5)');
    expect(hexToRgba('#123456', 0.25)).toBe('rgba(18,52,86,0.25)');
    expect(hexToRgba('not-a-color', 0.4)).toBe('rgba(0,0,0,0.4)');
  });

  it('reports zero coordinate overlaps for the starting formation', () => {
    expect(findCoordinateOverlaps(PIECES_START)).toEqual([]);
    expect(host.querySelector('#board-lab-overlap')?.className).toBe('overlap-ok');
  });

  it('synchronizes Multi-PV scenario, shared arrow colour, third-variant alpha, and reset', () => {
    const multipvBtn = requireElement<HTMLButtonElement>(host, '[data-board-scenario="multipv"]');
    act(() => {
      multipvBtn.click();
    });

    const board = requireElement(host, '#board-lab-svg');
    expect(board.querySelector('[data-analysis-arrow="1"]')?.getAttribute('opacity')).toBe('0.9');
    expect(board.querySelector('[data-analysis-arrow="2"]')?.getAttribute('opacity')).toBe('0.75');
    expect(board.querySelector('[data-analysis-arrow="3"]')?.getAttribute('opacity')).toBe('0.6');
    expect(board.querySelectorAll('[data-analysis-badge]')).toHaveLength(1);
    expect(board.querySelector('[data-analysis-badge="1"] text')?.textContent).toBe('1');

    const altColor = requireElement<HTMLInputElement>(host, '[data-layer-color="multiPv"]');
    const bestColor = requireElement<HTMLInputElement>(host, '[data-layer-color="bestMove"]');
    act(() => {
      setNativeInputValue(altColor, '#123456');
    });
    expect(bestColor.value).toBe('#123456');
    expect(
      board.querySelector('[data-analysis-arrow="3"] path:last-of-type')?.getAttribute('stroke'),
    ).toBe('#123456');

    const alphaInput = requireElement<HTMLInputElement>(
      host,
      'input[aria-label="Opacité : Variantes secondaires (Multi-PV)"]',
    );
    act(() => {
      setNativeInputValue(alphaInput, '0.5');
    });
    expect(board.querySelector('[data-analysis-arrow="2"]')?.getAttribute('opacity')).toBe('0.5');
    expect(board.querySelector('[data-analysis-arrow="3"]')?.getAttribute('opacity')).toBe('0.4');
    expect(host.querySelector('[data-board-ratio="multiPv"] span')?.getAttribute('title')).toMatch(
      /Variante #3 \(40 %\).*Variante #2 \(50 %\)/,
    );

    // Toggling a game layer leaves the analysis scenario preset active; toggling an analysis
    // layer clears it.
    expect(multipvBtn.getAttribute('aria-pressed')).toBe('true');
    const gameToggle = requireElement<HTMLInputElement>(
      host,
      'input[type="checkbox"][aria-label="Afficher : Dernier coup, départ"]',
    );
    act(() => {
      gameToggle.click();
    });
    expect(multipvBtn.getAttribute('aria-pressed')).toBe('true');

    const analysisToggle = requireElement<HTMLInputElement>(
      host,
      'input[type="checkbox"][aria-label="Afficher : Flèche de menace (trait adverse)"]',
    );
    act(() => {
      analysisToggle.click();
    });
    expect(multipvBtn.getAttribute('aria-pressed')).toBe('false');

    const resetBtn = requireElement<HTMLButtonElement>(host, '#board-lab-reset-all');
    act(() => {
      resetBtn.click();
    });
    expect(bestColor.value).toBe('#06b6d4');
    expect(altColor.value).toBe('#06b6d4');
  });

  it('fills the last-move departure marker with its configured colour', () => {
    const board = requireElement(host, '#board-lab-svg');
    const marker = requireElement(board, '[data-layer="lastFrom"]');
    expect(marker.getAttribute('stroke')).toBe('#007f9a');
    expect(marker.getAttribute('fill')).toBe('rgba(0,127,154,0.12)');

    // Customising the layer colour must move the fill together with the stroke.
    const colorInput = requireElement<HTMLInputElement>(host, '[data-layer-color="lastFrom"]');
    act(() => {
      setNativeInputValue(colorInput, '#123456');
    });

    expect(marker.getAttribute('stroke')).toBe('#123456');
    expect(marker.getAttribute('fill')).toBe('rgba(18,52,86,0.12)');
  });

  it('cancels an active piece drag cleanly when pointer capture is lost', () => {
    const board = requireElement<SVGSVGElement>(host, '#board-lab-svg');
    // happy-dom lacks `SVGPoint.matrixTransform`; stub an identity screen CTM so
    // `toSvgCoords` maps client coordinates 1:1 into board SVG coordinates.
    Object.defineProperty(board, 'createSVGPoint', {
      configurable: true,
      value: () => ({
        x: 0,
        y: 0,
        matrixTransform() {
          return { x: this.x, y: this.y };
        },
      }),
    });
    Object.defineProperty(board, 'getScreenCTM', {
      configurable: true,
      value: () => ({
        inverse: () => ({}),
      }),
    });

    const horse = requireElement<SVGGElement>(board, '[data-id="r-horse"]');
    const originalTransform = horse.getAttribute('transform');

    act(() => {
      horse.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerId: 7,
          pointerType: 'touch',
          clientX: 460,
          clientY: 572,
        }),
      );
    });
    expect(board.querySelector('[data-drag-target]')).not.toBeNull();
    act(() => {
      board.dispatchEvent(
        new PointerEvent('lostpointercapture', {
          bubbles: true,
          pointerId: 7,
        }),
      );
    });

    expect(board.querySelector('[data-drag-target]')).toBeNull();
    expect(board.querySelectorAll('[data-id="r-horse"]')).toHaveLength(1);
    expect(requireElement(board, '[data-id="r-horse"]').getAttribute('transform')).toBe(
      originalTransform,
    );
  });

  it('does not arm drag state when setPointerCapture throws NotFoundError', () => {
    const board = requireElement<SVGSVGElement>(host, '#board-lab-svg');
    Object.defineProperty(board, 'createSVGPoint', {
      configurable: true,
      value: () => ({
        x: 0,
        y: 0,
        matrixTransform() {
          return { x: this.x, y: this.y };
        },
      }),
    });
    Object.defineProperty(board, 'getScreenCTM', {
      configurable: true,
      value: () => ({
        inverse: () => ({}),
      }),
    });
    Object.defineProperty(board, 'setPointerCapture', {
      configurable: true,
      value: () => {
        throw new DOMException('No active pointer', 'NotFoundError');
      },
    });

    const horse = requireElement<SVGGElement>(board, '[data-id="r-horse"]');
    act(() => {
      horse.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerId: 9,
          pointerType: 'touch',
          clientX: 460,
          clientY: 572,
        }),
      );
    });
    expect(board.querySelector('[data-drag-target]')).toBeNull();
  });

  it('handles a singular SVG CTM without throwing during pointerdown', () => {
    const board = requireElement<SVGSVGElement>(host, '#board-lab-svg');
    Object.defineProperty(board, 'createSVGPoint', {
      configurable: true,
      value: () => ({ x: 0, y: 0, matrixTransform: () => ({ x: 0, y: 0 }) }),
    });
    Object.defineProperty(board, 'getScreenCTM', {
      configurable: true,
      value: () => ({
        inverse: () => {
          throw new DOMException('Singular matrix', 'InvalidStateError');
        },
      }),
    });

    const horse = requireElement<SVGGElement>(board, '[data-id="r-horse"]');
    expect(() => {
      act(() => {
        horse.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            pointerId: 11,
            pointerType: 'touch',
            clientX: 460,
            clientY: 572,
          }),
        );
      });
    }).not.toThrow();
  });

  it('uses custom Select comboboxes instead of native select elements', () => {
    expect(host.querySelectorAll('select')).toHaveLength(0);
    expect(host.querySelectorAll('[role="combobox"]')).toHaveLength(3);
  });
});
