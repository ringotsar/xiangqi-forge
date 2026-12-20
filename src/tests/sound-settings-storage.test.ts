// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { loadSoundSettings, saveSoundSettings } from '../modules/audio/settings-storage';
import { DEFAULT_SOUND_SETTINGS, SOUND_STORAGE_KEYS } from '../modules/audio/types';

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe('sound preference storage', () => {
  it('round-trips settings with the existing keys, including zero volume', () => {
    saveSoundSettings({ enabled: false, volume: 0 });
    expect(window.localStorage.getItem(SOUND_STORAGE_KEYS.ENABLED)).toBe('false');
    expect(window.localStorage.getItem(SOUND_STORAGE_KEYS.VOLUME)).toBe('0');
    expect(loadSoundSettings()).toEqual({ enabled: false, volume: 0 });
  });

  it.each(['not-a-number', '1.5', '0.5junk', ''])('keeps mute with invalid volume %j', (volume) => {
    window.localStorage.setItem(SOUND_STORAGE_KEYS.ENABLED, 'false');
    window.localStorage.setItem(SOUND_STORAGE_KEYS.VOLUME, volume);
    expect(loadSoundSettings()).toEqual({ ...DEFAULT_SOUND_SETTINGS, enabled: false });
  });

  it('keeps volume with an invalid enabled flag', () => {
    window.localStorage.setItem(SOUND_STORAGE_KEYS.ENABLED, 'invalid');
    window.localStorage.setItem(SOUND_STORAGE_KEYS.VOLUME, '0.25');
    expect(loadSoundSettings()).toEqual({ ...DEFAULT_SOUND_SETTINGS, volume: 0.25 });
  });

  it('falls back safely when browser storage is blocked', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('Storage unavailable');
      },
    });
    expect(loadSoundSettings()).toEqual(DEFAULT_SOUND_SETTINGS);
    expect(() => saveSoundSettings({ enabled: false, volume: 0 })).not.toThrow();
  });
});
