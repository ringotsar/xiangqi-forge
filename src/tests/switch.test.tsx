// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { Switch } from '../modules/ui-primitives';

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

describe('Switch', () => {
  it('renders role="switch", aria-checked, and toggles on click', () => {
    const onCheckedChange = vi.fn();
    act(() => {
      root.render(
        <Switch
          checked={false}
          onCheckedChange={onCheckedChange}
          label="Sons du plateau"
          testId="sound-switch"
        />,
      );
    });

    const sw = host.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(sw).not.toBeNull();
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(sw.getAttribute('data-testid')).toBe('sound-switch');
    expect(sw.className).toContain('focus-visible:outline-focus-ring');
    expect(sw.className).toContain('focus-visible:outline-2');
    expect(sw.className).toContain('focus-visible:outline-offset-2');

    act(() => {
      sw.click();
    });
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('does not toggle when disabled', () => {
    const onCheckedChange = vi.fn();
    act(() => {
      root.render(
        <Switch checked={true} disabled onCheckedChange={onCheckedChange} label="Mode" />,
      );
    });
    const sw = host.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(sw.disabled).toBe(true);
    act(() => {
      sw.click();
    });
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
