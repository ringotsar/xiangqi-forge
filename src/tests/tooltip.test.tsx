// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { ModalShell, Tooltip } from '../modules/ui-primitives';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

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

describe('Tooltip', () => {
  it('opens on focus, sets aria-describedby, and closes on blur or Escape', () => {
    act(() => {
      root.render(
        <Tooltip content="Annuler le coup">
          <button type="button">Annuler</button>
        </Tooltip>,
      );
    });

    const btn = host.querySelector('button')!;
    expect(host.querySelector('[role="tooltip"]')).toBeNull();
    expect(btn.getAttribute('aria-describedby')).toBeNull();

    act(() => {
      btn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });

    const tip = host.querySelector('[role="tooltip"]')!;
    expect(tip).not.toBeNull();
    expect(tip.textContent).toBe('Annuler le coup');
    expect(btn.getAttribute('aria-describedby')).toBe(tip.id);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(host.querySelector('[role="tooltip"]')).toBeNull();

    act(() => {
      btn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    expect(host.querySelector('[role="tooltip"]')).not.toBeNull();

    act(() => {
      btn.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    expect(host.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('consumes the first Escape before ModalShell, then lets a second Escape close the dialog', () => {
    let closed = false;
    act(() => {
      root.render(
        <ModalShell
          isOpen
          testId="modal"
          onClose={() => {
            closed = true;
          }}
        >
          <Tooltip content="Aide">
            <button type="button">Aide</button>
          </Tooltip>
        </ModalShell>,
      );
    });

    const btn = document.body.querySelector('button')!;
    act(() => {
      btn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    expect(document.body.querySelector('[role="tooltip"]')).not.toBeNull();

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull();
    expect(closed).toBe(false);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(closed).toBe(true);
  });
});
