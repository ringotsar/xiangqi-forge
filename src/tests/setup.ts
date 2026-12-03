/**
 * Declares the browser the dom project's suites run in, and preloads the baseline dictionary.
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
 * Only the French one is preloaded here — once per dom suite, before its first test —
 * because the suite declares itself French and `dictionaryFor` must answer
 * synchronously. English never needs a preload: `DEFAULT_DICTIONARY` is the
 * statically bundled English table, so `dictionaryFor` answers English for any
 * language that has not arrived yet. A suite that asserts translated text in other
 * languages manages its own cache — warm exactly what it asserts
 * (`loadDictionary('de')`, see `board-piece-theme.test.ts`; `preloadAllDictionaries`
 * when it really renders all eight, see `custom-difficulty-modal.test.tsx`) or reset
 * and observe the real download (`resetDictionaryCache`, see
 * `language-loading.test.tsx`); `test-project-assignment.test.ts` names the file and
 * the line when a suite breaks that rule.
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
  const { loadDictionary } = await import('../modules/i18n/dictionary-loader');
  // The baseline dictionary of the language declared above; `en` needs no preload
  // (static default), every other language is a suite-level decision.
  await loadDictionary('fr');
});
