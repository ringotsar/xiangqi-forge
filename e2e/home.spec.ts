/**
 * End-to-end coverage for the dedicated zero-scroll landing screen (roadmap D11 / W-15):
 * initial home boot, deferred WASM worker activation, zero-scroll invariant, mode and
 * PGN routing, quick preferences, and live-game Return-to-Home protection.
 *
 * @packageDocumentation
 */

import { expect, test } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

declare global {
  interface Window {
    __xfSpawnedWorkers?: string[];
  }
}

test.describe('Home screen (D11 / W-15)', () => {
  test('applies the interface and monospaced fonts across home, setup, and board', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await page.evaluate(() => document.fonts.ready);
    await expect(xiangqi.homePlayBotBtn).toHaveCSS('font-family', /^"?Outfit"?,/);

    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await expect(xiangqi.setupScreen).toHaveCSS('font-family', /^"?Outfit"?,/);
    await expect(page.getByTestId('active-time-control')).toHaveCSS(
      'font-family',
      /^"?JetBrains Mono"?,/,
    );
    await page.getByLabel('Cadence de la prochaine partie').selectOption('blitz');
    await xiangqi.humanVsHumanLocalStartBtn.click();
    await expect(xiangqi.boardArea).toHaveCSS('font-family', /^"?Outfit"?,/);
    await expect(xiangqi.clock('red')).toHaveCSS('font-family', /^"?JetBrains Mono"?,/);
  });

  test('boots on a zero-scroll Home screen and defers WASM worker creation until leaving Home', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const spawned: string[] = [];
      window.__xfSpawnedWorkers = spawned;
      const NativeWorker = window.Worker;
      window.Worker = new Proxy(NativeWorker, {
        construct(target, args: [string | URL, WorkerOptions?], newTarget) {
          spawned.push(String(args[0]));
          return Reflect.construct(target, args, newTarget) as Worker;
        },
      });
    });

    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await xiangqi.expectNoViewportScroll();
    await expect(xiangqi.boardSvg).toHaveCount(0);

    // Give any stray post-mount timers a chance to fire — still zero workers on Home.
    await page.waitForTimeout(300);
    const workersOnHome = await page.evaluate(() => window.__xfSpawnedWorkers ?? []);
    expect(workersOnHome, 'no engine worker should spawn on the Home screen').toEqual([]);

    // Entering Analysis reveals the board and starts the analysis worker.
    await xiangqi.homeAnalysisBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => (window.__xfSpawnedWorkers ?? []).length))
      .toBeGreaterThan(0);

    // Returning to Home hides the board and restores the zero-scroll hub.
    await xiangqi.sidebarGoHomeBtn.click();
    await expect(xiangqi.homeScreen).toBeVisible();
    await xiangqi.expectNoViewportScroll();
  });

  test('routes primary buttons, More sheet entries, and PGN library back and forth cleanly', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();

    // Primary 1: Play vs Bot -> boardless setup -> back home
    await xiangqi.homePlayBotBtn.click();
    await expect(xiangqi.setupScreen).toBeVisible();
    await expect(xiangqi.soloPanel).toBeVisible();
    await expect(xiangqi.boardSvg).toHaveCount(0);
    await xiangqi.setupBackHomeBtn.click();
    await expect(xiangqi.homeScreen).toBeVisible();

    // Primary 2: Laboratory -> boardless setup -> back home
    await xiangqi.homeLabBtn.click();
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'lab');
    await expect(xiangqi.boardSvg).toHaveCount(0);
    await xiangqi.setupBackHomeBtn.click();
    await expect(xiangqi.homeScreen).toBeVisible();

    // More -> Local 2-Player: boardless setup -> start match -> Return-to-Home guarded by modal
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await expect(xiangqi.setupScreen).toBeVisible();
    await expect(xiangqi.humanVsHumanLocalPanel).toBeVisible();
    await expect(xiangqi.boardSvg).toHaveCount(0);
    await xiangqi.humanVsHumanLocalStartBtn.click();
    await xiangqi.sidebarGoHomeBtn.click();
    await expect(page.getByTestId('interrupt-game-target-badge')).toBeVisible();
    await page.getByTestId('interrupt-game-cancel-btn').click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await xiangqi.sidebarGoHomeBtn.click();
    await page.getByTestId('interrupt-game-confirm-btn').click();
    await expect(xiangqi.homeScreen).toBeVisible();

    // More -> Famous games: canceling stays on Home; loading opens Analysis
    await xiangqi.homeMoreBtn.click();
    await expect(xiangqi.homeMoreModal).toBeVisible();
    await xiangqi.homeMoreDatabaseBtn.click();
    await expect(xiangqi.pgnModal).toBeVisible();
    await xiangqi.pgnModalClose.click();
    await expect(xiangqi.homeScreen).toBeVisible();

    await xiangqi.homeMoreBtn.click();
    await xiangqi.homeMoreDatabaseBtn.click();
    await xiangqi.btnLoadDatabaseGame.first().click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(xiangqi.homeScreen).toBeHidden();
  });

  test('persists quick preference changes initiated from Home', async ({ page }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();

    // Switch language to English and enable dark mode on Home
    await page.getByTestId('language-selector-trigger').click();
    await page.getByTestId('language-option-en').click();
    await expect(xiangqi.homePlayBotBtn).toContainText('Play vs Bot');

    await page.getByTestId('dark-mode-toggle').click();
    await page.getByTestId('theme-option-dark').click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // License modal opens cleanly over Home and closes on Escape
    await xiangqi.homeMoreBtn.click();
    await xiangqi.homeLicenseBtn.click();
    await expect(xiangqi.licenseModal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(xiangqi.licenseModal).toBeHidden();
    await expect(xiangqi.homeScreen).toBeVisible();
  });

  test('selects localized themes with the keyboard and keeps the choice after reload', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    const trigger = page.getByTestId('dark-mode-toggle');
    const chevron = trigger.getByTestId('theme-selector-chevron');
    await expect(chevron).toHaveCSS('transition-duration', '0.2s');
    await expect(chevron).toHaveCSS('rotate', 'none');
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(chevron).toHaveCSS('rotate', '180deg');
    const list = page.getByRole('listbox', { name: 'Choisir le thème' });
    await expect(list).toBeFocused();
    await expect(list.getByRole('option')).toHaveText(['Système', 'Clair', 'Sombre']);
    await expect(page.getByTestId('theme-option-system')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(chevron).toHaveCSS('rotate', 'none');
    await expect(trigger).toBeFocused();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await trigger.click();
    await expect(page.getByTestId('theme-option-dark')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(list).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await trigger.click();
    const playButton = await xiangqi.homePlayBotBtn.boundingBox();
    expect(playButton).not.toBeNull();
    if (!playButton) throw new Error('Home action has no bounding box');
    await page.mouse.click(
      playButton.x + playButton.width / 2,
      playButton.y + playButton.height / 2,
    );
    await expect(list).toHaveCount(0);
    await expect(xiangqi.homeScreen).toBeVisible();
    await expect(xiangqi.setupScreen).toHaveCount(0);
  });
});
