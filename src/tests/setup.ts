/**
 * Declares the browser the unit suite runs in, and preloads dictionaries for UI suites.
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
 * Any suite that runs in `happy-dom` or imports `dictionary-loader.ts` (including
 * `ReactDOMServer` suites running in Node) preloads all eight dictionaries once before
 * its first test so `setLanguage` swaps synchronously. Pure Node suites (core rules,
 * PGN, UCI, CI classifiers) never import `dictionary-loader.ts` and skip compiling the
 * eight locale bundles in their worker. The tests that are *about* the loading —
 * `language-loading.test.tsx` — empty the cache themselves and observe a real download.
 *
 * @packageDocumentation
 */
import { beforeAll } from 'vitest';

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

function suiteUsesDictionaries(): boolean {
  if (typeof window !== 'undefined') return true;
  const evaluated = (
    globalThis as {
      __vitest_worker__?: {
        evaluatedModules?: { fileToModulesMap?: Map<string, Set<unknown>> };
      };
    }
  ).__vitest_worker__?.evaluatedModules?.fileToModulesMap;
  if (!(evaluated instanceof Map)) return true;
  for (const [filepath, modules] of evaluated) {
    if (
      /[\\/]src[\\/]modules[\\/]i18n[\\/]dictionary-loader\.ts$/.test(filepath) &&
      modules.size > 0
    ) {
      return true;
    }
  }
  return false;
}

beforeAll(async () => {
  if (!suiteUsesDictionaries()) return;
  const { preloadAllDictionaries } = await import('../modules/i18n/dictionary-loader');
  await preloadAllDictionaries();
});
