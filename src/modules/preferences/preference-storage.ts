/**
 * Applies the preference contract to browser storage.
 *
 * @remarks
 * This is the only module that touches `localStorage` for preferences. It keeps
 * the memory-backed fallback the previous per-feature helpers had (so a blocked
 * or absent store degrades to "the session remembers"), and it re-exposes that
 * fallback as {@link getPreferenceStorage} because several feature modules and
 * tests drive the stored values directly.
 *
 * Reads never throw: a store that fails its probe, a key whose access throws, or
 * a payload that fails validation all fall back to the descriptor default.
 *
 * @packageDocumentation
 */
import {
  preferenceKeys,
  readPreference,
  writePreference,
  type PreferenceDescriptor,
  type PreferenceEntry,
} from './contract';
import { devicePreferenceEntries, portablePreferenceEntries } from './registry';

/** Key used to prove the store is reachable without touching a real preference. */
const STORAGE_PROBE_KEY = '__xiangqi_forge_storage_probe__';

let memoryStore: Record<string, string> = {};

/** Minimal storage surface shared by `localStorage` and the memory fallback. */
export interface PreferenceStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear?: () => void;
}

/**
 * Returns browser storage, or a memory-backed fallback when it is unavailable.
 *
 * @remarks
 * `window.localStorage` can exist and still throw on every access (private
 * browsing, blocked cookies), hence the probe. The fallback is a module-level
 * map, so values written during the session stay readable, which is what the
 * audio, i18n and theme helpers relied on before this refactor.
 */
export function getPreferenceStorage(): PreferenceStorage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.getItem(STORAGE_PROBE_KEY);
      return window.localStorage;
    }
  } catch {
    // Fall through to the memory store.
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.getItem(STORAGE_PROBE_KEY);
      return localStorage;
    }
  } catch {
    // Fall through to the memory store.
  }

  return {
    getItem: (key) => memoryStore[key] ?? null,
    setItem: (key, value) => {
      memoryStore[key] = value;
    },
    removeItem: (key) => {
      delete memoryStore[key];
    },
    clear: () => {
      memoryStore = {};
    },
  };
}

function safeRead(storage: PreferenceStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(storage: PreferenceStorage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // The session keeps the value in React state; a full or blocked store must
    // never prevent the user from changing a setting.
  }
}

/**
 * Reads a preference, keeping "nothing valid is stored" distinct from a default.
 *
 * @param descriptor Preference being read.
 * @returns The stored value, or `null` when no key holds one that its codec
 * accepts. Never returns the descriptor's fallback.
 *
 * @remarks
 * Some decisions need to know whether the visitor ever chose, not what to display
 * in their absence: the startup language detects a first visit precisely because a
 * stored choice and a missing one do not mean the same thing. Using
 * {@link loadPreference} there would turn the French default into a choice.
 */
export function loadOptionalPreference<T>(descriptor: PreferenceDescriptor<T>): T | null {
  const storage = getPreferenceStorage();
  for (const key of preferenceKeys(descriptor)) {
    const raw = safeRead(storage, key);
    if (raw === null) continue;
    const decoded = descriptor.codec.decode(raw);
    if (decoded !== null) return decoded;
  }
  return null;
}

/**
 * Reads a preference, falling back to its default.
 *
 * @param descriptor Preference being read.
 */
export function loadPreference<T>(descriptor: PreferenceDescriptor<T>): T {
  const storage = getPreferenceStorage();
  return readPreference(descriptor, (key) => safeRead(storage, key));
}

/**
 * Writes a preference under its current key.
 *
 * @param descriptor Preference being written.
 * @param value Typed value to store.
 */
export function savePreference<T>(descriptor: PreferenceDescriptor<T>, value: T): void {
  const storage = getPreferenceStorage();
  writePreference(descriptor, value, (key, encoded) => safeWrite(storage, key, encoded));
}

/**
 * Removes a preference from storage, legacy keys included.
 *
 * @param entry Entry to forget; used by the crash screen's reset action.
 */
export function removePreference(entry: PreferenceEntry): void {
  const storage = getPreferenceStorage();
  for (const key of preferenceKeys(entry)) {
    try {
      storage.removeItem(key);
    } catch {
      // Nothing to do: the value is already unreachable.
    }
  }
}

/** Raw stored values, grouped by portability. */
export interface PreferenceStorageSnapshot {
  /** Values a future profile could carry between machines. */
  readonly portable: Readonly<Record<string, string | null>>;
  /** Values bound to this installation. */
  readonly device: Readonly<Record<string, string | null>>;
}

function capture(entries: readonly PreferenceEntry[]): Record<string, string | null> {
  const storage = getPreferenceStorage();
  return Object.fromEntries(
    entries.map((entry) => [entry.id, safeRead(storage, entry.storageKey)]),
  );
}

/**
 * Captures the raw stored value of every preference, keyed by logical id.
 *
 * @remarks
 * The snapshot reads the current keys only — it describes what this build
 * stores, not what an older one left behind. It is the input a future profile
 * export would serialize for the `portable` half, and it keeps the `device`
 * half visible so the separation can be asserted in tests.
 */
export function readPreferenceSnapshot(): PreferenceStorageSnapshot {
  return {
    portable: capture(portablePreferenceEntries()),
    device: capture(devicePreferenceEntries()),
  };
}
