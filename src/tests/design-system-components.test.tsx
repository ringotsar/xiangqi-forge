// @vitest-environment happy-dom
/**
 * Contract and self-compliance tests for Lot 4 component usage sheets
 * (`§6.5.1`–`§6.5.25`) and the 13-state command lab (`#etats`).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import App from '../../apps/design-system/src/App';
import {
  PARITY_REGISTRY,
  parityStatusForId,
  type ParityStatus,
} from '../../apps/design-system/src/content/parity-registry';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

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

describe('Design system component sheets (§6.5, Lot 4)', () => {
  it('renders exactly 25 numbered sheets with .comp-mini-demo before .comp-sheet-cols', () => {
    const sheets = [...host.querySelectorAll('#reference .comp-sheet')];
    expect(sheets).toHaveLength(25);
    expect(host.querySelectorAll('#reference .example')).toHaveLength(9);

    sheets.forEach((sheet, idx) => {
      const heading = sheet.querySelector('.comp-sheet-head h4')?.textContent?.trim() ?? '';
      expect(heading.startsWith(`6.5.${idx + 1} `), `Sheet ${idx + 1} heading: ${heading}`).toBe(
        true,
      );
      const demo = sheet.querySelector('.comp-mini-demo');
      const cols = sheet.querySelector('.comp-sheet-cols');
      expect(demo).not.toBeNull();
      expect(cols).not.toBeNull();
      if (demo && cols) {
        expect(Boolean(demo.compareDocumentPosition(cols) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(
          true,
        );
      }
    });
  });

  it('derives every sheet parity badge from PARITY_REGISTRY (single source of truth)', () => {
    const badgeLabel: Record<ParityStatus, string> = {
      aligned: 'Aligné',
      partial: 'Partiel',
      target: 'Cible charte',
    };
    for (const entry of PARITY_REGISTRY) {
      if (entry.id === 'echiquier') continue;
      const sheet = host.querySelector(`#reference #${entry.id}`);
      expect(sheet, `Missing sheet for registry entry ${entry.id}`).not.toBeNull();
      const badge = sheet?.querySelector('.comp-sheet-head > span')?.textContent?.trim() ?? '';
      expect(badge, `Sheet ${entry.id} badge`).toBe(badgeLabel[parityStatusForId(entry.id)]);
    }
    // Regression guard for the badges that used to disagree with the registry.
    expect(parityStatusForId('comp-liste')).toBe('aligned');
    expect(parityStatusForId('comp-bouton')).toBe('partial');
    expect(parityStatusForId('comp-accordeon')).toBe('target');
    expect(parityStatusForId('comp-onglets')).toBe('target');
    expect(() => parityStatusForId('comp-inconnu')).toThrow('Unknown parity registry entry');
  });

  it('gives the descriptive card checkboxes an explicit accessible name', () => {
    const cards = [
      ...host.querySelectorAll<HTMLInputElement>('#comp-checkbox input[aria-describedby]'),
    ];
    expect(cards.map((input) => input.getAttribute('aria-label'))).toEqual([
      'Attaques de mat',
      'Finales',
    ]);
  });

  it('keeps 13 aligned command states and drives every interactive state chip', () => {
    const rows = host.querySelectorAll('#command-states-table tr');
    const chips = [...host.querySelectorAll<HTMLButtonElement>('#etats .state-chip[data-state]')];
    expect(rows).toHaveLength(13);
    expect(chips).toHaveLength(13);

    const demo = host.querySelector('#state-demo')!;
    for (const chip of chips) {
      const stateKey = chip.getAttribute('data-state') ?? '';
      act(() => {
        chip.click();
      });
      expect(demo.getAttribute('data-state')).toBe(stateKey);
      expect(chip.getAttribute('aria-pressed')).toBe('true');
    }
  });

  it('wires all 25 TOC links inside collapsed #toc-sub-6-5 with zero broken anchors', () => {
    const subList = host.querySelector<HTMLElement>('#toc-sub-6-5');
    expect(subList?.hidden).toBe(true);
    expect(subList?.querySelectorAll('a')).toHaveLength(25);

    const broken = [...host.querySelectorAll('#charter-toc a[href^="#"]')]
      .map((link) => link.getAttribute('href') ?? '')
      .filter((href) => document.getElementById(href.slice(1)) === null);
    expect(broken).toEqual([]);
  });

  it('keeps zero native select elements and zero bare hex values outside .hex-value', () => {
    expect(host.querySelectorAll('select')).toHaveLength(0);

    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const bareHexes: string[] = [];
    let current = walker.nextNode();
    while (current) {
      const parent = current.parentElement;
      const text = current.textContent ?? '';
      if (parent && !parent.closest('.hex-value') && !parent.closest('script, style')) {
        const matches = text.match(
          /(?<![\w#])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi,
        );
        if (matches) {
          bareHexes.push(...matches);
        }
      }
      current = walker.nextNode();
    }
    expect(bareHexes).toEqual([]);
  });
});
