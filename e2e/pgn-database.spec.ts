/**
 * Exercises historical-game browsing and PGN import through the application interface.
 *
 * @packageDocumentation
 */

import { test, expect } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('PGN Database & Import E2E', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
  });

  test('should open database modal and load a memorable historical game', async ({ page }) => {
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
