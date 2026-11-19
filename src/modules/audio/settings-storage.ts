import { DEFAULT_SOUND_SETTINGS, SOUND_STORAGE_KEYS, soundSettingsSchema } from './types';
import type { SoundSettings } from './types';

/** Reads the existing keys independently: a bad device volume must not unmute the app. */
export function loadSoundSettings(): SoundSettings {
  try {
    const storage = window.localStorage;
    const enabled = storage.getItem(SOUND_STORAGE_KEYS.ENABLED);
    const volume = storage.getItem(SOUND_STORAGE_KEYS.VOLUME);
    const parsedVolume = soundSettingsSchema.shape.volume.safeParse(
      volume?.trim() ? Number(volume) : undefined,
    );

    return {
      enabled:
        enabled === 'true' || enabled === 'false'
          ? enabled === 'true'
          : DEFAULT_SOUND_SETTINGS.enabled,
      volume: parsedVolume.success ? parsedVolume.data : DEFAULT_SOUND_SETTINGS.volume,
    };
  } catch {
    return DEFAULT_SOUND_SETTINGS;
  }
}

/** Keeps the legacy on-disk representation; storage is optional for audio playback. */
export function saveSoundSettings(settings: SoundSettings): void {
  try {
    const storage = window.localStorage;
    storage.setItem(SOUND_STORAGE_KEYS.ENABLED, String(settings.enabled));
    storage.setItem(SOUND_STORAGE_KEYS.VOLUME, String(settings.volume));
  } catch {
    // The audio service keeps the settings in memory for this session.
  }
}
