/**
 * Exercises board rendering, move-history navigation, board orientation, and local gameplay in Chromium.
 *
 * @packageDocumentation
 */

import { test, expect } from './support/fixtures';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('Xiangqi Board & Gameplay E2E', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(({ page }) => {
    xiangqi = new XiangqiPage(page);
  });

  test('should render the Xiangqi board with 32 pieces and board grid', async ({ page }) => {
    await xiangqi.goto();
    await expect(xiangqi.boardSvg).toBeVisible();

    // Check that red king / general piece is rendered on board
    const redKing = page.locator('[data-testid="piece-red-k"]');
    await expect(redKing).toBeVisible();

    // Check that black king / general piece is rendered on board
    const blackKing = page.locator('[data-testid="piece-black-k"]');
    await expect(blackKing).toBeVisible();

    // Check all clickable intersection targets are present (9 cols x 10 rows = 90 intersections)
    const intersections = page.locator('circle[data-testid^="intersection-"]');
    await expect(intersections).toHaveCount(90);
  });

  test('should navigate move history in Analysis mode', async ({ page }) => {
    await xiangqi.goto();
    // Check initial move history table
    await expect(xiangqi.moveHistoryTable).toBeVisible();

    // Click Next Move button
    await expect(xiangqi.btnNextMove).toBeEnabled();
    await xiangqi.btnNextMove.click();

    // Verify first move pair row exists and red move is active
    const firstMoveRed = page.getByTestId('move-red-1');
    await expect(firstMoveRed).toBeVisible();

    // Jump to last move
    await xiangqi.btnLastMove.click();
    await expect(xiangqi.btnNextMove).toBeDisabled();
    await expect(xiangqi.btnPrevMove).toBeEnabled();

    // Jump back to starting position
    await xiangqi.btnFirstMove.click();
    await expect(xiangqi.btnPrevMove).toBeDisabled();
    await expect(xiangqi.btnNextMove).toBeEnabled();
  });

  test('should flip board perspective when clicking flip button', async () => {
    await xiangqi.goto();
    const flipBtn = xiangqi.btnFlipBoard;
    await expect(flipBtn).toBeVisible();

    // Initial perspective: Red view
    await expect(flipBtn).toHaveAttribute('data-view', 'red');
    await expect(flipBtn).toHaveAttribute('data-flipped', 'false');

    // Click flip button: switches to Black view
    await flipBtn.click();
    await expect(flipBtn).toHaveAttribute('data-view', 'black');
    await expect(flipBtn).toHaveAttribute('data-flipped', 'true');

    // Flip back: returns to Red view
    await flipBtn.click();
    await expect(flipBtn).toHaveAttribute('data-view', 'red');
    await expect(flipBtn).toHaveAttribute('data-flipped', 'false');
  });

  test('should show the perspective switch in bot-vs-bot mode', async () => {
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('botVsBot');
    await xiangqi.page.getByTestId('simulation-start').click();
    await expect(xiangqi.btnFlipBoard).toBeVisible();
  });

  test('should drag a cannon with a magnetic preview and play the move once', async ({ page }) => {
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await xiangqi.humanVsHumanLocalStartBtn.click();

    const from = await xiangqi.getIntersection(1, 2).boundingBox();
    const to = await xiangqi.getIntersection(4, 2).boundingBox();
    if (!from || !to) throw new Error('Cannon drag intersections are not visible');

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await expect(page.getByTestId('suspended-drag-piece')).toBeVisible();
    await expect(page.getByTestId('magnetic-target-legal')).toBeVisible();

    await page.mouse.up();
    await expect(page.getByTestId('suspended-drag-piece')).not.toBeVisible();
    await expect(page.getByTestId('move-red-1')).toBeVisible();
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '1');
  });

  test('should play interactive moves in local human-vs-human mode', async ({ page }) => {
    // Switch to local human-vs-human mode and launch the match from setup
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await xiangqi.humanVsHumanLocalStartBtn.click();
    await expect(xiangqi.btnFlipBoard).toBeHidden();

    // In fresh local human-vs-human game, Red starts.
    // Red Central Cannon move: from (col 1, row 2) to (col 4, row 2)
    await xiangqi.playMove(1, 2, 4, 2);

    // Verify move appears in the move history
    const moveRed1 = page.getByTestId('move-red-1');
    await expect(moveRed1).toBeVisible();

    // Now Black's turn: Horse from (col 1, row 9) to (col 2, row 7)
    await xiangqi.playMove(1, 9, 2, 7);

    // Verify Black move appears
    const moveBlack1 = page.getByTestId('move-black-1');
    await expect(moveBlack1).toBeVisible();

    // Test Undo button: undo last move (Black's move)
    const undoBtn = page.getByTestId('btn-undo-move');
    await expect(undoBtn).toBeEnabled();
    await undoBtn.click();

    // Black's move should be undone
    await expect(page.getByTestId('move-black-1')).not.toBeVisible();
    await expect(moveRed1).toBeVisible();
  });
});
