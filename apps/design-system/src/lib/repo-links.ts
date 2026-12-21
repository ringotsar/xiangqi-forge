/**
 * Builds verified GitHub URLs linking charter governance entries to repository files.
 *
 * @packageDocumentation
 */

const REPOSITORY_BASE_URL = 'https://github.com/ringotsar/xiangqi-forge';

/** Link kind matching GitHub's `blob` (file) and `tree` (directory) routes. */
export type RepoLinkKind = 'blob' | 'tree';

/**
 * Returns the canonical GitHub URL pointing to a file or directory on `main`.
 *
 * @param repoPath - Repository-relative POSIX path without leading slash.
 * @param kind - `'blob'` for files, `'tree'` for directories. Defaults to `'blob'`.
 * @param fragment - Optional URL anchor fragment without leading `#`.
 */
export function repoFileUrl(
  repoPath: string,
  kind: RepoLinkKind = 'blob',
  fragment?: string,
): string {
  const normalized = repoPath.replace(/^\/+/, '');
  const hash = fragment ? `#${fragment.replace(/^#/, '')}` : '';
  return `${REPOSITORY_BASE_URL}/${kind}/main/${normalized}${hash}`;
}

/**
 * Static list of repository files referenced by the foundation shell and governance
 * section. Verified against disk by `src/tests/design-system-build.test.ts`.
 */
export const REPO_LINK_TARGETS: readonly string[] = [
  'packages/design/src/ui-tokens.ts',
  'packages/design/src/themes.ts',
  'packages/ui/src/index.ts',
  'packages/ui/src/styles.css',
  'docs/decisions/ADR-030-design-system-compiled-app.md',
  'docs/roadmap/current/plan-design-system-spa.md',
];
