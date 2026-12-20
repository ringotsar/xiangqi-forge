// @vitest-environment happy-dom
/**
 * Unit and DOM tests for animated dropdown presence (`useAnimatedPresence`) and
 * keyboard/ARIA behaviour in `LanguageSelector` and `DarkModeToggle`.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { DarkModeToggle } from '../modules/board-ui/DarkModeToggle';
import { LanguageSelector } from '../modules/board-ui/LanguageSelector';
import { LanguageProvider } from '../modules/i18n';
import { ThemeProvider } from '../modules/theme';
import { isAdaptiveDrawerOptionCount, useAnimatedPresence } from '../modules/ui-primitives';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function PresenceHarness({ isOpen }: { isOpen: boolean }) {
  const { shouldRender, isShown } = useAnimatedPresence(isOpen, 280);
  return shouldRender ? (
    <div data-testid="animated-box" data-open={isShown ? 'true' : 'false'}>
      menu
    </div>
  ) : null;
}

describe('useAnimatedPresence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('transitions open on animation frames and delays unmount until exit finishes', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root: Root = createRoot(container);

    act(() => {
      root.render(<PresenceHarness isOpen={false} />);
    });
    expect(container.querySelector('[data-testid="animated-box"]')).toBeNull();

    act(() => {
      root.render(<PresenceHarness isOpen={true} />);
    });
    const mounted = container.querySelector('[data-testid="animated-box"]');
    expect(mounted?.getAttribute('data-open')).toBe('false');

    act(() => {
      rafCallbacks.shift()?.(16);
      rafCallbacks.shift()?.(32);
    });
    expect(mounted?.getAttribute('data-open')).toBe('true');

    act(() => {
      root.render(<PresenceHarness isOpen={false} />);
    });
    expect(container.querySelector('[data-testid="animated-box"]')?.getAttribute('data-open')).toBe(
      'false',
    );

    act(() => {
      vi.advanceTimersByTime(279);
    });
    expect(container.querySelector('[data-testid="animated-box"]')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('[data-testid="animated-box"]')).toBeNull();

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('collapses open/close transitions immediately when reduced motion is preferred', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query === '(prefers-reduced-motion: reduce)',
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root: Root = createRoot(container);

    act(() => {
      root.render(<PresenceHarness isOpen={true} />);
    });
    expect(container.querySelector('[data-testid="animated-box"]')?.getAttribute('data-open')).toBe(
      'true',
    );

    act(() => {
      root.render(<PresenceHarness isOpen={false} />);
    });
    expect(container.querySelector('[data-testid="animated-box"]')).toBeNull();

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});

describe('Animated dropdown components (LanguageSelector & DarkModeToggle)', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('animates LanguageSelector with dropdown-popover and keyboard navigation', () => {
    act(() => {
      root.render(
        <LanguageProvider>
          <LanguageSelector dropDirection="up" />
        </LanguageProvider>,
      );
    });

    const trigger = container.querySelector<HTMLButtonElement>(
      '[data-testid="language-selector-trigger"]',
    );
    expect(trigger).not.toBeNull();

    act(() => {
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });

    const popover = container.querySelector<HTMLElement>('.dropdown-popover');
    const listbox = container.querySelector<HTMLElement>('[role="listbox"]');
    expect(popover).not.toBeNull();
    expect(popover?.dataset.dropDirection).toBe('up');
    expect(popover?.dataset.mobileDrawer).toBe('true');
    expect(listbox?.getAttribute('aria-activedescendant')).toBeTruthy();

    act(() => {
      listbox?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(popover?.dataset.open).toBe('false');
  });

  it('renders DarkModeToggle with dropdown-popover, downward direction, and 3-15 mobile drawer flag', () => {
    act(() => {
      root.render(
        <LanguageProvider>
          <ThemeProvider>
            <DarkModeToggle />
          </ThemeProvider>
        </LanguageProvider>,
      );
    });

    const trigger = container.querySelector<HTMLButtonElement>('[data-testid="dark-mode-toggle"]');
    act(() => {
      trigger?.click();
    });

    const listbox = container.querySelector<HTMLElement>('[role="listbox"]');
    expect(listbox?.className).toContain('dropdown-popover');
    expect(listbox?.dataset.dropDirection).toBe('down');
    expect(listbox?.dataset.mobileDrawer).toBe('true');
    expect(listbox?.tabIndex).toBe(-1);
    expect(listbox?.getAttribute('aria-activedescendant')).toBeTruthy();
  });

  it('initializes active language on click open and restores focus on outside click', () => {
    localStorage.setItem('xiangqi_language', 'en');
    act(() => {
      root.render(
        <LanguageProvider>
          <LanguageSelector />
        </LanguageProvider>,
      );
    });

    const trigger = container.querySelector<HTMLButtonElement>(
      '[data-testid="language-selector-trigger"]',
    );
    expect(trigger).not.toBeNull();

    act(() => {
      trigger?.click();
    });

    const listbox = container.querySelector<HTMLElement>('[role="listbox"]');
    const activeId = listbox?.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    const activeOption = activeId ? document.getElementById(activeId) : null;
    expect(activeOption?.getAttribute('aria-selected')).toBe('true');

    act(() => {
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('enables mobile bottom-drawer adaptation strictly for 3 to 15 options', () => {
    expect(isAdaptiveDrawerOptionCount(0)).toBe(false);
    expect(isAdaptiveDrawerOptionCount(2)).toBe(false);
    expect(isAdaptiveDrawerOptionCount(3)).toBe(true);
    expect(isAdaptiveDrawerOptionCount(8)).toBe(true);
    expect(isAdaptiveDrawerOptionCount(15)).toBe(true);
    expect(isAdaptiveDrawerOptionCount(16)).toBe(false);
    expect(isAdaptiveDrawerOptionCount(-3)).toBe(false);
    expect(isAdaptiveDrawerOptionCount(4.5)).toBe(false);
  });
});
