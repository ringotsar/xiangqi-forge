/**
 * Declares the browser the unit suite runs in, and loads the eight dictionaries once.
 *
 * @remarks
 * The interface language is resolved at startup from the visitor's saved choice and
 * the browser's declared languages (`src/modules/i18n/boot-language.ts`). Without a
 * declaration, the test environment announces English, so every test that reads a
 * French label would now render English and fail — for a reason that says nothing
 * about the code under test.
 *
 * The suite therefore declares itself French, once, instead of every test doing it:
 * `playwright.config.ts` declares `locale: 'fr-FR'` for the browser suite and
 * `scripts/screenshots/generate-screenshots.mjs` captures with the same locale. A test that
 * needs another language stubs `navigator` itself (`language-detection.test.ts`,
 * `engine-resources.test.ts`), and this declaration never overrides those stubs.
 *
 * Dictionaries are downloaded on demand in the application (`dictionary-loader.ts`).
 * A suite that asserts on a translated label would otherwise have to become
 * asynchronous just to reach the dictionary it reads. They are therefore all loaded
 * once, before any test file runs: the cache is warm, `setLanguage` swaps
 * synchronously, and the assertions keep their shape. The tests that are *about* the
 * loading — `language-loading.test.tsx` — empty the cache themselves and observe a
 * real download.
 *
 * @packageDocumentation
 */
import { beforeAll } from 'vitest';
import { preloadAllDictionaries } from '../modules/i18n/dictionary-loader';

/** The browser language every test starts from. */
export const TEST_BROWSER_LANGUAGE = 'fr-FR';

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
  await preloadAllDictionaries();
});
