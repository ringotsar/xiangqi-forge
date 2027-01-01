/**
 * Verifies the boardless zero-scroll pre-game `setup` screens (roadmap D11 / W-16)
 * across `humanVsBot`, `humanVsHumanLocal`, and `lab` on desktop viewports:
 * zero Web Worker instantiation during setup, custom cadence modal, setup → board →
 * setup reconfiguration (`WA-UX-005`), direct rematch from `GameOverModal`, and live
 * language/theme preferences without overflow.
 *
 * @packageDocumentation
 */

import { expect, test } from './support/fixtures';
import {
  E2E_LANGUAGE_BATCHES,
  REPRESENTATIVE_KEYBOARD_LANGUAGES,
  setViewportAndWait,
  XiangqiPage,
} from './pages/XiangqiPage';

test.describe('Pre-game setup screens (D11 / W-16)', () => {
  test('renders humanVsBot, humanVsHumanLocal, and lab setup screens with zero scroll, no board, and zero engine workers', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const spawned: string[] = [];
      const OriginalWorker = window.Worker;
      window.Worker = class TrackedWorker extends OriginalWorker {
        constructor(scriptURL: string | URL, options?: WorkerOptions) {
          spawned.push(String(scriptURL));
          super(scriptURL, options);
        }
      };
      (window as unknown as { __xfWorkers: string[] }).__xfWorkers = spawned;
    });

    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();

    for (const mode of ['humanVsBot', 'humanVsHumanLocal', 'lab'] as const) {
      await xiangqi.openModeFromHome(mode);
      await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', mode);
      await expect(xiangqi.boardArea).toHaveCount(0);
      if (mode === 'humanVsBot') {
        await expect(xiangqi.setupBoardPreview).toBeVisible();
      } else {
        await expect(xiangqi.boardSvg).toHaveCount(0);
      }
      await expect(xiangqi.evaluationBar).toHaveCount(0);
      await expect(xiangqi.evaluationGraph).toHaveCount(0);
      await expect(xiangqi.engineStatusBar).toHaveCount(0);
      await xiangqi.expectNoViewportScroll();
      await xiangqi.setupBackHomeBtn.click();
      await expect(xiangqi.homeScreen).toBeVisible();
    }

    const workersDuringSetup = await page.evaluate(
      () => (window as unknown as { __xfWorkers: string[] }).__xfWorkers,
    );
    expect(workersDuringSetup).toEqual([]);
  });

  test('transitions setup -> board on Start, stays on board for Replay, and hides board on Reconfigure', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();

    // Local 2-player: configure Blitz 3+2 on boardless setup -> start -> board shown
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'humanVsHumanLocal');
    await expect(xiangqi.boardSvg).toHaveCount(0);
    await xiangqi.selectTimeControl('blitz');
    await xiangqi.humanVsHumanLocalStartBtn.click();

    await expect(xiangqi.setupScreen).toHaveCount(0);
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(xiangqi.clock('red')).toContainText('3:00');

    // Play a move and resign -> GameOverModal Replay stays directly on the board
    await page.clock.install();
    await xiangqi.playMove(1, 2, 4, 2);
    await xiangqi.humanVsHumanLocalPanel.getByRole('button', { name: 'Abandonner' }).click();
    await xiangqi.confirmResign();
    await expect(xiangqi.gameOverModal).toHaveCount(0);
    await page.clock.fastForward(3_000);
    await expect(xiangqi.gameOverModal).toBeVisible();
    await xiangqi.gameOverModal.getByRole('button', { name: 'Rejouer' }).click();
    await expect(xiangqi.setupScreen).toHaveCount(0);
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');

    // End the rematch, dismiss GameOverModal, click New Game -> returns to boardless setup
    await xiangqi.humanVsHumanLocalPanel.getByRole('button', { name: 'Abandonner' }).click();
    await xiangqi.confirmResign();
    await expect(xiangqi.gameOverModal).toHaveCount(0);
    await page.clock.fastForward(3_000);
    await expect(xiangqi.gameOverModal).toBeVisible();
    await page.getByTestId('game-over-close-btn').click();
    await page.getByTestId('human-vs-human-local-reconfigure-btn').click();
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'humanVsHumanLocal');
    await expect(xiangqi.boardSvg).toHaveCount(0);
    await xiangqi.expectNoViewportScroll();
  });

  test('keeps German and dark theme from home without setup controls or scroll', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await xiangqi.gotoHome();
    await page.getByTestId('language-selector-trigger').click();
    await page.getByTestId('language-option-de').click();
    await page.getByTestId('theme-option-dark').click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await xiangqi.openModeFromHome('lab');
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'lab');
    await expect(page.getByTestId('language-selector-trigger')).toHaveCount(0);
    await expect(page.getByTestId('dark-mode-toggle')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await xiangqi.expectNoViewportScroll();
    await xiangqi.setupBackHomeBtn.click();
    await xiangqi.homePlayBotBtn.click();
    await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', 'humanVsBot');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await xiangqi.expectNoViewportScroll();
  });
});

