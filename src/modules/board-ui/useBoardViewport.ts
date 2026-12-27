/**
 * Responsive viewport and dynamic board-stage sizing hooks for the zero-scroll shell (D11 / W-17).
 *
 * Keeps the board SVG (intrinsic viewBox 520x576, ratio ~0.9028, PMB-03) plus its HTML
 * coordinate gutters, and both player/capture
 * compartments strictly inside the available stage box across portrait phones, landscape
 * phones (844x390), and desktop viewports without altering XiangqiBoard internal geometry.
 *
 * @packageDocumentation
 */

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

/** Tailwind `lg` breakpoint separating mobile/tablet shells from desktop 2-column shell. */
export const DESKTOP_MIN_WIDTH_PX = 1024;

/** Intrinsic XiangqiBoard SVG dimensions at the default margin (36): 72 + 8*56 by 72 + 9*56. */
const BOARD_VIEWBOX_WIDTH = 520;
const BOARD_VIEWBOX_HEIGHT = 576;
const BOARD_ASPECT_RATIO = BOARD_VIEWBOX_WIDTH / BOARD_VIEWBOX_HEIGHT;
const MIN_FITTED_SVG_WIDTH_PX = 120;
const SUBPIXEL_SAFETY_PX = 2;

function readIsDesktop(): boolean {
  if (globalThis.window === undefined) {
    return true;
  }
  return globalThis.window.innerWidth >= DESKTOP_MIN_WIDTH_PX;
}

/** Tailwind `lg` breakpoint separating mobile/tablet shells from desktop 2-column shell. */
export const LANDSCAPE_MAX_HEIGHT_PX = 560;

function readIsLandscapeMobile(): boolean {
  if (globalThis.window === undefined) {
    return false;
  }
  return (
    globalThis.window.innerWidth < DESKTOP_MIN_WIDTH_PX &&
    globalThis.window.innerHeight <= LANDSCAPE_MAX_HEIGHT_PX
  );
}

/**
 * Tracks whether the viewport is a compact phone in landscape (e.g. 844x390) and needs the
 * two-zone horizontal board shell instead of the portrait stack.
 */
export function useIsLandscapeMobile(): boolean {
  const [isLandscapeMobile, setIsLandscapeMobile] = useState<boolean>(readIsLandscapeMobile);

  useEffect(() => {
    const sync = () => {
      setIsLandscapeMobile(readIsLandscapeMobile());
    };

    sync();
    globalThis.window.addEventListener('resize', sync);
    globalThis.window.addEventListener('orientationchange', sync);

    const mediaQuery =
      typeof globalThis.window.matchMedia === 'function'
        ? globalThis.window.matchMedia(
            `(orientation: landscape) and (max-height: ${LANDSCAPE_MAX_HEIGHT_PX}px) and (max-width: ${DESKTOP_MIN_WIDTH_PX - 1}px)`,
          )
        : null;
    mediaQuery?.addEventListener?.('change', sync);

    return () => {
      globalThis.window.removeEventListener('resize', sync);
      globalThis.window.removeEventListener('orientationchange', sync);
      mediaQuery?.removeEventListener?.('change', sync);
    };
  }, []);

  return isLandscapeMobile;
}

/**
 * Tracks whether the viewport uses the desktop (`>= 1024px`) or compact mobile shell.
 *
 * Mounting only the active shell's controls avoids duplicate `data-testid`s, hidden
 * keyboard listeners, and off-screen chart/table re-renders on mobile.
 */
