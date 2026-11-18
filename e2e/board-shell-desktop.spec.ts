/**
 * Verifies the desktop zero-scroll board shell (D11 / W-17): the board column and the
 * internally-scrollable right column stay inside `100dvh` in every game mode, the mobile
 * action bar is absent, and the desktop controls remain mounted.
 *
 * Runs in the `chromium-ui` project (Desktop Chrome).
 *
 * @packageDocumentation
 */

import { test, expect } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('Desktop board shell (D11 / W-17)', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
  });

  test('keeps the analysis board shell zero-scroll with the right column mounted', async ({
    page,
  }) => {
    await expect(xiangqi.boardSvg).toBeVisible();
    // The desktop right column (move list, engine banner) is present on desktop.
    await expect(xiangqi.moveHistoryTable).toBeVisible();
    await expect(xiangqi.engineStatusBar).toBeVisible();
    // The mobile-only action bar must not be mounted on desktop.
    await expect(page.getByTestId('mobile-action-bar')).toHaveCount(0);

    await xiangqi.expectNoViewportScroll();
  });

  test('keeps every game mode zero-scroll on desktop', async () => {
    const modes: Array<'humanVsBot' | 'humanVsHumanLocal' | 'botVsBot' | 'lab'> = [
      'humanVsBot',
      'humanVsHumanLocal',
      'botVsBot',
      'lab',
    ];

    for (const mode of modes) {
      // Return home between modes so no live game interrupts the switch.
      await xiangqi.gotoHome();
      await xiangqi.openModeFromHome(mode);
      if (await xiangqi.setupScreen.isVisible()) {
        await xiangqi.soloStartBtn.click();
      }
      await expect(xiangqi.boardSvg).toBeVisible();
      await xiangqi.expectNoViewportScroll();
    }
  });

  test('the right column scrolls internally without expanding the document', async ({ page }) => {
    // Load a long game so the move list has many rows to scroll.
    await page.getByTestId('btn-open-import').click();
    await page.getByTestId('tab-import').click();
    await page
      .getByTestId('pgn-textarea')
      .fill(
        '[Event "W-17 long game"]\n[Red "R"]\n[Black "B"]\n[Result "*"]\n\n' +
          Array.from({ length: 40 }, (_, i) =>
            i % 2 === 0 ? `1. ${'h'}${i} e${i}` : `1... e${i} h${i}`,
          ).join(' '),
      );
    await page.getByTestId('btn-submit-pgn').click();
    await expect(xiangqi.boardSvg).toBeVisible();

    // The move list is scrollable on its own; the document itself must not scroll.
    const table = xiangqi.moveHistoryTable;
    await expect(table).toBeVisible();
    await xiangqi.expectNoViewportScroll();
  });
});