test('saves a solo match on confirmed exit and resumes it after a reload', async ({ page }) => {
  const xiangqi = new XiangqiPage(page);
  await xiangqi.gotoHome();
  await xiangqi.openModeFromHome('humanVsBot');
  await page.getByTestId('solo-difficulty-easy').click();
  await xiangqi.soloContinueBtn.click();
  await page.getByTestId('solo-side-red').click();
  await xiangqi.selectTimeControl('bullet');
  await xiangqi.soloStartBtn.click();
  await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '0');

  // Two plies must be played before a save is written (user decision).
  await xiangqi.playMove(1, 2, 4, 2);
  await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '2', { timeout: 15_000 });

  await page.getByTestId('sidebar-go-home').click();
  await page.getByTestId('interrupt-game-cancel-btn').click();
  await expect(xiangqi.boardSvg).toBeVisible();
  await page.getByTestId('sidebar-go-home').click();
  await page.getByTestId('interrupt-game-confirm-btn').click();
  await expect(xiangqi.homeScreen).toBeVisible();
  await page.reload();
  await xiangqi.gotoHome();
  await xiangqi.openModeFromHome('humanVsBot');
  await page.getByTestId('solo-difficulty-easy').click();
  await xiangqi.soloContinueBtn.click();
  await expect(xiangqi.humanVsBotResumeChoiceDialog).toBeVisible();
  await expect(page.getByTestId('humanVsBot-resume-choice-summary')).toContainText('Novice Li');
  await expect(page.getByTestId('humanVsBot-resume-choice-summary')).toContainText('Bullet');
  await expect(xiangqi.humanVsBotResumeChoiceDialog).not.toContainText('Cadence');
  await expect(xiangqi.humanVsBotResumeChoiceDialog).toContainText('Au trait');
  await expect(xiangqi.humanVsBotResumeChoiceDialog).toContainText('Temps restant du joueur');
  await expect(xiangqi.humanVsBotResumeChoiceDialog).toContainText('Temps restant du bot');
  await xiangqi.humanVsBotResumeChoiceContinueBtn.click();
  await expect(xiangqi.boardArea).toHaveAttribute('data-ply', '2');
  await expect(xiangqi.setupScreen).toHaveCount(0);
  await xiangqi.expectNoViewportScroll();
});

test.describe('Solo setup layout stability', () => {
  test.use({ reducedMotion: 'reduce' });

  // Two-step solo setup (2026-12-30): bot choices on step 1, side / pace /
  // start controls on step 2 — measured in two phases.
  const step1ControlIds = [
    'solo-difficulty-easy',
    'solo-difficulty-medium',
    'solo-difficulty-hard',
    'solo-difficulty-expert',
    'solo-continue-btn',
  ];
  const step2ControlIds = [
    'solo-side-red',
    'solo-side-black',
    'solo-response-pace',
    'solo-start-btn',
    'solo-settings-back-btn',
  ];

  const viewports = [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ] as const;

  for (const [batchIndex, languages] of E2E_LANGUAGE_BATCHES.entries()) {
    test(`keeps solo setup controls stable across bot descriptions (batch ${batchIndex + 1})`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      const xiangqi = new XiangqiPage(page);
      await xiangqi.gotoHome();
      for (const language of languages) {
        const reopenAtMobile = REPRESENTATIVE_KEYBOARD_LANGUAGES.has(language);
        const openSoloSetup = async () => {
          await xiangqi.homePlayBotBtn.click();
          // The setup screen is a lazily loaded screen: the click above returns before its
          // chunk has mounted, so the first measurement would read the landing screen.
          await expect(page.getByTestId('solo-difficulty-easy')).toBeVisible();
        };
        await setViewportAndWait(page, { width: 1280, height: 800 });
        await xiangqi.selectLanguage(language);
        await openSoloSetup();

        for (const viewport of viewports) {
          await test.step(`${language} at ${viewport.width}px`, async () => {
            if (reopenAtMobile && viewport.width === 390) {
              await xiangqi.setupBackHomeBtn.click();
              await expect(xiangqi.homeScreen).toBeVisible();
              await setViewportAndWait(page, viewport);
              await openSoloSetup();
            } else {
              await setViewportAndWait(page, viewport);
            }
            const geometry = (ids: string[]) =>
              page.evaluate(
                (evaluatedIds) =>
                  evaluatedIds.map((id) => {
                    const element = document.querySelector(`[data-testid="${id}"]`);
                    if (!element) throw new Error(`Missing setup control: ${id}`);
                    const { x, y, width, height } = element.getBoundingClientRect();
                    return { x, y, width, height };
                  }),
                ids,
              );
            const initial = await geometry(step1ControlIds);
            if (REPRESENTATIVE_KEYBOARD_LANGUAGES.has(language)) {
              for (const difficulty of ['expert', 'hard', 'medium', 'easy', 'expert']) {
                const selected = page.getByTestId(`solo-difficulty-${difficulty}`);
                await selected.focus();
                await page.keyboard.press('Enter');
                await expect(selected).toHaveAttribute('aria-pressed', 'true');
                expect(await geometry(step1ControlIds), `${language}: ${difficulty}`).toEqual(
                  initial,
                );
              }
            }
            await xiangqi.expectNoViewportScroll();

            // Step 2 (side, pace, start) keeps the same no-scroll contract;
            // walk back to step 1 so the next viewport starts there.
            await xiangqi.soloContinueBtn.click();
            await expect(xiangqi.soloSideRed).toBeVisible();
            await geometry(step2ControlIds);
            await xiangqi.expectNoViewportScroll();
            await xiangqi.soloSettingsBackBtn.click();
            await expect(xiangqi.soloDifficultyEasy).toBeVisible();
          });
        }

        await xiangqi.setupBackHomeBtn.click();
        await expect(xiangqi.homeScreen).toBeVisible();
      }
    });
  }
});
