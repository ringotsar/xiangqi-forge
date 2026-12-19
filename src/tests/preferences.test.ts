// @vitest-environment happy-dom
/**
 * Tests the versioned preference contract, its portability inventory, and the
 * legacy keys every family keeps reading.
 *
 * @packageDocumentation
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ANALYSIS_BANNER_PREFERENCE,
  DESKTOP_LAYOUT_PREFERENCE,
  ENGINE_SETTINGS_PREFERENCE,
  LANGUAGE_PREFERENCE,
  PREFERENCE_ENTRIES,
  SHOW_COORDINATES_PREFERENCE,
  SOUND_ENABLED_PREFERENCE,
  SOUND_VOLUME_PREFERENCE,
  THEME_CONFIGURATION_PREFERENCE,
  THEME_MODE_PREFERENCE,
  DEFAULT_THEME_CONFIGURATION,
  devicePreferenceEntries,
  getPreferenceStorage,
  loadPreference,
  portablePreferenceEntries,
  preferenceStorageKeys,
  readPreference,
  readPreferenceSnapshot,
  removePreference,
  savePreference,
  writePreference,
  type PreferenceDescriptor,
} from '../modules/preferences';
import { loadStoredLanguage, saveStoredLanguage } from '../modules/i18n/i18n-context';
import { loadStoredTheme, saveStoredTheme } from '../modules/theme/theme-context';
import {
  DEFAULT_THEME_STATE,
  loadStoredBoardPieceTheme,
  loadStoredShowCoordinates,
  saveStoredShowCoordinates,
} from '../modules/board-ui/themes';
import { loadSoundSettings, saveSoundSettings } from '../modules/audio/settings-storage';
import {
  loadAnalysisBanner,
  saveAnalysisBanner,
} from '../modules/preferences/analysis-display-storage';
import {
  loadSidebarCollapsed,
  saveSidebarCollapsed,
} from '../modules/preferences/desktop-layout-storage';

/** Clears the store the preference layer actually resolves to. */
function clearPreferences(): void {
  getPreferenceStorage().clear?.();
}

/** Writes a raw value straight into the resolved store, as an older build would. */
function writeRaw(key: string, value: string): void {
  getPreferenceStorage().setItem(key, value);
}

/** Descriptor built on the fly, to test the helpers without touching the registry. */
const TEST_DESCRIPTOR: PreferenceDescriptor<string> = {
  id: 'testValue',
  scope: 'portable',
  storageKey: 'xiangqi-forge_test_value_v1',
  legacyKeys: ['xiangqi_test_value'],
  version: 1,
  codec: {
    decode: (raw) => (raw.startsWith('ok:') ? raw.slice(3) : null),
    encode: (value) => `ok:${value}`,
  },
  fallback: 'fallback',
};

