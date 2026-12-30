/**
 * Verifies the phone and tablet experience: no horizontal overflow, a reachable
 * drawer, compact dialogs and touch-sized controls. Browser emulation cannot
 * validate a physical notch, software keyboard, interrupted audio or memory pressure.
 * Runs in the `mobile-chrome` and `mobile-safari` projects.
 *
 * @packageDocumentation
 */

import { type Locator, type Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { ALL_E2E_LANGUAGES, setViewportAndWait, XiangqiPage } from './pages/XiangqiPage';

const PORTRAIT_WIDTHS = [320, 360, 375, 390, 430];
const PORTRAIT_HEIGHT = 844;
const PORTRAIT_VIEWPORT = { width: 390, height: PORTRAIT_HEIGHT } as const;
const LANDSCAPE_VIEWPORT = { width: PORTRAIT_HEIGHT, height: 390 } as const;

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return {
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
    };
  });

  expect(overflow.scrollWidth, 'document should not scroll horizontally').toBeLessThanOrEqual(
    overflow.clientWidth + 1,
  );
  expect(
    overflow.bodyScrollWidth,
    'body should not be wider than the viewport',
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

async function expectInsideViewport(page: Page, dialog: Locator) {
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(-1);
  expect(box!.y).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width + 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height + 1);
}

/** Check contents too: hiding page overflow must not conceal clipped captures or clocks. */
async function expectCompartmentContentsFit(compartment: Locator) {
  await expect(compartment).toBeVisible();
  const layout = await compartment.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const children = Array.from(element.querySelectorAll<HTMLElement>('[data-testid]'))
      .filter((child) => child.getClientRects().length > 0)
      .map((child) => {
        const box = child.getBoundingClientRect();
        return { id: child.dataset.testid, left: box.left, right: box.right };
      });
    return {
      left: bounds.left,
      right: bounds.right,
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
      children,
    };
  });
  expect(layout.scrollWidth, 'capture row must fit without clipping').toBeLessThanOrEqual(
    layout.clientWidth + 1,
  );
  for (const child of layout.children) {
    expect(child.left, `${child.id} left edge`).toBeGreaterThanOrEqual(layout.left - 1);
    expect(child.right, `${child.id} right edge`).toBeLessThanOrEqual(layout.right + 1);
  }
}

