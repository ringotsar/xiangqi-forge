/**
 * Exposes shared audio-service settings and playback actions to React components.
 *
 * @remarks
 * The hook subscribes to service state; Web Audio lifecycle and persistence remain
 * encapsulated by `audioService`.
 *
 * @packageDocumentation
 */
import { useCallback, useSyncExternalStore } from 'react';
import { audioService } from './audio-service';
import type { SoundSettings, XiangqiSoundType } from './types';

const subscribeAudioSettings = (onStoreChange: () => void): (() => void) =>
  audioService.subscribe(onStoreChange);

const getAudioSettingsSnapshot = (): SoundSettings => audioService.getSettings();

/** Sound settings and playback actions returned by {@link useXiangqiAudio}. */
export interface UseXiangqiAudioReturn {
  readonly soundEnabled: boolean;
  readonly soundVolume: number;
  readonly toggleSound: () => boolean;
  readonly setSoundEnabled: (enabled: boolean) => void;
  readonly setSoundVolume: (volume: number) => void;
  readonly playSound: (type: XiangqiSoundType) => void;
  readonly playMoveOutcome: (isCapture: boolean, isCheck: boolean) => void;
}

/** Subscribes to sound settings and exposes Xiangqi audio playback actions. */
export function useXiangqiAudio(): UseXiangqiAudioReturn {
  const settings = useSyncExternalStore(
    subscribeAudioSettings,
    getAudioSettingsSnapshot,
    getAudioSettingsSnapshot,
  );

  const toggleSound = useCallback((): boolean => {
    return audioService.toggleEnabled();
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean): void => {
    audioService.setEnabled(enabled);
  }, []);

  const setSoundVolume = useCallback((volume: number): void => {
    audioService.setVolume(volume);
  }, []);

  const playSound = useCallback((type: XiangqiSoundType): void => {
    audioService.play(type);
  }, []);

  const playMoveOutcome = useCallback((isCapture: boolean, isCheck: boolean): void => {
    audioService.playMoveOutcome(isCapture, isCheck);
  }, []);

  return {
    soundEnabled: settings.enabled,
    soundVolume: settings.volume,
    toggleSound,
    setSoundEnabled,
    setSoundVolume,
    playSound,
    playMoveOutcome,
  };
}
