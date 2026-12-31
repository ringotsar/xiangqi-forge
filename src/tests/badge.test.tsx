// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { Badge } from '@xiangqi-forge/ui';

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

describe('Badge', () => {
  it('renders pill with default neutral tone', () => {
    act(() => {
      root.render(<Badge testId="status-badge">Actif</Badge>);
    });
    const el = host.querySelector('[data-testid="status-badge"]')!;
    expect(el.textContent).toBe('Actif');
    expect(el.className).toContain('rounded-full');
    expect(el.className).toContain('text-[11px]');
  });

  it('supports warm, accent, success, and danger tones', () => {
    act(() => {
      root.render(
        <div>
          <Badge tone="warm">Chaud</Badge>
          <Badge tone="accent">Accent</Badge>
          <Badge tone="success">OK</Badge>
          <Badge tone="danger">Erreur</Badge>
        </div>,
      );
    });
    const badges = host.querySelectorAll('span');
    expect(badges).toHaveLength(4);
    expect(badges[0].className).toContain('bg-surface-badge-warm');
    expect(badges[1].className).toContain('bg-surface-badge-warm');
    expect(badges[1].className).toContain('text-brand-cinnabar');
    expect(badges[2].className).toContain('bg-surface-success');
    expect(badges[2].className).toContain('text-text-success');
    expect(badges[3].className).toContain('bg-surface-danger');
    expect(badges[3].className).toContain('text-text-danger');
    for (const badge of badges) {
      expect(badge.className).not.toContain('slate-');
      expect(badge.className).not.toContain('amber-');
      expect(badge.className).not.toContain('emerald-');
    }
  });
});
