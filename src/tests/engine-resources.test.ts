import { describe, expect, it } from 'vitest';
import { resolveEffectiveEngineResources } from '../modules/engine/settings';

describe('engine resource limits', () => {
  it('leaves desktop settings untouched', () => {
    expect(
      resolveEffectiveEngineResources(8, 2048, { isMobile: false })
    ).toEqual({ threads: 8, hashSizeMb: 2048 });
  });

  it('bounds threads to the mobile cap and keeps one core for the interface', () => {
    expect(
      resolveEffectiveEngineResources(16, 1024, {
        isMobile: true,
        maxThreads: 3,
        maxHashSizeMb: 256,
      })
    ).toEqual({ threads: 3, hashSizeMb: 256 });
  });

  it('never lowers a request that already fits the device', () => {
    expect(
      resolveEffectiveEngineResources(2, 64, {
        isMobile: true,
        maxThreads: 4,
        maxHashSizeMb: 256,
      })
    ).toEqual({ threads: 2, hashSizeMb: 64 });
  });
});
