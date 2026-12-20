// @vitest-environment happy-dom
/**
 * Verifies that the resolved theme keeps the browser status-bar colour in sync.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { ThemeProvider, useTheme, THEME_STORAGE_KEY } from '../modules/theme';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;
let meta: HTMLMetaElement;

function ThemeButtons() {
  const { setTheme } = useTheme();
  return (
    <>
      <button type="button" onClick={() => setTheme('dark')}>
        Sombre
      </button>
      <button type="button" onClick={() => setTheme('light')}>
        Clair
      </button>
    </>
  );
}

function renderProvider() {
  act(() => {
    root.render(
      <ThemeProvider>
        <ThemeButtons />
      </ThemeProvider>,
    );
  });
}

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
  meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = '#f8fafc';
  document.head.append(meta);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  meta.remove();
  vi.restoreAllMocks();
});

describe('theme-color meta', () => {
  it('switches to the dark slate colour and back to the light one', () => {
    renderProvider();
    expect(meta.content).toBe('#f8fafc');

    act(() => {
      host.querySelectorAll('button')[0]!.click();
    });
    expect(meta.content).toBe('#020617');

    act(() => {
      host.querySelectorAll('button')[1]!.click();
    });
    expect(meta.content).toBe('#f8fafc');
  });

  it('does not fail when the document has no theme-color meta', () => {
    meta.remove();
    expect(() => renderProvider()).not.toThrow();
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#f8fafc';
  });
});
