/**
 * `test` and `expect` shared by the end-to-end specs of the application.
 *
 * @packageDocumentation
 */

import { test as base } from '@playwright/test';
import { MOCK_UCI_WORKER_SOURCE } from './mock-engine-worker';

export { expect } from '@playwright/test';

/**
 * Custom test options exposed by the shared application fixture.
 */
export interface XiangqiTestOptions {
  /**
   * When `true`, lets Playwright load the real Fairy-Stockfish WebAssembly worker.
   * Always enabled implicitly for the `chromium-engine` project.
   *
   * @defaultValue `false`
   */
  useRealEngine: boolean;
}

/**
 * Playwright's `test`, which closes the page of a test that ended as expected and
 * mocks the engine worker outside `chromium-engine` by default.
 *
 * @remarks
 * With `screenshot: 'only-on-failure'`, Playwright still captures every open page when the
 * browser context closes, then deletes the image if the test passed. With no page left, it
 * captures nothing. A failed test keeps its page, so its screenshot is taken as before.
 *
 * A failure raised after the page closed has no screenshot and no page content:
 * - a missing `await`: the pending assertion or action can be cut off, even one that would
 *   have passed, often with `Target page, context or browser has been closed`. Check for it
 *   before suspecting a browser crash.
 * - an error in a fixture torn down after `page`, such as an automatic one.
 * On retry, the trace and the video still cover the test body.
 *
 * Outside `chromium-engine`, `/engine/engine-worker.js*` is fulfilled with an instant UCI
 * mock worker (`mock-engine-worker.ts`) unless a test opts into `{ useRealEngine: true }`,
 * eliminating WASM CPU contention from pure UI and mobile tests.
 *
 * `design-system.spec.ts` carries a copy of the page-close override: change both together.
 */
export const test = base.extend<XiangqiTestOptions>({
  useRealEngine: [false, { option: true }],
  page: async ({ page, useRealEngine }, use, testInfo) => {
    if (!useRealEngine && testInfo.project.name !== 'chromium-engine') {
      await page.route('**/engine/engine-worker.js*', async (route) => {
        await route.fulfill({
          status: 200,
          headers: {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cross-Origin-Opener-Policy': 'same-origin',
            'Cross-Origin-Embedder-Policy': 'require-corp',
            'Cross-Origin-Resource-Policy': 'same-origin',
          },
          body: MOCK_UCI_WORKER_SOURCE,
        });
      });
    }
    await use(page);
    if (testInfo.status === testInfo.expectedStatus) await page.close();
  },
});