test.describe('Mobile layout', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(({ page }) => {
    xiangqi = new XiangqiPage(page);
  });

  test(
    'has no horizontal overflow across portrait widths (bounds only on WebKit)',
    { tag: '@webkit' },
    async ({ page }, testInfo) => {
      await xiangqi.goto();
      // WebKit checks only the narrowest and widest portrait bounds; Chromium checks all five.
      const widths = testInfo.project.name === 'mobile-safari' ? [320, 430] : PORTRAIT_WIDTHS;
      for (const width of widths) {
        const viewport = { width, height: PORTRAIT_HEIGHT };
        await setViewportAndWait(page, viewport);
        await expectNoHorizontalOverflow(page);
      }
    },
  );

  test(
    'opens the drawer, traps the page behind it and closes it',
    { tag: '@webkit' },
    async ({ page }) => {
      await xiangqi.goto();
      await expect(xiangqi.mobileHeader).toBeVisible();

      const box = await xiangqi.mobileMenuButton.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);

      await xiangqi.mobileMenuButton.tap();
      await expect(xiangqi.mobileCloseButton).toBeVisible();

      const closeBox = await xiangqi.mobileCloseButton.boundingBox();
      expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(44);

      const viewport = page.viewportSize();
      await xiangqi.sidebarBackdrop.tap({
        position: { x: (viewport?.width ?? 400) - 10, y: 220 },
      });
      await expect(xiangqi.mobileCloseButton).toBeHidden();
    },
  );

  test('keeps the PGN dialog inside the viewport and closes it with Escape', async ({ page }) => {
    await xiangqi.goto();
    await xiangqi.mobileMenuButton.tap();
    await xiangqi.btnOpenImport.tap();
    await expectInsideViewport(page, xiangqi.pgnModal);
    await expectNoHorizontalOverflow(page);

    await page.keyboard.press('Escape');
    await expect(xiangqi.pgnModal).toBeHidden();
  });

  test(
    'selects and deselects a piece with an unforced touch on the painted board',
    { tag: '@webkit' },
    async () => {
      await xiangqi.goto();
      // Internal row 2 is Red's cannon rank (row 0 is Red's back rank).
      await xiangqi.tapIntersection(1, 2);
      await expect(xiangqi.selectedSquareHighlight).toBeVisible();

      // Empty square outside the cannon's lines: a second tap clears the selection.
      await xiangqi.tapIntersection(4, 5);
      await expect(xiangqi.selectedSquareHighlight).toBeHidden();
    },
  );

  test('keeps the drawer and PGN and engine actions reachable at 320x568', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await xiangqi.goto();
    await expectNoHorizontalOverflow(page);

    await xiangqi.mobileMenuButton.tap();
    await expect(xiangqi.mobileCloseButton).toBeInViewport();
    await expectNoHorizontalOverflow(page);
    await xiangqi.btnOpenImport.tap();
    await expectInsideViewport(page, xiangqi.pgnModal);
    await xiangqi.pgnTextarea.fill('1. C2.5 H8+7 2. H2+3 R9+1 *');
    await xiangqi.btnSubmitPgn.scrollIntoViewIfNeeded();
    await expect(xiangqi.btnSubmitPgn).toBeInViewport();
    await expectNoHorizontalOverflow(page);
    await xiangqi.pgnModalClose.tap();

    await xiangqi.mobileMenuButton.tap();
    await xiangqi.btnOpenEngineSettings.tap();
    await page.getByTestId('settings-analysis-engine').tap();
    await expectInsideViewport(page, xiangqi.engineSettingsDialog);
    await xiangqi.btnApplyEngineSettings.scrollIntoViewIfNeeded();
    await expect(xiangqi.btnApplyEngineSettings).toBeInViewport();
    await expectNoHorizontalOverflow(page);
    await xiangqi.btnApplyEngineSettings.tap();
    await expect(xiangqi.engineSettingsDialog).toBeHidden();
  });

  for (const mode of ['humanVsHumanLocal', 'humanVsBot'] as const) {
    test(
      `keeps live captures and clocks inside the board and uses the board piece icons (${mode})`,
      { tag: mode === 'humanVsHumanLocal' ? ['@webkit'] : [] },
      async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        await page.addInitScript(() => {
          localStorage.setItem(
            'xiangqi-forge_theme_configuration',
            JSON.stringify({
              category: 'personalized',
              presetId: null,
              boardThemeId: 'classic-wood',
              pieceThemeId: 'chess-icons',
            }),
          );
        });
        await xiangqi.gotoHome();
        await xiangqi.openModeFromHome(mode);
        await xiangqi.selectTimeControl('blitz');
        if (mode === 'humanVsBot') {
          await xiangqi.selectSoloResponsePace('0');
        }
        await (
          mode === 'humanVsHumanLocal' ? xiangqi.humanVsHumanLocalStartBtn : xiangqi.soloStartBtn
        ).tap();
        await expect(xiangqi.clock('red')).toHaveAttribute('data-active', 'true');

        // The cannon jumps the opposing cannon to capture a horse on its home rank.
        await xiangqi.tapIntersection(1, 2);
        await xiangqi.tapIntersection(1, 9);
        await expect(xiangqi.capturedToken('black', 'h')).toBeVisible();
        if (mode === 'humanVsHumanLocal') {
          await expect(xiangqi.materialDiff('red')).toHaveText('+4');
          await expect(xiangqi.clock('black')).toHaveAttribute('data-active', 'true');
        }
        await expectNoHorizontalOverflow(page);
        await expectCompartmentContentsFit(xiangqi.capturedPieces('bottom'));

        if (mode === 'humanVsHumanLocal') {
          await xiangqi.tapIntersection(7, 7);
          await xiangqi.tapIntersection(7, 0);
          await expect(xiangqi.capturedToken('red', 'h')).toBeVisible();
          await expect(xiangqi.clock('red')).toHaveAttribute('data-active', 'true');
        }
        // A bot may respond while layout is measured; never assert its particular move.
        const colours =
          mode === 'humanVsHumanLocal' ? (['red', 'black'] as const) : (['black'] as const);
        for (const color of colours) {
          const captured = await xiangqi.pieceArtwork('captured', color, 'h');
          expect(captured.paths.length).toBeGreaterThan(0);
          expect(captured.text).toEqual([]);
          expect(captured).toEqual(await xiangqi.pieceArtwork('board', color, 'h'));
        }
        for (const width of PORTRAIT_WIDTHS) {
          await page.setViewportSize({ width, height: PORTRAIT_HEIGHT });
          await expectNoHorizontalOverflow(page);
          await expectCompartmentContentsFit(xiangqi.capturedPieces('top'));
          await expectCompartmentContentsFit(xiangqi.capturedPieces('bottom'));
        }
        // Perspective changes are intentionally unavailable during a human match;
        // the imported-position regression below covers captures after flipping.
      },
    );
  }

  test(
    'wraps all six captured piece groups, counts and long player names without overflow',
    { tag: '@webkit' },
    async ({ page }) => {
      await xiangqi.goto();
      await xiangqi.mobileMenuButton.tap();
      await xiangqi.btnOpenImport.tap();
      // Synthetic UI fixture: every capturable type is missing on both sides; a pawn
      // blocks the generals and gives Black a material advantage. No engine outcome asserted.
      await xiangqi.pgnTextarea.fill(`[Red "JoueurAuNomExtrêmementLongPourTesterLaMiseEnPage"]
[Black "AdversaireAuNomExtrêmementLongPourTesterLaMiseEnPage"]
[RedElo "2500"]
[BlackElo "2500"]
[FEN "4k4/9/9/9/4p4/9/9/9/9/4K4 w - - 0 1"]
[Result "*"]

*`);
      await xiangqi.btnSubmitPgn.tap();
      await expect(xiangqi.pgnModal).toBeHidden();
      await expect(xiangqi.capturedTokens('top')).toHaveCount(6);
      await expect(xiangqi.capturedTokens('bottom')).toHaveCount(6);
      // Locked geometry (second review, point B): portrait compartments are
      // 56px tall and equal — the original regression was a bot card
      // stretched to ~80px by its extra content — and tokens are 22px wide.
      const topBox = await xiangqi.capturedPieces('top').boundingBox();
      const bottomBox = await xiangqi.capturedPieces('bottom').boundingBox();
      if (!topBox || !bottomBox) {
        throw new Error('compartment boxes must be measurable');
      }
      expect(topBox.height).toBeCloseTo(56, 0);
      expect(bottomBox.height).toBe(topBox.height);
      const tokenBox = await xiangqi.capturedToken('black', 'h').boundingBox();
      if (!tokenBox) {
        throw new Error('captured token box must be measurable');
      }
      expect(tokenBox.width).toBeCloseTo(22, 0);
      await expect(xiangqi.materialDiff('black')).toHaveText('+1');
      for (const viewport of [
        ...PORTRAIT_WIDTHS.map((width) => ({ width, height: PORTRAIT_HEIGHT })),
        LANDSCAPE_VIEWPORT,
      ]) {
        await page.setViewportSize(viewport);
        await expectNoHorizontalOverflow(page);
        await expectCompartmentContentsFit(xiangqi.capturedPieces('top'));
        await expectCompartmentContentsFit(xiangqi.capturedPieces('bottom'));
      }
      await xiangqi.btnFlipBoard.tap();
      await expect(xiangqi.capturedPieces('top')).toHaveAttribute('data-camp', 'red');
      await expectNoHorizontalOverflow(page);
      await expectCompartmentContentsFit(xiangqi.capturedPieces('top'));
      await expectCompartmentContentsFit(xiangqi.capturedPieces('bottom'));
    },
  );

  test(
    'exposes the isolation capabilities required by the threaded local engine',
    { tag: '@webkit' },
    async ({ page }) => {
      await xiangqi.gotoHome();
      const capabilities = await page.evaluate(() => ({
        secureContext: window.isSecureContext,
        crossOriginIsolated: window.crossOriginIsolated,
        sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
      }));
      expect(capabilities).toEqual({
        secureContext: true,
        crossOriginIsolated: true,
        sharedArrayBuffer: true,
      });
    },
  );

  test(
    'stays usable after rotating to landscape (844x390)',
    { tag: '@webkit' },
    async ({ page }) => {
      await xiangqi.goto();
      await setViewportAndWait(page, LANDSCAPE_VIEWPORT);

      await expectNoHorizontalOverflow(page);
      await expect(xiangqi.mobileHeader).toBeVisible();
      await expect(xiangqi.boardSvg).toBeVisible();

      const board = await xiangqi.boardSvg.boundingBox();
      expect(board).not.toBeNull();
      expect(board!.width).toBeLessThanOrEqual(LANDSCAPE_VIEWPORT.width);
      expect(board!.height).toBeLessThanOrEqual(LANDSCAPE_VIEWPORT.height);
    },
  );
});

