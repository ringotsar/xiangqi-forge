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

  test('analysis board page', async ({ page }, testInfo) => {
    await new XiangqiPage(page).goto();

    await expectNoViolations(new AxeBuilder({ page }), testInfo);
  });

  test('engine settings dialog', async ({ page }, testInfo) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.goto();
    await xiangqi.btnOpenEngineSettings.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
  });
});
