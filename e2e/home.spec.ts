/**
 * End-to-end coverage for the dedicated zero-scroll landing screen (roadmap D11 / W-15):
 * initial home boot, deferred WASM worker activation, zero-scroll invariant, mode and
 * PGN routing, quick preferences, and live-game Return-to-Home protection.
 *
 * @packageDocumentation
 */

import { expect, test } from './support/fixtures';
import {
  ALL_E2E_LANGUAGES,
  REPRESENTATIVE_KEYBOARD_LANGUAGES,
  waitForDropdownSettled,
  XiangqiPage,
} from './pages/XiangqiPage';

declare global {
  interface Window {
    __xfSpawnedWorkers?: string[];
  }
}

test.describe('Home screen (D11 / W-15)', () => {
  test('applies the interface and monospaced fonts across home, setup, and board', async ({
    page,
  }, testInfo) => {
    const allowedOrigin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:5173').origin;
    const externalRequests: string[] = [];
    const fontResponseErrors: string[] = [];
    const loadedWoff2Urls: string[] = [];
    let fontsCssLoaded = false;
    page.on('request', (request) => {
      const url = request.url();
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        return;
      }
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        parsed.origin !== allowedOrigin
      ) {
        externalRequests.push(url);
      }
    });
    page.on('requestfailed', (request) => {
      const url = request.url();
      let pathname: string;
      try {
        pathname = new URL(url).pathname;
      } catch {
        return;
      }
      if (!pathname.startsWith('/fonts/')) return;
      fontResponseErrors.push(
        `request failed (${request.failure()?.errorText ?? 'unknown'}) for ${pathname}`,
      );
    });
    page.on('response', (response) => {
      const url = response.url();
      let pathname: string;
      try {
        pathname = new URL(url).pathname;
      } catch {
        return;
      }
      if (!pathname.startsWith('/fonts/')) return;
      if (response.status() !== 200) {
        fontResponseErrors.push(`${response.status()} ${pathname}`);
        return;
      }
      if (pathname === '/fonts/fonts.css') {
        const contentType = response.headers()['content-type'] ?? '';
        if (!contentType.includes('text/css')) {
          fontResponseErrors.push(`unexpected content-type "${contentType}" for ${pathname}`);
        } else {
          fontsCssLoaded = true;
        }
        return;
      }
      if (pathname.endsWith('.woff2')) {
        const contentType = response.headers()['content-type'] ?? '';
        if (!contentType.includes('font/woff2')) {
          fontResponseErrors.push(`unexpected content-type "${contentType}" for ${pathname}`);
        } else {
          loadedWoff2Urls.push(pathname);
        }
      }
    });

    const expectFontLoaded = async (familyName: string) => {
      const loadedFamilies = await page.evaluate(async () => {
        await document.fonts.ready;
        return Array.from(document.fonts)
          .filter((face) => face.status === 'loaded')
          .map((face) => face.family.replace(/["']/g, ''));
      });
      expect(loadedFamilies, `${familyName} font face should be loaded`).toContain(familyName);
    };

    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await expectFontLoaded('Outfit');
    await expect(xiangqi.homePlayBotBtn).toHaveCSS('font-family', /^"?Outfit"?,/);

    // Verify Western piece fonts (Cinzel, Inter) through the real Appearance presets.
    await xiangqi.homeMoreBtn.click();
    await xiangqi.homeSettingsBtn.click();
    await page.getByTestId('settings-appearance').click();
    await expect(xiangqi.themeFooter).toBeVisible();
    await xiangqi.themeCategory('western').click();
    await page.getByTestId('theme-preset-western-tournament').click();
    await expectFontLoaded('Cinzel');
    await page.getByTestId('theme-preset-western-studio').click();
    await expectFontLoaded('Inter');
    await xiangqi.themeCategory('chinese').click();
    await page.getByTestId('theme-preset-chinese-classic').click();
    await page.keyboard.press('Escape');
    await expect(xiangqi.themeDialog).toHaveCount(0);

    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await expect(xiangqi.setupScreen).toHaveCSS('font-family', /^"?Outfit"?,/);
    await expect(page.getByTestId('active-time-control')).toHaveCSS(
      'font-family',
      /^"?JetBrains Mono"?,/,
    );
    await expectFontLoaded('JetBrains Mono');
    await xiangqi.selectTimeControl('blitz');
    await xiangqi.humanVsHumanLocalStartBtn.click();
    await expect(xiangqi.boardArea).toHaveCSS('font-family', /^"?Outfit"?,/);
    await expect(xiangqi.clock('red')).toHaveCSS('font-family', /^"?JetBrains Mono"?,/);
    await expectFontLoaded('Noto Serif SC');

    expect(fontsCssLoaded, '/fonts/fonts.css should load with text/css').toBe(true);
    expect(fontResponseErrors, 'all self-hosted /fonts/ responses should succeed').toEqual([]);
    expect(
      loadedWoff2Urls.length,
      'all 5 self-hosted families should fetch .woff2',
    ).toBeGreaterThan(4);
    for (const prefix of [
      '/fonts/outfit-',
      '/fonts/jetbrains-mono-',
      '/fonts/noto-serif-sc-',
      '/fonts/cinzel-',
      '/fonts/inter-',
    ]) {
      expect(
        loadedWoff2Urls.some((url) => url.startsWith(prefix)),
        `expected a self-hosted .woff2 response for ${prefix}`,
      ).toBe(true);
    }
    expect(externalRequests, 'no third-party cross-origin request should be made').toEqual([]);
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

    // Wait in real time so any stray async import/fetch + Worker spawn has time to fire.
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

    // Primary 1: Play vs Bot -> setup with read-only board preview on desktop -> back home
    await xiangqi.homePlayBotBtn.click();
    await expect(xiangqi.setupScreen).toBeVisible();
    await expect(xiangqi.soloPanel).toBeVisible();
    await expect(xiangqi.boardArea).toHaveCount(0);
    await expect(xiangqi.setupBoardPreview).toBeVisible();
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
    const themeGroup = page.getByTestId('dark-mode-toggle');
    const thumb = themeGroup.locator('.ui-segmented-thumb');
    const systemBtn = page.getByTestId('theme-option-system');
    const lightBtn = page.getByTestId('theme-option-light');
    const darkBtn = page.getByTestId('theme-option-dark');

    await expect(themeGroup).toHaveAttribute('role', 'radiogroup');
    await expect(themeGroup).toHaveAttribute('aria-label', 'Choisir le thème');
    await expect(themeGroup).toHaveAttribute('data-animated', 'true');
    await expect(thumb).toHaveCSS('transition-duration', '0.28s, 0.25s, 0.25s');
    await expect(thumb).toHaveCSS(
      'transition-timing-function',
      /cubic-bezier\(0\.22, 1\.22, 0\.36, 1\)/,
    );
    await expect(systemBtn).toHaveAttribute('aria-checked', 'true');
    await expect(systemBtn).toHaveAttribute('aria-label', 'Système');
    await expect(lightBtn).toHaveAttribute('aria-label', 'Clair');
    await expect(darkBtn).toHaveAttribute('aria-label', 'Sombre');

    await systemBtn.focus();
    await expect(themeGroup.getByRole('tooltip')).toHaveText('Système');
    await page.keyboard.press('Escape');
    await expect(themeGroup.getByRole('tooltip')).toHaveCount(0);

    await page.keyboard.press('End');
    await expect(darkBtn).toHaveAttribute('aria-checked', 'true');
    await expect(darkBtn).toBeFocused();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(darkBtn).toHaveCSS('outline-style', 'none');
    const darkFocusCapsule = await darkBtn.evaluate((el) => {
      const style = getComputedStyle(el, '::after');
      return {
        borderColor: style.borderTopColor,
        borderWidth: style.borderTopWidth,
        width: style.width,
        height: style.height,
        borderRadius: style.borderTopLeftRadius,
      };
    });
    expect(darkFocusCapsule).toEqual({
      borderColor: 'rgb(248, 113, 113)',
      borderWidth: '2px',
      width: '52px',
      height: '44px',
      borderRadius: '9999px',
    });
    await expect(themeGroup).toHaveCSS('background-color', 'rgb(29, 41, 58)');
    await expect(themeGroup).toHaveCSS('border-color', 'rgb(71, 85, 105)');
    await expect(themeGroup.locator('.ui-segmented-thumb-inner')).toHaveCSS(
      'background-color',
      'rgb(245, 239, 228)',
    );
    await expect(darkBtn).toHaveCSS('color', 'rgb(15, 23, 42)');
    await expect(lightBtn).toHaveCSS('color', 'rgb(148, 163, 184)');
    await darkBtn.hover();
    await expect(darkBtn).toHaveCSS('color', 'rgb(15, 23, 42)');
    await expect
      .poll(async () => {
        const btnBox = await darkBtn.boundingBox();
        const thumbBox = await thumb.boundingBox();
        return btnBox && thumbBox
          ? Math.abs(btnBox.x - thumbBox.x) <= 1 && Math.abs(btnBox.width - thumbBox.width) <= 1
          : false;
      })
      .toBe(true);

    await page.keyboard.press('ArrowLeft');
    await expect(lightBtn).toHaveAttribute('aria-checked', 'true');
    await expect(lightBtn).toBeFocused();
    await expect(page.locator('html')).not.toHaveClass(/dark/);

    await page.keyboard.press('ArrowRight');
    await expect(darkBtn).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(darkBtn).toHaveAttribute('aria-checked', 'true');

    await darkBtn.focus();
    await page.keyboard.press('Home');
    await expect(systemBtn).toHaveAttribute('aria-checked', 'true');
    await expect(systemBtn).toBeFocused();
  });

  test('closes mobile bottom drawers on outside or trigger clicks without reopening or activating background buttons', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await page.clock.install();

    const langTrigger = page.getByTestId('language-selector-trigger');
    await langTrigger.click();
    const langPopover = page.getByTestId('language-option-fr').locator('..').locator('..');
    await waitForDropdownSettled(langPopover);
    await page.keyboard.press('Tab');
    await expect(langPopover.getByRole('listbox')).toBeFocused();

    const langBox = await langTrigger.boundingBox();
    expect(langBox).not.toBeNull();
    if (!langBox) throw new Error('Language trigger has no bounding box');
    await page.mouse.move(langBox.x + langBox.width / 2, langBox.y + langBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(60);
    await page.mouse.up();
    await expect(langPopover).toHaveCount(0);

    // Advance LanguageSelector's 500ms outside-click capture guard before reopening.
    await page.clock.fastForward(550);
    await langTrigger.click();
    await waitForDropdownSettled(langPopover);
    const playBox = await xiangqi.homePlayBotBtn.boundingBox();
    expect(playBox).not.toBeNull();
    if (!playBox) throw new Error('Play button has no bounding box');
    await page.mouse.move(playBox.x + playBox.width / 2, playBox.y + playBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(60);
    await page.mouse.up();
    await expect(langPopover).toHaveCount(0);
    await expect(xiangqi.homeScreen).toBeVisible();
    await expect(xiangqi.setupScreen).toHaveCount(0);
  });

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 1280, height: 800 },
  ]) {
    test(`keeps compact preference menus fitted and the home controls stable at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const xiangqi = new XiangqiPage(page);
      await xiangqi.gotoHome();
      await page.evaluate(() => document.fonts.ready);

      const language = page.getByTestId('language-selector-trigger');
      const controlSelectors = [
        '[data-testid="language-selector-trigger"]',
        '[data-testid="dark-mode-toggle"]',
        '[data-testid="theme-option-system"]',
        '[data-testid="theme-option-light"]',
        '[data-testid="theme-option-dark"]',
        'img[alt="Xiangqi Forge"]',
        '[data-testid="home-action-humanVsBot"]',
        '[data-testid="home-action-lab"]',
        '[data-testid="home-action-analysis"]',
        '[data-testid="home-btn-more"]',
      ];
      const measureControls = () =>
        page.evaluate((selectors) => {
          return selectors.map((selector) => {
            const element = document.querySelector(selector);
            if (!element) throw new Error(`Missing home control: ${selector}`);
            const rect = element.getBoundingClientRect();
            return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
          });
        }, controlSelectors);
      const positions = await measureControls();
      let languageMenuWidth = 0;

      for (const code of ALL_E2E_LANGUAGES) {
        await language.click();
        const menu = page.getByTestId('language-option-fr').locator('..').locator('..');
        await waitForDropdownSettled(menu);
        const bounds = await menu.boundingBox();
        expect(bounds).not.toBeNull();
        if (!bounds) throw new Error('Language menu has no bounding box');
        await expect(menu).toHaveAttribute('data-mobile-drawer', 'true');
        if (viewport.width < 640) {
          expect(bounds.width).toBeCloseTo(viewport.width, 1);
          expect(bounds.y + bounds.height).toBeCloseTo(viewport.height, 1);
        } else {
          if (languageMenuWidth === 0) languageMenuWidth = bounds.width;
          expect(bounds.width).toBeCloseTo(languageMenuWidth, 1);
          expect(bounds.width).toBeLessThan(160);
        }
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
        const languageLabelsFit = await menu.evaluate((element) =>
          Array.from(element.querySelectorAll('[role="option"] span')).every(
            (label) => label.scrollWidth <= label.clientWidth,
          ),
        );
        expect(languageLabelsFit).toBe(true);
        await page.getByTestId(`language-option-${code}`).click();

        const currentPositions = await measureControls();
        for (const [index, current] of currentPositions.entries()) {
          const original = positions[index];
          if (!original) throw new Error('Home control has no bounding box');
          expect(current.x).toBeCloseTo(original.x, 0);
          expect(current.y).toBeCloseTo(original.y, 0);
          expect(current.width).toBeCloseTo(original.width, 0);
          expect(current.height).toBeCloseTo(original.height, 0);
          expect(current.y).toBeGreaterThanOrEqual(0);
          expect(current.y + current.height).toBeLessThanOrEqual(viewport.height);
        }
        await xiangqi.expectNoViewportScroll();

        const themeModes = REPRESENTATIVE_KEYBOARD_LANGUAGES.has(code)
          ? (['light', 'dark', 'system'] as const)
          : (['system'] as const);
        for (const mode of themeModes) {
          const option = page.getByTestId(`theme-option-${mode}`);
          await option.click();
          await expect(option).toHaveAttribute('aria-checked', 'true');
        }
      }
    });
  }

  test('applies the design-system button feedback on HomeScreen in light and dark mode', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const primary = page.getByTestId('home-action-humanVsBot');
    const secondary = page.getByTestId('home-action-lab');
    const more = page.getByTestId('home-btn-more');

    await primary.hover();
    await expect
      .poll(() => primary.evaluate((el) => getComputedStyle(el, '::after').backgroundColor))
      .toBe('rgba(0, 0, 0, 0.09)');
    await page.mouse.down();
    await expect
      .poll(() => primary.evaluate((el) => getComputedStyle(el, '::after').backgroundColor))
      .toBe('rgba(0, 0, 0, 0.22)');
    await expect(primary).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await secondary.hover();
    await expect(secondary).toHaveCSS('background-color', 'rgb(246, 239, 227)');
    await more.hover();
    await expect(more).toHaveCSS('background-color', 'rgb(227, 217, 200)');

    await page.getByTestId('language-selector-trigger').focus();
    await page.keyboard.press('Tab');
    await expect(primary).toBeFocused();
    await expect(primary).toHaveCSS('outline-width', '2px');
    await expect(primary).toHaveCSS('outline-style', 'solid');
    await expect(primary).toHaveCSS('outline-color', 'rgb(185, 28, 28)');
    await expect(primary).toHaveCSS('outline-offset', '2px');

    await page.keyboard.press('Tab');
    await expect(secondary).toBeFocused();
    await expect(secondary).toHaveCSS('outline-color', 'rgb(185, 28, 28)');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(more).toBeFocused();
    await expect(more).toHaveCSS('outline-width', '2px');
    await expect(more).toHaveCSS('outline-color', 'rgb(185, 28, 28)');

    await page.getByTestId('theme-option-dark').click();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);

    await expect(secondary).toHaveCSS('background-image', /rgb\(11, 20, 36\).*rgb\(67, 84, 119\)/);
    await secondary.hover();
    await expect
      .poll(() => secondary.evaluate((el) => getComputedStyle(el, '::after').backgroundColor))
      .toBe('rgba(165, 190, 225, 0.12)');
    await page.mouse.down();
    await expect
      .poll(() => secondary.evaluate((el) => getComputedStyle(el, '::after').backgroundColor))
      .toBe('rgba(2, 6, 16, 0.28)');
    await expect(secondary).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await more.hover();
    await expect
      .poll(() => more.evaluate((el) => getComputedStyle(el, '::after').backgroundColor))
      .toBe('rgba(165, 190, 225, 0.12)');

    await page.getByTestId('language-selector-trigger').focus();
    await page.keyboard.press('Tab');
    await expect(primary).toBeFocused();
    await expect(primary).toHaveCSS('outline-color', 'rgb(248, 113, 113)');
    await page.keyboard.press('Tab');
    await expect(secondary).toBeFocused();
    await expect(secondary).toHaveCSS('outline-color', 'rgb(248, 113, 113)');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(more).toBeFocused();
    await expect(more).toHaveCSS('outline-color', 'rgb(248, 113, 113)');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const control of [primary, secondary, more]) {
      await control.hover();
      await page.mouse.down();
      await expect(control).toHaveCSS('transform', 'none');
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
    await page.getByTestId('theme-option-light').click();
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
    for (const control of [secondary, more, page.getByTestId('theme-option-system')]) {
      await control.hover();
      await page.mouse.down();
      await expect(control).toHaveCSS('transform', 'none');
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  });
});
