/**
 * Verifies Xiangqi rule enforcement and the board highlights presented during interaction.
 *
 * @packageDocumentation
 */

import { test, expect } from './support/fixtures';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('Xiangqi Rules & Visual Highlights E2E', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(({ page }) => {
    xiangqi = new XiangqiPage(page);
  });

  test('should display selection ring and legal destination targets when clicking a piece', async ({
    page,
  }) => {
    // Switch to local human-vs-human mode and launch the match from setup
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await xiangqi.humanVsHumanLocalStartBtn.click();

    // Select Red Central Cannon at col 1, row 2
    await xiangqi.clickIntersection(1, 2);

    // Green selection halo should appear
    await expect(xiangqi.selectedSquareHighlight).toBeVisible();

    // Legal destinations should be displayed (e.g. translation to Central Cannon at col 4, row 2)
    const targetCentralCannon = page.getByTestId('legal-target-4-2');
    await expect(targetCentralCannon).toBeVisible();

    // Legal vertical move backwards to empty col 1, row 1
    const targetRow1 = page.getByTestId('legal-target-1-1');
    await expect(targetRow1).toBeVisible();

    // Deselect by clicking another square that isn't a valid move (e.g. empty non-target intersection)
    await xiangqi.clickIntersection(0, 0); // Click Red Rook at (0,0) switches selection to Rook
    await expect(xiangqi.selectedSquareHighlight).toBeVisible();
  });

  test('should reject illegal moves (Pawn moving backwards or Elephant crossing river)', async ({
    page,
  }) => {
    // Switch to local human-vs-human mode and launch the match from setup
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await xiangqi.humanVsHumanLocalStartBtn.click();

    // 1. Try to move Red Pawn at (0, 3) backwards to (0, 2)
    await xiangqi.clickIntersection(0, 3);
    await xiangqi.clickIntersection(0, 2);

    // No move should be registered in the move history
    await expect(page.getByTestId('move-red-1')).not.toBeVisible();

    // 2. Try to move Red Elephant at (2, 0) across the river to (2, 5)
    await xiangqi.clickIntersection(2, 0);
    await xiangqi.clickIntersection(2, 5);

    // Still no move registered
    await expect(page.getByTestId('move-red-1')).not.toBeVisible();
  });

  test('should enforce King Palace restrictions', async ({ page }) => {
    // Switch to local human-vs-human mode and launch the match from setup
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await xiangqi.humanVsHumanLocalStartBtn.click();

    // Click Red General / King at (4, 0)
    await xiangqi.clickIntersection(4, 0);
    await expect(xiangqi.selectedSquareHighlight).toBeVisible();

    // Destination target forward inside the palace (4, 1) should be legal
    const targetInsidePalace = page.getByTestId('legal-target-4-1');
    await expect(targetInsidePalace).toBeVisible();

    // Square outside palace (2, 0) must NOT be a legal target
    const targetOutsidePalace = page.getByTestId('legal-target-2-0');
    await expect(targetOutsidePalace).not.toBeVisible();

    // Attempt illegal move outside palace
    await xiangqi.clickIntersection(2, 0);
    await expect(page.getByTestId('move-red-1')).not.toBeVisible();
  });

  test('should display visual warning aura when a King is in check', async ({ page }) => {
    await xiangqi.goto();
    // Import position where Red Rook delivers direct check to Black King
    await xiangqi.btnOpenImport.click();

    const checkPgn = `[Event "Direct Check Test"]
[Site "Xiangqi Forge"]
[Date "2026.11.07"]
[Red "Rouge"]
[Black "Noir"]
[Result "*"]
[FEN "4k4/9/9/9/9/9/9/9/4R4/4K4 w - - 0 1"]

1. R5+7 *`;

    await xiangqi.pgnTextarea.fill(checkPgn);
    await xiangqi.btnSubmitPgn.click();
    await expect(xiangqi.pgnModal).not.toBeVisible();

    // Advance to move 1 (where Red Rook delivers check on col 4, row 8)
    await xiangqi.btnNextMove.click();
    await expect(page.getByTestId('move-red-1')).toBeVisible();

    // Warning aura for king in check should be visible
    await expect(xiangqi.kingInCheckWarning).toBeVisible();
  });
});
