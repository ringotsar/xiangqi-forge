/**
 * Verifies the phone and tablet experience: no horizontal overflow, a reachable
 * drawer, compact dialogs and touch-sized controls. Browser emulation cannot
 * validate a physical notch, software keyboard, interrupted audio or memory pressure.
 * Runs in the `mobile-chrome` and `mobile-safari` projects.
 *
 * @packageDocumentation
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

const PORTRAIT_WIDTHS = [320, 360, 375, 390, 430];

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

test.describe('Mobile layout', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
  });

  test('has no horizontal overflow at 320, 360, 375, 390 and 430 px', async ({ page }) => {
    for (const width of PORTRAIT_WIDTHS) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(50);
      await expectNoHorizontalOverflow(page);
    }
  });

  test('opens the drawer, traps the page behind it and closes it', async ({ page }) => {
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
  });

  test('keeps the PGN dialog inside the viewport and closes it with Escape', async ({ page }) => {
    await xiangqi.mobileMenuButton.tap();
    await xiangqi.btnOpenImport.tap();
    await expectInsideViewport(page, xiangqi.pgnModal);
    await expectNoHorizontalOverflow(page);

    await page.keyboard.press('Escape');
    await expect(xiangqi.pgnModal).toBeHidden();
  });

  test('selects and deselects a piece with an unforced touch on the painted board', async () => {
    // Internal row 2 is Red's cannon rank (row 0 is Red's back rank).
    await xiangqi.tapIntersection(1, 2);
    await expect(xiangqi.selectedSquareHighlight).toBeVisible();

    // Empty square outside the cannon's lines: a second tap clears the selection.
    await xiangqi.tapIntersection(4, 5);
    await expect(xiangqi.selectedSquareHighlight).toBeHidden();
  });

  test('keeps the drawer and PGN and engine actions reachable at 320x568', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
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
    await expectInsideViewport(page, xiangqi.engineSettingsDialog);
    await xiangqi.btnApplyEngineSettings.scrollIntoViewIfNeeded();
    await expect(xiangqi.btnApplyEngineSettings).toBeInViewport();
    await expectNoHorizontalOverflow(page);
    await xiangqi.btnApplyEngineSettings.tap();
    await expect(xiangqi.engineSettingsDialog).toBeHidden();
  });

  test('exposes the isolation capabilities required by the threaded local engine', async ({
    page,
  }) => {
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
  });

  test('stays usable after rotating to landscape (844x390)', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(150);

    await expectNoHorizontalOverflow(page);
    await expect(xiangqi.mobileHeader).toBeVisible();
    await expect(xiangqi.boardSvg).toBeVisible();

    const board = await xiangqi.boardSvg.boundingBox();
    expect(board).not.toBeNull();
    expect(board!.width).toBeLessThanOrEqual(844);
    expect(board!.height).toBeLessThanOrEqual(390);
  });
});
