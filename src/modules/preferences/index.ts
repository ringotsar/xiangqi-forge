/**
 * Public surface of the preference layer.
 *
 * @remarks
 * `contract.ts` defines the versioned shape, `registry.ts` declares every stored
 * preference with its scope and default, `preference-storage.ts` applies both to
 * browser storage. Feature modules keep their own `load*`/`save*` helpers and
 * delegate here, so call sites did not change when the contract landed.
 *
 * @packageDocumentation
 */
export {
  booleanCodec,
  flagCodec,
  numberCodec,
  preferenceKeys,
  readPreference,
  textCodec,
  writePreference,
  type PreferenceCodec,
  type PreferenceDescriptor,
  type PreferenceEntry,
  type PreferenceScope,
} from './contract';
export {
  ANALYSIS_BANNER_PREFERENCE,
  DEFAULT_THEME_CONFIGURATION,
  DESKTOP_LAYOUT_PREFERENCE,
  ENGINE_SETTINGS_PREFERENCE,
  LANGUAGE_PREFERENCE,
  PREFERENCE_ENTRIES,
  SHOW_COORDINATES_PREFERENCE,
  SOUND_ENABLED_PREFERENCE,
  SOUND_VOLUME_PREFERENCE,
  THEME_CONFIGURATION_PREFERENCE,
  THEME_MODE_PREFERENCE,
  devicePreferenceEntries,
  portablePreferenceEntries,
  preferenceStorageKeys,
  type ThemeConfigurationValue,
} from './registry';
export {
  getPreferenceStorage,
  loadPreference,
  readPreferenceSnapshot,
  removePreference,
  savePreference,
  type PreferenceStorage,
  type PreferenceStorageSnapshot,
} from './preference-storage';
