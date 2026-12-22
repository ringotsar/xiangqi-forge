/**
 * Keeps the proprietary application notice separate from the GPL engine source offer.
 *
 * @packageDocumentation
 */
import { test, expect } from './support/fixtures';
import { XiangqiPage } from './pages/XiangqiPage';

test('proprietary application code does not remove the engine source offer', async ({ page }) => {
  const xiangqi = new XiangqiPage(page);
  await xiangqi.goto();
  await xiangqi.btnOpenLicense.click();

  await expect(xiangqi.licenseModal).toBeVisible();
  await expect(xiangqi.licenseModal).toContainText('code applicatif original');
  await expect(xiangqi.licenseModal).toContainText('propriétaire');
  await expect(xiangqi.licenseModal).toContainText(
    'composants tiers conservent leurs propres licences',
  );
  await expect(xiangqi.licenseModal).toContainText('GNU GPLv3');
  await expect(xiangqi.engineSourceDownload).toHaveAttribute(
    'href',
    '/engine/fairy-stockfish-nnue-src.zip',
  );
  await expect(xiangqi.engineSourceDownload).toHaveAttribute(
    'download',
    'fairy-stockfish-nnue-src.zip',
  );

  // A working ZIP link is not a substitute for verifying corresponding sources at release.
  const response = await page.request.get('/engine/fairy-stockfish-nnue-src.zip');
  expect(response.ok()).toBe(true);
  expect((await response.body()).subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
});
