// @vitest-environment happy-dom
/**
 * Covers the shared dialog shell: dismissal, focus management, body scroll
 * lock and the visual-viewport keyboard inset.
 *
 * @packageDocumentation
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { ModalShell } from '@xiangqi-forge/ui';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

function renderShell(props: Partial<React.ComponentProps<typeof ModalShell>> = {}) {
  const onClose = props.onClose ?? vi.fn();
  act(() => {
    root.render(
      <ModalShell isOpen testId="shell" onClose={onClose} {...props}>
        <h2 id="shell-title">Titre</h2>
        <button type="button">Premier</button>
        <button type="button">Dernier</button>
      </ModalShell>,
    );
  });
  return { onClose, dialog: host.querySelector<HTMLElement>('[data-testid="shell"]')! };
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
  document.body.removeAttribute('style');
  vi.restoreAllMocks();
  delete (window as unknown as { visualViewport?: unknown }).visualViewport;
});

describe('ModalShell', () => {
  it('renders nothing when closed', () => {
    act(() => {
      root.render(
        <ModalShell isOpen={false} testId="shell" onClose={vi.fn()}>
          <p>Contenu</p>
        </ModalShell>,
      );
    });
    expect(host.querySelector('[data-testid="shell"]')).toBeNull();
  });

  it('align="bottom" anchors the panel at the bottom edge at every width', () => {
    const { dialog } = renderShell({ align: 'bottom' });
    const tokens = dialog.className.split(/\s+/).filter(Boolean);
    expect(tokens).toContain('items-end');
    expect(tokens).toContain('p-0');
    expect(tokens).not.toContain('items-center');
    expect(tokens).not.toContain('sm:items-center');
    expect(tokens).not.toContain('sm:p-4');
  });

  it('only the topmost stacked shell answers Escape and wraps Tab', () => {
    const onOuterClose = vi.fn();
    const onInnerClose = vi.fn();
    act(() => {
      root.render(
        <>
          <ModalShell isOpen testId="outer" onClose={onOuterClose}>
            <button type="button">Outer first</button>
            <button type="button">Outer last</button>
          </ModalShell>
          <ModalShell isOpen testId="inner" onClose={onInnerClose}>
            <button type="button">Inner first</button>
            <button type="button">Inner last</button>
          </ModalShell>
        </>,
      );
    });
    const innerFirst = Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent === 'Inner first',
    )!;
    innerFirst.focus();
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
      );
    });
    expect(document.activeElement?.textContent).toBe('Inner last');
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onInnerClose).toHaveBeenCalledTimes(1);
    expect(onOuterClose).not.toHaveBeenCalled();

    // Once the inner shell unmounts, the outer one answers again.
    act(() => {
      root.render(
        <ModalShell isOpen testId="outer" onClose={onOuterClose}>
          <button type="button">Outer first</button>
          <button type="button">Outer last</button>
        </ModalShell>,
      );
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onOuterClose).toHaveBeenCalledTimes(1);
  });

  it('exposes the dialog semantics and caller data attributes', () => {
    const { dialog } = renderShell({
      labelledBy: 'shell-title',
      describedBy: 'shell-desc',
      dataAttributes: { 'data-winner': 'red' },
      align: 'center',
    });

    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('shell-title');
    expect(dialog.getAttribute('aria-describedby')).toBe('shell-desc');
    expect(dialog.getAttribute('data-winner')).toBe('red');
    expect(dialog.className).toContain('items-center');
  });

  it('uses a bottom sheet below sm by default and an aria-label when given', () => {
    const { dialog } = renderShell({ ariaLabel: 'Réglages' });
    expect(dialog.getAttribute('aria-label')).toBe('Réglages');
    expect(dialog.className).toContain('items-end');
  });

  it('closes on Escape through onCloseRef', () => {
    const { onClose } = renderShell();

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes only when the backdrop itself is clicked', () => {
    const { onClose, dialog } = renderShell();

    act(() => {
      dialog.querySelector('h2')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close when a pointer press starts inside the panel and releases on the backdrop', () => {
    const { onClose, dialog } = renderShell();
    const heading = dialog.querySelector('h2')!;

    act(() => {
      heading.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClose).not.toHaveBeenCalled();

    // A subsequent genuine backdrop click still dismisses the dialog.
    act(() => {
      dialog.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('can disable backdrop dismissal', () => {
    const { onClose, dialog } = renderShell({ closeOnBackdrop: false });

    act(() => {
      dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('wraps Tab and Shift+Tab inside the panel', () => {
    renderShell();
    const buttons = host.querySelectorAll('button');
    const first = buttons[0]!;
    const last = buttons[1]!;

    last.focus();
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    });
    expect(document.activeElement).toBe(first);

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true }),
      );
    });
    expect(document.activeElement).toBe(last);
  });

  it('focuses the panel on open and restores the previous focus on close', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    renderShell();
    const panel = host.querySelector<HTMLElement>('[role="dialog"] > div')!;
    expect(document.activeElement).toBe(panel);

    act(() => root.unmount());
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
    root = createRoot(host);
  });

  it('locks body scroll while open, keeps it locked for a nested shell and restores it', () => {
    const { onClose } = renderShell();
    expect(document.body.style.position).toBe('fixed');

    act(() => {
      root.render(
        <>
          <ModalShell isOpen testId="shell" onClose={onClose}>
            <button type="button">A</button>
          </ModalShell>
          <ModalShell isOpen testId="nested" onClose={vi.fn()}>
            <button type="button">B</button>
          </ModalShell>
        </>,
      );
    });
    expect(document.body.style.position).toBe('fixed');

    act(() => {
      root.render(
        <ModalShell isOpen testId="shell" onClose={onClose}>
          <button type="button">A</button>
        </ModalShell>,
      );
    });
    expect(document.body.style.position).toBe('fixed');

    act(() => root.unmount());
    expect(document.body.style.position).toBe('');
    root = createRoot(host);
  });

  it('shrinks the panel when the virtual keyboard covers the viewport', () => {
    const listeners = new Map<string, () => void>();
    const viewport = {
      height: 400,
      offsetTop: 0,
      addEventListener: vi.fn((type: string, listener: () => void) => {
        listeners.set(type, listener);
      }),
      removeEventListener: vi.fn((type: string) => listeners.delete(type)),
    };
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 600 });

    renderShell();
    const panel = host.querySelector<HTMLElement>('[role="dialog"] > div')!;

    act(() => {
      listeners.get('resize')?.();
    });

    expect(panel.style.maxHeight).toBe('calc(100dvh - 200px)');

    act(() => root.unmount());
    expect(viewport.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
    root = createRoot(host);
  });
});
