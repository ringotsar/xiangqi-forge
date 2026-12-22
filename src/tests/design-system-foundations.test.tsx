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

/** Collects DOM sibling nodes strictly spanning §3.1 (inclusive) through §3.6 (exclusive). */
function getSection3PaletteNodes(): Element[] {
  const start = host.querySelector(
    '[id="31-couleurs-de-marque-daccentuation-existant-sur-laccueil"]',
  );
  const end = host.querySelector('[id="36-accessibilite-contraste"]');
  if (!start || !end || start.parentElement !== end.parentElement) {
    throw new Error('Unable to locate the §3.1–§3.5 anchors in the rendered design system');
  }
  const nodes: Element[] = [];
  let cursor: Element | null = start;
  while (cursor && cursor !== end) {
    nodes.push(cursor);
    cursor = cursor.nextElementSibling;
  }
  return nodes;
}

function collectSection3HexValues(nodes: readonly Element[]): Set<string> {
  const found = new Set<string>();
  for (const node of nodes) {
    // Walk individual text nodes so adjacent table cells (`<td>#C6020B</td><td>Arc</td>`)
    // do not concatenate into `#C6020BArc` and defeat the word boundary in `HEX_RE`.
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current) {
      const text = current.textContent ?? '';
      for (const match of text.matchAll(HEX_RE)) {
        found.add(match[0].toLowerCase());
      }
      current = walker.nextNode();
    }
  }
  return found;
}

function collectDeclaredBoardPalette(): Map<string, string> {
  const declared = new Map<string, string>();
  for (const match of UI_STYLES_CSS.matchAll(
    /(--color-xiangqi-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g,
  )) {
    const name = match[1];
    const hex = match[2];
    if (name && hex) declared.set(name, hex.toLowerCase());
  }
  return declared;
}

function collectRenderedSection34BoardPalette(): Map<string, string> {
  const heading = host.querySelector('[id="34-palette-du-plateau-par-defaut-srcindexcss-theme"]');
  const end = host.querySelector(
    '[id="35-palette-par-usage-pour-une-nouvelle-maquette-choix-valides"]',
  );
  if (!heading || !end) {
    throw new Error('Unable to locate §3.4/§3.5 board palette headings');
  }
  const published = new Map<string, string>();
  let cursor: Element | null = heading.nextElementSibling;
  while (cursor && cursor !== end && !cursor.matches('h3')) {
    for (const row of cursor.querySelectorAll('tbody tr')) {
      const cells = row.querySelectorAll('td');
      const variableName = cells[0]?.textContent?.trim() ?? '';
      const hexMatch = (cells[1]?.textContent ?? '').match(/#[0-9a-fA-F]{6}/);
      if (variableName.startsWith('--color-xiangqi-') && hexMatch) {
        published.set(variableName, hexMatch[0].toLowerCase());
      }
    }
    cursor = cursor.nextElementSibling;
  }
  return published;
}

/**
 * Hex values published by the charter §3.1–§3.5 that intentionally carry no interface token.
 * Each entry must stay justified; stale entries fail the allowlist hygiene test below.
 */
const CHARTER_HEX_WITHOUT_TOKEN: ReadonlyMap<string, string> = new Map([
  ['#c6020b', 'médaillon : arc rouge du logo (illustration, hors palette d’interface)'],
  ['#0f0d0e', 'médaillon : silhouette du cavalier (illustration, hors palette d’interface)'],
  [
    '#166534',
    '§3.5 « Confirmation, sur surface » (clair) : retour positif, volontairement hors des familles surface/text/border/brand',
  ],
  [
    '#020617',
    '§3.3 « Surfaces générales — existant » (dark.surface.base / slate-950) : palette froide hors périmètre (décision A1)',
  ],
  [
    '#334155',
    '§3.3 « Surfaces générales — existant » (dark.border / slate-700) : palette froide hors périmètre (décision A1)',
  ],
  [
    '#94a3b8',
    '§3.3 « Surfaces générales — existant » (dark.text.secondary / slate-400) : palette froide hors périmètre (décision A1)',
  ],
  [
    '#1d293a',
    '§3.3 « Accueil sombre — existant » : piste ardoise nuit du sélecteur segmenté (.ui-segmented)',
  ],
  [
    '#f5efe4',
    '§3.3 « Accueil sombre — existant » : pastille active ivoire inversée du sélecteur segmenté (.ui-segmented-thumb-inner)',
  ],
]);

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

describe('Charte ↔ code mechanical sync (C-09 / #207)', () => {
  it('contains no hex in §3.1–§3.5 without a code counterpart in interface tokens or board palette', () => {
    const section3HexValues = collectSection3HexValues(getSection3PaletteNodes());
    const codeHexValues = new Set<string>();
    for (const token of UI_INTERFACE_TOKENS) {
      codeHexValues.add(token.light.toLowerCase());
      codeHexValues.add(token.dark.toLowerCase());
    }
    for (const hex of collectDeclaredBoardPalette().values()) {
      codeHexValues.add(hex);
    }

    const drift: string[] = [];
    for (const hex of section3HexValues) {
      if (codeHexValues.has(hex)) continue;
      if (CHARTER_HEX_WITHOUT_TOKEN.has(hex)) continue;
      drift.push(hex);
    }
    expect(
      drift,
      `Hex publiés dans la charte §3.1–§3.5 sans correspondance dans le code (ajouter le jeton, ou une entrée documentée) : ${drift.join(', ')}`,
    ).toEqual([]);
  });

  it('keeps every allowlist entry justified and actually published in §3.1–§3.5', () => {
    const section3HexValues = collectSection3HexValues(getSection3PaletteNodes());
    for (const [hex, reason] of CHARTER_HEX_WITHOUT_TOKEN) {
      expect(section3HexValues.has(hex), `${hex} (${reason}) est périmé : retirer l’entrée`).toBe(
        true,
      );
    }
  });

  it('publishes every interface token value (light and dark) in §3.1–§3.5', () => {
    const section3HexValues = collectSection3HexValues(getSection3PaletteNodes());
    for (const token of UI_INTERFACE_TOKENS) {
      expect(
        section3HexValues.has(token.light.toLowerCase()),
        `${token.name}.light (${token.light}) est absent de la charte §3.1–§3.5`,
      ).toBe(true);
      expect(
        section3HexValues.has(token.dark.toLowerCase()),
        `${token.name}.dark (${token.dark}) est absent de la charte §3.1–§3.5`,
      ).toBe(true);
    }
  });

  it('publishes the §3.4 board palette 1:1 with packages/ui/src/styles.css', () => {
    const published = collectRenderedSection34BoardPalette();
    expect(published.size).toBe(8);
    const declared = collectDeclaredBoardPalette();
    expect(Object.fromEntries([...declared.entries()].sort())).toEqual(
      Object.fromEntries([...published.entries()].sort()),
    );
  });
});
