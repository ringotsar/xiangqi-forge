/**
 * Declares the browser the dom project's suites run in, and preloads dictionaries.
 *
 * @remarks
 * This file is the setup of the `dom` project only — see `vitest-projects.ts` and
 * the `projects` block of `vite.config.ts`. The `pure` project (logic-only
 * suites, no UI, no module-level state) runs no setup at all, and
 * `src/tests/test-project-assignment.test.ts` keeps that membership honest.
 *
 * The interface language is resolved at startup from the visitor's saved choice and
 * the browser's declared languages (`src/modules/i18n/boot-language.ts`). Without a
 * declaration, the test environment announces English, so every test that reads a
 * French label would now render English and fail — for a reason that says nothing
 * about the code under test.
 *
 * The dom suites therefore declare themselves French, once, instead of every test
 * doing it: `playwright.config.ts` declares `locale: 'fr-FR'` for the browser suite
 * and `scripts/screenshots/generate-screenshots.mjs` captures with the same locale.
 * A test that needs another language stubs `navigator` itself
 * (`language-detection.test.ts`, `engine-resources.test.ts`), and this declaration
 * never overrides those stubs.
 *
 * Dictionaries are downloaded on demand in the application (`dictionary-loader.ts`).
 * They are preloaded here — once per dom suite, before its first test — so
 * `setLanguage` swaps synchronously. The preload is unconditional: when one config
 * served every suite, this file had to detect at runtime which Node suites had
 * pulled in `dictionary-loader` and skip the others. With two projects the split
 * itself is the filter, and the runtime detection — a peek at the worker's
 * evaluated modules, which is only meaningful while isolation is on — is gone.
 */
import { beforeAll } from 'vitest';

/** The browser language every dom test starts from. */
const TEST_BROWSER_LANGUAGE = 'fr-FR';

if (typeof navigator !== 'undefined') {
  Object.defineProperty(navigator, 'languages', {
    value: [TEST_BROWSER_LANGUAGE],
    configurable: true,
  });
  Object.defineProperty(navigator, 'language', {
    value: TEST_BROWSER_LANGUAGE,
    configurable: true,
  });
}

beforeAll(async () => {
  const { preloadAllDictionaries } = await import('../modules/i18n/dictionary-loader');
  await preloadAllDictionaries();
});
