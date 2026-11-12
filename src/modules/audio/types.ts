/**
 * Defines sound-event names, user preferences, and validation for audio settings.
 *
 * @remarks
 * These contracts are shared across UI and audio service layers and contain no
 * browser-side effects.
 *
 * @packageDocumentation
 */
import { z } from 'zod';

/** Procedural sound events emitted by Xiangqi gameplay. */
export type XiangqiSoundType = 'move' | 'capture' | 'check' | 'victory' | 'defeat';

/** User preferences for enabling and controlling game sounds. */
export interface SoundSettings {
  readonly enabled: boolean;
  readonly volume: number; // 0.0 to 1.0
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
