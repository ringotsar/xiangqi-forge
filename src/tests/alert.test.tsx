// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { Alert } from '../modules/ui-primitives';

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

describe('Alert', () => {
  it('maps error tone to role="alert" with aria-hidden icon and text', () => {
    act(() => {
      root.render(<Alert tone="error">Erreur réseau</Alert>);
    });
    const el = host.querySelector('[role="alert"]')!;
    expect(el).not.toBeNull();
    expect(el.textContent).toContain('Erreur réseau');
    expect(el.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('maps info and success tones to role="status"', () => {
    act(() => {
      root.render(
        <div>
          <Alert tone="info">Information</Alert>
          <Alert tone="success">Enregistré</Alert>
        </div>,
      );
    });
    const statuses = host.querySelectorAll('[role="status"]');
    expect(statuses).toHaveLength(2);
    expect(statuses[0].textContent).toContain('Information');
    expect(statuses[1].textContent).toContain('Enregistré');
  });
});
