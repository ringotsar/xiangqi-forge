/**
 * Runs accessibility smoke tests on the board page and engine settings dialog.
 *
 * @packageDocumentation
 */

import AxeBuilder from '@axe-core/playwright';
import { type TestInfo } from '@playwright/test';
import { expect, test } from './support/fixtures';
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

    await page.getByTestId('theme-option-dark').focus();
    await expectNoViolations(new AxeBuilder({ page }), testInfo);
    await page.getByTestId('theme-option-dark').click();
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
    const modes = ['humanVsBot', 'humanVsHumanLocal', 'lab'] as const;
    await xiangqi.gotoHome();

    // Pass 1: full Axe audit in light theme across every mode (plus the custom cadence dialog).
    for (const mode of modes) {
      await xiangqi.openModeFromHome(mode);
      await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', mode);
      if (mode === 'lab') {
        // Also audit the checked switch visual state
        await page.getByTestId('lab-aid-evaluationBar').click();
      }
      await expectNoViolations(new AxeBuilder({ page }), testInfo);
      if (mode === 'humanVsBot') {
        // Step 2 (side / cadence / pace settings) gets its own audit.
        await xiangqi.soloContinueBtn.click();
        await expectNoViolations(new AxeBuilder({ page }), testInfo);
      }
      if (mode === 'humanVsHumanLocal') {
        await xiangqi.selectTimeControl('custom');
        await expect(xiangqi.customCadenceModal).toBeVisible();
        await expectNoViolations(new AxeBuilder({ page }).include('[role="dialog"]'), testInfo);
        await page.keyboard.press('Escape');
        await expect(xiangqi.customCadenceModal).toHaveCount(0);
      }
      await xiangqi.setupBackHomeBtn.click();
    }

    // Pass 2: switch to dark theme once and run the full WCAG audit across every mode.
    await page.getByTestId('theme-option-dark').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    for (const mode of modes) {
      await xiangqi.openModeFromHome(mode);
      await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', mode);
      await expectNoViolations(new AxeBuilder({ page }), testInfo);
      await xiangqi.setupBackHomeBtn.click();
    }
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

    // Audit a live humanVsBot match action bar (visible text labels + count badge).
    await xiangqi.selectGameMode('humanVsBot');
    await xiangqi.soloContinueBtn.click();
    await xiangqi.selectSoloResponsePace('0');
    await xiangqi.soloStartBtn.click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expectNoViolations(new AxeBuilder({ page }), testInfo);

    // Audit the pause dialog state (region, autofocus resume), then resume.
    await xiangqi.humanVsBotPauseBtn.click();
    await expect(xiangqi.pauseVeil).toBeVisible();
    await expectNoViolations(
      new AxeBuilder({ page }).include('[data-testid="mobile-pause-veil"]'),
      testInfo,
    );
    await xiangqi.pauseResumeBtn.click();
    await expect(xiangqi.pauseVeil).toHaveCount(0);

    // Audit the home saved toast after quitting the match. Two plies must be
    // played first: leaving earlier writes no save (and shows no toast).
    await xiangqi.playMove(1, 2, 4, 2);
    // The move list lives in the closed bottom sheet on mobile: wait on the
    // board ply counter instead of the (hidden) move row.
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '2', { timeout: 15_000 });
    await xiangqi.humanVsBotQuitBtn.click();
    await expect(xiangqi.homeSavedToast).toBeVisible();
    await expectNoViolations(
      new AxeBuilder({ page }).include('[data-testid="home-saved-toast"]'),
      testInfo,
    );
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
