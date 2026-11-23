/**
 * Minimal Vitest configuration for the documentation guards.
 *
 * @remarks
 * The documentation-only CI step (`docs-only` pull requests) must run the guards that read
 * documentation without installing the workspace: `src/tests/docs-integrity.test.ts` and
 * `src/tests/issue-templates.test.ts`. Both read Markdown, TypeScript and YAML as text, so they need
 * no React, no Tailwind, no browser. The repository's `vite.config.ts` does load those plugins, so
 * loading it would fail before a single assertion — this config exists to keep that step
 * independent of the dependency tree.
 *
 * `issue-templates.test.ts` is added for a narrower reason: a change to `.github/` is **not**
 * classified as docs-only (`code-scope.ts` only ignores `docs/`, `*.md` and a few editor files), so
 * it already runs the full suite. Listing it here keeps the two guards together for the day the
 * classifier is widened, and documents that this file belongs to the documentation guards rather
 * than to the application tests.
 *
 * Keep it import-free. The moment it needs a plugin, the step can no longer run before
 * `bun install`, and the guard silently becomes another thing that only runs when code changes.
 */
export default {
  test: {
    environment: 'node',
    include: ['src/tests/docs-integrity.test.ts', 'src/tests/issue-templates.test.ts'],
  },
};
