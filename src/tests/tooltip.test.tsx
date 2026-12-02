// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Tooltip } from '../modules/ui-primitives';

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
});
