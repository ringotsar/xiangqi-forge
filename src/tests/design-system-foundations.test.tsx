// @vitest-environment happy-dom
/**
 * Behavioural and token-sync tests for Lot 2 foundation sections of the compiled
 * design system SPA (`apps/design-system/`).
 *
 * @packageDocumentation
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { UI_INTERFACE_TOKENS } from '@xiangqi-forge/design';
import App from '../../apps/design-system/src/App';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const UI_STYLES_CSS = fs.readFileSync(
  path.resolve(process.cwd(), 'packages/ui/src/styles.css'),
  'utf-8',
);

const HEX_RE = /#[0-9a-fA-F]{6}\b/g;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(<App />);
  });
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
});

function collectHexSwatches(): Set<string> {
  const found = new Set<string>();
  const nodes = host.querySelectorAll('.hex-value');
  for (const node of nodes) {
    const swatch = node.querySelector('.hex-swatch');
    expect(swatch, `Missing .hex-swatch inside ${node.textContent ?? ''}`).not.toBeNull();
    const matches = (node.textContent ?? '').match(HEX_RE);
    for (const hex of matches ?? []) {
      found.add(hex.toLowerCase());
    }
  }
  return found;
}

describe('Design system foundation sections (Lot 2)', () => {
  it('renders every UI_INTERFACE_TOKENS light and dark value inside .hex-value with .hex-swatch', () => {
    const rendered = collectHexSwatches();
    for (const token of UI_INTERFACE_TOKENS) {
      expect(rendered.has(token.light.toLowerCase()), `${token.name}.light (${token.light})`).toBe(
        true,
      );
      expect(rendered.has(token.dark.toLowerCase()), `${token.name}.dark (${token.dark})`).toBe(
        true,
      );
    }
  });

  it('renders all 8 --color-xiangqi-* board palette tokens inside .hex-value with .hex-swatch', () => {
    const rendered = collectHexSwatches();
    const boardMatches = [
      ...UI_STYLES_CSS.matchAll(/(--color-xiangqi-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g),
    ];
    expect(boardMatches).toHaveLength(8);
    for (const match of boardMatches) {
      const hex = (match[2] ?? '').toLowerCase();
      expect(rendered.has(hex), `${match[1]} (${hex})`).toBe(true);
    }
  });

  it('never renders bare hexadecimal colour values outside .hex-value', () => {
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const bareHexes: string[] = [];
    let current = walker.nextNode();
    while (current) {
      const parent = current.parentElement;
      const text = current.textContent ?? '';
      if (parent && !parent.closest('.hex-value') && !parent.closest('script, style')) {
        const matches = text.match(/#[0-9a-fA-F]{3,8}\b/g);
        if (matches) {
          bareHexes.push(...matches);
        }
      }
      current = walker.nextNode();
    }
    expect(bareHexes).toEqual([]);
  });

  it('switches the interactive palette, layout, motion, and comparison labs', () => {
    const darkBtn = host.querySelector<HTMLButtonElement>('.palette-toggle[data-theme="dark"]');
    expect(darkBtn).not.toBeNull();
    act(() => {
      darkBtn?.click();
    });
    expect(host.querySelector('#palette-preview')?.className).toContain('theme-dark');
    expect(host.querySelector<HTMLElement>('#palette-values-light')?.hidden).toBe(true);
    expect(host.querySelector<HTMLElement>('#palette-values-dark')?.hidden).toBe(false);

    const phoneBtn = host.querySelector<HTMLButtonElement>('.layout-toggle[data-layout="phone"]');
    act(() => {
      phoneBtn?.click();
    });
    expect(host.querySelector('#layout-screen')?.className).toContain('phone-width');

    const motionBtn = host.querySelector<HTMLButtonElement>('#motion-toggle');
    const reduceBtn = host.querySelector<HTMLButtonElement>('#reduce-toggle');
    act(() => {
      motionBtn?.click();
      reduceBtn?.click();
    });
    expect(motionBtn?.getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector('#motion-box')?.className).toContain('open');
    expect(host.querySelector('#motion-zone')?.className).toContain('reduced');

    const actionTab = host.querySelector<HTMLButtonElement>('[data-tab="action"]');
    act(() => {
      actionTab?.click();
    });
    expect(actionTab?.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('#comparison')?.textContent).toContain('Dégradé rouge');
  });

  it('keeps zero native select elements in the rendered foundation shell', () => {
    expect(host.querySelectorAll('select')).toHaveLength(0);
  });
});
