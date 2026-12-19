/**
 * Unit tests for the shared string helpers in `@xiangqi-forge/core/utils`.
 *
 * `trimTrailingSlashes` replaced two hand-written loops (the engine URL builder
 * and the deployment verifier), so its edge cases deserve their own cases:
 * nothing to strip, only slashes, and a long hostile run of slashes.
 */
import { describe, it, expect } from 'bun:test';
import { trimTrailingSlashes } from '../../packages/core/src/utils';

describe('trimTrailingSlashes', () => {
  it('removes every trailing slash', () => {
    expect(trimTrailingSlashes('https://alpha.example.com///')).toBe('https://alpha.example.com');
    expect(trimTrailingSlashes('https://alpha.example.com/')).toBe('https://alpha.example.com');
  });

  it('leaves a value without trailing slash untouched', () => {
    expect(trimTrailingSlashes('https://alpha.example.com/prefix')).toBe(
      'https://alpha.example.com/prefix',
    );
    expect(trimTrailingSlashes('abc')).toBe('abc');
  });

  it('collapses a string made only of slashes to an empty string', () => {
    expect(trimTrailingSlashes('/')).toBe('');
    expect(trimTrailingSlashes('////')).toBe('');
    expect(trimTrailingSlashes('')).toBe('');
  });

  it('never touches slashes that are not at the end', () => {
    expect(trimTrailingSlashes('/a/b/')).toBe('/a/b');
    expect(trimTrailingSlashes('//a//')).toBe('//a');
  });

  it('stays linear on a hostile input (no regex backtracking)', () => {
    const hostile = `${'/'.repeat(50_000)}a${'/'.repeat(50_000)}`;
    const started = performance.now();
    expect(trimTrailingSlashes(hostile)).toBe(`${'/'.repeat(50_000)}a`);
    expect(performance.now() - started).toBeLessThan(50);
  });
});