test.describe('Mobile home screen (D11 / W-15)', () => {
  const HOME_VIEWPORTS = [
    { label: 'compact portrait 320x568', width: 320, height: 568 },
    { label: 'Galaxy S26 portrait 360x780', width: 360, height: 780 },
    { label: 'iPhone 14 portrait 390x844', ...PORTRAIT_VIEWPORT },
    { label: 'Pixel 7 / S26+ portrait 412x915', width: 412, height: 915 },
    { label: 'compact landscape 844x390', ...LANDSCAPE_VIEWPORT },
  ];

  test(
    'fits within 100dvh with zero scroll and all controls inside the viewport',
    { tag: '@webkit' },
    async ({ page }) => {
      const xiangqi = new XiangqiPage(page);
      await xiangqi.gotoHome();
      await page.evaluate(() => document.fonts.ready);

      for (const vp of HOME_VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await xiangqi.expectNoViewportScroll();

        for (const control of [
          xiangqi.homePlayBotBtn,
          xiangqi.homeLabBtn,
          xiangqi.homeAnalysisBtn,
          xiangqi.homeMoreBtn,
          page.getByTestId('language-selector-trigger'),
          page.getByTestId('dark-mode-toggle'),
        ]) {
          await expectInsideViewport(page, control);
        }
      }
    },
  );

  test(
    'selects a theme from home and settings using touch',
    { tag: '@webkit' },
    async ({ page }) => {
      const xiangqi = new XiangqiPage(page);
      await xiangqi.gotoHome();

      for (const viewport of [{ width: 320, height: 568 }, LANDSCAPE_VIEWPORT]) {
        await page.setViewportSize(viewport);
        for (const mode of ['system', 'light', 'dark']) {
          await expectInsideViewport(page, page.getByTestId(`theme-option-${mode}`));
        }
        await page.getByTestId('theme-option-dark').tap();
        await expect(page.locator('html')).toHaveClass(/dark/);
        await expect(page.getByTestId('theme-option-dark')).toHaveAttribute('aria-checked', 'true');
      }

      await xiangqi.homeMoreBtn.tap();
      await xiangqi.homeSettingsBtn.tap();
      const settings = page.getByTestId('general-settings-dialog');
      await settings.getByTestId('dark-mode-toggle').tap();
      await expect(settings.getByTestId('theme-option-light')).toContainText('Clair');
      await settings.getByTestId('theme-option-light').tap();
      await expect(page.locator('html')).not.toHaveClass(/dark/);
    },
  );

  test('meets 44px touch targets on Home and inside the More sheet, and supports Return-to-Home', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();

    for (const control of [
      xiangqi.homePlayBotBtn,
      xiangqi.homeLabBtn,
      xiangqi.homeAnalysisBtn,
      xiangqi.homeMoreBtn,
      page.getByTestId('language-selector-trigger'),
      page.getByTestId('dark-mode-toggle'),
      page.getByTestId('theme-option-system'),
      page.getByTestId('theme-option-light'),
      page.getByTestId('theme-option-dark'),
    ]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44 - 0.5);
      expect(box!.height).toBeGreaterThanOrEqual(44 - 0.5);
    }

    await xiangqi.homeMoreBtn.click();
    await expectInsideViewport(page, xiangqi.homeMoreModal);

    for (const item of [
      xiangqi.homeSettingsBtn,
      xiangqi.homeLicenseBtn,
      xiangqi.homeMorePlayLocalBtn,
      xiangqi.homeMoreBotVsBotBtn,
      xiangqi.homeMoreDatabaseBtn,
      xiangqi.homeMoreImportBtn,
      xiangqi.homeMoreCloseBtn,
    ]) {
      const box = await item.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44 - 0.5);
      expect(box!.height).toBeGreaterThanOrEqual(44 - 0.5);
    }

    // Enter Local 2-Player from More (-> boardless setup), then return to Home via header back control
    await xiangqi.homeMorePlayLocalBtn.click();
    await expect(xiangqi.homeScreen).toBeHidden();
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'humanVsHumanLocal');
    await expect(xiangqi.boardSvg).toHaveCount(0);
    await xiangqi.setupBackHomeBtn.click();
    await expect(xiangqi.homeScreen).toBeVisible();
    await xiangqi.expectNoViewportScroll();
  });

  test(
    'renders all three setup screens without board or scroll across portrait and landscape viewports',
    { tag: '@webkit' },
    async ({ page }, testInfo) => {
      const allViewports = [
        { width: 320, height: 568, label: 'compact portrait 320x568', webkit: true },
        { width: 360, height: 780, label: 'Galaxy S26 portrait 360x780', webkit: false },
        { ...PORTRAIT_VIEWPORT, label: 'iPhone 14 portrait 390x844', webkit: false },
        { width: 412, height: 915, label: 'Galaxy S26+ portrait 412x915', webkit: false },
        { ...LANDSCAPE_VIEWPORT, label: 'mobile landscape 844x390', webkit: true },
      ] as const;
      // WebKit checks the two extreme formats (compact portrait & landscape); Chromium checks all five.
      const viewports =
        testInfo.project.name === 'mobile-safari'
          ? allViewports.filter((vp) => vp.webkit)
          : allViewports;
      const modes = ['humanVsBot', 'humanVsHumanLocal', 'lab'] as const;

      const xiangqi = new XiangqiPage(page);
      await page.setViewportSize(viewports[0]);
      await xiangqi.gotoHome();
      await page.evaluate(() => document.fonts.ready);

      for (const mode of modes) {
        await xiangqi.openModeFromHome(mode);
        await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', mode);
        await expect(xiangqi.boardSvg).toHaveCount(0);

        const startBtn =
          mode === 'humanVsHumanLocal' ? xiangqi.humanVsHumanLocalStartBtn : xiangqi.soloStartBtn;

        for (const vp of viewports) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await xiangqi.expectNoViewportScroll();
          await expectNoHorizontalOverflow(page);
          await expectInsideViewport(page, xiangqi.setupBackHomeBtn);
          await expectInsideViewport(page, startBtn);
        }

        await xiangqi.setupBackHomeBtn.click();
        await expect(xiangqi.homeScreen).toBeVisible();
      }
    },
  );

  test('enforces >= 44px touch targets, zero-scroll custom cadence modal, and setup <-> board return on mobile', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();

    const expectTouchTargets = async (locators: Locator[]) => {
      for (const control of locators) {
        await expectInsideViewport(page, control);
        const box = await control.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeGreaterThanOrEqual(44 - 0.5);
        expect(box!.height).toBeGreaterThanOrEqual(44 - 0.5);
      }
    };

    // 1. humanVsBot setup targets + custom cadence modal
    await xiangqi.homePlayBotBtn.click();
    await expect(page.getByTestId('language-selector-trigger')).toHaveCount(0);
    await expect(page.getByTestId('dark-mode-toggle')).toHaveCount(0);
    await expectTouchTargets([
      xiangqi.setupBackHomeBtn,
      page.getByTestId('solo-difficulty-easy'),
      page.getByTestId('solo-difficulty-expert'),
      page.getByTestId('solo-side-red'),
      page.getByTestId('solo-side-random'),
      page.getByTestId('solo-side-black'),
      page.locator('#time-control'),
      xiangqi.soloStartBtn,
    ]);

    await xiangqi.selectTimeControl('custom');
    await expect(xiangqi.customCadenceModal).toBeVisible();
    await expectInsideViewport(page, xiangqi.customCadenceModal);
    await expectTouchTargets([
      page.getByTestId('custom-cadence-close'),
      page.getByTestId('custom-cadence-submit'),
    ]);
    await page.getByTestId('custom-cadence-submit').click();
    await expect(xiangqi.customCadenceModal).toHaveCount(0);
    await expectTouchTargets([page.getByTestId('btn-edit-custom-cadence')]);
    await xiangqi.expectNoViewportScroll();

    // Start game -> zero-scroll board shows; reconfigure via the options sheet -> setup returns
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.setupScreen).toHaveCount(0);
    await expect(xiangqi.boardSvg).toBeVisible();
    await xiangqi.expectNoViewportScroll();
    const optionsSheetBtn = page.getByTestId('btn-mobile-sheet-options');
    await expectTouchTargets([optionsSheetBtn]);
    await optionsSheetBtn.click();
    await expect(page.getByTestId('mobile-board-sheet')).toBeVisible();
    await expectTouchTargets([xiangqi.soloStartBtn]);
    await xiangqi.soloStartBtn.click();
    await page.getByTestId('interrupt-game-confirm-btn').click();
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'humanVsBot');
    await expect(xiangqi.boardSvg).toHaveCount(0);
    await xiangqi.expectNoViewportScroll();

    // Cancel the draft to return to the live board, then leave via the mobile menu.
    await expectTouchTargets([xiangqi.setupBackHomeBtn]);
    await xiangqi.setupBackHomeBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(xiangqi.setupScreen).toHaveCount(0);
    await page.getByTestId('btn-mobile-menu').click();
    await page.getByTestId('sidebar-go-home').click();
    await page.getByTestId('interrupt-game-confirm-btn').click();
    await expect(xiangqi.homeScreen).toBeVisible();

    // 2. Laboratory setup targets (custom opponent button, engine button and available aid switches)
    await xiangqi.openModeFromHome('lab');
    await expectTouchTargets([
      page.getByTestId('lab-opponent-settings-btn'),
      page.getByTestId('lab-analysis-settings-btn'),
      page.getByTestId('lab-aid-evaluationBar'),
      page.getByTestId('lab-aid-bestMoveArrow'),
      page.getByTestId('lab-aid-evaluationGraph'),
      xiangqi.soloStartBtn,
    ]);
    await xiangqi.expectNoViewportScroll();
  });
});

