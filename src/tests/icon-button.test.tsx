// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { IconButton } from '@xiangqi-forge/ui';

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

describe('IconButton', () => {
  it('renders with mandatory aria-label, 44x44 min target, and focus-visible outline', () => {
    act(() => {
      root.render(<IconButton aria-label="Annuler le coup">↩</IconButton>);
    });
    const btn = host.querySelector('button')!;
    expect(btn.getAttribute('aria-label')).toBe('Annuler le coup');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.className).toContain('min-h-11');
    expect(btn.className).toContain('min-w-11');
    expect(btn.className).toContain('focus-visible:outline-2');
    expect(btn.className).toContain('focus-visible:outline-offset-2');
    expect(btn.className).toContain('focus-visible:outline-focus-ring');
    expect(btn.className).not.toContain('focus:outline-none');
  });

  it('supports variants and disabled state', () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <IconButton aria-label="Supprimer" variant="danger" disabled onClick={onClick}>
          ×
        </IconButton>,
      );
    });
    const btn = host.querySelector('button')!;
    expect(btn.disabled).toBe(true);
    expect(btn.className).toContain('text-text-danger');
    expect(btn.className).toContain('bg-surface-danger');
    expect(btn.className).not.toContain('slate-');
    expect(btn.className).not.toContain('red-');
    expect(btn.className).not.toContain('amber-');
    act(() => {
      btn.click();
    });
    expect(onClick).not.toHaveBeenCalled();
  });
});
