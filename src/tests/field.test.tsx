// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
            <Select
              disabled
              options={[{ value: 'blitz', label: 'Blitz' }]}
              value="blitz"
              onValueChange={vi.fn()}
            />
          </Field>
          <Field label="Notes" hint="Optionnel">
            <Textarea />
          </Field>
        </div>,
      );
    });

    const select = host.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
    const textarea = host.querySelector('textarea')!;
    expect(select.disabled).toBe(true);
    expect(select.className).toContain('focus-visible:outline-focus-ring');
    expect(textarea.className).toContain('focus-visible:outline-focus-ring');
  });

  it('opens the custom Select listbox, rotates its chevron, and selects with click or keyboard', () => {
    const onValueChange = vi.fn();
    act(() => {
      root.render(
        <Field label="Cadence">
          <Select
            options={[
              { value: 'unlimited', label: 'Temps illimité' },
              { value: 'blitz', label: 'Blitz' },
              { value: 'rapid', label: 'Rapide' },
            ]}
            value="unlimited"
            onValueChange={onValueChange}
          />
        </Field>,
      );
    });

    const trigger = host.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
    const labelId = trigger.getAttribute('aria-labelledby')!;
    const label = document.getElementById(labelId)!;
    expect(label.textContent).toBe('Cadence');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    act(() => {
      label.click();
    });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    act(() => {
      trigger.click();
    });

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const chevron = trigger.querySelector('svg');
    expect(chevron?.getAttribute('class')).toContain('rotate-180');

    const blitzOption = host.querySelector<HTMLLIElement>('li[role="option"][data-value="blitz"]')!;
    act(() => {
      blitzOption.click();
    });

    expect(onValueChange).toHaveBeenCalledWith('blitz');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    // Keyboard navigation: ArrowDown opens, ArrowDown moves focus, Enter commits
    act(() => {
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    const listbox = host.querySelector<HTMLUListElement>('ul[role="listbox"]')!;
    expect(listbox.getAttribute('aria-labelledby')).toBe(labelId);
    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    expect(onValueChange).toHaveBeenLastCalledWith('blitz');
  });
});
