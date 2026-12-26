/**
 * Exercises historical-game browsing and PGN import through the application interface.
 *
 * @packageDocumentation
 */

import { test, expect } from './support/fixtures';
import {
  E2E_LANGUAGE_BATCHES,
  REPRESENTATIVE_KEYBOARD_LANGUAGES,
  setViewportAndWait,
  XiangqiPage,
} from './pages/XiangqiPage';

test.describe('PGN Database & Import E2E', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(({ page }) => {
    xiangqi = new XiangqiPage(page);
  });

  test.describe('Database filter layout stability', () => {
    test.use({ reducedMotion: 'reduce' });

    for (const [batchIndex, languages] of E2E_LANGUAGE_BATCHES.entries()) {
      test(`keeps database filters stable across widths (batch ${batchIndex + 1})`, async ({
        page,
      }) => {
        test.setTimeout(90_000);
        await xiangqi.gotoHome();

        for (const language of languages) {
          const reopenAtMobile = REPRESENTATIVE_KEYBOARD_LANGUAGES.has(language);
          const openDatabase = async () => {
            await xiangqi.homeMoreBtn.click();
            await xiangqi.homeMoreDatabaseBtn.click();
          };
          await setViewportAndWait(page, { width: 1280, height: 844 });
          await xiangqi.selectLanguage(language);
          await openDatabase();

          for (const width of [1280, 390]) {
            await test.step(`${language} at ${width}px`, async () => {
              if (reopenAtMobile && width === 390) {
                await xiangqi.pgnModalClose.click();
                await expect(xiangqi.pgnModal).toBeHidden();
                await setViewportAndWait(page, { width, height: 844 });
                await openDatabase();
              } else {
                await setViewportAndWait(page, { width, height: 844 });
              }
              const filters = page.getByTestId('database-category-filters');
              const buttons = filters.getByRole('button');
              const geometry = () =>
                filters.evaluate((container) => {
                  const origin = container.getBoundingClientRect();
                  return Array.from(container.querySelectorAll('button'), (button) => {
                    const rect = button.getBoundingClientRect();
                    return {
                      x: rect.x - origin.x + container.scrollLeft,
                      y: rect.y - origin.y,
                      width: rect.width,
                      height: rect.height,
                      textFits: button.scrollWidth <= button.clientWidth,
                    };
                  });
                });
              const initial = await geometry();
              expect(initial).toHaveLength(5);
              expect(initial.every((button) => button.textFits)).toBe(true);
              await expect(page.locator('[data-testid^="game-item-"]')).toHaveCount(10);
              if (REPRESENTATIVE_KEYBOARD_LANGUAGES.has(language)) {
                for (const index of [1, 2, 3, 4, 3, 2, 1, 0]) {
                  await buttons.nth(index).focus();
                  await page.keyboard.press('Enter');
                  if (index === 1) {
                    await expect(page.locator('[data-testid^="game-item-"]')).toHaveCount(13);
                  }
                  if (index === 0) {
                    await expect(page.locator('[data-testid^="game-item-"]')).toHaveCount(10);
                  }
                  expect(await geometry(), `${language}, filter ${index}`).toEqual(initial);
                }
              }
              expect(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              ).toBe(true);
            });
          }

          await xiangqi.pgnModalClose.click();
          await expect(xiangqi.pgnModal).toBeHidden();
        }
      });
    }
  });

  for (const width of [1280, 390]) {
    test(`keeps move rows stable when selecting either side at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await xiangqi.gotoHome();
      await xiangqi.homeMoreBtn.click();
      await xiangqi.homeMoreImportBtn.click();
      await xiangqi.pgnTextarea.fill('[Event "Test"]\n\n1. C2.5 H8+7 2. H2+3?! R9+1?? *');
      await xiangqi.btnSubmitPgn.click();
      await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');
      await page.evaluate(() => document.fonts.ready);
      if (width < 640) await page.getByTestId('btn-mobile-sheet-moves').click();

      const table = page.getByTestId('move-history-table');
      const geometry = () =>
        table.evaluate((container) => {
          const origin = container.getBoundingClientRect();
          const start = container.querySelector('[data-testid="move-history-start-pos"]');
          const label = start?.firstElementChild;
          if (!start || !label) throw new Error('Missing start position label');
          const startLabelX = label.getBoundingClientRect().x - start.getBoundingClientRect().x;
          const rows = [
            'move-history-start-pos',
            'move-pair-1',
            'move-red-1',
            'move-black-1',
            'move-pair-2',
            'move-red-2',
            'move-black-2',
          ].map((id) => {
            const element = container.querySelector(`[data-testid="${id}"]`);
            if (!element) throw new Error(`Missing move element: ${id}`);
            const rect = element.getBoundingClientRect();
            return {
              x: rect.x - origin.x,
              y: rect.y - origin.y + container.scrollTop,
              width: rect.width,
              height: rect.height,
            };
          });
          return { rows, startLabelX };
        });
      const initial = await geometry();
      for (const [id, ply] of [
        ['move-red-1', '1'],
        ['move-black-1', '2'],
        ['move-red-2', '3'],
        ['move-black-2', '4'],
        ['move-red-1', '1'],
        ['move-history-start-pos', '0'],
      ]) {
        await page.getByTestId(id).focus();
        await page.keyboard.press('Enter');
        await expect(xiangqi.boardArea).toHaveAttribute('data-ply', ply);
        await expect.poll(geometry).toEqual(initial);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    });
  }

  test('should open database modal and load a memorable historical game', async ({ page }) => {
    await xiangqi.goto();
    // Open the historical games database modal
    await xiangqi.btnOpenDatabase.click();
    await expect(xiangqi.pgnModal).toBeVisible();
    await expect(xiangqi.tabDatabase).toBeVisible();

    // Search for Hu Ronghua's famous championship game
    await xiangqi.searchGameInput.fill('Hu Ronghua');

    // Click on the matching game item (Yang Guanlin vs Hu Ronghua 1960)
    const gameItem = page.getByTestId('game-item-yang-vs-hu-1960');
    await expect(gameItem).toBeVisible();
    await gameItem.click();

    // Click "Charger cette partie"
    await xiangqi.btnLoadDatabaseGame.click();

    // Modal should close and the game should be loaded
    await expect(xiangqi.pgnModal).not.toBeVisible();

    // The move history should reflect the loaded game
    await expect(page.getByTestId('move-red-1')).toBeVisible();
    await expect(page.getByTestId('move-black-1')).toBeVisible();
  });

  test('should import custom PGN notation and populate move history', async ({ page }) => {
    await xiangqi.goto();
    // Open PGN import modal
    await xiangqi.btnOpenImport.click();
    await expect(xiangqi.pgnModal).toBeVisible();
    await expect(xiangqi.tabImport).toBeVisible();

    // Input custom valid Xiangqi PGN
    const customPgn = `[Event "E2E Playwright Test Match"]
[Site "Xiangqi Forge"]
[Date "2026.11.07"]
[Red "Joueur Alpha"]
[Black "Joueur Beta"]
[Result "*"]

1. C2.5 H8+7 2. H2+3 R9+1 *`;

    await xiangqi.pgnTextarea.fill(customPgn);
    await xiangqi.btnSubmitPgn.click();

    // Modal should close on successful import
    await expect(xiangqi.pgnModal).not.toBeVisible();

    // Moves from the custom PGN should now be visible in the history table
    await expect(page.getByTestId('move-red-1')).toBeVisible();
    await expect(page.getByTestId('move-black-1')).toBeVisible();
    await expect(page.getByTestId('move-red-2')).toBeVisible();
  });

  test('should display validation error on malformed PGN import', async () => {
    await xiangqi.goto();
    // Open PGN import modal
    await xiangqi.btnOpenImport.click();
    await expect(xiangqi.pgnModal).toBeVisible();

    // Fill corrupted FEN header with no valid moves
    await xiangqi.pgnTextarea.fill('[FEN "INVALID_CORRUPTED_FEN_123"]');
    await xiangqi.btnSubmitPgn.click();

    // Error banner should be displayed
    await expect(xiangqi.pgnErrorBanner).toBeVisible();
    await expect(xiangqi.pgnModal).toBeVisible();

    // Close modal cleanly via close button
    await xiangqi.pgnModalClose.click();
    await expect(xiangqi.pgnModal).not.toBeVisible();
  });
});
