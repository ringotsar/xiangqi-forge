import { describe, expect, it } from 'vitest';
import { parseAllowedHosts } from '../../vite.config';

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
});
