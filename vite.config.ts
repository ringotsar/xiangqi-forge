/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'path';
import { PURE_TEST_FILES } from './vitest-projects.ts';

/**
 * Parses an explicitly configured comma-separated host allowlist.
 *
 * @param value - Raw environment variable value.
 * @returns Trimmed host names, without empty entries.
 */
export function parseAllowedHosts(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);
}

/**
 * Resolves the independent development and preview host allowlists.
 *
 * @param environment - Environment variables used to configure Vite.
 * @returns Explicit allowlists for both Vite server types.
 */
export function resolveAllowedHosts(environment: Readonly<Record<string, string | undefined>>): {
  dev: string[];
  preview: string[];
} {
  return {
    dev: parseAllowedHosts(environment.DEV_ALLOWED_HOSTS),
    preview: parseAllowedHosts(environment.PREVIEW_ALLOWED_HOSTS),
  };
}

/**
 * Resolves Vitest coverage reporters, omitting the multi-file LCOV/HTML output in CI
 * where only `coverage-summary.json` and console output are read.
 *
 * @param environment - Environment variables used to configure Vitest.
 * @returns Ordered list of Istanbul/v8 coverage reporter names.
 */
export function resolveCoverageReporters(
  environment: Readonly<Record<string, string | undefined>>,
): ('text' | 'lcov' | 'json-summary')[] {
  const isCi = Boolean(environment.CI && environment.CI !== 'false' && environment.CI !== '0');
  return isCi ? ['text', 'json-summary'] : ['text', 'lcov', 'json-summary'];
}

function getGitExecutablePath(): string | null {
  const executableName = process.platform === 'win32' ? 'git.exe' : 'git';
  const executablePath = (process.env.PATH ?? '')
    .split(path.delimiter)
    .filter(Boolean)
    .map((directory) => path.resolve(directory, executableName))
    .find(existsSync);

  return executablePath ?? null;
}

function getGitCommitMetadata(gitExecutablePath: string): { hash: string; timestamp: string } {
  const output = execFileSync(gitExecutablePath, ['show', '-s', '--format=%h %cI', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  const separatorIndex = output.indexOf(' ');

  if (separatorIndex < 1 || separatorIndex === output.length - 1) {
    throw new Error('Git returned invalid commit metadata.');
  }

  return {
    hash: output.slice(0, separatorIndex),
    timestamp: output.slice(separatorIndex + 1),
  };
}

/** Commit metadata shown in the dev footer; empty when git is unavailable (e.g. archive builds). */
const EMPTY_APP_VERSION = { hash: '', timestamp: '', hasUncommittedChanges: false } as const;

function getDevelopmentMetadata(): {
  hash: string;
  timestamp: string;
  hasUncommittedChanges: boolean;
} {
  try {
    const gitExecutablePath = getGitExecutablePath();

    if (!gitExecutablePath) {
      throw new Error('Git executable was not found in PATH.');
    }

    return {
      ...getGitCommitMetadata(gitExecutablePath),
      hasUncommittedChanges:
        execFileSync(gitExecutablePath, ['status', '--porcelain', '--untracked-files=normal'], {
          encoding: 'utf8',
        }).trim().length > 0,
    };
  } catch (error) {
    console.warn(
      '[vite] Git metadata unavailable — running without commit info:',
      error instanceof Error ? error.message : error,
    );
    return EMPTY_APP_VERSION;
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
  const appVersion =
    command === 'serve'
      ? getDevelopmentMetadata()
      : { hash: '', timestamp: '', hasUncommittedChanges: false };
  const allowedHosts = resolveAllowedHosts(process.env);

  return {
    plugins: [tailwindcss(), react()],
    define: {
      __APP_COMMIT__: JSON.stringify(appVersion.hash),
      __APP_COMMIT_TIMESTAMP__: JSON.stringify(appVersion.timestamp),
      __APP_HAS_UNCOMMITTED_CHANGES__: JSON.stringify(appVersion.hasUncommittedChanges),
    },
    worker: {
      format: 'es',
    },
    server: {
      allowedHosts: allowedHosts.dev,
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
    preview: {
      allowedHosts: allowedHosts.preview,
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
    build: {
      sourcemap: false,
      rolldownOptions: {
        output: {
          comments: {
            legal: false,
          },
          minify:
            process.env.NODE_ENV === 'production'
              ? {
                  compress: {
                    dropConsole: true,
                    dropDebugger: true,
                  },
                }
              : false,
        },
      },
    },
    test: {
      // Two projects, one membership list (`vitest-projects.ts`), kept honest by
      // `src/tests/test-project-assignment.test.ts`.
      //
      // "pure" — logic-only suites: no DOM, no module-level state, no
      // dictionaries. Sharing one module registry per worker (`isolate: false`)
      // removes the per-file re-evaluation of the whole graph; the guard test
      // keeps rendering suites and stateful application modules out of this list.
      // "dom" — everything else in `src/tests`: per-file isolation (the suites
      // touch application singletons) and the French-browser setup. The suite
      // runs as a French browser; see the setup file for why.
      projects: [
        {
          extends: true,
          test: {
            name: 'pure',
            include: [...PURE_TEST_FILES],
            environment: 'node',
            isolate: false,
            setupFiles: [],
          },
        },
        {
          extends: true,
          test: {
            name: 'dom',
            include: ['src/tests/**/*.test.ts', 'src/tests/**/*.test.tsx'],
            exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**', ...PURE_TEST_FILES],
            // No global environment here: the happy-dom suites opt in per file
            // with `@vitest-environment` docblocks; the ReactDOMServer suites
            // and the stateful engine/audio suites run in Node, as before.
            setupFiles: ['./src/tests/setup.ts'],
            isolate: true,
          },
        },
      ],
      coverage: {
        provider: 'v8',
        reporter: resolveCoverageReporters(process.env),
        reportsDirectory: './coverage',
        // A floor, not a goal: set just under the measured values so a PR that
        // drops tested code fails, while legitimate dips (deleting tests along
        // with the code they covered) stay possible. Raise it deliberately with
        // `bun run test:coverage --coverage.thresholds.autoUpdate`, and never
        // chase 100%: the last lines are defensive and platform branches.
        thresholds: {
          lines: 88,
          statements: 87,
          functions: 81,
          branches: 80,
        },
        include: [
          'src/**/*.ts',
          'src/**/*.tsx',
          'packages/core/src/**/*.ts',
          'packages/design/src/**/*.ts',
        ],
        exclude: [
          'src/**/*.d.ts',
          'packages/core/src/**/*.d.ts',
          'packages/design/src/**/*.d.ts',
          'src/tests/**',
          'src/main.tsx',
          'packages/core/src/i18n/locales/**',
        ],
      },
    },
  };
});
