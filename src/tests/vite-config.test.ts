import { describe, expect, it } from 'vitest';
import {
  parseAllowedHosts,
  resolveAllowedHosts,
  resolveCoverageReporters,
} from '../../vite.config';

describe('Vite allowed-host configuration', () => {
  it('returns no hosts when the variable is absent', () => {
    expect(parseAllowedHosts(undefined)).toEqual([]);
  });

  it('splits, trims and ignores empty host entries', () => {
    expect(parseAllowedHosts(' dev.example.test, ,preview.example.test ,, ')).toEqual([
      'dev.example.test',
      'preview.example.test',
    ]);
  });

  it('preserves a wildcard suffix explicitly opted into', () => {
    expect(parseAllowedHosts('.sandbox.example')).toEqual(['.sandbox.example']);
  });

  it('keeps development hosts out of preview when only DEV_ALLOWED_HOSTS is set', () => {
    expect(
      resolveAllowedHosts({
        DEV_ALLOWED_HOSTS: 'dev.example.test',
      }),
    ).toEqual({
      dev: ['dev.example.test'],
      preview: [],
    });
  });

  it('omits lcov coverage output in CI while preserving it locally', () => {
    expect(resolveCoverageReporters({})).toEqual(['text', 'lcov', 'json-summary']);
    expect(resolveCoverageReporters({ CI: '' })).toEqual(['text', 'lcov', 'json-summary']);
    expect(resolveCoverageReporters({ CI: 'false' })).toEqual(['text', 'lcov', 'json-summary']);
    expect(resolveCoverageReporters({ CI: '0' })).toEqual(['text', 'lcov', 'json-summary']);
    expect(resolveCoverageReporters({ CI: 'true' })).toEqual(['text', 'json-summary']);
    expect(resolveCoverageReporters({ CI: '1' })).toEqual(['text', 'json-summary']);
  });
});
