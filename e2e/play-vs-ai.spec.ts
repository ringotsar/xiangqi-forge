/**
 * Exercises configuring and playing an AI match, including its game-over flow.
 *
 * @packageDocumentation
 */

import { test, expect } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('Play vs AI (PvE) E2E', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
  });

  test('should open PvE panel and configure game options', async ({ page }) => {
    // Switch to PvE mode
    await xiangqi.selectGameMode('pve');
    await expect(xiangqi.pvePanel).toBeVisible();

    // Four bots to pick from; the custom bot and its settings are the laboratory's
    await expect(page.locator('[data-testid^="pve-diff-"]')).toHaveCount(4);
    await expect(page.getByTestId('pve-diff-custom')).toHaveCount(0);
    await expect(page.getByTestId('lab-opponent-settings-btn')).toHaveCount(0);

    // Select Red side
    const redSideBtn = page.getByTestId('pve-side-red');
    await redSideBtn.click();

    // Select Easy difficulty
    const easyDiffBtn = page.getByTestId('pve-diff-easy');
    await easyDiffBtn.click();
    await expect(easyDiffBtn).toHaveClass(/bg-amber-500/);

    // Resign and Draw buttons are disabled before the game starts
    await expect(xiangqi.pveResignBtn).toBeDisabled();
    await expect(xiangqi.pveDrawBtn).toBeDisabled();
  });

  test('should handle resigning against AI and show Game Over modal', async ({ page }) => {
    // Switch to PvE mode
    await xiangqi.selectGameMode('pve');

    // Click Start Game
    await xiangqi.pveStartBtn.click();

    // Play a human move so game is in progress
    await xiangqi.playMove(1, 2, 4, 2);

    // Resign button should now be enabled
    await expect(xiangqi.pveResignBtn).toBeEnabled({ timeout: 10_000 });

    // Resign match
    await xiangqi.pveResignBtn.click();

    // Game Over modal should be displayed with AI declared winner on resignation
    await expect(xiangqi.gameOverModal).toBeVisible();
    await expect(xiangqi.gameOverModal).toHaveAttribute('data-winner', 'ai');
    await expect(xiangqi.gameOverModal).toHaveAttribute('data-reason', 'resignation');
    await expect(xiangqi.gameOverTitle).toBeVisible();

    // Close Game Over modal
    const closeBtn = page.getByTestId('game-over-close-btn');
    await closeBtn.click();
    await expect(xiangqi.gameOverModal).not.toBeVisible();
  });

  test('should play human move and trigger AI response in PvE', async ({ page }) => {
    // Switch to PvE mode
    await xiangqi.selectGameMode('pve');

    // Select Easy difficulty for fastest search response
    const easyDiffBtn = page.getByTestId('pve-diff-easy');
    await easyDiffBtn.click();

    // Start game
    await xiangqi.pveStartBtn.click();

    // Play human move (Red Central Cannon: 1,2 -> 4,2)
    await xiangqi.playMove(1, 2, 4, 2);

    // Verify human move is registered
    const moveRed1 = page.getByTestId('move-red-1');
    await expect(moveRed1).toBeVisible();

    // Wait for Black AI response move (timeout 15s to allow Web Worker / fallback engine evaluation)
    const moveBlack1 = page.getByTestId('move-black-1');
    await expect(moveBlack1).toBeVisible({ timeout: 15_000 });
  });
});
