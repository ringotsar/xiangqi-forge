/**
 * Visual regression tests for mobile viewports across light and dark themes.
 *
 * @remarks
 * Validates pixel stability across portrait (iPhone SE 375x667, iPhone 14 390x844)
 * and landscape (844x390) viewports. Dynamic elements such as engine evaluation
 * bars, graphs, best-move arrows, and clocks are masked to eliminate asynchronous
 * flakiness from background engine searches.
 *
 * @packageDocumentation
 */

import { type Page, type Locator } from '@playwright/test';
import { test, expect } from './support/fixtures';

interface VisualTestCase {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly theme: 'light' | 'dark';
}

const VISUAL_CONFIGURATIONS: readonly VisualTestCase[] = [
  // iPhone SE / compact mobile portrait
  { name: 'board-375x667-light.png', width: 375, height: 667, theme: 'light' },
  { name: 'board-375x667-dark.png', width: 375, height: 667, theme: 'dark' },
  // Modern phone portrait (iPhone 14 / Pixel 7)
  { name: 'board-390x844-light.png', width: 390, height: 844, theme: 'light' },
  { name: 'board-390x844-dark.png', width: 390, height: 844, theme: 'dark' },
  // Modern phone landscape
  { name: 'board-844x390-light.png', width: 844, height: 390, theme: 'light' },
  { name: 'board-844x390-dark.png', width: 844, height: 390, theme: 'dark' },
];

/**
 * Returns locators for dynamic elements that must be masked during visual comparison.
 *
 * @param page - Active Playwright page instance
 * @returns Array of locators identifying dynamic UI regions
 */
function getDynamicMasks(page: Page): Locator[] {
  return [
    page.getByTestId('evaluation-bar'),
    page.getByTestId('evaluation-graph'),
    page.getByTestId('engine-status-bar'),
    page.getByTestId('engine-best-move-arrow'),
    page.locator('[data-testid^="clock-"]'),
    page.locator('[data-testid^="player-clock-"]'),
  ];
}

/**
 * Prepares the page state with deterministic theme and waits for full rendering.
 *
 * @param page - Active Playwright page instance
 * @param width - Viewport width in CSS pixels
 * @param height - Viewport height in CSS pixels
 * @param theme - Application color scheme preference
 */
async function prepareVisualPage(
  page: Page,
  width: number,
  height: number,
  theme: 'light' | 'dark',
): Promise<void> {
  await page.setViewportSize({ width, height });

  // Pre-seed theme in localStorage before React mounts
  await page.addInitScript((selectedTheme: string) => {
    window.localStorage.setItem('xiangqi-forge_theme', selectedTheme);
  }, theme);

  await page.emulateMedia({ colorScheme: theme });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('home-action-analysis').click();

  // Ensure core board SVG is rendered and mounted
  await expect(page.getByTestId('xiangqi-board-svg')).toBeVisible();

  // Wait for web fonts to complete loading
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  });

  // Verify theme class synchronization on the HTML root element
  if (theme === 'dark') {
    await expect(page.locator('html')).toHaveClass(/dark/);
  } else {
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  }

  // Wait for fonts and two animation frames so layout and SVG stabilize deterministically.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
}

test.describe('Mobile visual regression', () => {
  for (const config of VISUAL_CONFIGURATIONS) {
    test(`captures stable reference for ${config.width}x${config.height} (${config.theme})`, async ({
      page,
    }) => {
      await prepareVisualPage(page, config.width, config.height, config.theme);

      const masks = getDynamicMasks(page);

      await expect(page).toHaveScreenshot(config.name, {
        mask: masks,
        maxDiffPixelRatio: 0.01,
        animations: 'disabled',
      });
    });
  }

  test('guard: dimensions are strictly positive and within mobile boundaries', async ({ page }) => {
    for (const config of VISUAL_CONFIGURATIONS) {
      expect(config.width).toBeGreaterThanOrEqual(320);
      expect(config.width).toBeLessThanOrEqual(1024);
      expect(config.height).toBeGreaterThanOrEqual(320);
      expect(config.height).toBeLessThanOrEqual(1024);
    }

    await prepareVisualPage(page, 390, 844, 'light');

    // Confirm that the document root does not experience unbounded horizontal sprawl
    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));

    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
  });
});
