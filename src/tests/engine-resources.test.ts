import { afterEach, describe, expect, it, vi } from 'bun:test';
import {
  detectEngineResourceLimits,
  resolveEffectiveEngineResources,
} from '@xiangqi-forge/core/engine';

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

  it('bounds an iPad requesting a desktop site even without an iPad user agent token', () => {
    vi.stubGlobal('navigator', {
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
      maxTouchPoints: 5,
      hardwareConcurrency: 8,
    });

    expect(detectEngineResourceLimits()).toEqual({
      isMobile: true,
      maxThreads: 4,
      maxHashSizeMb: 256,
    });
    expect(resolveEffectiveEngineResources(16, 1024)).toEqual({
      threads: 4,
      hashSizeMb: 256,
    });
  });

  it('reserves an interface core on a desktop-identified two-core iPad', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)',
      maxTouchPoints: 5,
      hardwareConcurrency: 2,
    });

    expect(detectEngineResourceLimits().maxThreads).toBe(1);
  });

  it.each([0, 1, undefined])('does not treat a Mac with %s touch points as an iPad', (points) => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      maxTouchPoints: points,
      hardwareConcurrency: 12,
    });

    expect(detectEngineResourceLimits()).toEqual({ isMobile: false });
    expect(resolveEffectiveEngineResources(8, 1024)).toEqual({ threads: 8, hashSizeMb: 1024 });
  });

  it('does not impose mobile limits on a Windows touchscreen desktop', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      maxTouchPoints: 10,
      hardwareConcurrency: 12,
    });

    expect(detectEngineResourceLimits()).toEqual({ isMobile: false });
  });

  it('uses conservative core defaults when mobile hardware concurrency is unavailable', () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (iPad)', maxTouchPoints: 5 });

    expect(detectEngineResourceLimits()).toEqual({
      isMobile: true,
      maxThreads: 3,
      maxHashSizeMb: 256,
    });
  });

  it('does not access browser properties in an environment without navigator', () => {
    vi.stubGlobal('navigator', undefined);

    expect(detectEngineResourceLimits()).toEqual({ isMobile: false });
  });
});
