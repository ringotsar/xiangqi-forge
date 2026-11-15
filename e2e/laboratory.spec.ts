/**
 * Exercises the laboratory: a game against the custom bot, set by the player.
 *
 * @packageDocumentation
 */

import { test, expect } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('Laboratory E2E', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
  });

  test('should open on the custom bot and its settings, then play a game against it', async ({ page }) => {
    await xiangqi.selectGameMode('lab');
    await expect(page.getByTestId('sidebar-mode-lab')).toBeVisible();
    await expect(xiangqi.pvePanel).toBeVisible();

    // The opponent is the custom bot, with its settings; no bot to pick from
    const opponent = page.getByTestId('lab-opponent');
    await expect(opponent).toBeVisible();
    await expect(opponent).toContainText('Sur-Mesure');
    await expect(page.getByTestId('lab-opponent-multiPv')).toHaveText('4');
    await expect(page.getByTestId('lab-opponent-skillLevel')).toHaveText('12 / 20');
    await expect(page.getByTestId('pve-diff-easy')).toHaveCount(0);

    // Its settings open from here
    await page.getByTestId('lab-opponent-settings-btn').click();
    await expect(page.getByTestId('custom-difficulty-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('custom-difficulty-modal')).toHaveCount(0);

    // Nothing can be played before the game is started
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');

    await xiangqi.pveStartBtn.click();
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toBeVisible();

    // The custom bot answers
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });

    // The game belongs to the laboratory: leaving it asks first
    await xiangqi.selectGameMode('analysis');
    await expect(page.getByTestId('interrupt-game-modal')).toBeVisible();
    await expect(page.getByTestId('interrupt-game-modal')).toContainText('Laboratoire');
  });
});
