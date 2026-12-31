/**
 * Verifies the desktop zero-scroll board shell (D11 / W-17): the board column and the
 * internally-scrollable right column stay inside `100dvh` in every game mode, the mobile
 * action bar is absent, and the desktop controls remain mounted.
 *
 * Runs in the `chromium-ui` project (Desktop Chrome).
 *
 * @packageDocumentation
 */

import { test, expect } from './support/fixtures';
import {
  E2E_LANGUAGE_BATCHES,
  REPRESENTATIVE_KEYBOARD_LANGUAGES,
  setViewportAndWait,
  XiangqiPage,
} from './pages/XiangqiPage';

test.describe('Desktop board shell (D11 / W-17)', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(({ page }) => {
    xiangqi = new XiangqiPage(page);
  });

  test('keeps the analysis board shell zero-scroll with the right column mounted', async ({
    page,
  }) => {
    await xiangqi.goto();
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
        if (mode === 'humanVsBot') await xiangqi.soloContinueBtn.click();
        await startBtn.click();
      }
      await expect(xiangqi.boardSvg).toBeVisible();
      await xiangqi.expectNoViewportScroll();
    }
  });

  test('the right column scrolls internally without expanding the document', async ({ page }) => {
    await xiangqi.goto();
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

  test.describe('Layout stability across languages', () => {
    test.use({ reducedMotion: 'reduce' });

    for (const [batchIndex, languages] of E2E_LANGUAGE_BATCHES.entries()) {
      test(`keeps board actions stable when changing view and sound (batch ${batchIndex + 1})`, async ({
        page,
      }) => {
        test.setTimeout(90_000);
        await xiangqi.goto();
        for (const language of languages) {
          await test.step(language, async () => {
            await xiangqi.btnOpenEngineSettings.click();
            await xiangqi.selectLanguage(language, xiangqi.generalSettingsDialog);
            await page.keyboard.press('Escape');
            await expect(xiangqi.generalSettingsDialog).toHaveCount(0);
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
            if (REPRESENTATIVE_KEYBOARD_LANGUAGES.has(language)) {
              const view = await flip.getAttribute('data-view');
              const soundEnabled = await sound.getAttribute('data-sound-enabled');
              for (const button of [flip, sound, flip, sound]) {
                await button.focus();
                await page.keyboard.press('Enter');
                expect(await geometry(), language).toEqual(initial);
              }
              await expect(flip).toHaveAttribute('data-view', view ?? '');
              await expect(sound).toHaveAttribute('data-sound-enabled', soundEnabled ?? '');
            }
            await xiangqi.expectNoViewportScroll();
          });
        }
      });
    }
  });

  test('keeps the theme button stable when selecting a shorter or longer theme', async ({
    page,
  }) => {
    await xiangqi.goto();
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

  // Representative wide-desktop subset (FR/EN baselines, Cyrillic RU, and both
  // REPRESENTATIVE_KEYBOARD_LANGUAGES: DE and zh-CN). All 8 languages remain
  // exercised on the tighter 390px and 320px viewports where overflow is stricter.
  const desktopLanguages: ReadonlySet<string> = new Set(['fr', 'en', 'de', 'ru', 'zh-CN']);

  test.describe('Appearance layout stability across languages', () => {
    test.use({ reducedMotion: 'reduce' });

    for (const [batchIndex, languages] of E2E_LANGUAGE_BATCHES.entries()) {
      test(`keeps appearance actions stable when selecting a preset (batch ${batchIndex + 1})`, async ({
        page,
      }) => {
        test.setTimeout(120_000);
        await xiangqi.gotoHome();
        for (const language of languages) {
          const reopenAtMobile = REPRESENTATIVE_KEYBOARD_LANGUAGES.has(language);
          const openAppearanceSettings = async () => {
            await xiangqi.homeMoreBtn.click();
            await xiangqi.homeSettingsBtn.click();
            await page.getByTestId('settings-appearance').click();
            await expect(xiangqi.themeFooter).toBeVisible();
          };
          await setViewportAndWait(page, { width: 1280, height: 844 });
          await xiangqi.selectLanguage(language);
          await openAppearanceSettings();

          const viewports = desktopLanguages.has(language)
            ? [
                { width: 1280, height: 844 },
                { width: 390, height: 844 },
                { width: 320, height: 568 },
              ]
            : [
                { width: 390, height: 844 },
                { width: 320, height: 568 },
              ];
          const exerciseKeyboard = REPRESENTATIVE_KEYBOARD_LANGUAGES.has(language);

          for (const viewport of viewports) {
            await test.step(`${language} at ${viewport.width}px`, async () => {
              if (reopenAtMobile && viewport.width === 390) {
                await page.keyboard.press('Escape');
                await expect(xiangqi.themeDialog).toHaveCount(0);
                await setViewportAndWait(page, viewport);
                await openAppearanceSettings();
              } else {
                await setViewportAndWait(page, viewport);
              }
              await xiangqi.themeCategory('chinese').click();

              const footer = xiangqi.themeFooter;
              const presets = xiangqi.themePresets();
              const status = xiangqi.themeFooterStatus;
              const geometry = () =>
                footer.evaluate((element) => {
                  const origin = element.getBoundingClientRect();
                  return {
                    height: origin.height,
                    textFits: Array.from(
                      element.querySelectorAll(
                        '[data-testid="theme-footer-status"], [data-testid="theme-footer-details"]',
                      ),
                      (text) =>
                        text.scrollWidth <= text.clientWidth &&
                        text.scrollHeight <= text.clientHeight,
                    ).every(Boolean),
                    controls: Array.from(element.querySelectorAll('button'), (button) => {
                      const rect = button.getBoundingClientRect();
                      return {
                        x: rect.x - origin.x,
                        y: rect.y - origin.y,
                        pageX: rect.x,
                        pageY: rect.y,
                        width: rect.width,
                        height: rect.height,
                        fits:
                          rect.left >= 0 &&
                          rect.right <= window.innerWidth &&
                          rect.top >= 0 &&
                          rect.bottom <= window.innerHeight,
                      };
                    }),
                  };
                });
              const initial = await geometry();
              expect(initial.controls).toHaveLength(2);
              expect(initial.controls.every((control) => control.fits)).toBe(true);
              expect(initial.textFits).toBe(true);
              await expect(presets).toHaveCount(5);

              if (exerciseKeyboard) {
                for (const index of [1, 2, 3, 4, 0]) {
                  const preset = presets.nth(index);
                  const name = await preset.getByRole('heading', { level: 3 }).innerText();
                  await preset.focus();
                  await page.keyboard.press('Enter');
                  await expect(status).toHaveText(name);
                  expect(await geometry(), `${language}: ${name}`).toEqual(initial);
                }
              }

              await xiangqi.themeCategory('western').click();
              const western = xiangqi.themePresets();
              await expect(western).toHaveCount(5);
              const westernGeometry = await geometry();
              expect(westernGeometry.textFits).toBe(true);
              if (exerciseKeyboard) {
                for (const index of [0, 4, 0]) {
                  const preset = western.nth(index);
                  const name = await preset.getByRole('heading', { level: 3 }).innerText();
                  await preset.focus();
                  await page.keyboard.press('Enter');
                  await expect(status).toHaveText(name);
                  expect(await geometry(), `${language}: ${name}`).toEqual(westernGeometry);
                }
              }

              await xiangqi.themeCategory('personalized').click();
              const customGeometry = await geometry();
              expect(customGeometry.textFits).toBe(true);
              if (exerciseKeyboard) {
                for (const kind of ['board', 'piece'] as const) {
                  const choices = xiangqi.themePicker(kind).getByRole('button');
                  const currentName = xiangqi.themePickerCurrent(kind);
                  for (const index of [0, (await choices.count()) - 1, 0]) {
                    const choice = choices.nth(index);
                    const name = await choice.getByTestId(`theme-${kind}-name`).innerText();
                    await choice.focus();
                    await page.keyboard.press('Enter');
                    await expect(currentName).toHaveText(name);
                    expect(await geometry(), `${language}: ${name}`).toEqual(customGeometry);
                  }
                }
              }
              expect(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              ).toBe(true);
            });
          }

          await page.keyboard.press('Escape');
          await expect(xiangqi.themeDialog).toHaveCount(0);
        }
      });
    }
  });
});
