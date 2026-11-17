import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectEngineResourceLimits,
  resolveEffectiveEngineResources,
} from '../modules/engine/settings';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('engine resource limits', () => {
  it('leaves desktop settings untouched', () => {
    expect(resolveEffectiveEngineResources(8, 2048, { isMobile: false })).toEqual({
      threads: 8,
      hashSizeMb: 2048,
    });
  });

  it('bounds threads to the mobile cap and keeps one core for the interface', () => {
    expect(
      resolveEffectiveEngineResources(16, 1024, {
        isMobile: true,
        maxThreads: 3,
        maxHashSizeMb: 256,
      }),
    ).toEqual({ threads: 3, hashSizeMb: 256 });
  });

  it('never lowers a request that already fits the device', () => {
    expect(
      resolveEffectiveEngineResources(2, 64, {
        isMobile: true,
        maxThreads: 4,
        maxHashSizeMb: 256,
      }),
    ).toEqual({ threads: 2, hashSizeMb: 64 });
  });
});

describe('engine resource detection', () => {
  it('leaves desktop browsers unbounded', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      hardwareConcurrency: 12,
    });

    expect(detectEngineResourceLimits()).toEqual({ isMobile: false });
  });

  it('bounds phones to four threads and 256 MiB, keeping one core for the UI', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      hardwareConcurrency: 6,
    });

    expect(detectEngineResourceLimits()).toEqual({
      isMobile: true,
      maxThreads: 4,
      maxHashSizeMb: 256,
    });
  });

  it('never returns fewer than one thread on a single-core tablet', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel Tablet)',
      hardwareConcurrency: 1,
    });

    expect(detectEngineResourceLimits().maxThreads).toBe(1);
  });

  it('trusts userAgentData.mobile even with a desktop user agent', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
      userAgentData: { mobile: true },
      hardwareConcurrency: 8,
    });

    expect(detectEngineResourceLimits().isMobile).toBe(true);
  });
});
