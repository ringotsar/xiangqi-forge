/**
 * Declares the browser the suite runs in, injects test build-time globals, and preloads the baseline dictionary.
 *
 * @remarks
 * This file is loaded via `--preload ./src/tests/setup.ts` by the `test`,
 * `test:watch`, and `test:coverage` scripts in `package.json`. It is deliberately
 * omitted from `test:dev-service`, which exercises only the CLI service scripts.
 *
 * The interface language is resolved at startup from the visitor's saved choice and
 * the browser's declared languages (`src/modules/i18n/boot-language.ts`). Without a
 * declaration, the test environment announces English, so every test that reads a
 * French label would now render English and fail — for a reason that says nothing
 * about the code under test.
 *
 * Dictionaries are downloaded on demand in the application (`dictionary-loader.ts`).
 * Only the French one is preloaded here — once per suite, before its first test —
 * because the suite declares itself French and `dictionaryFor` must answer
 * synchronously. English never needs a preload: `DEFAULT_DICTIONARY` is the
 * statically bundled English table. A suite that asserts translated text in other
 * languages manages its own cache; `test-project-assignment.test.ts` names the file
 * and the line when a suite breaks that rule.
 */
import { beforeAll } from 'bun:test';

/** The browser language every test starts from. */
const TEST_BROWSER_LANGUAGE = 'fr-FR';

/** Synthetic commit metadata satisfying Sidebar's format assertions without spawning git per file. */
const FALLBACK_TEST_METADATA = {
  hash: '0000000',
  timestamp: '2026-01-01T00:00:00+00:00',
  hasChanges: false,
} as const;

function declareFrenchBrowser(): void {
  if (typeof navigator === 'undefined') return;
  Object.defineProperty(navigator, 'languages', {
    value: [TEST_BROWSER_LANGUAGE],
    configurable: true,
  });
  Object.defineProperty(navigator, 'language', {
    value: TEST_BROWSER_LANGUAGE,
    configurable: true,
  });
}

// Bun test does not read Vite's `define` block; mirror the serve-time globals used by Sidebar tests.
if (!Reflect.has(globalThis, '__APP_COMMIT__')) {
  Reflect.set(globalThis, '__APP_COMMIT__', FALLBACK_TEST_METADATA.hash);
}
if (!Reflect.has(globalThis, '__APP_COMMIT_TIMESTAMP__')) {
  Reflect.set(globalThis, '__APP_COMMIT_TIMESTAMP__', FALLBACK_TEST_METADATA.timestamp);
}
if (!Reflect.has(globalThis, '__APP_HAS_UNCOMMITTED_CHANGES__')) {
  Reflect.set(globalThis, '__APP_HAS_UNCOMMITTED_CHANGES__', FALLBACK_TEST_METADATA.hasChanges);
}

declareFrenchBrowser();

beforeAll(async () => {
  // Re-apply in case a per-file `@vitest-environment happy-dom` registered
  // `navigator` after `--preload` executed.
  declareFrenchBrowser();
  const { loadDictionary } = await import('../modules/i18n/dictionary-loader');
  // The baseline dictionary of the language declared above; `en` needs no preload
  // (static default), every other language is a suite-level decision.
  await loadDictionary('fr');
});
