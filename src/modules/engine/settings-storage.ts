/**
 * Defensive browser `localStorage` persistence for engine settings (with in-memory fallback).
 *
 * @remarks
 * Isolates `window`/`localStorage` access in the web app layer; Zod schemas,
 * defaults, normalization, and mobile resource limits live in `@xiangqi-forge/core/engine`.
 *
 * @packageDocumentation
 */
import {
  DEFAULT_ENGINE_SETTINGS,
  ENGINE_SETTINGS_STORAGE_KEY,
  EngineSettingsSchema,
  normalizeEngineSettings,
  type EngineSettings,
} from '@xiangqi-forge/core/engine';

// In-memory fallback for non-browser or test environments
let memoryStore: Record<string, string> = {};

/**
 * Returns browser storage when available, otherwise a process-local memory store.
 *
 * @returns The storage-like interface used for persisted engine settings.
 */
export function getStorage(): {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear?: () => void;
} {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.getItem('__test__');
      return localStorage;
    }
  } catch {
    // Node.js 22+ experimental localStorage without --localstorage-file throws
  }

  return {
    getItem: (key: string) => memoryStore[key] ?? null,
    setItem: (key: string, value: string) => {
      memoryStore[key] = value;
    },
    removeItem: (key: string) => {
      delete memoryStore[key];
    },
    clear: () => {
      memoryStore = {};
    },
  };
}

/** Loads engine settings from storage with Zod validation and normalization. */
export function loadEngineSettings(): EngineSettings {
  try {
    const storage = getStorage();
    const raw = storage.getItem(ENGINE_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ENGINE_SETTINGS };

    const parsedJson: unknown = JSON.parse(raw);
    const result = EngineSettingsSchema.safeParse(parsedJson);

    if (result.success) {
      return normalizeEngineSettings(result.data);
    }

    console.warn(
      '[Xiangqi Forge Engine] Invalid settings in localStorage, resetting to defaults:',
      result.error,
    );
    return { ...DEFAULT_ENGINE_SETTINGS };
  } catch (err) {
    console.warn('[Xiangqi Forge Engine] Error reading settings from localStorage:', err);
    return { ...DEFAULT_ENGINE_SETTINGS };
  }
}

/** Saves validated and normalized engine settings to storage. */
export function saveEngineSettings(settings: EngineSettings): boolean {
  const normalized = normalizeEngineSettings(settings);
  const parseResult = EngineSettingsSchema.safeParse(normalized);
  if (!parseResult.success) {
    console.error('[Xiangqi Forge Engine] Attempted to save invalid settings:', parseResult.error);
    return false;
  }

  try {
    const storage = getStorage();
    storage.setItem(ENGINE_SETTINGS_STORAGE_KEY, JSON.stringify(parseResult.data));
    return true;
  } catch (err) {
    console.error('[Xiangqi Forge Engine] Failed to write settings to localStorage:', err);
    return false;
  }
}

/** Removes persisted engine settings and returns the default configuration. */
export function resetEngineSettings(): EngineSettings {
  try {
    const storage = getStorage();
    storage.removeItem(ENGINE_SETTINGS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_ENGINE_SETTINGS };
}
