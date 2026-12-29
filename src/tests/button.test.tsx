// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { Button } from '@xiangqi-forge/ui';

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

describe('Button', () => {
  it('renders with default secondary variant and default shape', () => {
    act(() => {
      root.render(<Button>Jouer</Button>);
    });
    const btn = host.querySelector('button')!;
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.className).toContain('ui-btn-secondary');
    expect(btn.className).toContain('focus-visible:outline-2');
    expect(btn.className).toContain('focus-visible:outline-offset-2');
    expect(btn.className).toContain('focus-visible:outline-focus-ring');
    expect(btn.className).not.toContain('focus-visible:ring-');
    expect(btn.className).toContain('min-h-11');
    expect(btn.className).toContain('gap-5');
  });

  it('supports primary and discreet variants and card/pill shapes', () => {
    act(() => {
      root.render(
        <Button variant="primary" shape="card">
          Carte
        </Button>,
      );
    });
    let btn = host.querySelector('button')!;
    expect(btn.className).toContain('ui-btn-primary');
    expect(btn.className).toContain('min-h-14');
    expect(btn.className).toContain('gap-6');

    act(() => {
      root.render(
        <Button variant="discreet" shape="pill">
          Pilule
        </Button>,
      );
    });
    btn = host.querySelector('button')!;
    expect(btn.className).toContain('ui-btn-discreet');
    expect(btn.className).toContain('rounded-full');
    expect(btn.className).toContain('gap-5');
  });

  it('supports the danger variant and the compact shape', () => {
    act(() => {
      root.render(
        <Button variant="danger" shape="compact">
          Abandon
        </Button>,
      );
    });
    const btn = host.querySelector('button')!;
    expect(btn.className).toContain('ui-btn-danger');
    expect(btn.className).toContain('bg-surface-danger');
    expect(btn.className).toContain('text-text-danger');
    expect(btn.className).not.toContain('red-');
    // Compact bars keep the 44 px target with a stacked icon+label column.
    expect(btn.className).toContain('min-h-11');
    expect(btn.className).toContain('flex-col');
    expect(btn.className).toContain('text-[10px]');
  });

  it('handles disabled state and click events', () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <Button disabled onClick={onClick}>
          Valider
        </Button>,
      );
    });
    const btn = host.querySelector('button')!;
    expect(btn.disabled).toBe(true);
    act(() => {
      btn.click();
    });
    expect(onClick).not.toHaveBeenCalled();
  });
});
