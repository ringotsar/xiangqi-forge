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
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';

/** The browser language every dom test starts from. */
const TEST_BROWSER_LANGUAGE = 'fr-FR';

/** Synthetic commit metadata satisfying Sidebar's format assertions when git is unavailable. */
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

function getGitExecutablePath(): string | null {
  const executableName = process.platform === 'win32' ? 'git.exe' : 'git';
  return (
    (process.env.PATH ?? '')
      .split(delimiter)
      .filter(Boolean)
      .map((directory) => resolve(directory, executableName))
      .find(existsSync) ?? null
  );
}

function readGitTestMetadata(): { hash: string; timestamp: string; hasChanges: boolean } {
  try {
    const gitExecutablePath = getGitExecutablePath();
    if (!gitExecutablePath) return FALLBACK_TEST_METADATA;
    const info = execFileSync(gitExecutablePath, ['show', '-s', '--format=%h %cI', 'HEAD'], {
      encoding: 'utf8',
    }).trim();
    const sep = info.indexOf(' ');
    if (sep < 1 || sep === info.length - 1) {
      return FALLBACK_TEST_METADATA;
    }
    const status = execFileSync(
      gitExecutablePath,
      ['status', '--porcelain', '--untracked-files=normal'],
      {
        encoding: 'utf8',
      },
    ).trim();
    return {
      hash: info.slice(0, sep),
      timestamp: info.slice(sep + 1),
      hasChanges: status.length > 0,
    };
  } catch {
    return FALLBACK_TEST_METADATA;
  }
}

// Bun test does not read Vite's `define` block; mirror the serve-time globals used by Sidebar tests.
if (
  !Reflect.has(globalThis, '__APP_COMMIT__') ||
  !Reflect.has(globalThis, '__APP_COMMIT_TIMESTAMP__') ||
  !Reflect.has(globalThis, '__APP_HAS_UNCOMMITTED_CHANGES__')
) {
  const metadata = readGitTestMetadata();
  if (!Reflect.has(globalThis, '__APP_COMMIT__')) {
    Reflect.set(globalThis, '__APP_COMMIT__', metadata.hash);
  }
  if (!Reflect.has(globalThis, '__APP_COMMIT_TIMESTAMP__')) {
    Reflect.set(globalThis, '__APP_COMMIT_TIMESTAMP__', metadata.timestamp);
  }
  if (!Reflect.has(globalThis, '__APP_HAS_UNCOMMITTED_CHANGES__')) {
    Reflect.set(globalThis, '__APP_HAS_UNCOMMITTED_CHANGES__', metadata.hasChanges);
  }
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