export function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(readIsDesktop);

  useEffect(() => {
    const sync = () => {
      setIsDesktop(readIsDesktop());
    };

    sync();
    globalThis.window.addEventListener('resize', sync);
    globalThis.window.addEventListener('orientationchange', sync);

    const mediaQuery =
      typeof globalThis.window.matchMedia === 'function'
        ? globalThis.window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH_PX}px)`)
        : null;
    mediaQuery?.addEventListener?.('change', sync);

    return () => {
      globalThis.window.removeEventListener('resize', sync);
      globalThis.window.removeEventListener('orientationchange', sync);
      mediaQuery?.removeEventListener?.('change', sync);
    };
  }, []);

  return isDesktop;
}

/**
 * Computes and writes `--board-svg-max-w` and `--board-svg-h` onto `stageRef` from its
 * measured inner dimensions and the live heights of both captured-pieces compartments.
 *
 * Because compartment widths depend only on `.board-frame` width (never on
 * `--board-svg-max-w`), the calculation converges in a single pass with no feedback loop.
 */
export function computeAndApplyBoardStageFit(stage: HTMLElement): void {
  const stageStyle = globalThis.window.getComputedStyle(stage);
  const padTop = Number.parseFloat(stageStyle.paddingTop) || 0;
  const padBottom = Number.parseFloat(stageStyle.paddingBottom) || 0;
  const stageInnerH = stage.clientHeight - padTop - padBottom;

  const frame = stage.querySelector<HTMLElement>('.board-frame');
  const frameW = frame?.clientWidth ?? 0;

  // HTML coordinate gutters around the SVG (PMB-03): measured live so the fit
  // reserves them whether labels are shown (16-20px sides, 16-18px files) or not (0).
  const gutterW =
    (stage.querySelector<HTMLElement>('[data-testid="board-coord-ranks-left"]')?.offsetWidth ?? 0) +
    (stage.querySelector<HTMLElement>('[data-testid="board-coord-ranks-right"]')?.offsetWidth ?? 0);
  const gutterH =
    (stage.querySelector<HTMLElement>('[data-testid="board-coord-files-top"]')?.offsetHeight ?? 0) +
    (stage.querySelector<HTMLElement>('[data-testid="board-coord-files-bottom"]')?.offsetHeight ??
      0);

  if (stageInnerH <= 0 || frameW <= 0) {
    stage.style.removeProperty('--board-svg-max-w');
    stage.style.removeProperty('--board-svg-h');
    return;
  }

  const boardContainer = stage.querySelector<HTMLElement>(
    '[data-testid="xiangqi-board-container"]',
  );
  const topCompartment = stage.querySelector<HTMLElement>('[data-testid="captured-pieces-top"]');
  const bottomCompartment = stage.querySelector<HTMLElement>(
    '[data-testid="captured-pieces-bottom"]',
  );

  const topH = topCompartment?.offsetHeight ?? 0;
  const bottomH = bottomCompartment?.offsetHeight ?? 0;
  const rowGap = boardContainer
    ? Number.parseFloat(globalThis.window.getComputedStyle(boardContainer).rowGap) || 0
    : 0;
  const gapCount = (topH > 0 ? 1 : 0) + (bottomH > 0 ? 1 : 0);
  const chromeH = topH + bottomH + rowGap * gapCount + SUBPIXEL_SAFETY_PX;

  const availableSvgH = Math.max(
    MIN_FITTED_SVG_WIDTH_PX / BOARD_ASPECT_RATIO,
    stageInnerH - chromeH - gutterH,
  );
  const heightBoundW = availableSvgH * BOARD_ASPECT_RATIO;
  const fittedSvgW = Math.max(
    MIN_FITTED_SVG_WIDTH_PX,
    Math.floor(Math.min(BOARD_VIEWBOX_WIDTH, frameW - gutterW, heightBoundW)),
  );
  const fittedH = Math.floor((fittedSvgW * BOARD_VIEWBOX_HEIGHT) / BOARD_VIEWBOX_WIDTH);

  // `--board-svg-max-w` sizes the whole board block (SVG + side gutters), so the
  // CSS cap must receive the total; `--board-svg-h` is the block height (SVG +
  // file gutters) so the evaluation bar aligns with the full block.
  stage.style.setProperty('--board-svg-max-w', `${fittedSvgW + gutterW}px`);
  stage.style.setProperty('--board-svg-h', `${fittedH + gutterH}px`);
}

/**
 * Keeps the Xiangqi board SVG and vertical evaluation bar fitted inside `stageRef`
 * whenever the viewport rotates/resizes or captured-pieces compartments wrap.
 */
export function useBoardStageFit(stageRef: RefObject<HTMLElement | null>, layoutKey: string): void {
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }

    const update = () => {
      computeAndApplyBoardStageFit(stage);
    };

    update();

    const frame = stage.querySelector<HTMLElement>('.board-frame');
    const topCompartment = stage.querySelector<HTMLElement>('[data-testid="captured-pieces-top"]');
    const bottomCompartment = stage.querySelector<HTMLElement>(
      '[data-testid="captured-pieces-bottom"]',
    );

    const observer =
      typeof globalThis.ResizeObserver === 'function'
        ? new globalThis.ResizeObserver(update)
        : null;

    if (observer) {
      observer.observe(stage);
      if (frame) observer.observe(frame);
      if (topCompartment) observer.observe(topCompartment);
      if (bottomCompartment) observer.observe(bottomCompartment);
      stage
        .querySelectorAll<HTMLElement>('[data-testid^="board-coord-"]')
        .forEach((gutter) => observer.observe(gutter));
    }

    globalThis.window.addEventListener('resize', update);

    return () => {
      observer?.disconnect();
      globalThis.window.removeEventListener('resize', update);
    };
  }, [stageRef, layoutKey]);
}
