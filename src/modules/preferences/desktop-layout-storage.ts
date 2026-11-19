/** Device-local layout; intentionally separate from account-portable preferences. */
export const DESKTOP_LAYOUT_STORAGE_KEY = 'xiangqi-forge_desktop_layout_v1';
const LEGACY_SIDEBAR_KEY = 'xiangqi_sidebar_collapsed';

/** Reads the current value, falling back to the previous unversioned key. */
export function loadSidebarCollapsed(): boolean {
  try {
    const storage = window.localStorage;
    const saved = storage.getItem(DESKTOP_LAYOUT_STORAGE_KEY);
    if (saved === 'true' || saved === 'false') return saved === 'true';
    return storage.getItem(LEGACY_SIDEBAR_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Writes only the current format; a blocked store must not prevent toggling the UI. */
export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(DESKTOP_LAYOUT_STORAGE_KEY, String(collapsed));
  } catch {
    // The current session retains its layout in React state.
  }
}
