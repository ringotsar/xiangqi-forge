// @vitest-environment happy-dom
/**
 * Covers the focus and keyboard behaviour of the mobile navigation drawer.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { Sidebar } from '../modules/app-shell/Sidebar';
import { LanguageProvider } from '../modules/i18n';
import { ThemeProvider } from '../modules/theme';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

const props = {
  currentMode: 'analysis' as const,
  onSelectMode: vi.fn(),
  onOpenDatabase: vi.fn(),
  onOpenImport: vi.fn(),
  onOpenEngineSettings: vi.fn(),
  onOpenLicense: vi.fn(),
  isCollapsed: false,
  onToggleCollapse: vi.fn(),
  onCloseMobile: vi.fn(),
};

function renderDrawer() {
  act(() => {
    root.render(
      <ThemeProvider>
        <LanguageProvider>
          <Sidebar {...props} mobileOpen />
        </LanguageProvider>
      </ThemeProvider>,
    );
  });
}

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    {} as DOMRect,
  ] as unknown as DOMRectList);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('mobile drawer focus', () => {
  it('focuses the close button when it opens', () => {
    renderDrawer();
    expect(document.activeElement).toBe(host.querySelector('[data-testid="btn-mobile-close"]'));
  });

  it('closes on Escape', () => {
    renderDrawer();
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    });
    expect(props.onCloseMobile).toHaveBeenCalled();
  });

  it('wraps focus inside the drawer and restores it on close', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    renderDrawer();
    const focusables = host.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], select, input, [tabindex]:not([tabindex="-1"])',
    );
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;

    first.focus();
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true }),
      );
    });
    expect(document.activeElement).toBe(last);

    last.focus();
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    });
    expect(document.activeElement).toBe(first);

    act(() => root.unmount());
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
    root = createRoot(host);
  });
});
