/**
 * Persists the desktop layout through the shared preference contract.
 *
 * @remarks
 * Device-local by contract: a screen shape is not a user preference and would
 * make no sense in a portable profile. The pre-refactor key stays readable, so
 * an installation that stored its sidebar state before the versioned key existed
 * keeps its layout.
 *
 * @packageDocumentation
 */
import { DESKTOP_LAYOUT_PREFERENCE } from './registry';
import { loadPreference, savePreference } from './preference-storage';

/** Current storage key, re-exported for diagnostics and tests. */
export const DESKTOP_LAYOUT_STORAGE_KEY = DESKTOP_LAYOUT_PREFERENCE.storageKey;

/** Reads the layout, falling back to the previous unversioned key. */
export function loadSidebarCollapsed(): boolean {
  return loadPreference(DESKTOP_LAYOUT_PREFERENCE);
}

/** Writes only the current format; a blocked store must not prevent toggling the UI. */
export function saveSidebarCollapsed(collapsed: boolean): void {
  savePreference(DESKTOP_LAYOUT_PREFERENCE, collapsed);
}
