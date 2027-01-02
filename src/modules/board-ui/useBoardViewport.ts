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

/** Upper height bound for a landscape viewport to count as height-limited. */
export const HEIGHT_LIMITED_LANDSCAPE_MAX_HEIGHT_PX = 900;

function readIsHeightLimitedLandscape(): boolean {
  if (globalThis.window === undefined) {
    return false;
  }
  return (
    globalThis.window.innerWidth > globalThis.window.innerHeight &&
    globalThis.window.innerHeight <= HEIGHT_LIMITED_LANDSCAPE_MAX_HEIGHT_PX
  );
}

/**
 * Tracks whether the viewport is a landscape with limited height (phone or
 * tablet turned sideways, small laptop window): the player compartments
 * then move to a right-hand column beside the board so the board keeps the
 * full stage height (user request, 2026-12-28).
 */
export function useIsHeightLimitedLandscape(): boolean {
  const [isHeightLimited, setIsHeightLimited] = useState<boolean>(readIsHeightLimitedLandscape);

  useEffect(() => {
    const sync = () => {
      setIsHeightLimited(readIsHeightLimitedLandscape());
    };

    sync();
    globalThis.window.addEventListener('resize', sync);
    globalThis.window.addEventListener('orientationchange', sync);

    const mediaQuery =
      typeof globalThis.window.matchMedia === 'function'
        ? globalThis.window.matchMedia(
            `(orientation: landscape) and (max-height: ${HEIGHT_LIMITED_LANDSCAPE_MAX_HEIGHT_PX}px)`,
          )
        : null;
    mediaQuery?.addEventListener?.('change', sync);

    return () => {
      globalThis.window.removeEventListener('resize', sync);
      globalThis.window.removeEventListener('orientationchange', sync);
      mediaQuery?.removeEventListener?.('change', sync);
    };
  }, []);

  return isHeightLimited;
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

/** Tailwind `sm` breakpoint separating phone drawers from centered dialogs. */
export const SM_MIN_WIDTH_PX = 640;

function readIsSmallViewport(): boolean {
  if (globalThis.window === undefined) {
    return false;
  }
  return globalThis.window.innerWidth < SM_MIN_WIDTH_PX;
}

/**
 * Tracks whether the viewport is below the `sm` breakpoint (phones), where
 * dialogs present as bottom drawers instead of centered modals. Mirrors the
 * `sm:` variants of `ModalShell`'s responsive alignment.
 */
export function useIsSmallViewport(): boolean {
  const [isSmall, setIsSmall] = useState<boolean>(readIsSmallViewport);

  useEffect(() => {
    const sync = () => {
      setIsSmall(readIsSmallViewport());
    };

    sync();
    globalThis.window.addEventListener('resize', sync);
    globalThis.window.addEventListener('orientationchange', sync);

    const mediaQuery =
      typeof globalThis.window.matchMedia === 'function'
        ? globalThis.window.matchMedia(`(max-width: ${SM_MIN_WIDTH_PX - 1}px)`)
        : null;
    mediaQuery?.addEventListener?.('change', sync);

    return () => {
      globalThis.window.removeEventListener('resize', sync);
      globalThis.window.removeEventListener('orientationchange', sync);
      mediaQuery?.removeEventListener?.('change', sync);
    };
  }, []);

  return isSmall;
}

/**
 * Computes and writes `--board-svg-max-w` and `--board-svg-h` onto `stageRef` from its
 * measured inner dimensions and the live heights of both player compartments.
 *
 * Because compartment widths depend only on `.board-frame` width (never on
 * `--board-svg-max-w`), the calculation converges in a single pass with no feedback loop.
 *
 * In side layout (height-limited landscape) the compartments sit in a
 * right-hand column beside the board: they cost width (subtracted from the
 * frame), not height — the board keeps the full stage height.
 */
export function computeAndApplyBoardStageFit(stage: HTMLElement): void {
  const stageStyle = globalThis.window.getComputedStyle(stage);
  const padTop = Number.parseFloat(stageStyle.paddingTop) || 0;
  const padBottom = Number.parseFloat(stageStyle.paddingBottom) || 0;
  const stageInnerH = stage.clientHeight - padTop - padBottom;

  const frame = stage.querySelector<HTMLElement>('.board-frame');
  const frameW = frame?.clientWidth ?? 0;

  // HTML file gutters around the SVG (PMB-03): measured live so the fit
  // reserves them whether labels are shown (16-18px top/bottom) or not (0).
  // There are no side gutters any more: rank numbers were removed on both
  // sides (right then left, user requests on 2026-12-28).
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
  const topCompartment = stage.querySelector<HTMLElement>('[data-testid="player-compartment-top"]');
  const bottomCompartment = stage.querySelector<HTMLElement>(
    '[data-testid="player-compartment-bottom"]',
  );

  const sideColumn = stage.querySelector<HTMLElement>('[data-testid="player-compartments-side"]');
  const isSideLayout = boardContainer?.dataset.compartmentsLayout === 'side' && sideColumn !== null;
  const sideColumnGap = boardContainer
    ? Number.parseFloat(globalThis.window.getComputedStyle(boardContainer).columnGap) || 0
    : 0;
  const sideW = isSideLayout ? sideColumn.offsetWidth + sideColumnGap : 0;

  // Vertical eval bar beside the board (inside the board row since
  // 2026-12-29): like the side column it costs board width, but NOT
  // compartment width — stacked compartments span the full frame width
  // (issue #365). A hidden bar (offsetWidth 0, e.g. small screens) costs
  // nothing. The extra is also published as `--board-eval-extra` so the
  // stacked board row can widen by the same amount instead of capping at
  // the board width alone.
  const boardRow = stage.querySelector<HTMLElement>('[data-testid="board-row"]');
  const evalBarEl = stage.querySelector<HTMLElement>('.board-eval-bar');
  const evalGap =
    evalBarEl && evalBarEl.offsetWidth > 0 && boardRow
      ? Number.parseFloat(globalThis.window.getComputedStyle(boardRow).columnGap) || 0
      : 0;
  const evalW = evalBarEl ? evalBarEl.offsetWidth : 0;
  const evalExtra = evalW > 0 ? evalW + evalGap : 0;

  const topH = isSideLayout ? 0 : (topCompartment?.offsetHeight ?? 0);
  const bottomH = isSideLayout ? 0 : (bottomCompartment?.offsetHeight ?? 0);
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
  const availableFrameW = Math.max(MIN_FITTED_SVG_WIDTH_PX, frameW - sideW - evalExtra);
  const fittedSvgW = Math.max(
    MIN_FITTED_SVG_WIDTH_PX,
    Math.floor(Math.min(BOARD_VIEWBOX_WIDTH, availableFrameW, heightBoundW)),
  );
  const fittedH = Math.floor((fittedSvgW * BOARD_VIEWBOX_HEIGHT) / BOARD_VIEWBOX_WIDTH);

  // `--board-svg-max-w` sizes the board block (the SVG itself — no side
  // gutters remain); `--board-svg-h` is the block height (SVG + file
  // gutters) so the evaluation bar aligns with the full block.
  stage.style.setProperty('--board-svg-max-w', `${fittedSvgW}px`);
  stage.style.setProperty('--board-svg-h', `${fittedH + gutterH}px`);
  if (evalExtra > 0) {
    stage.style.setProperty('--board-eval-extra', `${evalExtra}px`);
  } else {
    stage.style.removeProperty('--board-eval-extra');
  }
}

/**
 * Keeps the Xiangqi board SVG and vertical evaluation bar fitted inside `stageRef`
 * whenever the viewport rotates/resizes or player compartments wrap.
 */
export function useBoardStageFit(stageRef: RefObject<HTMLElement | null>, layoutKey: string): void {
  useLayoutEffect(() => {
    let attachedStage: HTMLElement | null = null;
    let detachAttached: (() => void) | null = null;
    let rafId = 0;
    let cancelled = false;

    const attach = (stage: HTMLElement) => {
      const update = () => {
        computeAndApplyBoardStageFit(stage);
      };

      update();

      const frame = stage.querySelector<HTMLElement>('.board-frame');
      const topCompartment = stage.querySelector<HTMLElement>(
        '[data-testid="player-compartment-top"]',
      );
      const bottomCompartment = stage.querySelector<HTMLElement>(
        '[data-testid="player-compartment-bottom"]',
      );

      const observer =
        typeof globalThis.ResizeObserver === 'function'
          ? new globalThis.ResizeObserver(update)
          : null;

      const sideColumn = stage.querySelector<HTMLElement>(
        '[data-testid="player-compartments-side"]',
      );
      // The eval bar is an INPUT to the fit (its width + row gap are
      // subtracted from the board), so it must be observed too: if it mounts
      // or resizes after the first pass (aid toggled mid-game, CSS hiding it
      // at <=359px, engine aid enabled late), the fit re-runs instead of
      // leaving a stale --board-svg-max-w that pushes the board past the
      // viewport (mobile botVsBot regression, 2026-12-29). Its height derives
      // from --board-svg-h, so one refit can resize it once; the follow-up
      // pass recomputes identical vars and settles.
      const evalBar = stage.querySelector<HTMLElement>('.board-eval-bar');
      if (observer) {
        observer.observe(stage);
        if (frame) observer.observe(frame);
        if (sideColumn) observer.observe(sideColumn);
        if (evalBar) observer.observe(evalBar);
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
    };

    let mutationObserver: MutationObserver | null = null;
    const tryAttach = () => {
      const stage = stageRef.current;
      if (!stage || stage === attachedStage) {
        return;
      }
      detachAttached?.();
      attachedStage = stage;
      detachAttached = attach(stage);
      // Stage found: stop watching the whole document. A replacement stage
      // without a layoutKey change is not handled here — screen/mode/status
      // transitions all change the key, which relaunches this effect.
      mutationObserver?.disconnect();
    };

    tryAttach();

    // BoardWorkspace loads lazily: when layoutKey flips to the board screen
    // the stage may not exist yet (Suspense fallback), and the key does not
    // change again when the chunk lands. An effect that gives up on a null
    // stage then leaves the fit unapplied — the board renders at the 520px
    // CSS fallback and overflows short stages, clipping both compartments
    // (375x667 report) — until the first move changes the key. Watch for
    // the stage instead of giving up.
    if (!attachedStage) {
      mutationObserver =
        typeof globalThis.MutationObserver === 'function' && globalThis.document.body
          ? new MutationObserver(tryAttach)
          : null;
    }
    if (mutationObserver) {
      mutationObserver.observe(globalThis.document.body, { childList: true, subtree: true });
    } else if (!attachedStage) {
      const retry = () => {
        if (cancelled || attachedStage) {
          return;
        }
        tryAttach();
        if (!attachedStage && !cancelled) {
          rafId = globalThis.requestAnimationFrame(retry);
        }
      };
      rafId = globalThis.requestAnimationFrame(retry);
    }

    return () => {
      cancelled = true;
      if (rafId) {
        globalThis.cancelAnimationFrame(rafId);
      }
      mutationObserver?.disconnect();
      detachAttached?.();
    };
  }, [stageRef, layoutKey]);
}