describe('Preference contract — inventory and portability', () => {
  it('declares a unique logical id and storage key per preference', () => {
    const ids = PREFERENCE_ENTRIES.map((entry) => entry.id);
    const keys = PREFERENCE_ENTRIES.map((entry) => entry.storageKey);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('classifies every preference as portable or device, and versions it', () => {
    expect(PREFERENCE_ENTRIES.length).toBe(9);
    for (const entry of PREFERENCE_ENTRIES) {
      expect(['portable', 'device']).toContain(entry.scope);
      expect(entry.version).toBeGreaterThanOrEqual(1);
    }
  });

  it('separates what a profile could carry from what describes this machine', () => {
    expect(portablePreferenceEntries().map((entry) => entry.id)).toEqual([
      'language',
      'themeMode',
      'themeConfiguration',
      'showCoordinates',
      'soundEnabled',
    ]);
    expect(devicePreferenceEntries().map((entry) => entry.id)).toEqual([
      'soundVolume',
      'engineSettings',
      'desktopLayoutCollapsed',
      'analysisBanner',
    ]);
  });

  it('keeps the pre-paint theme script aligned with the registry key', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');

    expect(html).toContain(`localStorage.getItem('${THEME_MODE_PREFERENCE.storageKey}')`);
  });

  it('lists legacy keys alongside the current ones, so nothing is missed', () => {
    expect(preferenceStorageKeys()).toContain('xiangqi-forge_language');
    expect(preferenceStorageKeys()).toContain('xiangqi_sidebar_collapsed');
  });
});

describe('Preference contract — historical keys stay readable', () => {
  it.each([
    ['language', LANGUAGE_PREFERENCE, 'xiangqi-forge_language'],
    ['theme mode', THEME_MODE_PREFERENCE, 'xiangqi-forge_theme'],
    ['theme configuration', THEME_CONFIGURATION_PREFERENCE, 'xiangqi-forge_theme_configuration'],
    ['coordinates', SHOW_COORDINATES_PREFERENCE, 'xiangqi-forge_show_coordinates'],
    ['sound enabled', SOUND_ENABLED_PREFERENCE, 'xiangqi_sound_enabled'],
    ['sound volume', SOUND_VOLUME_PREFERENCE, 'xiangqi_sound_volume'],
    ['engine settings', ENGINE_SETTINGS_PREFERENCE, 'xiangqi-forge_stockfish_settings_v1'],
    ['desktop layout', DESKTOP_LAYOUT_PREFERENCE, 'xiangqi-forge_desktop_layout_v1'],
    ['analysis banner', ANALYSIS_BANNER_PREFERENCE, 'xiangqi-forge_analysis_banner_v1'],
  ])('keeps the pre-existing storage key for %s', (_name, entry, expectedKey) => {
    expect(entry.storageKey).toBe(expectedKey);
  });
});

describe('Preference contract — reading and writing', () => {
  it('prefers the current key over a legacy one', () => {
    const store = new Map([
      ['xiangqi-forge_test_value_v1', 'ok:current'],
      ['xiangqi_test_value', 'ok:legacy'],
    ]);

    expect(readPreference(TEST_DESCRIPTOR, (key) => store.get(key) ?? null)).toBe('current');
  });

  it('falls back to a legacy key when the current one is absent', () => {
    const store = new Map([['xiangqi_test_value', 'ok:legacy']]);

    expect(readPreference(TEST_DESCRIPTOR, (key) => store.get(key) ?? null)).toBe('legacy');
  });

  it('falls back to a legacy key when the current one is corrupted', () => {
    const store = new Map([
      ['xiangqi-forge_test_value_v1', 'garbage'],
      ['xiangqi_test_value', 'ok:legacy'],
    ]);

    expect(readPreference(TEST_DESCRIPTOR, (key) => store.get(key) ?? null)).toBe('legacy');
  });

  it('returns the default when nothing valid is stored', () => {
    expect(readPreference(TEST_DESCRIPTOR, () => null)).toBe('fallback');
    expect(readPreference(TEST_DESCRIPTOR, () => 'garbage')).toBe('fallback');
  });

  it('writes under the current key only, never a legacy one', () => {
    const writes: Array<[string, string]> = [];

    writePreference(TEST_DESCRIPTOR, 'value', (key, encoded) => writes.push([key, encoded]));

    expect(writes).toEqual([['xiangqi-forge_test_value_v1', 'ok:value']]);
  });

  it('round-trips a value through the browser store', () => {
    savePreference(TEST_DESCRIPTOR, 'round-trip');

    expect(getPreferenceStorage().getItem(TEST_DESCRIPTOR.storageKey)).toBe('ok:round-trip');
    expect(loadPreference(TEST_DESCRIPTOR)).toBe('round-trip');
  });
});

describe('Preference contract — unavailable storage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Installs a store whose every access throws, as a blocked browser does. */
  function stubBlockedStorage(
    getItem: (key: string) => string | null = () => {
      throw new Error('storage blocked');
    },
  ): void {
    const stub = {
      getItem,
      setItem: () => {
        throw new Error('quota exceeded');
      },
      removeItem: () => {
        throw new Error('storage blocked');
      },
    };
    vi.stubGlobal('localStorage', stub);
    vi.stubGlobal('window', { localStorage: stub });
  }

  it('returns the default and does not throw when the store is blocked', () => {
    stubBlockedStorage();

    expect(loadPreference(TEST_DESCRIPTOR)).toBe('fallback');
    expect(() => savePreference(TEST_DESCRIPTOR, 'value')).not.toThrow();
  });

  it('returns the default when only the value key is unreadable', () => {
    stubBlockedStorage((key) => {
      if (key === TEST_DESCRIPTOR.storageKey) throw new Error('key blocked');
      return null;
    });

    expect(loadPreference(TEST_DESCRIPTOR)).toBe('fallback');
  });

  it('keeps the session usable when only writes are blocked', () => {
    stubBlockedStorage(() => null);

    expect(() => savePreference(TEST_DESCRIPTOR, 'value')).not.toThrow();
  });
});

