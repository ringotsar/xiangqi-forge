/**
 * `test` and `expect` shared by the end-to-end specs of the application.
 *
 * @packageDocumentation
 */

import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

/**
 * Playwright's `test`, which in CI closes the page of a test that ended as expected.
 *
 * @remarks
 * With `screenshot: 'only-on-failure'`, Playwright still captures every open page when the
 * browser context closes, then deletes the image if the test passed. With no page left, it
 * captures nothing. A failed test keeps its page, so its screenshot is taken as before.
 * Outside CI, `screenshot: 'on'` keeps the captures of passing tests: the page stays open.
 * `design-system.spec.ts` carries a copy of this override: change both together.
 */
export const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    await use(page);
    if (process.env.CI && testInfo.status === testInfo.expectedStatus) await page.close();
  },
});
