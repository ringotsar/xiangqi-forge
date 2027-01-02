/**
 * Guards the desktop reference formats (PREF-07).
 *
 * The refonte must keep the board and both clocks on screen and let only the
 * inner panels scroll, at the widths and heights a laptop actually uses — a tall
 * desktop Chrome window hides those regressions. Runs in the `chromium-ui`
 * project; visual baselines and physical screens are separate campaigns.
 *
 * @packageDocumentation
 */

import { test, expect } from './support/fixtures';
import { setViewportAndWait, XiangqiPage } from './pages/XiangqiPage';

/** Three representative formats only (review #336): a tight short window
 * (side template under stress), the 900px reference (side template at its
 * gate), and Full HD (stacked template). QHD adds nothing here: no layout
 * breakpoint sits above 1440px and the board is capped, so 2560x1440 is
 * layout-identical to 1920x1080. */
const DESKTOP_FORMATS = [
  { name: '1280x600, écran peu haut', width: 1280, height: 600 },
  { name: '1440x900, référence', width: 1440, height: 900 },
  { name: '1920x1080, Full HD', width: 1920, height: 1080 },
] as const;

const MODES = [
  { id: 'humanVsBot', startTestId: 'solo-start-btn' },
  { id: 'humanVsHumanLocal', startTestId: 'human-vs-human-local-start-btn' },
] as const;

test.describe('Desktop formats (PREF-07)', () => {
  for (const mode of MODES) {
    test(`${mode.id} keeps board, clocks and inner scrolling across desktop formats`, async ({
      page,
    }) => {
      const xiangqi = new XiangqiPage(page);
      const setupFormats = [...DESKTOP_FORMATS].reverse();
      const initialFormat = setupFormats[0];
      if (!initialFormat) throw new Error('Missing target desktop format');
      await page.setViewportSize({ width: initialFormat.width, height: initialFormat.height });
      await xiangqi.gotoHome();

      await xiangqi.openModeFromHome(mode.id);
      for (const format of setupFormats) {
        await test.step(`setup ${format.name}`, async () => {
          await setViewportAndWait(page, { width: format.width, height: format.height });
          await expect(xiangqi.setupScreen).toHaveAttribute('data-mode', mode.id);
          // Desktop `humanVsBot` shows a read-only board preview; the live board area only mounts on start.
          await expect(xiangqi.boardArea).toHaveCount(0);
          await xiangqi.expectNoViewportScroll();
        });
      }
      // Setup ends on 1280x600 so the live board mounts cold on the tightest desktop format.
      if (mode.id === 'humanVsBot') await xiangqi.soloContinueBtn.click();
      await xiangqi.selectTimeControl('blitz');
      await page.getByTestId(mode.startTestId).click();
      await expect(xiangqi.boardSvg).toBeVisible();

      for (const format of DESKTOP_FORMATS) {
        await test.step(format.name, async () => {
          await setViewportAndWait(page, { width: format.width, height: format.height });

          await expect(xiangqi.boardSvg).toBeVisible();
          await expect(page.getByTestId('clock-red')).toBeVisible();
          await expect(page.getByTestId('clock-black')).toBeVisible();

          // The page itself never scrolls: only the side column may.
          await xiangqi.expectNoViewportScroll();

          const sideColumn = page
            .locator('section')
            .filter({ has: page.getByTestId('move-history-table') });
          if ((await sideColumn.count()) > 0) {
            const overflow = await sideColumn.first().evaluate((element) => {
              const style = getComputedStyle(element);
              return { overflowY: style.overflowY, scrollHeight: element.scrollHeight };
            });
            expect(overflow.overflowY, 'the side column scrolls on its own').toBe('auto');
          }
        });
      }
    });
  }

  test('a Full HD window (1920x1080) keeps the stacked template', async ({ page }) => {
    // Every format above is at most 900px tall, so the merged landscape rail
    // (side layout) is all the desktop suite ever exercised. Above 900px the
    // stacked template applies: compartments above and below the board.
    // Full HD is the representative tall desktop format (review #336, point 11).
    const xiangqi = new XiangqiPage(page);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await xiangqi.gotoHome();
    await xiangqi.openModeFromHome('humanVsHumanLocal');
    await page.getByTestId('human-vs-human-local-start-btn').click();
    await expect(xiangqi.boardSvg).toBeVisible();

    await expect(page.getByTestId('player-compartments-side')).toBeHidden();
    const top = await xiangqi.capturedPieces('top').boundingBox();
    const bottom = await xiangqi.capturedPieces('bottom').boundingBox();
    const board = await xiangqi.boardSvg.boundingBox();
    if (!top || !bottom || !board) {
      throw new Error('stacked layout boxes must be measurable');
    }
    // Regression lock (#365 follow-up): the stacked row must render at the
    // fitted width (520px at Full HD), not collapse to the SVG intrinsic
    // 300px. Auto cross margins + max-width alone size the row to
    // fit-content, which shrank the desktop board to ~300x332.
    await expect
      .poll(async () =>
        Number.parseFloat(
          await page
            .getByTestId('board-area')
            .evaluate((element) => element.style.getPropertyValue('--board-svg-max-w')),
        ),
      )
      .toBeGreaterThan(500);
    const fittedWidth = Number.parseFloat(
      await page
        .getByTestId('board-area')
        .evaluate((element) => element.style.getPropertyValue('--board-svg-max-w')),
    );
    expect(Math.abs(board.width - fittedWidth)).toBeLessThanOrEqual(1.5);
    expect(top.y + top.height).toBeLessThanOrEqual(board.y + 1);
    expect(bottom.y).toBeGreaterThanOrEqual(board.y + board.height - 1);
    // The board fits the tall desktop viewport entirely.
    expect(board.x).toBeGreaterThanOrEqual(0);
    expect(board.x + board.width).toBeLessThanOrEqual(1920);
    expect(board.y + board.height).toBeLessThanOrEqual(1080);
    // At >=1024px wide the stacked compartments lock at 82px (lg:h-[82px]):
    // the captures row makes room for ~30px captured-piece discs on desktop.
    expect(top.height).toBeCloseTo(82, 0);
    expect(bottom.height).toBe(top.height);
    await xiangqi.expectNoViewportScroll();
  });

  test('a live match offers no replay control, an analysis board does', async ({ page }) => {
    const xiangqi = new XiangqiPage(page);
    await page.setViewportSize({ width: 1280, height: 600 });
    await xiangqi.goto();

    // Analysis: the strip replays history.
    await expect(page.getByTestId('btn-play-pause')).toBeVisible();

    // Live match: the board follows the game, so the strip offers no replay.
    await xiangqi.selectGameMode('humanVsHumanLocal');
    await page.getByTestId('human-vs-human-local-start-btn').click();
    await expect(xiangqi.boardSvg).toBeVisible();
    await expect(page.getByTestId('btn-play-pause')).toHaveCount(0);
    await expect(page.getByTestId('btn-prev-move')).toBeVisible();
  });
});
