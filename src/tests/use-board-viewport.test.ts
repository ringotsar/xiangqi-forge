// @vitest-environment happy-dom
/**
 * Tests the board-stage fit calculation for the zero-scroll shell (D11 / W-17).
 *
 * @packageDocumentation
 */
import { describe, expect, it, afterEach } from 'vitest';
import {
  computeAndApplyBoardStageFit,
  DESKTOP_MIN_WIDTH_PX,
} from '../modules/board-ui/useBoardViewport';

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
    top.setAttribute('data-testid', 'captured-pieces-top');
    Object.defineProperty(top, 'offsetHeight', { value: topH, configurable: true });

    const bottom = document.createElement('div');
    bottom.setAttribute('data-testid', 'captured-pieces-bottom');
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
    // Height bound: (390 - 44 - 44 - gap) * 0.9125 is well below 844.
    expect(maxW).toBeLessThan(700);
  });

  it('never exceeds the intrinsic 584px board width', () => {
    const stage = buildStage(2000, 2000, 0, 0);
    computeAndApplyBoardStageFit(stage);
    const maxW = Number.parseFloat(stage.style.getPropertyValue('--board-svg-max-w') || '0');
    expect(maxW).toBeLessThanOrEqual(584);
    expect(maxW).toBeGreaterThan(0);
  });

  it('does not write the vars when the stage has no usable space', () => {
    const stage = buildStage(0, 0, 0, 0);
    computeAndApplyBoardStageFit(stage);
    expect(stage.style.getPropertyValue('--board-svg-max-w')).toBe('');
  });

  it('exports the desktop breakpoint used to switch shells', () => {
    expect(DESKTOP_MIN_WIDTH_PX).toBe(1024);
  });
});
