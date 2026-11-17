/**
 * Verifies the phone and tablet experience: no horizontal overflow, a reachable
 * drawer, dialogs that stay inside the dynamic viewport, and touch-sized
 * controls. Runs in the `mobile-chrome` and `mobile-safari` projects.
 *
 * @packageDocumentation
 */

import { test, expect, type Page } from '@playwright/test';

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

test.describe('Mobile layout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('xiangqi-board-svg')).toBeVisible();
  });

  test('has no horizontal overflow at 320, 360, 375, 390 and 430 px', async ({ page }) => {
    for (const width of PORTRAIT_WIDTHS) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(50);
      await expectNoHorizontalOverflow(page);
    }
  });

  test('opens the drawer, traps the page behind it and closes it', async ({ page }) => {
    const header = page.getByTestId('mobile-header');
    await expect(header).toBeVisible();

    const menuButton = page.getByTestId('btn-mobile-menu');
    const box = await menuButton.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);

    await menuButton.tap();
    const closeButton = page.getByTestId('btn-mobile-close');
    await expect(closeButton).toBeVisible();

    const closeBox = await closeButton.boundingBox();
    expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    const viewport = page.viewportSize();
    await page.getByTestId('sidebar-backdrop').tap({
      position: { x: (viewport?.width ?? 400) - 10, y: 220 },
    });
    await expect(closeButton).toBeHidden();
  });

  test('keeps the PGN dialog inside the viewport and closes it with Escape', async ({ page }) => {
    await page.getByTestId('btn-mobile-menu').tap();
    await page.getByTestId('btn-open-import').tap();

    const dialog = page.getByTestId('pgn-modal');
    await expect(dialog).toBeVisible();

    const box = await dialog.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(-1);
    expect(box!.x).toBeGreaterThanOrEqual(-1);
    expect(box!.width).toBeLessThanOrEqual((viewport?.width ?? 0) + 1);
    expect(box!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);
    await expectNoHorizontalOverflow(page);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('selects and deselects a piece with a tap', async ({ page }) => {
    // Internal row 2 is Red's cannon rank (row 0 is Red's back rank).
    await page.getByTestId('intersection-1-2').tap({ force: true });
    await expect(page.getByTestId('selected-square-highlight')).toBeVisible();

    // Empty square outside the cannon's lines: a second tap clears the selection.
    await page.getByTestId('intersection-4-5').tap({ force: true });
    await expect(page.getByTestId('selected-square-highlight')).toBeHidden();
  });

  test('stays usable after rotating to landscape (844x390)', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(150);

    await expectNoHorizontalOverflow(page);
    await expect(page.getByTestId('mobile-header')).toBeVisible();
    await expect(page.getByTestId('xiangqi-board-svg')).toBeVisible();

    const board = await page.getByTestId('xiangqi-board-svg').boundingBox();
    expect(board).not.toBeNull();
    expect(board!.width).toBeLessThanOrEqual(844);
    expect(board!.height).toBeLessThanOrEqual(390);
  });
});
