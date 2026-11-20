/**
 * Git helpers shared by the CI change classifiers.
 *
 * @packageDocumentation
 */
import { execFileSync } from 'node:child_process';

/** Cumulative list of files a change adds, edits, deletes or renames, relative to its base. */
export function changedPaths(cwd: string, baseSha: string): string[] {
  const output = execFileSync(
    'git',
    ['diff', '--name-only', '--no-renames', '-z', baseSha, 'HEAD'],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024 },
  );
  return output.split('\0').filter(Boolean);
}

/** The all-zero SHA GitHub sends when a push creates a ref and there is no previous commit. */
export function isZeroSha(sha: string | undefined): boolean {
  return !sha || /^0+$/.test(sha);
}