/**
 * The five modes on the three reference formats (PREF-07).
 *
 * One test per mode iterating over the reference formats with `test.step`, so a
 * failure names both the mode and the format without duplicating setup flows.
 * What is checked is the invariant the refonte must keep — board and clocks on
 * screen, only inner surfaces scrolling, the mode's commands present in the
 * action bar — never a pixel comparison, which belongs to the visual campaign
 * and to real devices.
 */
test.describe('Refonte — five modes on the three formats (PREF-07)', () => {
  const FORMATS = [
    { name: 'portrait court 320x568', width: 320, height: 568, webkit: true },
    { name: 'portrait 390x844', ...PORTRAIT_VIEWPORT, webkit: false },
    { name: 'paysage 844x390', ...LANDSCAPE_VIEWPORT, webkit: true },
  ] as const;

  const MODES = [
    { id: 'analysis', startTestId: null, hasClocks: false },
    { id: 'humanVsBot', startTestId: 'solo-start-btn', hasClocks: true },
    { id: 'humanVsHumanLocal', startTestId: 'human-vs-human-local-start-btn', hasClocks: true },
    { id: 'botVsBot', startTestId: 'simulation-start', hasClocks: false },
    { id: 'lab', startTestId: 'solo-start-btn', hasClocks: true },
  ] as const;

  for (const mode of MODES) {
    test(
      `${mode.id} holds its board, clocks and commands across reference formats`,
      {
        // WebKit runs compact portrait and landscape for humanVsHumanLocal; Chromium runs all formats.
        tag: mode.id === 'humanVsHumanLocal' ? ['@webkit'] : [],
      },
      async ({ page }, testInfo) => {
        const xiangqi = new XiangqiPage(page);
        const formats =
          testInfo.project.name === 'mobile-safari'
            ? FORMATS.filter((format) => format.webkit)
            : FORMATS;
        const setupFormats = [...formats].reverse();
        const initialFormat = mode.startTestId ? setupFormats[0] : formats[0];
        if (!initialFormat) throw new Error('Missing target mobile format');

        await page.setViewportSize({ width: initialFormat.width, height: initialFormat.height });

        if (mode.startTestId) {
          await xiangqi.gotoHome();
          await xiangqi.openModeFromHome(mode.id);
          for (const format of setupFormats) {
            await test.step(`setup ${format.name}`, async () => {
              await setViewportAndWait(page, { width: format.width, height: format.height });
              await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', mode.id);
              // A setup screen never shows a board: the board appears on start only.
              await expect(xiangqi.boardSvg).toHaveCount(0);
              await xiangqi.expectNoViewportScroll();
              await expectNoHorizontalOverflow(page);
            });
          }
          // Setup ends on 320x568 so the live board mounts cold on the tightest mobile format.
          if (mode.hasClocks) {
            await xiangqi.selectTimeControl('blitz');
          }
          await page.getByTestId(mode.startTestId).click();
        } else {
          await xiangqi.goto();
        }

        for (const format of formats) {
          await test.step(format.name, async () => {
            await setViewportAndWait(page, { width: format.width, height: format.height });
            await expect(xiangqi.boardSvg).toBeVisible();
            await expect(page.getByTestId('mobile-action-bar')).toBeVisible();
            if (mode.hasClocks) {
              await expect(page.getByTestId('clock-red')).toBeVisible();
              await expect(page.getByTestId('clock-black')).toBeVisible();
            }
            await xiangqi.expectNoViewportScroll();
            await expectNoHorizontalOverflow(page);
          });
        }
      },
    );
  }

  test('panel open and close leaves the game state intact', async ({ page }) => {
    const xiangqi = new XiangqiPage(page);
    await page.setViewportSize(PORTRAIT_VIEWPORT);
    await xiangqi.goto();

    await page.getByTestId('btn-mobile-sheet-moves').click();
    await expect(page.getByTestId('mobile-board-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('mobile-board-sheet')).toHaveCount(0);

    // The board still answers: selecting a piece highlights it, as before the panel.
    const ply = await xiangqi.boardArea.getAttribute('data-ply');
    await xiangqi.getIntersection(1, 2).click({ force: true });
    await expect(page.getByTestId('selected-square-highlight')).toBeVisible();
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', ply ?? '0');
    await xiangqi.expectNoViewportScroll();
  });

  test('exploring the history does not recentre the move strip', async ({ page }) => {
    const xiangqi = new XiangqiPage(page);
    await page.setViewportSize(PORTRAIT_VIEWPORT);
    await xiangqi.goto();

    // PMB-04: the portrait strip is permanent, even at zero moves and on
    // short screens. Play eight legal plies so the track can actually
    // overflow (the former cannon pushes were blocked by their own
    // soldiers and silently never played — 2026-12-29 ready runs).
    for (const [fromCol, fromRow, toCol, toRow] of [
      [1, 2, 4, 2],
      [1, 9, 2, 7],
      [1, 0, 2, 2],
      [8, 9, 7, 7],
      [4, 3, 4, 4],
      [4, 6, 4, 5],
      [2, 0, 0, 2],
      [6, 9, 8, 7],
    ] as const) {
      await xiangqi.playMove(fromCol, fromRow, toCol, toRow);
    }
    const strip = page.getByTestId('mobile-move-strip');
    const track = page.getByTestId('mobile-move-strip-track');
    await expect(strip).toBeVisible();

    // Read the strip at its end, where the active chip sits inside the frame.
    // At the live end "last move" is disabled by design (board-commands:
    // hasNext = currentPly < totalPlies) — lock that contract instead of
    // clicking through it (exercised by the 2026-12-29 review ready run).
    await expect(xiangqi.btnLastMove).toBeDisabled();
    const settled = await track.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
      return element.scrollLeft;
    });
    expect(settled, 'the strip must have room to scroll').toBeGreaterThan(0);

    const scrollLeft = () => track.evaluate((element) => element.scrollLeft);
    // Stepping inside the visible chips must not pull the row back into view.
    await xiangqi.btnPrevMove.click();
    expect(Math.abs((await scrollLeft()) - settled), 'no recentring on prev').toBeLessThanOrEqual(
      1,
    );
    await xiangqi.btnNextMove.click();
    await xiangqi.btnPrevMove.click();
    expect(
      Math.abs((await scrollLeft()) - settled),
      'no recentring on repeated steps',
    ).toBeLessThanOrEqual(1);
    await xiangqi.expectNoViewportScroll();
  });

  test(
    'browser back and forward never leave a broken document',
    { tag: '@webkit' },
    async ({ page }) => {
      const xiangqi = new XiangqiPage(page);
      await page.setViewportSize(PORTRAIT_VIEWPORT);
      await xiangqi.gotoHome();
      await xiangqi.openModeFromHome('humanVsBot');
      await page.getByTestId('solo-start-btn').click();
      await expect(xiangqi.boardSvg).toBeVisible();

      // Finding of the PREF-07 campaign: the app never writes to the History API,
      // so Back leaves the single-page app instead of stepping through screens.
      // The test therefore checks the contract that does hold — the app boots into
      // a screen it can render when the player comes back — rather than pretending
      // Back is a navigation.
      await page.goBack();
      await page.goForward();

      // Either the browser reloads the app (landing screen) or restores it from its
      // back/forward cache (the board it left): both are coherent, neither is blank.
      const screen = page.locator(
        '[data-testid="board-area"], [data-testid="setup-screen"], [data-testid="home-screen"]',
      );
      await expect(screen).toHaveCount(1);
      await expect(screen).toBeVisible();
    },
  );
});

