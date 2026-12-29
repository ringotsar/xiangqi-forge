// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { Field, Input, Select, Textarea } from '@xiangqi-forge/ui';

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

function requireElement<T extends Element>(parent: ParentNode, selector: string): T {
  const element = parent.querySelector<T>(selector);
  expect(element, `Expected element matching ${selector}`).not.toBeNull();
  if (!element) throw new Error(`Missing element matching ${selector}`);
  return element;
}

describe('Field + Input / Select / Textarea', () => {
  it('associates label with Input and links error via aria-describedby', () => {
    act(() => {
      root.render(
        <Field label="Nom du joueur" error="Champ requis">
          <Input placeholder="Han Xin" />
        </Field>,
      );
    });

    const label = requireElement(host, 'label');
    const input = requireElement(host, 'input');
    const err = requireElement(host, '[role="alert"]');

    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(err.id);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toContain('focus-visible:outline-focus-ring');
    expect(input.className).toContain('focus-visible:outline-2');
    expect(err.textContent).toBe('Champ requis');
  });

  it('anchors the popover fixed to the trigger so scroll containers neither clip it nor scroll', () => {
    // Regression (2026-12-29, botVsBot setup screen on desktop): the
    // absolute popover lived inside an overflow-y-auto container, so it
    // was clipped at the container edge, painted under following
    // components, and its overflow CREATED a scrollbar (shifting the
    // whole column). The popover is now fixed-positioned from the
    // trigger rect, escaping every scroll container.
    const options = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'c', label: 'Gamma' },
      { value: 'd', label: 'Delta' },
      { value: 'e', label: 'Epsilon' },
      { value: 'f', label: 'Zeta' },
    ];
    act(() => {
      root.render(
        <div style={{ overflowY: 'auto', maxHeight: '80px' }}>
          <Select
            data-testid="anchored-select"
            options={options}
            value="a"
            onValueChange={vi.fn()}
          />
        </div>,
      );
    });

    const trigger = requireElement<HTMLButtonElement>(host, 'button[role="combobox"]');
    trigger.getBoundingClientRect = () =>
      ({
        x: 24,
        y: 100,
        left: 24,
        top: 100,
        right: 224,
        bottom: 144,
        width: 200,
        height: 44,
        toJSON: () => ({}),
      }) as DOMRect;
    act(() => {
      trigger.click();
    });

    const popover = requireElement(host, '.dropdown-popover') as HTMLElement;
    expect(popover.classList.contains('fixed')).toBe(true);
    expect(popover.style.left).toBe('24px');
    expect(popover.style.width).toBe('200px');
    expect(popover.style.top).toBe('150px');
    expect(popover.getAttribute('data-drop-direction')).toBe('down');
  });

  it('flips the popover upward when the trigger sits near the viewport bottom', () => {
    const options = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'c', label: 'Gamma' },
      { value: 'd', label: 'Delta' },
      { value: 'e', label: 'Epsilon' },
      { value: 'f', label: 'Zeta' },
    ];
    act(() => {
      root.render(<Select options={options} value="a" onValueChange={vi.fn()} />);
    });

    const trigger = requireElement<HTMLButtonElement>(host, 'button[role="combobox"]');
    trigger.getBoundingClientRect = () =>
      ({
        x: 24,
        y: 700,
        left: 24,
        top: 700,
        right: 224,
        bottom: 744,
        width: 200,
        height: 44,
        toJSON: () => ({}),
      }) as DOMRect;
    act(() => {
      trigger.click();
    });

    const popover = requireElement(host, '.dropdown-popover') as HTMLElement;
    expect(popover.getAttribute('data-drop-direction')).toBe('up');
    expect(popover.style.bottom).toBe(`${window.innerHeight - 700 + 6}px`);
    expect(popover.style.top).toBe('');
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

    const select = requireElement<HTMLButtonElement>(host, 'button[role="combobox"]');
    const textarea = requireElement(host, 'textarea');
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

    const trigger = requireElement<HTMLButtonElement>(host, 'button[role="combobox"]');
    const labelId = trigger.getAttribute('aria-labelledby');
    expect(labelId).not.toBeNull();
    if (!labelId) return;
    const label = document.getElementById(labelId);
    expect(label).not.toBeNull();
    if (!label) return;
    expect(label.tagName).toBe('SPAN');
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

    const blitzOption = requireElement<HTMLLIElement>(
      host,
      'li[role="option"][data-value="blitz"]',
    );
    act(() => {
      blitzOption.click();
    });

    expect(onValueChange).toHaveBeenCalledWith('blitz');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    // Keyboard navigation: ArrowDown opens, ArrowDown moves focus, Enter commits
    act(() => {
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    const listbox = requireElement<HTMLUListElement>(host, 'ul[role="listbox"]');
    expect(listbox.getAttribute('aria-labelledby')).toBe(labelId);
    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    expect(onValueChange).toHaveBeenLastCalledWith('blitz');
  });

  it('returns focus to the trigger on Tab and Shift+Tab instead of losing it to body', () => {
    act(() => {
      root.render(
        <Select
          aria-label="Cadence"
          options={[
            { value: 'unlimited', label: 'Temps illimité' },
            { value: 'blitz', label: 'Blitz' },
            { value: 'rapid', label: 'Rapide' },
          ]}
          value="unlimited"
          onValueChange={vi.fn()}
        />,
      );
    });

    const trigger = requireElement<HTMLButtonElement>(host, 'button[role="combobox"]');

    for (const shiftKey of [false, true]) {
      act(() => {
        trigger.click();
      });
      const listbox = requireElement<HTMLUListElement>(host, 'ul[role="listbox"]');
      expect(document.activeElement).toBe(listbox);

      act(() => {
        listbox.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }),
        );
      });

      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      // The browser then moves focus from the trigger to the neighbouring tabbable
      // element; landing on `<body>` would lose the keyboard position entirely.
      expect(document.activeElement).toBe(trigger);
    }
  });

  it('closes on backdrop click without leaking click, restores focus, and supports Escape, Home, End, disabled options, and mobile drawer', () => {
    const onValueChange = vi.fn();
    const onOutsideClick = vi.fn();
    act(() => {
      root.render(
        <div>
          <Field label="Cadence">
            <Select
              options={[
                { value: 'a', label: 'A', disabled: true },
                { value: 'b', label: 'B' },
                { value: 'c', label: 'C' },
                { value: 'd', label: 'D' },
                { value: 'e', label: 'E' },
                { value: 'f', label: 'F', disabled: true },
              ]}
              value="b"
              onValueChange={onValueChange}
            />
          </Field>
          <button type="button" onClick={onOutsideClick}>
            Outside
          </button>
        </div>,
      );
    });

    const trigger = requireElement<HTMLButtonElement>(host, 'button[role="combobox"]');
    act(() => {
      trigger.click();
    });

    const listbox = requireElement<HTMLUListElement>(host, 'ul[role="listbox"]');
    expect(listbox.parentElement?.getAttribute('data-mobile-drawer')).toBe('true');

    // Clicking disabled option does not commit or close.
    const disabledOpt = requireElement<HTMLLIElement>(host, 'li[role="option"][data-value="a"]');
    act(() => {
      disabledOpt.click();
    });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    // Home/End skip disabled options.
    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    const endActive = listbox.querySelector('li[data-active="true"]');
    expect(endActive?.getAttribute('data-value')).toBe('e');

    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    const homeActive = listbox.querySelector('li[data-active="true"]');
    expect(homeActive?.getAttribute('data-value')).toBe('b');

    // Escape closes and returns focus to the trigger.
    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);

    // Reopen and click backdrop: closes, restores focus, does not trigger underlying button.
    act(() => {
      trigger.click();
    });
    const backdrop = requireElement<HTMLDivElement>(host, '[data-select-backdrop="true"]');
    act(() => {
      backdrop.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    act(() => {
      backdrop.click();
    });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
    expect(onOutsideClick).not.toHaveBeenCalled();
  });
});
