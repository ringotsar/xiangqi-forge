// @vitest-environment happy-dom
/**
 * Tests the pause dialog of a paused humanVsBot match (PMB-06): centered
 * modal on wider viewports, bottom drawer on phones.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import {
  HumanVsBotPauseDialog,
  type HumanVsBotPauseDialogProps,
} from '../modules/board-ui/HumanVsBotPauseDialog';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function setViewportWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
}

function classTokens(element: Element | null): string[] {
  return (element?.className ?? '').split(/\s+/).filter(Boolean);
}

describe('HumanVsBotPauseDialog', () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    setViewportWidth(1024);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
    document.body.removeAttribute('style');
    vi.restoreAllMocks();
  });

  const render = (props: HumanVsBotPauseDialogProps) => {
    act(() => {
      root.render(
        <LanguageProvider>
          <HumanVsBotPauseDialog {...props} />
        </LanguageProvider>,
      );
    });
  };

  const dialog = () => host.querySelector('[data-testid="mobile-pause-veil"]');
  const panel = () => dialog()?.firstElementChild ?? null;
  const button = (testId: string): HTMLButtonElement | null =>
    host.querySelector(`[data-testid="${testId}"]`);
  const click = (element: Element | null) => {
    act(() => {
      element?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  };

  it('shows the paused title as a centered modal on wider viewports and resumes on the primary action', () => {
    const onResume = vi.fn();
    render({ onResume });

    const dlg = dialog();
    expect(dlg).not.toBeNull();
    expect(dlg?.getAttribute('role')).toBe('dialog');
    expect(dlg?.getAttribute('aria-labelledby')).toBe('humanVsBot-pause-title');
    // Flat dark dim, no backdrop blur: cheaper on low-end devices (2026-12-30).
    const backdropTokens = classTokens(dlg);
    expect(backdropTokens).toContain('bg-black/40');
    expect(backdropTokens).not.toContain('backdrop-blur');
    expect(backdropTokens).toContain('items-center');
    const panelTokens = classTokens(panel());
    expect(panelTokens).toContain('rounded-3xl');
    expect(panelTokens).toContain('max-w-xs');
    expect(host.textContent).toContain('Partie en pause');
    // Focus lands inside the dialog so keyboard users start from the actions.
    expect(dlg?.contains(document.activeElement)).toBe(true);

    click(button('btn-pause-resume'));
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it('ignores backdrop taps and Escape instead of resuming by surprise', () => {
    const onResume = vi.fn();
    render({ onResume });
    const dlg = dialog();

    act(() => {
      dlg?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      dlg?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(onResume).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
  });

  it('renders no quit action until a leave handler is provided', () => {
    render({ onResume: vi.fn() });
    expect(button('btn-pause-quit')).toBeNull();
  });

  it('keeps quit visible but disabled with its reason when saving is unavailable', () => {
    const reason = 'Sauvegarde indisponible en difficulté sur-mesure';
    render({
      onResume: vi.fn(),
      onQuit: vi.fn(),
      quitDisabled: true,
      quitDisabledReason: reason,
    });

    const quit = button('btn-pause-quit');
    expect(quit).not.toBeNull();
    expect(quit?.hasAttribute('disabled')).toBe(true);
    expect(quit?.textContent).toContain('Quitter');
    const describedBy = quit?.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy ?? '')?.textContent).toContain(reason);
  });

  it('offers Paramètres for consultation while paused', () => {
    const onOpenSettings = vi.fn();
    render({ onResume: vi.fn(), onOpenSettings });
    const settings = button('btn-pause-settings');
    expect(settings).not.toBeNull();
    expect(settings?.textContent).toContain('Paramètres');

    click(settings);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('enables quit when leaving can save the match', () => {
    const onQuit = vi.fn();
    render({ onResume: vi.fn(), onQuit });
    const quit = button('btn-pause-quit');
    expect(quit?.hasAttribute('disabled')).toBe(false);

    click(quit);
    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it('presents as a bottom drawer on phones (square bottom corners)', () => {
    setViewportWidth(390);
    const onResume = vi.fn();
    render({ onResume });

    const backdropTokens = classTokens(dialog());
    expect(backdropTokens).toContain('items-end');
    expect(backdropTokens).not.toContain('items-center');
    expect(backdropTokens).toContain('bg-black/40');
    expect(backdropTokens).not.toContain('backdrop-blur');

    const panelTokens = classTokens(panel());
    expect(panelTokens).toContain('w-full');
    expect(panelTokens).toContain('rounded-t-3xl');
    expect(panelTokens).not.toContain('rounded-3xl');
    expect(panelTokens).not.toContain('rounded-b-3xl');
    expect(panelTokens).not.toContain('sm:rounded-3xl');
    expect(panelTokens).not.toContain('max-w-xs');

    click(button('btn-pause-resume'));
    expect(onResume).toHaveBeenCalledTimes(1);
  });
  it('focuses the resume action when the dialog opens (desktop)', () => {
    render({ onResume: vi.fn() });
    expect(document.activeElement).toBe(button('btn-pause-resume'));
  });

  it('focuses the resume action when the drawer opens (phone)', () => {
    setViewportWidth(390);
    render({ onResume: vi.fn() });
    expect(document.activeElement).toBe(button('btn-pause-resume'));
  });
});
