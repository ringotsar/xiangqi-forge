import { z } from 'zod';

export type XiangqiSoundType = 'move' | 'capture' | 'check' | 'victory' | 'defeat';

export interface SoundSettings {
  readonly enabled: boolean;
  readonly volume: number; // 0.0 to 1.0
}

export const SOUND_STORAGE_KEYS = {
  ENABLED: 'xiangqi_sound_enabled',
  VOLUME: 'xiangqi_sound_volume',
} as const;

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 0.75,
} as const;

export const soundSettingsSchema = z.object({
  enabled: z.boolean(),
  volume: z.number().min(0).max(1),
});
