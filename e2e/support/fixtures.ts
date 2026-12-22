/**
 * `test` and `expect` shared by the end-to-end specs of the application.
 *
 * @packageDocumentation
 */

import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

/**
 * Playwright's `test`, which closes the page of a test that ended as expected.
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
 * `design-system.spec.ts` carries a copy of this override: change both together.
 */
export const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    await use(page);
    if (testInfo.status === testInfo.expectedStatus) await page.close();
  },
});
