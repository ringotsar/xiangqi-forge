/**
 * Defines the sound-event names and re-exports the sound preference contract.
 *
 * @remarks
 * These contracts are shared across UI and audio service layers and contain no
 * browser-side effects.
 *
 * @packageDocumentation
 */
import {
  DEFAULT_SOUND_SETTINGS,
  SOUND_STORAGE_KEYS,
  soundSettingsSchema,
  type SoundSettings,
} from '../preferences/sound-settings';

// The preference contract itself lives in `preferences` (see
// `preferences/sound-settings.ts`): this module re-exports it so the audio code keeps
// one import surface.
export { DEFAULT_SOUND_SETTINGS, SOUND_STORAGE_KEYS, soundSettingsSchema, type SoundSettings };

/** Procedural sound events emitted by Xiangqi gameplay. */
export type XiangqiSoundType = 'move' | 'capture' | 'check' | 'victory' | 'defeat';
