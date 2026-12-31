// @vitest-environment happy-dom
/**
 * Tests the non-modal pause veil of a paused humanVsBot match (PMB-06).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { MobilePauseVeil, type MobilePauseVeilProps } from '../modules/board-ui/MobilePauseVeil';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('MobilePauseVeil', () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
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

  const render = (props: MobilePauseVeilProps) => {
    act(() => {
      root.render(
        <LanguageProvider>
          <MobilePauseVeil {...props} />
        </LanguageProvider>,
      );
    });
  };

  const button = (testId: string): HTMLButtonElement | null =>
    host.querySelector(`[data-testid="${testId}"]`);

  it('shows the paused title and resumes on the primary action', () => {
    const onResume = vi.fn();
    render({ onResume });

    const veil = host.querySelector('[data-testid="mobile-pause-veil"]');
    expect(veil).not.toBeNull();
    expect(veil?.getAttribute('aria-label')).toBe('Partie en pause');
    // Flat dark dim, no backdrop blur: cheaper on low-end devices (2026-12-30).
    expect(veil?.className).toContain('bg-black/40');
    expect(veil?.className).not.toContain('backdrop-blur');
    expect(host.textContent).toContain('Partie en pause');
    // Focus lands on the resume action so keyboard users can continue at once (PMB-06).
    expect(document.activeElement?.getAttribute('data-testid')).toBe('btn-pause-resume');
    const resume = button('btn-pause-resume');
    expect(resume).not.toBeNull();
    expect(resume?.textContent).toContain('Reprendre');

    act(() => {
      resume?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onResume).toHaveBeenCalledTimes(1);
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

    act(() => {
      settings?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('enables quit when leaving can save the match', () => {
    const onQuit = vi.fn();
    render({ onResume: vi.fn(), onQuit });
    const quit = button('btn-pause-quit');
    expect(quit?.hasAttribute('disabled')).toBe(false);

    act(() => {
      quit?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it('presents as a bottom sheet on phones and a centered card from sm', () => {
    render({ onResume: vi.fn() });
    const veil = host.querySelector('[data-testid="mobile-pause-veil"]');
    expect(veil).not.toBeNull();
    const veilTokens = (veil?.className ?? '').split(/\s+/).filter(Boolean);
    expect(veilTokens).toContain('items-end');
    expect(veilTokens).toContain('sm:items-center');
    expect(veilTokens).toContain('p-0');
    expect(veilTokens).toContain('sm:p-4');

    const card = veil?.firstElementChild as HTMLElement | null;
    const cardTokens = (card?.className ?? '').split(/\s+/).filter(Boolean);
    // Sheet geometry shared with BottomSheetDialog: square bottom corners on
    // phones (flush with the workspace bottom), full radius from sm.
    expect(cardTokens).toContain('w-full');
    expect(cardTokens).toContain('rounded-t-3xl');
    expect(cardTokens).toContain('sm:rounded-3xl');
    expect(cardTokens).not.toContain('rounded-3xl');
    expect(cardTokens).not.toContain('rounded-b-3xl');
    expect(cardTokens).toContain('sm:max-w-xs');
    expect(cardTokens).not.toContain('max-w-xs');
  });
});
