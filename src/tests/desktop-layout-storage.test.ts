// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'bun:test';
import {
  DESKTOP_LAYOUT_STORAGE_KEY,
  loadSidebarCollapsed,
  saveSidebarCollapsed,
} from '../modules/preferences/desktop-layout-storage';

const LEGACY_KEY = 'xiangqi_sidebar_collapsed';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('device-local desktop layout', () => {
  it('defaults to expanded and reads the legacy preference without rewriting it', () => {
    expect(loadSidebarCollapsed()).toBe(false);
    localStorage.setItem(LEGACY_KEY, 'true');
    expect(loadSidebarCollapsed()).toBe(true);
    expect(localStorage.getItem(DESKTOP_LAYOUT_STORAGE_KEY)).toBeNull();
  });

  it('prefers an explicit new value over the old value', () => {
    localStorage.setItem(LEGACY_KEY, 'true');
    saveSidebarCollapsed(false);
    expect(loadSidebarCollapsed()).toBe(false);
  });

  it('falls back if the current value is malformed', () => {
    localStorage.setItem(DESKTOP_LAYOUT_STORAGE_KEY, 'invalid');
    localStorage.setItem(LEGACY_KEY, 'true');
    expect(loadSidebarCollapsed()).toBe(true);
  });

  it('works without browser storage', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('Storage unavailable');
      },
    });
    expect(loadSidebarCollapsed()).toBe(false);
    expect(() => saveSidebarCollapsed(true)).not.toThrow();
  });
});
