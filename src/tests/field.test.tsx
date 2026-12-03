// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Field, Input, Select, Textarea } from '../modules/ui-primitives';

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

describe('Field + Input / Select / Textarea', () => {
  it('associates label with Input and links error via aria-describedby', () => {
    act(() => {
      root.render(
        <Field label="Nom du joueur" error="Champ requis">
          <Input placeholder="Han Xin" />
        </Field>,
      );
    });

    const label = host.querySelector('label')!;
    const input = host.querySelector('input')!;
    const err = host.querySelector('[role="alert"]')!;

    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(err.id);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toContain('focus-visible:outline-focus-ring');
    expect(input.className).toContain('focus-visible:outline-2');
    expect(err.textContent).toBe('Champ requis');
  });

  it('supports Select and Textarea with disabled state', () => {
    act(() => {
      root.render(
        <div>
          <Field label="Cadence">
            <Select disabled>
              <option value="blitz">Blitz</option>
            </Select>
          </Field>
          <Field label="Notes" hint="Optionnel">
            <Textarea />
          </Field>
        </div>,
      );
    });

    const select = host.querySelector('select')!;
    const textarea = host.querySelector('textarea')!;
    expect(select.disabled).toBe(true);
    expect(select.className).toContain('focus-visible:outline-focus-ring');
    expect(textarea.className).toContain('focus-visible:outline-focus-ring');
  });
});
