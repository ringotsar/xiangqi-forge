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

  test('should open on the custom bot and its settings, then play a game against it', async ({
    page,
  }) => {
    await xiangqi.selectGameMode('lab');
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'lab');
    await expect(xiangqi.soloPanel).toBeVisible();

    // The opponent is the custom bot, with its settings; no bot to pick from
    const opponent = page.getByTestId('lab-opponent');
    await expect(opponent).toBeVisible();
    await expect(opponent).toContainText('Sur-Mesure');
    await expect(page.getByTestId('lab-opponent-multiPv')).toHaveText('4');
    await expect(page.getByTestId('lab-opponent-skillLevel')).toHaveText('12 / 20');
    await expect(page.getByTestId('solo-difficulty-easy')).toHaveCount(0);

    // Its settings open from here
    await page.getByTestId('lab-opponent-settings-btn').click();
    await expect(page.getByTestId('custom-difficulty-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('custom-difficulty-modal')).toHaveCount(0);

    // The board is hidden during setup and mounts cleanly when starting the game
    await expect(xiangqi.boardSvg).toHaveCount(0);

    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.setupScreen).toHaveCount(0);
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(page.getByTestId('sidebar-mode-lab')).toBeVisible();
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toBeVisible();

    // The custom bot answers
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });

    // The game belongs to the laboratory: leaving it asks first
    await xiangqi.selectGameMode('analysis');
    await expect(page.getByTestId('interrupt-game-modal')).toBeVisible();
    await expect(page.getByTestId('interrupt-game-modal')).toContainText('Laboratoire');
  });

  test('should show each analysis aid when its switch is on, and only then', async ({ page }) => {
    const aids = {
      evaluationBar: xiangqi.evaluationBar,
      bestMoveArrow: xiangqi.bestMoveArrow,
      evaluationGraph: xiangqi.evaluationGraph,
    };
    const names = Object.keys(aids) as (keyof typeof aids)[];
    const switchOf = (aid: keyof typeof aids) => page.getByTestId(`lab-aid-${aid}`);

    await xiangqi.selectGameMode('lab');
    await expect(page.getByTestId('lab-analysis')).toBeVisible();
    await expect(xiangqi.boardSvg).toHaveCount(0);

    // Every aid starts off on setup; starting the match shows the board with zero aids
    for (const aid of names) {
      await expect(switchOf(aid)).toHaveAttribute('aria-checked', 'false');
      await expect(aids[aid]).toHaveCount(0);
    }

    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();

    // One at a time on the board: the aid switched on shows, the others do not
    for (const aid of names) {
      await switchOf(aid).click();
      await expect(switchOf(aid)).toHaveAttribute('aria-checked', 'true');
      await expect(aids[aid]).toHaveCount(1);
      for (const other of names.filter((name) => name !== aid)) {
        await expect(aids[other]).toHaveCount(0);
      }
      await switchOf(aid).click();
      await expect(aids[aid]).toHaveCount(0);
    }

    // All available aids together, and they stay during the game
    for (const aid of names) await switchOf(aid).click();
    for (const aid of names) await expect(aids[aid]).toHaveCount(1);
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();
    await expect(xiangqi.engineStatusBar).toHaveCount(0);
    await expect(switchOf('evaluationBar')).toBeVisible();

    // An aid can be turned off while playing
    await switchOf('evaluationBar').click();
    await expect(xiangqi.evaluationBar).toHaveCount(0);
    await expect(xiangqi.evaluationGraph).toBeVisible();
  });

  test('should keep the aids out of a game against one of the bots, and find the switches as they were left', async ({
    page,
  }) => {
    // Pick initial aids on the Laboratory setup screen; they stay unmounted until play begins
    await xiangqi.selectGameMode('lab');
    await page.getByTestId('lab-aid-evaluationBar').click();
    await expect(page.getByTestId('lab-aid-engineBanner')).toHaveCount(0);
    await expect(xiangqi.boardSvg).toHaveCount(0);

    // Switch to humanVsBot and start a game: no analysis panel or aids appear
    await xiangqi.selectGameMode('humanVsBot');
    await expect(page.getByTestId('solo-difficulty-easy')).toBeVisible();
    await expect(page.getByTestId('lab-analysis')).toHaveCount(0);
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(page.getByTestId('lab-analysis')).toHaveCount(0);
    await expect(xiangqi.evaluationBar).toHaveCount(0);
    await expect(xiangqi.engineStatusBar).toHaveCount(0);

    // Switch back to Laboratory (confirming leave), verify switches kept their values and mount on Start
    await xiangqi.selectGameMode('lab');
    await page.getByTestId('interrupt-game-confirm-btn').click();
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'lab');
    await expect(page.getByTestId('lab-aid-evaluationBar')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('lab-aid-bestMoveArrow')).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.evaluationBar).toHaveCount(1);
    await expect(xiangqi.engineStatusBar).toHaveCount(0);
  });

  test('should open the analysis settings on the engine choice, the other settings folded', async ({
    page,
  }) => {
    const folded = ['multipv', 'depth', 'search-time', 'threads', 'hash'].map((name) =>
      page.getByTestId(`engine-setting-${name}`),
    );

    await xiangqi.selectGameMode('lab');
    await page.getByTestId('lab-analysis-settings-btn').click();
    await page.getByTestId('settings-analysis-engine').click();

    // The four engines to choose from, and nothing else to set
    for (const mode of ['fairy-stockfish-hce', 'fairy-stockfish-nnue', 'chessdb', 'custom-api']) {
      await expect(page.getByTestId(`engine-mode-${mode}`)).toBeVisible();
    }
    for (const setting of folded) await expect(setting).toBeHidden();
    await expect(page.getByTestId('engine-elo-estimation')).toBeHidden();

    // Expanding the settings must not push the engine choice or Apply outside the viewport.
    const dialog = page.getByTestId('engine-settings-dialog');
    const panel = dialog.locator(':scope > div');
    // The others are one click away
    await page.getByTestId('engine-advanced-settings-toggle').click();
    for (const setting of folded) await expect(setting).toBeVisible();
    await expect(page.getByTestId('engine-elo-estimation')).toBeVisible();
    const bounds = await panel.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.y).toBeGreaterThanOrEqual(0);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height);

    // Choosing an engine is enough: the laboratory then names it
    await page.getByTestId('engine-mode-fairy-stockfish-nnue').click();
    await xiangqi.btnApplyEngineSettings.click();
    await expect(page.getByTestId('lab-analysis-engine')).toHaveText('fairy-stockfish NNUE');

    // Same dialog from the sidebar once play starts, folded again
    await xiangqi.soloStartBtn.click();
    await expect(page.getByTestId('lab-analysis-engine')).toContainText('fairy-stockfish NNUE');
    await xiangqi.btnOpenEngineSettings.click();
    await page.getByTestId('settings-analysis-engine').click();
    await expect(page.getByTestId('engine-mode-fairy-stockfish-nnue')).toBeVisible();
    for (const setting of folded) await expect(setting).toBeHidden();
  });
});
