// @vitest-environment happy-dom
/**
 * Tests for the License modal: GNU GPLv3 terms, engine source code distribution,
 * and dismiss behavior.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { LicenseModal } from '../modules/board-ui/LicenseModal';
import { LanguageProvider } from '../modules/i18n';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('LicenseModal: Open source distribution and license presentation', () => {
  let root: Root;
  let host: HTMLDivElement;
  let onClose: ReturnType<typeof vi.fn<() => void>>;

  const show = (isOpen = true) =>
    act(() =>
      root.render(
        <LanguageProvider>
          <LicenseModal isOpen={isOpen} onClose={onClose} />
        </LanguageProvider>,
      ),
    );

  const byId = (testId: string): HTMLElement | null =>
    host.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    onClose = vi.fn<() => void>();
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it('does not render when isOpen is false', () => {
    show(false);
    expect(byId('license-modal')).toBeNull();
  });

  it('renders modal dialog with accessible title and backdrop when open', () => {
    show(true);
    const modal = byId('license-modal');
    expect(modal).not.toBeNull();
    expect(modal?.getAttribute('role')).toBe('dialog');
    expect(modal?.getAttribute('aria-modal')).toBe('true');

    const title = byId('license-modal-title');
    expect(title).not.toBeNull();
    expect(title?.textContent).toBe('Licence');
  });

  it('displays the GNU GPLv3 section with engine source code download link', () => {
    show(true);
    const gplSection = byId('engine-gpl-source-section');
    expect(gplSection).not.toBeNull();
    expect(gplSection?.textContent).toContain('Fairy-Stockfish');
    expect(gplSection?.textContent).toContain('GNU GPLv3');

    const downloadLink = byId('download-gpl-zip') as HTMLAnchorElement | null;
    expect(downloadLink).not.toBeNull();
    expect(downloadLink?.getAttribute('href')).toBe('/engine/fairy-stockfish-nnue-src.zip');
    expect(downloadLink?.getAttribute('download')).toBe('fairy-stockfish-nnue-src.zip');
  });

  it('distinguishes proprietary application code from third-party licenses', () => {
    show(true);
    expect(byId('license-modal')?.textContent).toContain('code applicatif original');
    expect(byId('license-modal')?.textContent).toContain('propriétaire');
    expect(byId('license-modal')?.textContent).toContain(
      'composants tiers conservent leurs propres licences',
    );
    expect(byId('engine-gpl-source-section')?.textContent).not.toContain('propriétaire');
    expect(byId('download-gpl-zip')?.getAttribute('href')).toBe(
      '/engine/fairy-stockfish-nnue-src.zip',
    );
  });

  it('invokes onClose when clicking the header close button', () => {
    show(true);
    const closeBtn = byId('license-modal-close');
    expect(closeBtn).not.toBeNull();

    act(() => {
      closeBtn?.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('invokes onClose when clicking the footer close button', () => {
    show(true);
    const footerCloseBtn = byId('license-modal-footer-close');
    expect(footerCloseBtn).not.toBeNull();

    act(() => {
      footerCloseBtn?.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('invokes onClose when pressing Escape', () => {
    show(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('invokes onClose when clicking the backdrop', () => {
    show(true);
    const backdrop = byId('license-modal');
    act(() => {
      backdrop?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not invoke onClose when clicking inside the modal content', () => {
    show(true);
    const content = byId('engine-gpl-source-section');
    act(() => {
      content?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClose).not.toHaveBeenCalled();
  });
});
