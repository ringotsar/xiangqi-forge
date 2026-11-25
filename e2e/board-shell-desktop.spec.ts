/**
 * Verifies the desktop zero-scroll board shell (D11 / W-17): the board column and the
 * internally-scrollable right column stay inside `100dvh` in every game mode, the mobile
 * action bar is absent, and the desktop controls remain mounted.
 *
 * Runs in the `chromium-ui` project (Desktop Chrome).
 *
 * @packageDocumentation
 */

import { test, expect } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

test.describe('Desktop board shell (D11 / W-17)', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
  });

  test('keeps the analysis board shell zero-scroll with the right column mounted', async ({
    page,
  }) => {
    await expect(xiangqi.boardSvg).toBeVisible();
    // The desktop right column (move list, engine banner) is present on desktop.
    await expect(xiangqi.moveHistoryTable).toBeVisible();
    await expect(xiangqi.engineStatusBar).toHaveCount(0);
    await xiangqi.btnOpenEngineSettings.click();
    const toggle = page.getByTestId('settings-analysis-banner');
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await toggle.click();
    await page.keyboard.press('Escape');
    await expect(xiangqi.engineStatusBar).toBeVisible();
    await xiangqi.goto();
    await expect(xiangqi.engineStatusBar).toBeVisible();
    // The mobile-only action bar must not be mounted on desktop.
    await expect(page.getByTestId('mobile-action-bar')).toHaveCount(0);

    await xiangqi.expectNoViewportScroll();
  });

  test('keeps every game mode zero-scroll on desktop', async () => {
    const modes: Array<'humanVsBot' | 'humanVsHumanLocal' | 'botVsBot' | 'lab'> = [
      'humanVsBot',
      'humanVsHumanLocal',
      'botVsBot',
      'lab',
    ];

    for (const mode of modes) {
      // Return home between modes so no live game interrupts the switch.
      await xiangqi.gotoHome();
      await xiangqi.openModeFromHome(mode);
      if (await xiangqi.setupScreen.isVisible()) {
        const startBtn =
          mode === 'botVsBot'
            ? xiangqi.page.getByTestId('simulation-start')
            : mode === 'humanVsHumanLocal'
              ? xiangqi.humanVsHumanLocalStartBtn
              : xiangqi.soloStartBtn;
        await startBtn.click();
      }
      await expect(xiangqi.boardSvg).toBeVisible();
      await xiangqi.expectNoViewportScroll();
    }
  });

  test('the right column scrolls internally without expanding the document', async ({ page }) => {
    // Load a long memorable game so the move list genuinely overflows internally.
    await xiangqi.btnOpenDatabase.click();
    await expect(xiangqi.pgnModal).toBeVisible();
    await page.getByTestId('game-item-yang-vs-hu-1960').click();
    await xiangqi.btnLoadDatabaseGame.click();
    await expect(xiangqi.pgnModal).toBeHidden();
    await expect(xiangqi.boardSvg).toBeVisible();

    // The move list scrolls inside its own box while the page stays zero-scroll.
    const table = xiangqi.moveHistoryTable;
    await expect(table).toBeVisible();
    const scrolledInternally = await table.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollHeight > el.clientHeight && el.scrollTop > 0;
    });
    expect(scrolledInternally).toBe(true);
    await xiangqi.expectNoViewportScroll();
  });

  test('keeps board actions stable when changing view and sound in every language', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    for (const language of ['fr', 'en', 'de', 'es', 'ru', 'zh-CN', 'zh-TW', 'vi']) {
      await xiangqi.gotoHome();
      await page.getByTestId('language-selector-trigger').click();
      await page.getByTestId(`language-option-${language}`).click();
      await xiangqi.homeAnalysisBtn.click();
      await page.evaluate(() => document.fonts.ready);
      const flip = page.getByTestId('btn-flip-board');
      const sound = page.getByTestId('btn-toggle-sound');
      const controls = flip.locator('..');
      const geometry = () =>
        controls.evaluate((container) => {
          const origin = container.getBoundingClientRect();
          return Array.from(container.querySelectorAll('button'), (button) => {
            const rect = button.getBoundingClientRect();
            return {
              x: rect.x - origin.x,
              y: rect.y - origin.y,
              width: rect.width,
              height: rect.height,
              fits: button.scrollWidth <= button.clientWidth,
            };
          });
        });
      const initial = await geometry();
      expect(initial.every((button) => button.fits)).toBe(true);
      const view = await flip.getAttribute('data-view');
      const soundEnabled = await sound.getAttribute('data-sound-enabled');
      for (const button of [flip, sound, flip, sound]) {
        await button.focus();
        await page.keyboard.press('Enter');
        expect(await geometry(), language).toEqual(initial);
      }
      await expect(flip).toHaveAttribute('data-view', view ?? '');
      await expect(sound).toHaveAttribute('data-sound-enabled', soundEnabled ?? '');
      await xiangqi.expectNoViewportScroll();
    }
  });

  test('keeps the theme button stable when selecting a shorter or longer theme', async ({
    page,
  }) => {
    await page.evaluate(() => document.fonts.ready);
    const toolbar = page.getByTestId('btn-toggle-sound').locator('..');
    const themeButton = toolbar.getByRole('button', { name: /Thème :/ });
    const bounds = await themeButton.boundingBox();
    expect(bounds).not.toBeNull();
    for (const name of ['Jade Impérial', 'Classique Dynastique']) {
      await themeButton.click();
      const dialog = page.getByRole('dialog', { name: 'Thème du plateau et des pièces' });
      await dialog.getByRole('button', { name: new RegExp(name) }).focus();
      await page.keyboard.press('Enter');
      await dialog.getByRole('button', { name: 'Appliquer & Fermer' }).click();
      await expect(themeButton).toContainText(name);
      expect(await themeButton.boundingBox()).toEqual(bounds);
    }
  });
});
