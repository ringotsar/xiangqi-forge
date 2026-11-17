/**
 * Manages sound preferences and procedural Web Audio playback for Xiangqi events.
 *
 * @remarks
 * This service is the browser-audio and local-storage boundary; UI components
 * subscribe to its typed settings and do not manipulate audio nodes directly.
 *
 * @packageDocumentation
 */
import {
  DEFAULT_SOUND_SETTINGS,
  SOUND_STORAGE_KEYS,
  soundSettingsSchema,
  type SoundSettings,
  type XiangqiSoundType,
} from './types';
import {
  synthesizeCaptureSound,
  synthesizeCheckSound,
  synthesizeDefeatSound,
  synthesizeMoveSound,
  synthesizeVictorySound,
} from './sound-synthesizer';

type SettingsListener = (settings: SoundSettings) => void;

class XiangqiAudioService {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private settings: SoundSettings;
  private listeners = new Set<SettingsListener>();
  private visibilityHandler: (() => void) | null = null;

  constructor() {
    this.settings = this.loadInitialSettings();
    this.installVisibilityResume();
  }

  /**
   * Resumes a context that iOS suspended or flagged as `interrupted`.
   *
   * Safari uses the non-standard `interrupted` state after a phone call, the
   * lock screen or a tab switch; `resume()` is the only way back to `running`.
   */
  private resumeIfNeeded(): void {
    const ctx = this.audioCtx;
    if (!ctx || (ctx.state as string) === 'running') return;
    try {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === 'function') {
        void resumed.catch(() => {
          // Still locked: the next user gesture retries.
        });
      }
    } catch {
      // Ignore browsers that refuse to resume outside a user gesture.
    }
  }

  /** Resumes audio when the user comes back to a visible page. */
  private installVisibilityResume(): void {
    if (typeof document === 'undefined' || this.visibilityHandler) return;
    this.visibilityHandler = () => {
      if (document.visibilityState === 'visible') {
        this.resumeIfNeeded();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  /**
   * Loads initial sound preferences from LocalStorage with safe Zod parsing.
   */
  private loadInitialSettings(): SoundSettings {
    if (typeof window === 'undefined') {
      return DEFAULT_SOUND_SETTINGS;
    }

    try {
      const storedEnabled = window.localStorage.getItem(SOUND_STORAGE_KEYS.ENABLED);
      const storedVolume = window.localStorage.getItem(SOUND_STORAGE_KEYS.VOLUME);

      const raw = {
        enabled: storedEnabled !== null ? storedEnabled === 'true' : DEFAULT_SOUND_SETTINGS.enabled,
        volume: storedVolume !== null ? Number.parseFloat(storedVolume) : DEFAULT_SOUND_SETTINGS.volume,
      };

      const parsed = soundSettingsSchema.safeParse(raw);
      if (parsed.success) {
        return parsed.data;
      }
    } catch {
      // LocalStorage access may fail in private browsing or headless environments
    }

    return DEFAULT_SOUND_SETTINGS;
  }

  /**
   * Persists current settings to localStorage.
   */
  private persistSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEYS.ENABLED, String(this.settings.enabled));
      window.localStorage.setItem(SOUND_STORAGE_KEYS.VOLUME, String(this.settings.volume));
    } catch {
      // Ignore quota/private mode errors
    }
  }

  /**
   * Lazily initializes or resumes the Web Audio context.
   */
  public ensureAudioContext(): AudioContext | null {
    if (this.audioCtx) {
      this.resumeIfNeeded();
      return this.audioCtx;
    }

    if (typeof window === 'undefined') {
      return null;
    }

    const AudioCtxClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtxClass) {
      return null;
    }

    try {
      this.audioCtx = new AudioCtxClass();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.setValueAtTime(this.settings.volume, this.audioCtx.currentTime);
      this.masterGain.connect(this.audioCtx.destination);
    } catch {
      return null;
    }

    this.installVisibilityResume();
    this.resumeIfNeeded();

    return this.audioCtx;
  }

  /**
   * Returns current audio settings.
   */
  public getSettings(): SoundSettings {
    return this.settings;
  }

  /**
   * Returns whether sound is currently enabled.
   */
  public isEnabled(): boolean {
    return this.settings.enabled;
  }

  /**
   * Toggles sound on/off.
   */
  public toggleEnabled(): boolean {
    this.setEnabled(!this.settings.enabled);
    return this.settings.enabled;
  }

  /**
   * Sets whether sound is enabled.
   */
  public setEnabled(enabled: boolean): void {
    if (this.settings.enabled === enabled) return;
    this.settings = { ...this.settings, enabled };
    this.persistSettings();
    this.notifyListeners();
  }

  /**
   * Gets current volume level (0.0 to 1.0).
   */
  public getVolume(): number {
    return this.settings.volume;
  }

  /**
   * Sets volume level (0.0 to 1.0).
   */
  public setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (this.settings.volume === clamped) return;

    this.settings = { ...this.settings, volume: clamped };
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setValueAtTime(clamped, this.audioCtx.currentTime);
    }
    this.persistSettings();
    this.notifyListeners();
  }

  /**
   * Subscribes to sound settings changes.
   */
  public subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      try {
        listener(this.settings);
      } catch {
        // Prevent faulty listener from blocking notifications
      }
    }
  }

  /**
   * Plays a specific synthesized sound effect.
   */
  public play(type: XiangqiSoundType): void {
    if (!this.settings.enabled) return;

    const ctx = this.ensureAudioContext();
    if (!ctx || !this.masterGain) return;

    const destination = this.masterGain;
    const vol = this.settings.volume;

    switch (type) {
      case 'move':
        synthesizeMoveSound(ctx, destination, vol);
        break;
      case 'capture':
        synthesizeCaptureSound(ctx, destination, vol);
        break;
      case 'check':
        synthesizeCheckSound(ctx, destination, vol);
        break;
      case 'victory':
        synthesizeVictorySound(ctx, destination, vol);
        break;
      case 'defeat':
        synthesizeDefeatSound(ctx, destination, vol);
        break;
      default: {
        const _exhaustive: never = type;
        throw new Error(`Unhandled sound type: ${_exhaustive}`);
      }
    }
  }

  /**
   * Convenience helper: plays either move or capture, followed by check alert if king in check.
   */
  public playMoveOutcome(isCapture: boolean, isCheck: boolean): void {
    if (!this.settings.enabled) return;

    if (isCapture) {
      this.play('capture');
    } else {
      this.play('move');
    }

    if (isCheck) {
      // Delay check alert slightly (65ms) so the tactile wood snap/thock is distinct from the gong chime
      setTimeout(() => {
        this.play('check');
      }, 65);
    }
  }

  /**
   * Injects mock AudioContext for test suites.
   */
  public setAudioContextForTesting(ctx: AudioContext | null, gainNode: GainNode | null = null): void {
    this.audioCtx = ctx;
    this.masterGain = gainNode;
    this.installVisibilityResume();
  }
}

/** Shared audio service used by game controls and sound settings. */
export const audioService = new XiangqiAudioService();
