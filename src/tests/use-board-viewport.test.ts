// @vitest-environment happy-dom
/**
 * Tests the board-stage fit calculation for the zero-scroll shell (D11 / W-17).
 *
 * @packageDocumentation
 */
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
