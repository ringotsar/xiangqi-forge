/**
 * Persists the two sound preferences through the shared preference contract.
 *
 * @packageDocumentation
 */
import type { SoundSettings } from './types';
import { SOUND_ENABLED_PREFERENCE, SOUND_VOLUME_PREFERENCE } from '../preferences/registry';
import { loadPreference, savePreference } from '../preferences/preference-storage';

/**
 * Reads the sound preferences, each falling back to its own default.
 *
 * @remarks
 * The mute flag and the volume are read independently: a corrupted or
 * out-of-range device volume must not unmute the application, and a missing flag
 * must not reset a volume the user chose.
 */
export function loadSoundSettings(): SoundSettings {
  return {
    enabled: loadPreference(SOUND_ENABLED_PREFERENCE),
    volume: loadPreference(SOUND_VOLUME_PREFERENCE),
  };
}

/** Keeps the legacy on-disk representation; storage is optional for audio playback. */
export function saveSoundSettings(settings: SoundSettings): void {
  savePreference(SOUND_ENABLED_PREFERENCE, settings.enabled);
  savePreference(SOUND_VOLUME_PREFERENCE, settings.volume);
}
