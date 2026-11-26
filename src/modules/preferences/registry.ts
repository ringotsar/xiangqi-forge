/**
 * Declares every persisted user preference with its scope, key and default.
 *
 * @remarks
 * This module is the single inventory of what the application remembers. Each
 * entry answers two questions the code could not answer before: does this value
 * belong to the user (portable) or to this machine (device), and which storage
 * key holds it today.
 *
 * Preferences whose value is a plain scalar are described completely here
 * (codec + default) and are read and written through `preference-storage.ts`.
 * Two entries stay metadata-only on purpose: the board/piece theme is validated
 * against the theme catalog owned by `board-ui/themes.ts`, and the engine
 * settings are owned — schema, defaults and migration included — by
 * `packages/core/src/engine/settings.ts`. Duplicating either codec here would
 * let the two validators drift, which is exactly the failure this refactor is
 * meant to remove. Their defaults keep a single owner: this module for the board
 * appearance, the core settings module for the engine.
 *
 * Scopes, in the words of the product decision: `portable` is what a future
 * profile could carry from one machine to another — language, theme, board
 * appearance, coordinates, the mute flag. `device` is what a profile must not
 * export: the output volume (a speaker property, and mobile plays at a fixed
 * gain anyway), the engine settings (custom URLs and machine resources), the
 * desktop layout (a screen shape) and the analysis banner (a transient UI hint).
 *
 * @packageDocumentation
 */
import {
  DEFAULT_LANGUAGE,
  SupportedLanguageSchema,
  type SupportedLanguage,
} from '@xiangqi-forge/core/i18n';
import { ENGINE_SETTINGS_STORAGE_KEY } from '@xiangqi-forge/core/engine';
import { DEFAULT_SOUND_SETTINGS, SOUND_STORAGE_KEYS, soundSettingsSchema } from './sound-settings';
import { ThemeModeSchema, type ThemeMode } from './theme-mode';
import {
  booleanCodec,
  flagCodec,
  numberCodec,
  textCodec,
  type PreferenceDescriptor,
  type PreferenceEntry,
} from './contract';

/** Persisted selection of the active board theme and piece theme. */
export interface ThemeConfigurationValue {
  readonly category: 'chinese' | 'western' | 'fantasy' | 'personalized';
  readonly presetId: string | null;
  readonly boardThemeId: string;
  readonly pieceThemeId: string;
}

/** Board and piece appearance used when nothing valid is stored. */
export const DEFAULT_THEME_CONFIGURATION: ThemeConfigurationValue = {
  category: 'chinese',
  presetId: 'chinese-classic',
  boardThemeId: 'classic-wood',
  pieceThemeId: 'traditional-wood',
};

/** Interface language; follows the user across devices. */
export const LANGUAGE_PREFERENCE: PreferenceDescriptor<SupportedLanguage> = {
  id: 'language',
  scope: 'portable',
  storageKey: 'xiangqi-forge_language',
  legacyKeys: [],
  version: 1,
  codec: textCodec(SupportedLanguageSchema),
  fallback: DEFAULT_LANGUAGE,
};

/** Light/dark/system appearance of the application shell. */
export const THEME_MODE_PREFERENCE: PreferenceDescriptor<ThemeMode> = {
  id: 'themeMode',
  scope: 'portable',
  storageKey: 'xiangqi-forge_theme',
  legacyKeys: [],
  version: 1,
  codec: textCodec(ThemeModeSchema),
  fallback: 'system',
};

/**
 * Board and piece appearance.
 *
 * @remarks
 * Metadata only: `board-ui/themes.ts` validates the stored ids against its
 * catalog (an unknown board, piece or preset id degrades to its default) and is
 * the only writer, so the registry classifies the value without re-implementing
 * that validation.
 */
export const THEME_CONFIGURATION_PREFERENCE: PreferenceEntry = {
  id: 'themeConfiguration',
  scope: 'portable',
  storageKey: 'xiangqi-forge_theme_configuration',
  legacyKeys: [],
  version: 1,
};

/** Visibility of the file/rank coordinates drawn on the board. */
export const SHOW_COORDINATES_PREFERENCE: PreferenceDescriptor<boolean> = {
  id: 'showCoordinates',
  scope: 'portable',
  storageKey: 'xiangqi-forge_show_coordinates',
  legacyKeys: [],
  version: 1,
  // `1`/`0` and `true`/`false` are both accepted: the flag predates the
  // contract, and a corrupted entry must not turn the aid back on.
  codec: flagCodec(),
  fallback: true,
};

