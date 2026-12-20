/**
 * Exercises configuring and playing a bot match, including its game-over flow.
 *
 * @packageDocumentation
 */

import { test, expect } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('Human vs bot E2E', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
  });

  test('should open human-vs-bot panel and configure game options', async ({ page }) => {
    // Switch to human-vs-bot mode (opens the setup screen with a desktop preview board)
    await xiangqi.selectGameMode('humanVsBot');
    await expect(xiangqi.setupScreen).toBeVisible();
    await expect(xiangqi.soloPanel).toBeVisible();
    await expect(xiangqi.boardArea).toHaveCount(0);
    await expect(xiangqi.setupBoardPreview).toBeVisible();

    // Four bots to pick from; the custom bot and its settings are the laboratory's
    await expect(page.locator('[data-testid^="solo-difficulty-"]')).toHaveCount(4);
    await expect(page.getByTestId('solo-difficulty-custom')).toHaveCount(0);
    await expect(page.getByTestId('lab-opponent-settings-btn')).toHaveCount(0);

    // Select Red side
    const redSideBtn = page.getByTestId('solo-side-red');
    await redSideBtn.click();

    // Select Easy difficulty
    const easyDiffBtn = page.getByTestId('solo-difficulty-easy');
    await easyDiffBtn.click();
    await expect(easyDiffBtn).toHaveAttribute('aria-pressed', 'true');

    // Launching the game reveals the board; Resign and Draw stay disabled before the first ply
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.setupScreen).toHaveCount(0);
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(xiangqi.soloResignBtn).toBeDisabled();
    await expect(xiangqi.soloDrawBtn).toBeDisabled();
  });

  test('should handle resigning against the bot and show Game Over modal', async ({ page }) => {
    // Switch to human-vs-bot mode
    await xiangqi.selectGameMode('humanVsBot');

    // Click Start Game
    await xiangqi.soloStartBtn.click();

    // Play a human move so game is in progress
    await xiangqi.playMove(1, 2, 4, 2);

    // Resign button should now be enabled
    await expect(xiangqi.soloResignBtn).toBeEnabled({ timeout: 10_000 });

    // Resign match: the question comes first, and only the answer ends the game
    await xiangqi.soloResignBtn.click();
    await expect(xiangqi.resignConfirmModal).toBeVisible();
    await expect(xiangqi.gameOverModal).toHaveCount(0);
    await xiangqi.confirmResign();

    // Game Over modal should be displayed with bot declared winner on resignation
    await expect(xiangqi.gameOverModal).toBeVisible();
    await expect(xiangqi.gameOverModal).toHaveAttribute('data-winner', 'bot');
    await expect(xiangqi.gameOverModal).toHaveAttribute('data-reason', 'resignation');
    await expect(xiangqi.gameOverTitle).toBeVisible();

    // Close Game Over modal
    const closeBtn = page.getByTestId('game-over-close-btn');
    await closeBtn.click();
    await expect(xiangqi.gameOverModal).not.toBeVisible();
  });

  test('cancelling the resignation keeps the match and its clock', async () => {
    await xiangqi.selectGameMode('humanVsBot');
    await xiangqi.soloStartBtn.click();
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(xiangqi.soloResignBtn).toBeEnabled({ timeout: 10_000 });

    await xiangqi.soloResignBtn.click();
    await expect(xiangqi.resignConfirmModal).toBeVisible();
    await xiangqi.resignConfirmCancelBtn.click();

    // The question is gone, nothing ended, and the match is still there to play.
    await expect(xiangqi.resignConfirmModal).toHaveCount(0);
    await expect(xiangqi.gameOverModal).toHaveCount(0);
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(xiangqi.soloResignBtn).toBeEnabled();
  });

  test('mutes and unmutes from the keyboard on the board', async ({ page }) => {
    await xiangqi.selectGameMode('humanVsBot');
    await xiangqi.soloStartBtn.click();

    const sound = page.getByTestId('btn-toggle-sound');
    const muted = (await sound.getAttribute('data-sound-enabled')) !== 'true';
    await page.keyboard.press('m');
    await expect(sound).toHaveAttribute('data-sound-enabled', muted ? 'true' : 'false');
    await page.keyboard.press('m');
    await expect(sound).toHaveAttribute('data-sound-enabled', muted ? 'false' : 'true');
  });

  test('should play human move and trigger bot response in human-vs-bot', async ({ page }) => {
    // Switch to human-vs-bot mode
    await xiangqi.selectGameMode('humanVsBot');

    // Select Easy difficulty for fastest search response
    const easyDiffBtn = page.getByTestId('solo-difficulty-easy');
    await easyDiffBtn.click();

    // Start game
    await xiangqi.soloStartBtn.click();

    // Play human move (Red Central Cannon: 1,2 -> 4,2)
    await xiangqi.playMove(1, 2, 4, 2);

    // Verify human move is registered
    const moveRed1 = page.getByTestId('move-red-1');
    await expect(moveRed1).toBeVisible();

    // Wait for Black bot response move (timeout 15s to allow Web Worker / fallback engine evaluation)
    const moveBlack1 = page.getByTestId('move-black-1');
    await expect(moveBlack1).toBeVisible({ timeout: 15_000 });
  });
});
