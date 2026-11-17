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
    await expect(page.getByTestId('sidebar-mode-lab')).toBeVisible();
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

    // Nothing can be played before the game is started
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');

    await xiangqi.soloStartBtn.click();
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
      engineBanner: xiangqi.engineStatusBar,
    };
    const names = Object.keys(aids) as (keyof typeof aids)[];
    const switchOf = (aid: keyof typeof aids) => page.getByTestId(`lab-aid-${aid}`);

    await xiangqi.selectGameMode('lab');
    await expect(page.getByTestId('lab-analysis')).toBeVisible();

    // Every aid is off to begin with
    for (const aid of names) {
      await expect(switchOf(aid)).toHaveAttribute('aria-checked', 'false');
      await expect(aids[aid]).toHaveCount(0);
    }

    // One at a time: the aid switched on shows, the others do not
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

    // All four together, and they stay during the game
    for (const aid of names) await switchOf(aid).click();
    for (const aid of names) await expect(aids[aid]).toHaveCount(1);
    await xiangqi.soloStartBtn.click();
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();
    await expect(xiangqi.engineStatusBar).toBeVisible();
    await expect(switchOf('evaluationBar')).toBeVisible();

    // An aid can be turned off while playing
    await switchOf('evaluationBar').click();
    await expect(xiangqi.evaluationBar).toHaveCount(0);
    await expect(xiangqi.evaluationGraph).toBeVisible();
  });

  test('should keep the aids out of a game against one of the bots, and find the switches as they were left', async ({
    page,
  }) => {
    await xiangqi.selectGameMode('lab');
    await page.getByTestId('lab-aid-evaluationBar').click();
    await page.getByTestId('lab-aid-engineBanner').click();
    await expect(xiangqi.evaluationBar).toHaveCount(1);
    await expect(xiangqi.engineStatusBar).toHaveCount(1);

    await xiangqi.selectGameMode('humanVsBot');
    await expect(page.getByTestId('solo-difficulty-easy')).toBeVisible();
    await expect(page.getByTestId('lab-analysis')).toHaveCount(0);
    await expect(xiangqi.evaluationBar).toHaveCount(0);
    await expect(xiangqi.engineStatusBar).toHaveCount(0);

    await xiangqi.selectGameMode('lab');
    await expect(page.getByTestId('lab-aid-evaluationBar')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('lab-aid-bestMoveArrow')).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await expect(xiangqi.evaluationBar).toHaveCount(1);
    await expect(xiangqi.engineStatusBar).toHaveCount(1);
  });

  test('should open the analysis settings on the engine choice, the other settings folded', async ({
    page,
  }) => {
    const folded = ['multipv', 'depth', 'search-time', 'threads', 'hash'].map((name) =>
      page.getByTestId(`engine-setting-${name}`),
    );

    await xiangqi.selectGameMode('lab');
    await page.getByTestId('lab-analysis-settings-btn').click();

    // The four engines to choose from, and nothing else to set
    for (const mode of ['fairy-hce', 'fairy-nnue', 'chessdb', 'custom-api']) {
      await expect(page.getByTestId(`engine-mode-${mode}`)).toBeVisible();
    }
    for (const setting of folded) await expect(setting).toBeHidden();
    await expect(page.getByTestId('engine-elo-estimation')).toBeHidden();

    // The others are one click away
    await page.getByTestId('engine-advanced-settings-toggle').click();
    for (const setting of folded) await expect(setting).toBeVisible();
    await expect(page.getByTestId('engine-elo-estimation')).toBeVisible();

    // Choosing an engine is enough: the laboratory then names it
    await page.getByTestId('engine-mode-fairy-nnue').click();
    await xiangqi.btnApplyEngineSettings.click();
    await expect(page.getByTestId('lab-analysis-engine')).toHaveText('Fairy-Stockfish NNUE');

    // Same dialog from the sidebar, folded again
    await xiangqi.btnOpenEngineSettings.click();
    await expect(page.getByTestId('engine-mode-fairy-nnue')).toBeVisible();
    for (const setting of folded) await expect(setting).toBeHidden();
  });
});
