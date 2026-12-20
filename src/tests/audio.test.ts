/**
 * Tests procedural sound synthesis, audio-service preferences, and browser audio fallbacks.
 *
 * @packageDocumentation
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'bun:test';
import {
  audioService,
  DEFAULT_SOUND_SETTINGS,
  SOUND_STORAGE_KEYS,
  synthesizeMoveSound,
  synthesizeCaptureSound,
  synthesizeCheckSound,
  synthesizeVictorySound,
  synthesizeDefeatSound,
} from '../modules/audio';

function createMockAudioContext() {
  const mockParam = () => ({
    value: 1,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    connect: vi.fn(),
  });

  const mockNode = () => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
  });

  const destination = mockNode();

  const ctx = {
    currentTime: 0.1,
    sampleRate: 44100,
    state: 'running' as AudioContextState,
    destination,
    resume: vi.fn().mockResolvedValue(undefined),
    createBuffer: vi.fn((_channels: number, length: number, _rate: number) => ({
      getChannelData: vi.fn(() => new Float32Array(length)),
    })),
    createBufferSource: vi.fn(() => ({
      ...mockNode(),
      buffer: null,
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createOscillator: vi.fn(() => ({
      ...mockNode(),
      type: 'sine' as OscillatorType,
      frequency: mockParam(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createGain: vi.fn(() => ({
      ...mockNode(),
      gain: mockParam(),
    })),
    createBiquadFilter: vi.fn(() => ({
      ...mockNode(),
      type: 'lowpass' as BiquadFilterType,
      frequency: mockParam(),
      Q: mockParam(),
    })),
  };

  return { ctx: ctx as unknown as AudioContext, destination: destination as unknown as AudioNode };
}

describe('Xiangqi Forge Web Audio Procedural Synthesis', () => {
  let mockCtx: AudioContext;
  let mockDest: AudioNode;

  beforeEach(() => {
    const mock = createMockAudioContext();
    mockCtx = mock.ctx;
    mockDest = mock.destination;
  });

  it('should synthesize traditional wooden piece snap (move sound)', () => {
    expect(() => {
      synthesizeMoveSound(mockCtx, mockDest, 0.8);
    }).not.toThrow();

    expect(mockCtx.createBuffer).toHaveBeenCalled();
    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
    expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
  });

  it('should synthesize distinctive piece capture sound with dual impact', () => {
    expect(() => {
      synthesizeCaptureSound(mockCtx, mockDest, 0.9);
    }).not.toThrow();

    expect(mockCtx.createBufferSource).toHaveBeenCalled();
    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
  });

  it('should synthesize traditional resonant bronze gong/bell warning ("Jiāng!")', () => {
    expect(() => {
      synthesizeCheckSound(mockCtx, mockDest, 0.85);
    }).not.toThrow();

    // Check sound uses multiple inharmonic partial oscillators and an initial strike
    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
  });

  it('should synthesize celebratory Chinese pentatonic victory jingle', () => {
    expect(() => {
      synthesizeVictorySound(mockCtx, mockDest, 0.7);
    }).not.toThrow();

    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
  });

  it('should synthesize somber descending Chinese pentatonic defeat motif', () => {
    expect(() => {
      synthesizeDefeatSound(mockCtx, mockDest, 0.7);
    }).not.toThrow();

    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
    expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
  });
});

describe('XiangqiAudioService Preferences and State Management', () => {
  let mockCtx: AudioContext;
  let mockGain: GainNode;

  beforeEach(() => {
    const mock = createMockAudioContext();
    mockCtx = mock.ctx;
    mockGain = mockCtx.createGain();
    audioService.setAudioContextForTesting(mockCtx, mockGain);
    audioService.setEnabled(true);
    audioService.setVolume(DEFAULT_SOUND_SETTINGS.volume);
  });

  afterEach(() => {
    audioService.setAudioContextForTesting(null, null);
    try {
      window.localStorage.removeItem(SOUND_STORAGE_KEYS.ENABLED);
      window.localStorage.removeItem(SOUND_STORAGE_KEYS.VOLUME);
    } catch {
      // Some environments disallow storage access.
    }
  });

  it('should toggle sound enabled state and notify subscribers', () => {
    let notifiedState = audioService.isEnabled();
    const unsubscribe = audioService.subscribe((s) => {
      notifiedState = s.enabled;
    });

    expect(audioService.isEnabled()).toBe(true);

    const toggled = audioService.toggleEnabled();
    expect(toggled).toBe(false);
    expect(audioService.isEnabled()).toBe(false);
    expect(notifiedState).toBe(false);

    audioService.toggleEnabled();
    expect(audioService.isEnabled()).toBe(true);
    expect(notifiedState).toBe(true);

    unsubscribe();
  });

  it('should set and clamp volume level between 0 and 1', () => {
    audioService.setVolume(0.5);
    expect(audioService.getVolume()).toBe(0.5);

    // Negative volume clamps to 0
    audioService.setVolume(-0.2);
    expect(audioService.getVolume()).toBe(0);

    // Volume exceeding 1 clamps to 1
    audioService.setVolume(1.8);
    expect(audioService.getVolume()).toBe(1);
  });

  it('should play sounds without throwing when enabled', () => {
    expect(() => {
      audioService.play('move');
      audioService.play('capture');
      audioService.play('check');
      audioService.play('victory');
      audioService.play('defeat');
    }).not.toThrow();
  });

  it('uses fixed gain on touch-first devices without overwriting the saved volume', () => {
    let coarse = true;
    const matchMedia = vi.fn(() => ({ matches: coarse }));
    const values = new Map<string, string>();
    vi.stubGlobal('window', {
      matchMedia,
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });
    try {
      audioService.setVolume(0);
      audioService.play('move');
      expect(matchMedia).toHaveBeenCalledWith('(pointer: coarse)');
      expect(mockGain.gain.setValueAtTime).toHaveBeenLastCalledWith(
        DEFAULT_SOUND_SETTINGS.volume,
        mockCtx.currentTime,
      );
      expect(values.get(SOUND_STORAGE_KEYS.VOLUME)).toBe('0');
      expect(audioService.getVolume()).toBe(0);

      coarse = false;
      audioService.play('move');
      expect(mockGain.gain.setValueAtTime).toHaveBeenLastCalledWith(0, mockCtx.currentTime);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should mute and not invoke synthesis when disabled', () => {
    audioService.setEnabled(false);

    const initialCallCount = vi.mocked(mockCtx.createOscillator).mock.calls.length;
    audioService.play('move');
    audioService.play('capture');
    expect(vi.mocked(mockCtx.createOscillator).mock.calls.length).toBe(initialCallCount);
  });

  it('should resume suspended AudioContext on user interaction', () => {
    const suspendedMock = createMockAudioContext();
    (suspendedMock.ctx as { state: AudioContextState }).state = 'suspended';
    audioService.setAudioContextForTesting(suspendedMock.ctx, suspendedMock.ctx.createGain());

    audioService.ensureAudioContext();
    expect(suspendedMock.ctx.resume).toHaveBeenCalled();
  });

  it('should resume an iOS "interrupted" AudioContext', () => {
    const interruptedMock = createMockAudioContext();
    (interruptedMock.ctx as unknown as { state: string }).state = 'interrupted';
    audioService.setAudioContextForTesting(interruptedMock.ctx, interruptedMock.ctx.createGain());

    audioService.ensureAudioContext();

    expect(interruptedMock.ctx.resume).toHaveBeenCalled();
  });

  it('should play appropriate move outcome (move vs capture, check delayed)', () => {
    vi.useFakeTimers();
    try {
      const playSpy = vi.spyOn(audioService, 'play');

      // Regular non-capturing move without check
      audioService.playMoveOutcome(false, false);
      expect(playSpy).toHaveBeenCalledWith('move');

      playSpy.mockClear();

      // Capture move with check
      audioService.playMoveOutcome(true, true);
      expect(playSpy).toHaveBeenCalledWith('capture');

      // Check alert is scheduled after small acoustic offset
      vi.advanceTimersByTime(70);
      expect(playSpy).toHaveBeenCalledWith('check');

      playSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('should handle corrupted localStorage data gracefully and fallback to default', () => {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEYS.ENABLED, 'invalid-bool');
      window.localStorage.setItem(SOUND_STORAGE_KEYS.VOLUME, 'invalid-num');
    } catch {
      // Defaults also apply when storage is unavailable.
    }

    const settings = audioService.getSettings();
    expect(settings).toBeDefined();
    expect(typeof settings.enabled).toBe('boolean');
    expect(typeof settings.volume).toBe('number');
  });
});