describe('Preference contract — delegated families', () => {
  beforeEach(clearPreferences);
  afterEach(clearPreferences);

  it('reads and writes the language through the contract', () => {
    expect(loadStoredLanguage()).toBeNull();

    saveStoredLanguage('en');
    expect(loadStoredLanguage()).toBe('en');
    expect(getPreferenceStorage().getItem('xiangqi-forge_language')).toBe('en');

    writeRaw('xiangqi-forge_language', 'xx');
    expect(loadStoredLanguage()).toBeNull();
  });

  it('reads and writes the theme mode through the contract', () => {
    expect(loadStoredTheme()).toBe('system');

    saveStoredTheme('dark');
    expect(loadStoredTheme()).toBe('dark');

    writeRaw('xiangqi-forge_theme', 'neon');
    expect(loadStoredTheme()).toBe('system');
  });

  it('shares one board-appearance default with the board UI', () => {
    expect(DEFAULT_THEME_STATE).toEqual(DEFAULT_THEME_CONFIGURATION);
    expect(loadStoredBoardPieceTheme()).toEqual(DEFAULT_THEME_CONFIGURATION);
  });

  it('accepts both boolean spellings for the coordinate flag', () => {
    expect(loadStoredShowCoordinates()).toBe(true);

    saveStoredShowCoordinates(false);
    expect(loadStoredShowCoordinates()).toBe(false);

    writeRaw('xiangqi-forge_show_coordinates', '1');
    expect(loadStoredShowCoordinates()).toBe(true);

    // A corrupted entry must not turn a visual aid back on.
    writeRaw('xiangqi-forge_show_coordinates', 'yes');
    expect(loadStoredShowCoordinates()).toBe(false);
  });

  it('keeps the mute flag and the volume independent', () => {
    expect(loadSoundSettings()).toEqual({ enabled: true, volume: 0.75 });

    saveSoundSettings({ enabled: false, volume: 0.25 });
    expect(loadSoundSettings()).toEqual({ enabled: false, volume: 0.25 });

    writeRaw('xiangqi_sound_volume', '3');
    expect(loadSoundSettings()).toEqual({ enabled: false, volume: 0.75 });

    writeRaw('xiangqi_sound_enabled', 'maybe');
    expect(loadSoundSettings()).toEqual({ enabled: true, volume: 0.75 });
  });

  it('migrates the desktop layout from its pre-versioned key', () => {
    writeRaw('xiangqi_sidebar_collapsed', 'true');
    expect(loadSidebarCollapsed()).toBe(true);

    saveSidebarCollapsed(false);
    expect(loadSidebarCollapsed()).toBe(false);
  });

  it('forgets the analysis banner on any non-flag value', () => {
    expect(loadAnalysisBanner()).toBe(false);

    saveAnalysisBanner(true);
    expect(loadAnalysisBanner()).toBe(true);

    writeRaw('xiangqi-forge_analysis_banner_v1', 'garbage');
    expect(loadAnalysisBanner()).toBe(false);
  });
});

describe('Preference contract — snapshot and reset', () => {
  beforeEach(clearPreferences);
  afterEach(clearPreferences);

  it('groups raw values by portability, keyed by logical id', () => {
    saveStoredLanguage('en');
    saveAnalysisBanner(true);

    const snapshot = readPreferenceSnapshot();

    expect(Object.keys(snapshot.portable)).toEqual([
      'language',
      'themeMode',
      'themeConfiguration',
      'showCoordinates',
      'soundEnabled',
    ]);
    expect(snapshot.portable.language).toBe('en');
    expect(snapshot.portable.themeMode).toBeNull();
    expect(snapshot.device.analysisBanner).toBe('true');
    expect(snapshot.device).not.toHaveProperty('language');
  });

  it('removes the current key and the legacy ones of an entry', () => {
    writeRaw(DESKTOP_LAYOUT_PREFERENCE.storageKey, 'true');
    writeRaw('xiangqi_sidebar_collapsed', 'true');

    removePreference(DESKTOP_LAYOUT_PREFERENCE);

    expect(getPreferenceStorage().getItem(DESKTOP_LAYOUT_PREFERENCE.storageKey)).toBeNull();
    expect(getPreferenceStorage().getItem('xiangqi_sidebar_collapsed')).toBeNull();
  });
});
