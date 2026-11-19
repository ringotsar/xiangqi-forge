/**
 * Runs accessibility smoke tests on the board page and engine settings dialog.
 *
 * @packageDocumentation
 */

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type TestInfo } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function expectNoViolations(audit: AxeBuilder, testInfo: TestInfo) {
  const { violations } = await audit.withTags(WCAG_TAGS).analyze();
  if (violations.length > 0) {
    await testInfo.attach('axe-violations', {
      body: JSON.stringify(violations, null, 2),
      contentType: 'application/json',
    });
  }
  expect(
    violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
    'automated WCAG 2.1 A/AA violations',
  ).toEqual([]);
}

test.describe('Accessibility', () => {
  test.use({ colorScheme: 'light', reducedMotion: 'reduce' });

  test('home page (light and dark)', async ({ page }, testInfo) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await expectNoViolations(new AxeBuilder({ page }), testInfo);

    // Cycle theme system -> light -> dark and verify dark-mode contrast too
    await page.getByTestId('dark-mode-toggle').click();
    await page.getByTestId('dark-mode-toggle').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expectNoViolations(new AxeBuilder({ page }), testInfo);
  });

  test('home more modes dialog', async ({ page }, testInfo) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await xiangqi.homeMoreBtn.click();
    await expect(xiangqi.homeMoreModal).toBeVisible();

    await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
  });

  test('setup screens for humanVsBot, humanVsHumanLocal, and lab (light, dark, and custom cadence dialog)', async ({
    page,
  }, testInfo) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();

    for (const mode of ['humanVsBot', 'humanVsHumanLocal', 'lab'] as const) {
      await xiangqi.openModeFromHome(mode);
      await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', mode);
      if (mode === 'lab') {
        // Also audit the checked switch visual state
        await page.getByTestId('lab-aid-evaluationBar').click();
      }
      await expectNoViolations(new AxeBuilder({ page }), testInfo);

      // Switch to dark theme and re-audit
      await page.getByTestId('dark-mode-toggle').click();
      if (!(await page.locator('html').evaluate((el) => el.classList.contains('dark')))) {
        await page.getByTestId('dark-mode-toggle').click();
      }
      await expect(page.locator('html')).toHaveClass(/dark/);
      await expectNoViolations(new AxeBuilder({ page }), testInfo);

      // Restore light theme for the next mode
      await page.getByTestId('dark-mode-toggle').click();
      if (await page.locator('html').evaluate((el) => el.classList.contains('dark'))) {
        await page.getByTestId('dark-mode-toggle').click();
      }
      await xiangqi.setupBackHomeBtn.click();
    }

    // Audit the custom cadence dialog in light mode
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await page.getByLabel('Cadence de la prochaine partie').selectOption('custom');
    await expect(xiangqi.customCadenceModal).toBeVisible();
    await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
  });

  test('analysis board page', async ({ page }, testInfo) => {
    await new XiangqiPage(page).goto();

    await expectNoViolations(new AxeBuilder({ page }), testInfo);
  });

  test('mobile board shell and bottom sheet (D11 / W-17)', async ({ page }, testInfo) => {
    const xiangqi = new XiangqiPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await xiangqi.goto();

    // Audit the zero-scroll analysis shell with the mobile header, eval strip and action bar.
    await expectNoViolations(new AxeBuilder({ page }), testInfo);

    // Audit every superimposed bottom-sheet tab (moves, analysis, options).
    await page.getByTestId('btn-mobile-sheet-moves').click();
    await expect(page.getByTestId('mobile-board-sheet')).toBeVisible();
    await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
    await page.getByTestId('mobile-sheet-tab-analysis').click();
    await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
    await page.getByTestId('mobile-sheet-tab-options').click();
    await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
    await page.getByTestId('btn-close-mobile-sheet').click();

    // Audit a live solo match action bar (visible text labels + count badge).
    await xiangqi.selectGameMode('lab');
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expectNoViolations(new AxeBuilder({ page }), testInfo);
  });

  test('engine settings dialog', async ({ page }, testInfo) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
    await xiangqi.btnOpenEngineSettings.click();
    await page.getByTestId('settings-analysis-engine').click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
  });
});
