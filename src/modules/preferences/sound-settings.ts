/**
 * Defines the sound preference contract: default values, storage keys and validator.
 *
 * @remarks
 * Same reason as `theme-mode.ts`: the preference registry must describe the sound
 * preferences without importing the audio module, which itself reads the registry to
 * store them. The types stay here rather than in `audio` so that this file depends on
 * `zod` alone; `audio/types.ts` re-exports them for the audio module's own consumers.
 *
 * @packageDocumentation
 */
import { z } from 'zod';

/** User preferences for enabling and controlling game sounds. */
export interface SoundSettings {
  readonly enabled: boolean;
  /** Playback volume, from 0 (silent) to 1 (full). */
  readonly volume: number;
}

/** Local-storage keys used for individual sound preferences. */
export const SOUND_STORAGE_KEYS = {
  ENABLED: 'xiangqi_sound_enabled',
  VOLUME: 'xiangqi_sound_volume',
} as const;

/** Default sound preference values. */
export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 0.75,
} as const;

/** Validates sound preferences read from storage or supplied by the UI. */
export const soundSettingsSchema = z.object({
  enabled: z.boolean(),
  volume: z.number().min(0).max(1),
});
