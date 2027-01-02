// @vitest-environment happy-dom
/**
 * Tests the board-stage fit calculation for the zero-scroll shell (D11 / W-17).
 *
 * @packageDocumentation
 */
import { readFileSync } from 'node:fs';
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, afterEach } from 'bun:test';
import {
  computeAndApplyBoardStageFit,
  DESKTOP_MIN_WIDTH_PX,
  HEIGHT_LIMITED_LANDSCAPE_MAX_HEIGHT_PX,
  useBoardStageFit,
  useIsDesktopViewport,
  useIsHeightLimitedLandscape,
  useIsLandscapeMobile,
} from '../modules/board-ui/useBoardViewport';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('computeAndApplyBoardStageFit', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function buildStage(width: number, height: number, topH = 44, bottomH = 44) {
    const stage = document.createElement('div');
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
    Object.defineProperty(stage, 'clientHeight', { value: height, configurable: true });
    Object.defineProperty(stage, 'clientWidth', { value: width, configurable: true });

    const frame = document.createElement('div');
    frame.className = 'board-frame';
    Object.defineProperty(frame, 'clientWidth', { value: width, configurable: true });

    const board = document.createElement('div');
    board.setAttribute('data-testid', 'xiangqi-board-container');

    const top = document.createElement('div');
    top.setAttribute('data-testid', 'player-compartment-top');
    Object.defineProperty(top, 'offsetHeight', { value: topH, configurable: true });

    const bottom = document.createElement('div');
    bottom.setAttribute('data-testid', 'player-compartment-bottom');
    Object.defineProperty(bottom, 'offsetHeight', { value: bottomH, configurable: true });

    stage.append(frame, board, top, bottom);
    document.body.appendChild(stage);
    return stage;
  }

  it('sets a board width bounded by the available height after chrome', () => {
    // 844 wide, 390 tall stage with 44px compartments on each side: the SVG must
    // shrink below the width bound so the board plus compartments fit vertically.
    const stage = buildStage(844, 390, 44, 44);
    computeAndApplyBoardStageFit(stage);

    const maxW = Number.parseFloat(stage.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(maxW).toBeGreaterThan(0);
    expect(maxW).toBeLessThanOrEqual(844);
    // Height bound: (390 - 44 - 44 - gap) * (520/576) is well below 844.
    expect(maxW).toBeLessThan(700);
  });

  it('never exceeds the intrinsic 520px board width (PMB-03)', () => {
    const stage = buildStage(2000, 2000, 0, 0);
    computeAndApplyBoardStageFit(stage);
    const maxW = Number.parseFloat(stage.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(maxW).toBeLessThanOrEqual(520);
    expect(maxW).toBeGreaterThan(0);
  });

  it('caps the fitted width at the intrinsic 520px (no side gutters remain)', () => {
    const stage = buildStage(2000, 2000, 0, 0);
    computeAndApplyBoardStageFit(stage);
    const maxW = Number.parseFloat(stage.style.getPropertyValue('--board-svg-max-w') || '0');
    // Rank gutters removed on both sides: total block = SVG width alone.
    expect(maxW).toBe(520);
  });

  it('does not write the vars when the stage has no usable space', () => {
    const stage = buildStage(0, 0, 0, 0);
    computeAndApplyBoardStageFit(stage);
    expect(stage.style.getPropertyValue('--board-svg-max-w')).toBe('');
  });

  it('does not subtract compartment heights in side layout, only its width', () => {
    // 900x400 stage, 600px frame, 200px side column + 8px gap, 66px
    // compartments: stacked math would leave (400-132-16-2)*0.9028 = 225px;
    // side layout leaves the full height: (400-2)*0.9028 = 358px.
    const stage = buildStage(600, 400, 66, 66);
    const container = stage.querySelector<HTMLElement>('[data-testid="xiangqi-board-container"]')!;
    container.dataset.compartmentsLayout = 'side';
    const side = document.createElement('div');
    side.setAttribute('data-testid', 'player-compartments-side');
    Object.defineProperty(side, 'offsetWidth', { value: 200, configurable: true });
    container.appendChild(side);
    computeAndApplyBoardStageFit(stage);
    const maxW = Number.parseFloat(stage.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(maxW).toBeGreaterThan(300);
    expect(maxW).toBeLessThanOrEqual(360);

    // Tall stage: the width bound (frame 600 - side 200 - gap 8, capped by
    // the 520px intrinsic board) is what limits the SVG.
    const tall = buildStage(600, 2000, 66, 66);
    const tallContainer = tall.querySelector<HTMLElement>(
      '[data-testid="xiangqi-board-container"]',
    )!;
    tallContainer.dataset.compartmentsLayout = 'side';
    const tallSide = document.createElement('div');
    tallSide.setAttribute('data-testid', 'player-compartments-side');
    Object.defineProperty(tallSide, 'offsetWidth', { value: 200, configurable: true });
    tallContainer.appendChild(tallSide);
    computeAndApplyBoardStageFit(tall);
    const tallMaxW = Number.parseFloat(tall.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(tallMaxW).toBeLessThanOrEqual(400); // 600 - 200 side (- gap if any)
    expect(tallMaxW).toBeGreaterThan(300);
  });

  it('subtracts a visible eval bar (width + row gap) from the fitted board width', () => {
    // Mobile portrait, tall stage: the width bound rules. Frame 400px, eval
    // bar 32px + row gap: board + eval extra must add back up to the frame
    // width exactly, so the row can never spill past the viewport.
    const stage = buildStage(400, 2000, 0, 0);
    const container = stage.querySelector<HTMLElement>('[data-testid="xiangqi-board-container"]')!;
    const row = document.createElement('div');
    row.setAttribute('data-testid', 'board-row');
    row.style.columnGap = '8px';
    const evalBar = document.createElement('div');
    evalBar.className = 'board-eval-bar';
    Object.defineProperty(evalBar, 'offsetWidth', { value: 32, configurable: true });
    row.appendChild(evalBar);
    container.appendChild(row);

    computeAndApplyBoardStageFit(stage);

    const extra = Number.parseFloat(stage.style.getPropertyValue('--board-eval-extra') || '0');
    const maxW = Number.parseFloat(stage.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(extra).toBeGreaterThanOrEqual(32);
    expect(maxW + extra).toBeLessThanOrEqual(400);
    // Width-bound case: the subtraction is exact, not approximate.
    expect(maxW).toBe(400 - extra);
  });

  it('costs nothing when the eval bar is hidden (offsetWidth 0)', () => {
    const stage = buildStage(400, 2000, 0, 0);
    const container = stage.querySelector<HTMLElement>('[data-testid="xiangqi-board-container"]')!;
    const row = document.createElement('div');
    row.setAttribute('data-testid', 'board-row');
    const evalBar = document.createElement('div');
    evalBar.className = 'board-eval-bar';
    Object.defineProperty(evalBar, 'offsetWidth', { value: 0, configurable: true });
    row.appendChild(evalBar);
    container.appendChild(row);

    computeAndApplyBoardStageFit(stage);

    expect(stage.style.getPropertyValue('--board-eval-extra')).toBe('');
    expect(stage.style.getPropertyValue('--board-svg-max-w')).toBe('400px');
  });

  it('keeps the vertical fit unchanged when compartments widen to full frame width (issue #365)', () => {
    // Short portrait phone: the height bound makes the SVG narrower than the
    // frame. Widening the compartments from the fitted width to the full frame
    // without changing their heights must not alter --board-svg-max-w or
    // --board-svg-h (no scroll, no feedback loop).
    const stage = buildStage(360, 420, 56, 56);
    const top = stage.querySelector<HTMLElement>('[data-testid="player-compartment-top"]')!;
    const bottom = stage.querySelector<HTMLElement>('[data-testid="player-compartment-bottom"]')!;
    Object.defineProperty(top, 'offsetWidth', { value: 300, configurable: true });
    Object.defineProperty(bottom, 'offsetWidth', { value: 300, configurable: true });

    computeAndApplyBoardStageFit(stage);
    const beforeW = stage.style.getPropertyValue('--board-svg-max-w');
    const beforeH = stage.style.getPropertyValue('--board-svg-h');
    expect(Number.parseFloat(beforeW)).toBeLessThan(360);

    Object.defineProperty(top, 'offsetWidth', { value: 360, configurable: true });
    Object.defineProperty(bottom, 'offsetWidth', { value: 360, configurable: true });
    computeAndApplyBoardStageFit(stage);

    expect(stage.style.getPropertyValue('--board-svg-max-w')).toBe(beforeW);
    expect(stage.style.getPropertyValue('--board-svg-h')).toBe(beforeH);
  });

  it('exports the desktop breakpoint used to switch shells', () => {
    expect(DESKTOP_MIN_WIDTH_PX).toBe(1024);
  });

  it('applies board-stage fit when transitioning from a boardless screen to board and tracks viewport changes', () => {
    const setViewport = (width: number, height: number) => {
      Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
      window.dispatchEvent(new Event('resize'));
    };

    let observed = { desktop: true, landscape: false };
    let stageNode: HTMLDivElement | null = null;

    function Probe({ screen }: { screen: 'home' | 'board' }) {
      const ref = useRef<HTMLDivElement | null>(null);
      const desktop = useIsDesktopViewport();
      const landscape = useIsLandscapeMobile();
      observed = { desktop, landscape };
      let variant = 'p';
      if (desktop) variant = 'd';
      else if (landscape) variant = 'l';
      useBoardStageFit(ref, `${screen}:${variant}`);
      if (screen === 'home') return null;
      return createElement('div', {
        ref: (el: HTMLDivElement | null) => {
          if (el && el.childElementCount === 0) {
            Object.defineProperty(el, 'clientHeight', { value: 380, configurable: true });
            Object.defineProperty(el, 'clientWidth', { value: 320, configurable: true });
            const frame = document.createElement('div');
            frame.className = 'board-frame';
            Object.defineProperty(frame, 'clientWidth', { value: 320, configurable: true });
            const top = document.createElement('div');
            top.setAttribute('data-testid', 'player-compartment-top');
            Object.defineProperty(top, 'offsetHeight', { value: 56, configurable: true });
            const bottom = document.createElement('div');
            bottom.setAttribute('data-testid', 'player-compartment-bottom');
            Object.defineProperty(bottom, 'offsetHeight', { value: 56, configurable: true });
            el.append(frame, top, bottom);
          }
          ref.current = el;
          stageNode = el;
        },
      });
    }

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    setViewport(390, 844);
    act(() => {
      root.render(createElement(Probe, { screen: 'home' }));
    });
    expect(observed).toEqual({ desktop: false, landscape: false });
    expect(stageNode).toBeNull();

    // Leaving home -> board updates layoutKey so useBoardStageFit computes the CSS vars immediately.
    act(() => {
      root.render(createElement(Probe, { screen: 'board' }));
    });
    expect(stageNode).not.toBeNull();
    const fitted = Number.parseFloat(stageNode!.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(fitted).toBeGreaterThan(0);
    expect(fitted).toBeLessThan(320);

    // Rotating to 844x390 activates landscape mobile; resizing to 1280x800 activates desktop.
    act(() => {
      setViewport(844, 390);
    });
    expect(observed).toEqual({ desktop: false, landscape: true });

    act(() => {
      setViewport(1280, 800);
    });
    expect(observed).toEqual({ desktop: true, landscape: false });

    act(() => {
      root.unmount();
    });
    host.remove();
  });

  it('applies the fit when the stage mounts after the effect (lazy workspace, stable key)', async () => {
    // Regression (375x667): BoardWorkspace is lazy, so the effect first runs
    // against the Suspense fallback (no stage) and the layoutKey does not
    // change again when the chunk lands. The hook must attach on appearance
    // instead of leaving the fit unapplied until the first move.
    let stageNode: HTMLDivElement | null = null;

    function Probe({ mounted }: { mounted: boolean }) {
      const ref = useRef<HTMLDivElement | null>(null);
      useBoardStageFit(ref, 'board:portrait:stacked');
      if (!mounted) {
        return null;
      }
      return createElement('div', {
        ref: (el: HTMLDivElement | null) => {
          if (el && el.childElementCount === 0) {
            Object.defineProperty(el, 'clientHeight', { value: 380, configurable: true });
            Object.defineProperty(el, 'clientWidth', { value: 320, configurable: true });
            const frame = document.createElement('div');
            frame.className = 'board-frame';
            Object.defineProperty(frame, 'clientWidth', { value: 320, configurable: true });
            const top = document.createElement('div');
            top.setAttribute('data-testid', 'player-compartment-top');
            Object.defineProperty(top, 'offsetHeight', { value: 56, configurable: true });
            const bottom = document.createElement('div');
            bottom.setAttribute('data-testid', 'player-compartment-bottom');
            Object.defineProperty(bottom, 'offsetHeight', { value: 56, configurable: true });
            el.append(frame, top, bottom);
          }
          ref.current = el;
          stageNode = el;
        },
      });
    }

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    act(() => {
      root.render(createElement(Probe, { mounted: false }));
    });
    expect(stageNode).toBeNull();

    await act(async () => {
      root.render(createElement(Probe, { mounted: true }));
    });
    expect(stageNode).not.toBeNull();
    const fitted = Number.parseFloat(stageNode!.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(fitted).toBeGreaterThan(0);
    expect(fitted).toBeLessThan(320);

    act(() => {
      root.unmount();
    });
    host.remove();
  });

  it('flags height-limited landscape for phones, tablets and small laptop windows', () => {
    expect(HEIGHT_LIMITED_LANDSCAPE_MAX_HEIGHT_PX).toBe(900);
    const holder: { limited: boolean | null } = { limited: null };
    function Probe() {
      holder.limited = useIsHeightLimitedLandscape();
      return null;
    }
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const setViewport = (width: number, height: number) => {
      Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
      window.dispatchEvent(new Event('resize'));
    };

    setViewport(844, 390); // phone landscape
    act(() => {
      root.render(createElement(Probe));
    });
    expect(holder.limited).toBe(true);

    act(() => {
      setViewport(1180, 820); // tablet landscape
    });
    expect(holder.limited).toBe(true);

    act(() => {
      setViewport(390, 844); // portrait: stacked compartments
    });
    expect(holder.limited).toBe(false);

    act(() => {
      setViewport(1920, 1080); // tall desktop: stacked compartments
    });
    expect(holder.limited).toBe(false);

    act(() => {
      root.unmount();
    });
    host.remove();
  });
});

/**
 * Containment contract for the board row (mobile botVsBot regression,
 * 2026-12-29): the board block must be able to shrink into the row width
 * left by the eval bar. The rule is keyed on the row's data-testid — the
 * same hook the stage fit queries — so a className change on the row
 * cannot silently orphan it again (the dropped `.board-row` class did
 * exactly that, leaving `.board-block { flex-shrink: 0 }` in force and
 * the board spilling right of the viewport).
 */
describe('board row containment CSS contract', () => {
  it('shrinks the board block into the board row via the data-testid selector', () => {
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
    const match = css.match(/\[data-testid='board-row'\] > \.board-block\s*\{([^}]*)\}/);
    expect(match).not.toBeNull();
    expect(match?.[1]).toContain('flex-shrink: 1');
    expect(match?.[1]).toContain('flex-basis: 0%');
    expect(match?.[1]).toContain('min-width: 0');
    // The orphaned class-based selector must not come back.
    expect(css).not.toContain('.board-row > .board-block');
  });

  it('fixes the eval bar column width so score label length cannot resize the board', () => {
    // The fit subtracts the measured eval bar width from the board. If the
    // column were content-sized, the under-bar score label ("0,00" ->
    // "+1,45" -> "-12,30" as the engine streams evaluations in botVsBot)
    // would resize the board by a few pixels on every update. The column
    // width is therefore a constant in CSS, not derived from content.
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.board-eval-bar\s*\{[^}]*width:\s*3\.25rem/);
  });

  it('caps only the stacked board row, leaving both compartments full-width (issue #365)', () => {
    // The zero-scroll height fit narrows the square SVG on short portrait
    // phones, but compartment heights are fixed (56/66/82px) and independent
    // of width: widening them to the full .board-frame width cannot change
    // chromeH or introduce scroll. The fitted width cap therefore belongs on
    // the board row alone, not on the container hosting the compartments.
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
    const board = readFileSync(
      new URL('../modules/board-ui/XiangqiBoard.tsx', import.meta.url),
      'utf8',
    );
    expect(css).not.toContain('.board-container-stacked');
    // Explicit width, not max-width alone: with auto cross margins the row
    // would size to fit-content instead of stretching to the cap and the
    // board would collapse to the SVG intrinsic 300px (desktop regression
    // after #365: ~335px tall instead of 576px). Locked here because
    // happy-dom cannot measure flex layout.
    expect(css).toMatch(
      /\.board-row-stacked\s*\{[^}]*width:\s*min\(100%,\s*calc\(var\(--board-svg-max-w[^}]*var\(--board-eval-extra/,
    );
    expect(css).toMatch(/\.board-row-stacked\s*\{[^}]*margin-inline:\s*auto/);
    expect(board).not.toContain('board-container-stacked');
    expect(board).toContain('board-row-stacked');
  });
});
