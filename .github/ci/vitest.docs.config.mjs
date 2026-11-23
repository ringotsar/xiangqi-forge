/**
 * Minimal Vitest configuration for the documentation guards.
 *
 * @remarks
 * The documentation-only CI step (`docs-only` pull requests) must run
 * `src/tests/docs-integrity.test.ts` without installing the workspace: the test reads Markdown and
 * TypeScript as text, so it needs no React, no Tailwind, no browser. The repository's
 * `vite.config.ts` does load those plugins, so loading it would fail before a single assertion —
 * this config exists to keep that step independent of the dependency tree.
 *
 * Keep it import-free. The moment it needs a plugin, the step can no longer run before
 * `bun install`, and the guard silently becomes another thing that only runs when code changes.
 */
export default {
  test: {
    environment: 'node',
    include: ['src/tests/docs-integrity.test.ts'],
  },
};