test.describe('Mobile board shell (D11 / W-17)', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(({ page }) => {
    xiangqi = new XiangqiPage(page);
  });

  test(
    'keeps the board shell zero-scroll across portrait widths and landscape',
    { tag: '@webkit' },
    async ({ page }) => {
      await xiangqi.goto();
      for (const viewport of [
        ...PORTRAIT_WIDTHS.map((width) => ({ width, height: PORTRAIT_HEIGHT })),
        LANDSCAPE_VIEWPORT,
      ]) {
        await setViewportAndWait(page, viewport);
        await xiangqi.expectNoViewportScroll();
        await expect(xiangqi.boardSvg).toBeVisible();
        await expectNoHorizontalOverflow(page);
      }
    },
  );

  test('analysis mode shows the compact eval strip and the navigation action bar', async ({
    page,
  }) => {
    await xiangqi.goto();
    await expect(page.getByTestId('engine-status-bar')).toBeVisible();
    await expect(page.getByTestId('compact-eval-score')).toBeVisible();

    for (const id of [
      'btn-first-move',
      'btn-prev-move',
      'btn-play-pause',
      'btn-next-move',
      'btn-last-move',
      'btn-mobile-sheet-moves',
    ]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
  });

  test('portrait move strip navigates history, stays on short screens, hides in landscape', async ({
    page,
  }) => {
    await page.setViewportSize(PORTRAIT_VIEWPORT);
    await xiangqi.goto();
    await xiangqi.playMove(1, 2, 4, 2);
    const strip = page.getByTestId('mobile-move-strip');
    await expect(strip).toBeVisible();
    await expect(strip.locator('[aria-current="step"]')).toHaveCount(1);
    await page.getByTestId('mobile-move-strip-start').click();
    await expect(page.getByTestId('board-area')).toHaveAttribute('data-ply', '0');
    await page.getByTestId('mobile-move-strip-last').click();
    await expect(page.getByTestId('board-area')).toHaveAttribute('data-ply', '1');
    await xiangqi.expectNoViewportScroll();
    await expectNoHorizontalOverflow(page);

    // PMB-04: permanent on short portrait screens too...
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(strip).toBeVisible();
    await page.getByTestId('mobile-move-strip-list').click();
    await expect(page.getByTestId('move-history-table')).toBeVisible();
    await page.getByTestId('btn-close-mobile-sheet').click();
    await xiangqi.expectNoViewportScroll();

    // ...but never mounted in landscape (D2): navigation falls back to the sheet.
    await page.setViewportSize(LANDSCAPE_VIEWPORT);
    await expect(strip).toBeHidden();
    await page.getByTestId('btn-mobile-sheet-moves').click();
    await expect(page.getByTestId('move-history-table')).toBeVisible();
    await page.getByTestId('btn-close-mobile-sheet').click();
    await xiangqi.expectNoViewportScroll();
  });

  test(
    'the moves bottom sheet opens, shows the move list and closes',
    { tag: '@webkit' },
    async ({ page }) => {
      await xiangqi.goto();
      await page.getByTestId('btn-mobile-sheet-moves').click();
      const sheet = page.getByTestId('mobile-board-sheet');
      await expect(sheet).toBeVisible();
      await expect(page.getByTestId('mobile-sheet-tab-moves')).toBeVisible();
      await expect(page.getByTestId('move-history-table')).toBeVisible();

      await page.getByTestId('btn-close-mobile-sheet').click();
      await expect(sheet).toHaveCount(0);
    },
  );

  test('the analysis tab of the sheet renders the evaluation graph', async ({ page }) => {
    await xiangqi.goto();
    await page.getByTestId('btn-mobile-sheet-moves').click();
    await page.getByTestId('mobile-sheet-tab-analysis').click();
    await expect(page.getByTestId('evaluation-graph')).toBeVisible();
    await page.getByTestId('btn-close-mobile-sheet').click();
    await expect(page.getByTestId('mobile-board-sheet')).toHaveCount(0);
  });

  // WebKit runs one Western (`fr`) and one Asian (`zh-CN`) locale as separate tagged tests;
  // Chromium also verifies the remaining six locales on a single shared page.
  const WEBKIT_SHEET_TAB_LANGUAGES = ['fr', 'zh-CN'] as const;
  const webkitSheetTabLanguageSet: ReadonlySet<string> = new Set(WEBKIT_SHEET_TAB_LANGUAGES);
  const CHROMIUM_EXTRA_SHEET_TAB_LANGUAGES = ALL_E2E_LANGUAGES.filter(
    (language) => !webkitSheetTabLanguageSet.has(language),
  );

  const assertSheetTabsStableForLanguage = async (page: Page, language: string) => {
    await page.getByTestId('btn-mobile-sheet-options').click();
    await page.getByTestId('mobile-open-general-settings').click();
    await xiangqi.selectLanguage(language, xiangqi.generalSettingsDialog);
    await page.keyboard.press('Escape');
    await expect(xiangqi.generalSettingsDialog).toHaveCount(0);
    await page.getByTestId('btn-mobile-sheet-moves').click();
    const tabs = page.getByRole('tablist').getByRole('tab');
    await expect(tabs).toHaveCount(3);
    await page.evaluate(() => document.fonts.ready);
    const geometry = () =>
      tabs.evaluateAll((elements) =>
        elements.map((element) => {
          const parent = element.parentElement;
          if (!parent) throw new Error('Missing tab list');
          const origin = parent.getBoundingClientRect();
          const rect = element.getBoundingClientRect();
          return {
            x: rect.x - origin.x,
            y: rect.y - origin.y,
            width: rect.width,
            height: rect.height,
          };
        }),
      );
    const initial = await geometry();
    expect(initial).toHaveLength(3);
    for (const tab of ['analysis', 'options', 'analysis', 'moves']) {
      const selected = page.getByTestId(`mobile-sheet-tab-${tab}`);
      await selected.focus();
      await page.keyboard.press('Enter');
      await expect(selected).toHaveAttribute('aria-selected', 'true');
      expect(await geometry(), language).toEqual(initial);
    }
    for (const rect of initial) {
      expect(rect.width).toBeGreaterThanOrEqual(44);
      expect(rect.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoHorizontalOverflow(page);
    await page.getByTestId('btn-close-mobile-sheet').click();
    await expect(page.getByTestId('mobile-board-sheet')).toHaveCount(0);
  };

  for (const language of WEBKIT_SHEET_TAB_LANGUAGES) {
    test(
      `keeps sheet tabs stable across selections (${language})`,
      { tag: '@webkit' },
      async ({ page }) => {
        await page.setViewportSize(PORTRAIT_VIEWPORT);
        await xiangqi.goto();
        await assertSheetTabsStableForLanguage(page, language);
      },
    );
  }

  test.describe('Additional sheet tab languages', () => {
    test.use({ reducedMotion: 'reduce' });

    test('keeps sheet tabs stable across selections for the remaining six languages', async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize(PORTRAIT_VIEWPORT);
      await xiangqi.goto();
      for (const language of CHROMIUM_EXTRA_SHEET_TAB_LANGUAGES) {
        await test.step(language, async () => {
          await assertSheetTabsStableForLanguage(page, language);
        });
      }
    });
  });

  test('mobile options open global settings without stacking drawers', async ({ page }) => {
    await xiangqi.goto();
    await page.getByTestId('btn-mobile-sheet-options').click();
    await expect(page.getByTestId('btn-toggle-sound')).toBeVisible();
    await page.getByTestId('mobile-open-general-settings').click();
    await expect(page.getByTestId('mobile-board-sheet')).toHaveCount(0);
    const settings = page.getByTestId('general-settings-dialog');
    await expect(settings).toBeVisible();
    await settings.getByTestId('language-selector-trigger').click();
    await settings.getByTestId('language-option-en').click();
    const theme = settings.getByTestId('dark-mode-toggle');
    await theme.click();
    await expect(settings.getByTestId('theme-option-dark')).toContainText('Dark');
    await page.keyboard.press('Escape');
    await expect(settings).toBeVisible();
    await expect(settings.getByTestId('theme-option-dark')).toHaveCount(0);
    await theme.click();
    await settings.getByTestId('theme-option-dark').click();
    await expect(theme).toHaveAttribute('aria-label', 'Select theme : Dark');
    const coordinates = settings.getByTestId('settings-coordinates');
    const initial = await coordinates.getAttribute('aria-checked');
    await coordinates.click();
    await expect(coordinates).toHaveAttribute(
      'aria-checked',
      initial === 'true' ? 'false' : 'true',
    );
    await page.keyboard.press('Escape');
    await expect(settings).toHaveCount(0);
    await expect(xiangqi.boardSvg).toBeVisible();
  });

  // PMB-07: portrait solo bar is the six actions (no Coups — the strip covers it).
  test('a live human-vs-bot match exposes the six solo actions', async ({ page }) => {
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsBot');
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();

    for (const id of [
      'btn-undo-move',
      'btn-humanVsBot-pause',
      'btn-humanVsBot-quit',
      'solo-draw-btn',
      'solo-resign-btn',
      'btn-mobile-sheet-options',
    ]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    await expect(page.getByTestId('btn-mobile-sheet-moves')).toHaveCount(0);
    await page.getByTestId('btn-mobile-sheet-options').click();
    await page.getByTestId('solo-start-btn').click();
    await expect(page.getByTestId('interrupt-game-modal')).toBeVisible();
    await page.getByTestId('interrupt-game-cancel-btn').click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(page.getByTestId('setup-screen')).toHaveCount(0);
    await xiangqi.expectNoViewportScroll();
  });

  // Pause (2026-12-30): the veil greys and inerts everything below the header;
  // the header (menu/logo) stays usable and the covered pause button keeps its
  // Pause icon — resuming happens through the veil only.
  test('the pause veil dims and inerts everything below the header', async ({ page }) => {
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsBot');
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();

    await xiangqi.humanVsBotPauseBtn.click();
    await expect(xiangqi.pauseVeil).toBeVisible();
    const coverage = {
      veilOutsideBoard: await xiangqi.boardArea.evaluate(
        (el) => el.querySelector('[data-testid="mobile-pause-veil"]') === null,
      ),
      mainInert: await xiangqi.workspaceMain.evaluate((el) => el.closest('[inert]') !== null),
      headerFree: await xiangqi.mobileHeader.evaluate((el) => el.closest('[inert]') === null),
    };
    expect(coverage).toEqual({ veilOutsideBoard: true, mainInert: true, headerFree: true });

    await xiangqi.pauseResumeBtn.click();
    await expect(xiangqi.pauseVeil).toHaveCount(0);
    await xiangqi.expectNoViewportScroll();
  });

  // Round-2 review M3: quitting from the veil while paused saves the frozen
  // game; resuming from home restores the same position.
  test('quitting while paused saves and resume restores the same position', async ({ page }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsBot');
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();
    const fen = (await xiangqi.boardArea.getAttribute('data-fen')) ?? '';
    expect(fen).toBeTruthy();

    await xiangqi.humanVsBotPauseBtn.click();
    await expect(xiangqi.pauseVeil).toBeVisible();
    await xiangqi.pauseQuitBtn.click();
    await expect(xiangqi.homeScreen).toBeVisible();
    await expect(xiangqi.homeSavedToast).toBeVisible();

    await xiangqi.homeMoreBtn.click();
    await xiangqi.homeResumeHumanVsBot('easy').click();
    await expect(xiangqi.boardArea).toHaveAttribute('data-fen', fen);
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');
    await xiangqi.expectNoViewportScroll();
  });

  // PMB-07: Quitter saves into the bot's slot without confirmation and lands
  // home with a toast; Supprimer discards the save without resuming (2026-12-30).
  test('Quitter saves without confirmation and the toast Supprimer discards the save', async ({
    page,
  }) => {
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsBot');
    await page.getByTestId('solo-difficulty-easy').click();
    await page.getByTestId('solo-side-red').click();
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');

    await xiangqi.humanVsBotQuitBtn.click();
    await expect(xiangqi.homeScreen).toBeVisible();
    await expect(xiangqi.homeSavedToast).toBeVisible();
    const saved = await page.evaluate(() =>
      localStorage.getItem('xiangqi-forge_suspended_humanvsbot_v1:easy'),
    );
    expect(saved).not.toBeNull();

    await xiangqi.homeSavedToastDiscard.click();
    // Discarding the save stays home: toast gone, slot emptied, no board back.
    await expect(xiangqi.homeScreen).toBeVisible();
    await expect(xiangqi.homeSavedToast).toHaveCount(0);
    await expect(xiangqi.boardArea).toHaveCount(0);
    const cleared = await page.evaluate(() =>
      localStorage.getItem('xiangqi-forge_suspended_humanvsbot_v1:easy'),
    );
    expect(cleared).toBeNull();
    await xiangqi.expectNoViewportScroll();
  });

  // PMB-07: starting against a bot holding a saved game offers continue/new.
  test('starting against a bot with a saved game offers continue or a new game', async ({
    page,
  }) => {
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsBot');
    await page.getByTestId('solo-difficulty-easy').click();
    await page.getByTestId('solo-side-red').click();
    await xiangqi.soloStartBtn.click();
    await xiangqi.humanVsBotQuitBtn.click();
    await expect(xiangqi.homeScreen).toBeVisible();

    await page.reload();
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsBot');
    // The setup picker badges the bot holding the saved game (play badge).
    await expect(xiangqi.soloSavedBadge('easy')).toBeVisible();
    await expect(xiangqi.soloSavedBadge('medium')).toHaveCount(0);
    await page.getByTestId('solo-difficulty-easy').click();
    await page.getByTestId('solo-side-red').click();
    await xiangqi.soloStartBtn.click();
    await expect(page.getByTestId('humanVsBot-resume-choice-dialog')).toBeVisible();

    await page.getByTestId('humanVsBot-resume-choice-continue').click();
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');
    const cleared = await page.evaluate(() =>
      localStorage.getItem('xiangqi-forge_suspended_humanvsbot_v1:easy'),
    );
    expect(cleared).toBeNull();
    await xiangqi.expectNoViewportScroll();
  });

  test('botVsBot mode exposes play/pause, restart and navigation', async ({ page }) => {
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('botVsBot');
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'botVsBot');
    await expect(xiangqi.boardSvg).toHaveCount(0);
    // Shared dropdown combobox (charter §6.10), defaulting to "no clock".
    const cadence = page.getByTestId('simulation-cadence');
    await expect(cadence).toBeVisible();
    await expect(cadence).toHaveAttribute('role', 'combobox');
    await cadence.click();
    await expect(xiangqi.selectedOption('')).toBeVisible();
    await page.keyboard.press('Escape');
    await xiangqi.expectNoViewportScroll();
    await page.getByTestId('simulation-start').click();
    await expect(xiangqi.boardSvg).toBeVisible();

    for (const id of [
      'btn-play-pause',
      'btn-restart-game',
      'btn-prev-move',
      'btn-next-move',
      'btn-mobile-sheet-moves',
    ]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    await xiangqi.expectNoViewportScroll();
  });
});
