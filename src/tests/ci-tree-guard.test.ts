import { describe, expect, it } from 'bun:test';
import { shouldRunHeavy, touchesGuardedSurface } from '../../.github/ci/tree-guard';

describe('tree guard', () => {
  it('replays the heavy suite when the merge carries a different tree', () => {
    expect(shouldRunHeavy({ sameTree: false, mergeChangedPaths: [], forceFull: false })).toBe(true);
  });

  it('skips the heavy suite when the merge carries the tree already tested', () => {
    expect(
      shouldRunHeavy({ sameTree: true, mergeChangedPaths: ['src/App.tsx'], forceFull: false }),
    ).toBe(false);
  });

  it.each([
    '.github/workflows/ci.yml',
    '.github/ci/tree-guard.ts',
    '.github/dependabot.yml',
    'bun.lock',
    'package.json',
  ])('replays the heavy suite when the merge touches %s', (path) => {
    expect(touchesGuardedSurface([path])).toBe(true);
    expect(shouldRunHeavy({ sameTree: true, mergeChangedPaths: [path], forceFull: false })).toBe(
      true,
    );
  });

  it.each(['src/App.tsx', 'packages/core/src/index.ts', 'docs/README.md', 'package-lock.json'])(
    'treats %s as outside the guarded surface',
    (path) => {
      expect(touchesGuardedSurface([path])).toBe(false);
    },
  );

  it('honours the escape hatch even when the trees match', () => {
    expect(shouldRunHeavy({ sameTree: true, mergeChangedPaths: [], forceFull: true })).toBe(true);
  });
});