/** Volume bounds come from the audio contract, so the registry cannot widen them. */
const volumeSchema = soundSettingsSchema.shape.volume;

/** Whether procedural sounds play; stored apart from the volume. */
export const SOUND_ENABLED_PREFERENCE: PreferenceDescriptor<boolean> = {
  id: 'soundEnabled',
  scope: 'portable',
  storageKey: SOUND_STORAGE_KEYS.ENABLED,
  legacyKeys: [],
  version: 1,
  codec: booleanCodec(),
  fallback: DEFAULT_SOUND_SETTINGS.enabled,
};

/**
 * Output volume in `[0, 1]`, validated independently of the mute flag.
 *
 * @remarks
 * Device-scoped on purpose: the level belongs to the speakers in front of the
 * user, and the touch-first rule plays at a fixed gain without overwriting it.
 * A profile carries the mute flag, never a device's volume.
 */
export const SOUND_VOLUME_PREFERENCE: PreferenceDescriptor<number> = {
  id: 'soundVolume',
  scope: 'device',
  storageKey: SOUND_STORAGE_KEYS.VOLUME,
  legacyKeys: [],
  version: 1,
  codec: numberCodec(volumeSchema),
  fallback: DEFAULT_SOUND_SETTINGS.volume,
};

/**
 * Engine preferences (mode, depth, threads, hash, endpoints).
 *
 * @remarks
 * Metadata only: schema, defaults and legacy migration live in
 * `packages/core/src/engine/settings.ts`, which `engine/settings-storage.ts`
 * uses directly. The registry classifies the key so the portability inventory
 * is complete; it does not re-validate engine settings.
 */
export const ENGINE_SETTINGS_PREFERENCE: PreferenceEntry = {
  id: 'engineSettings',
  scope: 'device',
  storageKey: ENGINE_SETTINGS_STORAGE_KEY,
  legacyKeys: [],
  version: 1,
};

/** Desktop sidebar state; a screen shape never follows the account. */
export const DESKTOP_LAYOUT_PREFERENCE: PreferenceDescriptor<boolean> = {
  id: 'desktopLayoutCollapsed',
  scope: 'device',
  storageKey: 'xiangqi-forge_desktop_layout_v1',
  /** Pre-refactor key, still read when the versioned one is absent. */
  legacyKeys: ['xiangqi_sidebar_collapsed'],
  version: 1,
  codec: booleanCodec(),
  fallback: false,
};

/** Dismissed/snoozed analysis banner; a UI hint local to this installation. */
export const ANALYSIS_BANNER_PREFERENCE: PreferenceDescriptor<boolean> = {
  id: 'analysisBanner',
  scope: 'device',
  storageKey: 'xiangqi-forge_analysis_banner_v1',
  legacyKeys: [],
  version: 1,
  codec: flagCodec(),
  fallback: false,
};

/**
 * Complete inventory of persisted preferences.
 *
 * @remarks
 * Ordered as the settings surface presents them. The list is typed as
 * {@link PreferenceEntry} so heterogeneous descriptors share one array; use the
 * individual exports when a typed descriptor is needed.
 */
export const PREFERENCE_ENTRIES: readonly PreferenceEntry[] = [
  LANGUAGE_PREFERENCE,
  THEME_MODE_PREFERENCE,
  THEME_CONFIGURATION_PREFERENCE,
  SHOW_COORDINATES_PREFERENCE,
  SOUND_ENABLED_PREFERENCE,
  SOUND_VOLUME_PREFERENCE,
  ENGINE_SETTINGS_PREFERENCE,
  DESKTOP_LAYOUT_PREFERENCE,
  ANALYSIS_BANNER_PREFERENCE,
];

/** Every key read or written for a preference family, legacy keys included. */
export function preferenceStorageKeys(): readonly string[] {
  return PREFERENCE_ENTRIES.flatMap((entry) => [entry.storageKey, ...entry.legacyKeys]);
}

/** Entries that a future profile could carry between machines. */
export function portablePreferenceEntries(): readonly PreferenceEntry[] {
  return PREFERENCE_ENTRIES.filter((entry) => entry.scope === 'portable');
}

/** Entries bound to this installation. */
export function devicePreferenceEntries(): readonly PreferenceEntry[] {
  return PREFERENCE_ENTRIES.filter((entry) => entry.scope === 'device');
}
