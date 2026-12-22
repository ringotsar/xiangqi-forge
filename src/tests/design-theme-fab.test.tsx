// @vitest-environment happy-dom
/**
 * `ThemeFab` persistence contract: the design theme is written to `localStorage` only
 * after an explicit toggle, never on mount — otherwise the first visit would freeze the
 * system `prefers-color-scheme` preference the pre-paint script is meant to keep following.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { ThemeFab } from '../../apps/design-system/src/components/ThemeFab';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const STORAGE_KEY = 'xiangqi-forge-design_theme';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEY);
  document.documentElement.classList.remove('dark');
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
});

describe('design ThemeFab', () => {
  it('does not freeze the system theme in localStorage on mount', () => {
    act(() => {
      root.render(<ThemeFab />);
    });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('persists the preference only when the user toggles', () => {
    act(() => {
      root.render(<ThemeFab />);
    });
    const fab = host.querySelector<HTMLButtonElement>('#theme-fab');
    expect(fab).not.toBeNull();

    // Initial state follows the (absent) `dark` class: light, so the toggle goes dark.
    act(() => {
      fab?.click();
    });
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    act(() => {
      fab?.click();
    });
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('removes theme-switching when unmounted before requestAnimationFrame fires', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalCancel = window.cancelAnimationFrame;
    const cancelled: number[] = [];

    window.requestAnimationFrame = () => 77;
    window.cancelAnimationFrame = (id: number) => {
      cancelled.push(id);
    };

    try {
      act(() => {
        root.render(<ThemeFab />);
      });
      expect(document.documentElement.classList.contains('theme-switching')).toBe(true);

      act(() => {
        root.unmount();
      });
      expect(cancelled).toContain(77);
      expect(document.documentElement.classList.contains('theme-switching')).toBe(false);
      root = createRoot(host);
    } finally {
      window.requestAnimationFrame = originalRaf;
      window.cancelAnimationFrame = originalCancel;
    }
  });
});
