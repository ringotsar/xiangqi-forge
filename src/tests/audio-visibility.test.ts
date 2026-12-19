// @vitest-environment happy-dom
/**
 * Covers the foreground listener that revives an iOS-interrupted AudioContext.
 *
 * @packageDocumentation
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { audioService } from '../modules/audio';

function mockContext(state: string) {
  return {
    state,
    resume: vi.fn().mockResolvedValue(undefined),
    createGain: vi.fn(),
  };
}

afterEach(() => {
  audioService.setAudioContextForTesting(null, null);
  vi.restoreAllMocks();
});

describe('audio foreground resume', () => {
  it('resumes an interrupted context when the page becomes visible', () => {
    const ctx = mockContext('interrupted');
    audioService.setAudioContextForTesting(ctx as never, null);

    document.dispatchEvent(new Event('visibilitychange'));

    expect(ctx.resume).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the context is already running', () => {
    const ctx = mockContext('running');
    audioService.setAudioContextForTesting(ctx as never, null);

    document.dispatchEvent(new Event('visibilitychange'));

    expect(ctx.resume).not.toHaveBeenCalled();
  });
});
