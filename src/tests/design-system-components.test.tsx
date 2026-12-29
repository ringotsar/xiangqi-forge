// @vitest-environment happy-dom
/**
 * Contract and self-compliance tests for Lot 4 component usage sheets
 * (`§6.6`–`§6.31`) and the 13-state command lab (`#etats`).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import App from '../../apps/design-system/src/App';
import { CharterDropdown } from '../../apps/design-system/src/components/CharterDropdown';
import {
  CharterSidebar,
  type TocGroup,
  type TocItem,
} from '../../apps/design-system/src/components/CharterSidebar';
import { ThemeFab } from '../../apps/design-system/src/components/ThemeFab';
import {
  PARITY_REGISTRY,
  parityStatusForId,
  type ParityStatus,
} from '../../apps/design-system/src/content/parity-registry';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function requireElement<T extends Element>(parent: ParentNode, selector: string): T {
  const element = parent.querySelector<T>(selector);
  expect(element, `Expected element matching ${selector}`).not.toBeNull();
  if (!element) throw new Error(`Missing element matching ${selector}`);
  return element;
}

describe('Design system component sheets (§6.6–§6.31, Lot 4)', () => {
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
  it('renders exactly 26 numbered sheets with .comp-mini-demo before .comp-sheet-cols', () => {
    const sheets = [...host.querySelectorAll('#reference .comp-sheet')];
    expect(sheets).toHaveLength(26);
    expect(host.querySelectorAll('#reference .example')).toHaveLength(9);

    sheets.forEach((sheet, idx) => {
      const heading = sheet.querySelector('.comp-sheet-head h4')?.textContent?.trim() ?? '';
      expect(heading.startsWith(`6.${idx + 6} `), `Sheet ${idx + 1} heading: ${heading}`).toBe(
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
    // Regression guard for the badges that must match the actually rendered primitive.
    expect(parityStatusForId('comp-liste')).toBe('partial');
    expect(parityStatusForId('comp-segmente')).toBe('aligned');
    expect(parityStatusForId('comp-dialogue')).toBe('partial');
    expect(parityStatusForId('comp-infobulle')).toBe('partial');
    expect(parityStatusForId('comp-bouton')).toBe('partial');
    expect(parityStatusForId('comp-accordeon')).toBe('target');
    expect(parityStatusForId('comp-onglets')).toBe('target');
    expect(() => parityStatusForId('comp-inconnu')).toThrow('Unknown parity registry entry');

    // Every entry marked `aligned` must render its shared component directly:
    // SegmentedControl and PlayerCompartment from `@xiangqi-forge/ui`
    // (§6.31 mounts the shared compartment with French labels).
    const alignedIds = PARITY_REGISTRY.filter((entry) => entry.status === 'aligned').map(
      (entry) => entry.id,
    );
    expect(alignedIds).toEqual(['comp-segmente', 'comp-joueur']);
    expect(parityStatusForId('comp-joueur')).toBe('aligned');
    const joueurSheet = requireElement(host, '#comp-joueur');
    expect(joueurSheet.querySelector('[data-testid="player-compartment-top"]')).not.toBeNull();
    expect(joueurSheet.querySelector('[data-testid="player-compartment-bottom"]')).not.toBeNull();
    expect(
      joueurSheet
        .querySelector('[data-testid="active-turn-badge-black"]')
        ?.getAttribute('data-engine-status'),
    ).toBe('ok');
    const segmentedSheet = requireElement(host, '#comp-segmente');
    expect(segmentedSheet.querySelector('.ui-segmented-default')).not.toBeNull();
    expect(segmentedSheet.querySelector('.ui-segmented-pill')).not.toBeNull();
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

    const demo = requireElement(host, '#state-demo');
    for (const chip of chips) {
      const stateKey = chip.getAttribute('data-state') ?? '';
      act(() => {
        chip.click();
      });
      expect(demo.getAttribute('data-state')).toBe(stateKey);
      expect(chip.getAttribute('aria-pressed')).toBe('true');
    }

    // Closing `#state-dropdown` via Escape must sync the lab state back from `'open'` to `'rest'`.
    const openChip = requireElement<HTMLButtonElement>(
      host,
      '#etats .state-chip[data-state="open"]',
    );
    act(() => {
      openChip.click();
    });
    expect(demo.getAttribute('data-state')).toBe('open');
    const listbox = requireElement<HTMLDivElement>(host, '#state-dropdown-listbox');
    act(() => {
      listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(demo.getAttribute('data-state')).toBe('rest');
    expect(openChip.getAttribute('aria-pressed')).toBe('false');
  });

  it('dismisses #demo-component-tooltip on Escape (WCAG 1.4.13) and restores it on re-entry', () => {
    const trigger = requireElement<HTMLButtonElement>(
      host,
      '#comp-infobulle .demo-tooltip-trigger',
    );
    const tooltip = requireElement<HTMLElement>(host, '#demo-component-tooltip');

    // Focus -> Escape -> blur -> focus
    act(() => {
      trigger.focus();
    });
    expect(tooltip.hidden).toBe(false);
    expect(trigger.getAttribute('aria-describedby')).toBe('demo-component-tooltip');
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(tooltip.hidden).toBe(true);
    expect(trigger.getAttribute('aria-describedby')).toBeNull();
    act(() => {
      trigger.blur();
      trigger.focus();
    });
    expect(tooltip.hidden).toBe(false);
    expect(trigger.getAttribute('aria-describedby')).toBe('demo-component-tooltip');

    // Hover -> Escape -> mouseleave -> mouseenter
    act(() => {
      trigger.blur();
      trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(tooltip.hidden).toBe(false);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(tooltip.hidden).toBe(true);
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(tooltip.hidden).toBe(false);

    // Focus + hover -> Escape -> mouseout while still focused must NOT reopen the tooltip
    act(() => {
      trigger.focus();
    });
    expect(tooltip.hidden).toBe(false);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(tooltip.hidden).toBe(true);
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
    });
    expect(tooltip.hidden).toBe(true);

    // Focus + hover -> Escape -> blur while still hovered must NOT reopen the tooltip
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(tooltip.hidden).toBe(false);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(tooltip.hidden).toBe(true);
    act(() => {
      trigger.blur();
    });
    expect(tooltip.hidden).toBe(true);

    // Moving the pointer from the trigger onto the tooltip itself keeps Escape active (WCAG 1.4.13).
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(tooltip.hidden).toBe(false);
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      tooltip.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(tooltip.hidden).toBe(true);
    expect(trigger.getAttribute('aria-describedby')).toBeNull();

    // No synthetic mouseout on the hidden tooltip: browsers do not emit mouseleave on `display: none`.
    // Re-hovering and leaving the trigger must not leave `tooltipHovered` stuck at true.
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(tooltip.hidden).toBe(false);
    act(() => {
      trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(tooltip.hidden).toBe(false);
  });

  it('dismisses #demo-component-toolbar tooltips on hover-only Escape and ignores internal pointer moves', () => {
    const toolbar = requireElement<HTMLElement>(host, '#demo-component-toolbar');
    const playBtn = requireElement<HTMLButtonElement>(host, '#demo-toolbar-play');
    const icon = requireElement<SVGElement>(playBtn, 'svg');
    const nextBtn = requireElement<HTMLButtonElement>(host, '#demo-toolbar-next');

    act(() => {
      playBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(false);

    // Escape on window must dismiss even when no button holds focus and detach aria-describedby.
    expect(playBtn.getAttribute('aria-describedby')).toBe('demo-toolbar-tip-play');
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(true);
    expect(playBtn.getAttribute('aria-describedby')).toBeNull();

    // Moving across child elements inside the same button (`relatedTarget` stays inside it)
    // must not reopen the tooltip.
    act(() => {
      icon.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: playBtn }));
      icon.dispatchEvent(new MouseEvent('pointerover', { bubbles: true, relatedTarget: playBtn }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(true);

    // Leaving and entering another button restores tooltips and aria-describedby cleanly.
    act(() => {
      playBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      nextBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(false);
    expect(playBtn.getAttribute('aria-describedby')).toBe('demo-toolbar-tip-play');

    // Moving the pointer from the button onto the tooltip itself keeps Escape active (WCAG 1.4.13).
    const playTip = requireElement<HTMLElement>(host, '#demo-toolbar-tip-play');
    act(() => {
      nextBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      playBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    act(() => {
      playBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      playTip.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(true);
    expect(playBtn.getAttribute('aria-describedby')).toBeNull();

    // No synthetic mouseout on the hidden tooltip: browsers do not emit mouseleave on `display: none`.
    // Re-hovering and leaving a button must not leave `tooltipHovered` stuck at true.
    act(() => {
      playBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(false);
    act(() => {
      playBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(false);

    // Clicking a boundary button disables it; Escape afterward must not leave a stale listener.
    const lastBtn = requireElement<HTMLButtonElement>(host, '#demo-toolbar-last');
    act(() => {
      lastBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    act(() => {
      lastBtn.click();
    });
    expect(lastBtn.disabled).toBe(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(toolbar.classList.contains('tip-dismissed')).toBe(false);
  });

  it('dismisses #demo-component-nav tooltips on hover-only Escape and ignores internal pointer moves', () => {
    const nav = requireElement<HTMLElement>(host, '#demo-component-nav');
    const analysisBtn = requireElement<HTMLButtonElement>(nav, 'button[data-nav-mode="analysis"]');
    expect(analysisBtn.getAttribute('aria-describedby')).toBeNull();

    // Expanded sidebar renders no tooltips, so Escape must not attach a window listener.
    act(() => {
      analysisBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(false);

    const toggle = requireElement<HTMLButtonElement>(host, '#demo-nav-toggle');
    act(() => {
      toggle.click();
    });
    expect(analysisBtn.getAttribute('aria-describedby')).toBe('demo-nav-tip-analysis');
    const label = requireElement<HTMLElement>(analysisBtn, '.demo-nav-label');
    const labBtn = requireElement<HTMLButtonElement>(nav, 'button[data-nav-mode="lab"]');
    const analysisTip = requireElement<HTMLElement>(nav, '#demo-nav-tip-analysis');

    act(() => {
      analysisBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(false);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(true);
    expect(analysisBtn.getAttribute('aria-describedby')).toBeNull();

    act(() => {
      label.dispatchEvent(
        new MouseEvent('mouseover', { bubbles: true, relatedTarget: analysisBtn }),
      );
      label.dispatchEvent(
        new MouseEvent('pointerover', { bubbles: true, relatedTarget: analysisBtn }),
      );
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(true);

    act(() => {
      analysisBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      labBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(false);

    // Moving the pointer from a collapsed item onto its tooltip keeps Escape active (WCAG 1.4.13).
    act(() => {
      labBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      analysisBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    act(() => {
      analysisBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      analysisTip.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(true);

    // Without mouseout on the hidden tooltip, re-hovering and leaving must not leak `tooltipHovered`.
    act(() => {
      analysisBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(false);
    act(() => {
      analysisBtn.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(nav.classList.contains('tip-dismissed')).toBe(false);
  });

  it('closes #demo-component-dialog when clicking directly on its backdrop', () => {
    const dialog = requireElement<HTMLDialogElement>(host, '#demo-component-dialog');
    let closedCount = 0;
    Object.defineProperty(dialog, 'close', {
      configurable: true,
      value: () => {
        closedCount += 1;
      },
    });

    const title = requireElement<HTMLElement>(dialog, '#demo-component-dialog-title');
    act(() => {
      title.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(closedCount).toBe(0);

    act(() => {
      dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(closedCount).toBe(1);
  });

  it('wires all 31 TOC links inside collapsed #toc-sub-6 with zero broken anchors', () => {
    // §6 children are flat since the 2026-12-29 renumbering: 6.1–6.5
    // (Accueil, Iconographie, Ombres, Échiquier, États des commandes) plus
    // the 26 component sheets §6.6–§6.31 — no intermediate panel.
    const subList = host.querySelector<HTMLElement>('#toc-sub-6');
    expect(subList?.hidden).toBe(true);
    expect(subList?.querySelectorAll('a')).toHaveLength(31);

    const broken = [...host.querySelectorAll('#charter-toc a[href^="#"]')]
      .map((link) => link.getAttribute('href') ?? '')
      .filter((href) => document.getElementById(href.slice(1)) === null);
    expect(broken).toEqual([]);

    const parityLink = host.querySelector<HTMLAnchorElement>(
      '#toc-sub-8 a[href="#gouvernance-divergences"]',
    );
    expect(parityLink?.textContent?.trim()).toBe('Matrice de parité App ↔ Charte');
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

describe('Design system interactive shell components (PR #310 review fixes)', () => {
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
    document.documentElement.classList.remove('theme-switching', 'dark');
  });

  it('CharterDropdown blurs the listbox on outside pointerdown and restores trigger focus on desktop Tab', () => {
    const outside = document.createElement('button');
    outside.textContent = 'Outside';
    document.body.appendChild(outside);

    try {
      act(() => {
        root.render(
          <div>
            <span id="test-dd-label">Choix</span>
            <CharterDropdown
              id="test-dd"
              labelId="test-dd-label"
              options={['Un', 'Deux', 'Trois']}
              value="Un"
              onChange={() => {}}
            />
          </div>,
        );
      });

      const dropdown = requireElement(host, '#test-dd');
      const trigger = requireElement<HTMLButtonElement>(host, '.dropdown-trigger');
      const listbox = requireElement<HTMLDivElement>(host, '#test-dd-listbox');

      // Outside pointerdown must blur focus inside the closing `aria-hidden="true"` listbox.
      act(() => {
        trigger.click();
      });
      listbox.focus();
      expect(document.activeElement).toBe(listbox);
      act(() => {
        outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      });
      expect(dropdown.getAttribute('data-open')).toBe('false');
      expect(listbox.contains(document.activeElement)).toBe(false);

      // Desktop Tab must return focus to the trigger and close the menu without cancelling Tab.
      const prevWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
      try {
        act(() => {
          trigger.click();
        });
        listbox.focus();
        let tabPrevented: boolean | undefined;
        listbox.addEventListener(
          'keydown',
          (event) => {
            tabPrevented = event.defaultPrevented;
          },
          { once: true },
        );
        act(() => {
          listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        });
        expect(dropdown.getAttribute('data-open')).toBe('false');
        expect(document.activeElement).toBe(trigger);
        expect(tabPrevented).toBe(false);
      } finally {
        Object.defineProperty(window, 'innerWidth', { value: prevWidth, configurable: true });
      }

      // An empty options list must never expose a dangling aria-activedescendant.
      act(() => {
        root.render(
          <div>
            <span id="test-dd-empty-label">Vide</span>
            <CharterDropdown
              id="test-dd-empty"
              labelId="test-dd-empty-label"
              options={[]}
              value=""
              onChange={() => {}}
              controlledOpen
            />
          </div>,
        );
      });
      const emptyListbox = requireElement<HTMLDivElement>(host, '#test-dd-empty-listbox');
      expect(emptyListbox.getAttribute('aria-activedescendant')).toBeNull();
    } finally {
      outside.remove();
    }
  });

  it('CharterSidebar handles out-of-DOM-order headings and tracks active examples without collapsing groups', () => {
    const groups: readonly TocGroup[] = [
      { id: 'sec-b', label: 'Section B' },
      {
        id: 'sec-a',
        label: 'Section A',
        panelId: 'toc-sub-a',
        children: [{ id: 'sec-a-1', label: 'Sous-section A.1' }],
      },
    ];
    const examples: readonly TocItem[] = [{ id: 'ex-1', label: 'Exemple 1' }];

    const makeSection = (id: string, top: number, bottom: number): HTMLDivElement => {
      const el = document.createElement('div');
      el.id = id;
      el.getBoundingClientRect = () =>
        ({
          top,
          bottom,
          left: 0,
          right: 100,
          width: 100,
          height: bottom - top,
          x: 0,
          y: top,
          toJSON: () => ({}),
        }) satisfies DOMRect;
      return el;
    };

    // Place `sec-b` (first in TOC order) below 140px while `sec-a-1` is above 140px:
    // an early `else break` on `sec-b` would miss `sec-a-1`.
    const secB = makeSection('sec-b', 250, 900);
    const secA = makeSection('sec-a', -200, 500);
    const secA1 = makeSection('sec-a-1', 80, 500);
    const ex1 = makeSection('ex-1', 120, 400);

    const fixture = document.createElement('div');
    fixture.append(secA, secA1, secB, ex1);
    document.body.appendChild(fixture);

    try {
      act(() => {
        root.render(<CharterSidebar groups={groups} examples={examples} />);
      });

      const subList = host.querySelector<HTMLElement>('#toc-sub-a');
      const secA1Link = host.querySelector<HTMLAnchorElement>('#toc-sub-a a[href="#sec-a-1"]');
      const ex1Link = host.querySelector<HTMLAnchorElement>('#toc-examples-list a[href="#ex-1"]');

      expect(secA1Link?.getAttribute('aria-current')).toBe('location');
      expect(ex1Link?.getAttribute('aria-current')).toBe('location');
      // Example highlight must not collapse the active group's nested panel.
      expect(subList?.hidden).toBe(false);
    } finally {
      fixture.remove();
    }
  });

  it('wires keyboard navigation and roving tabIndex on #demo-tabs', () => {
    act(() => {
      root.render(<App />);
    });
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('#demo-tabs [role="tab"]')];
    const panel = host.querySelector<HTMLElement>('#demo-tab-panel');
    expect(tabs).toHaveLength(3);
    expect(panel?.getAttribute('aria-labelledby')).toBe('demo-tab-0');
    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(tabs.map((tab) => tab.getAttribute('aria-controls'))).toEqual([
      'demo-tab-panel',
      'demo-tab-panel',
      'demo-tab-panel',
    ]);

    const press = (tab: HTMLButtonElement | undefined, key: string) => {
      act(() => {
        tab?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      });
    };

    press(tabs[0], 'ArrowRight');
    expect(tabs[1]?.getAttribute('aria-selected')).toBe('true');
    expect(tabs[1]?.getAttribute('tabindex')).toBe('0');
    expect(document.activeElement).toBe(tabs[1]);
    expect(panel?.getAttribute('aria-labelledby')).toBe('demo-tab-1');

    press(tabs[1], 'End');
    expect(tabs[2]?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[2]);
    expect(panel?.getAttribute('aria-labelledby')).toBe('demo-tab-2');

    press(tabs[2], 'ArrowRight');
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[0]);

    press(tabs[0], 'ArrowLeft');
    expect(tabs[2]?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[2]);

    press(tabs[2], 'Home');
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[0]);
  });

  it('CharterDropdown cancels its pending focus frame when closed or unmounted early', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalCancel = window.cancelAnimationFrame;
    let nextId = 10;
    const callbacks = new Map<number, FrameRequestCallback>();
    const cancelled: number[] = [];

    window.requestAnimationFrame = (callback: FrameRequestCallback) => {
      const id = nextId++;
      callbacks.set(id, callback);
      return id;
    };
    window.cancelAnimationFrame = (id: number) => {
      cancelled.push(id);
      callbacks.delete(id);
    };

    try {
      act(() => {
        root.render(
          <CharterDropdown
            id="raf-dropdown"
            labelId="raf-label"
            options={['Un', 'Deux', 'Trois']}
            value="Un"
            onChange={() => {}}
          />,
        );
      });
      const trigger = host.querySelector<HTMLButtonElement>('#raf-dropdown .dropdown-trigger');
      const listbox = host.querySelector<HTMLElement>('#raf-dropdown-listbox');
      expect(trigger).not.toBeNull();

      // Open then immediately close before the focus rAF runs.
      act(() => {
        trigger?.click();
      });
      expect(callbacks.size).toBe(1);
      act(() => {
        trigger?.click();
      });
      expect(cancelled).toEqual([10]);
      expect(callbacks.size).toBe(0);
      expect(document.activeElement).not.toBe(listbox);

      // Open again, then unmount before the focus rAF runs.
      act(() => {
        trigger?.click();
      });
      expect(callbacks.size).toBe(1);
      act(() => {
        root.unmount();
      });
      expect(cancelled).toEqual([10, 11]);
      expect(callbacks.size).toBe(0);
      root = createRoot(host);
    } finally {
      window.requestAnimationFrame = originalRaf;
      window.cancelAnimationFrame = originalCancel;
    }
  });

  it('CharterSidebar coalesces scroll events into one rAF and cancels on unmount', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalCancel = window.cancelAnimationFrame;
    let nextId = 20;
    const callbacks = new Map<number, FrameRequestCallback>();
    const cancelled: number[] = [];

    window.requestAnimationFrame = (callback: FrameRequestCallback) => {
      const id = nextId++;
      callbacks.set(id, callback);
      return id;
    };
    window.cancelAnimationFrame = (id: number) => {
      cancelled.push(id);
      callbacks.delete(id);
    };

    const groups: readonly TocGroup[] = [{ id: 'scroll-a', label: 'Section A' }];

    try {
      act(() => {
        root.render(<CharterSidebar groups={groups} />);
      });
      expect(callbacks.size).toBe(0);

      // Multiple bursty scroll events schedule a single animation frame.
      act(() => {
        window.dispatchEvent(new Event('scroll'));
        window.dispatchEvent(new Event('scroll'));
        window.dispatchEvent(new Event('resize'));
      });
      expect(callbacks.size).toBe(1);

      const frameCallback = callbacks.get(20);
      callbacks.delete(20);
      act(() => {
        frameCallback?.(0);
      });

      // A new scroll after completion schedules a fresh frame, cancelled on unmount.
      act(() => {
        window.dispatchEvent(new Event('scroll'));
      });
      expect(callbacks.size).toBe(1);
      act(() => {
        root.unmount();
      });
      expect(cancelled).toEqual([21]);
      root = createRoot(host);
    } finally {
      window.requestAnimationFrame = originalRaf;
      window.cancelAnimationFrame = originalCancel;
    }
  });

  it('CharterDropdown cancels pending focus and blurs listbox when controlledOpen closes externally', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalCancel = window.cancelAnimationFrame;
    const cancelled: number[] = [];
    let nextId = 50;

    window.requestAnimationFrame = () => {
      const id = nextId;
      nextId += 1;
      return id;
    };
    window.cancelAnimationFrame = (id: number) => {
      cancelled.push(id);
    };

    try {
      const renderDropdown = (controlledOpen: boolean): void => {
        act(() => {
          root.render(
            <div>
              <span id="ctrl-dd-label">Choix</span>
              <CharterDropdown
                id="ctrl-dd"
                labelId="ctrl-dd-label"
                options={['Un', 'Deux', 'Trois']}
                value="Un"
                controlledOpen={controlledOpen}
                onChange={() => {}}
                onOpenChange={() => {}}
              />
            </div>,
          );
        });
      };

      // Case 1: pending focus rAF scheduled by keyboard open, then parent forces close.
      renderDropdown(false);
      const trigger = requireElement<HTMLButtonElement>(host, '.dropdown-trigger');
      act(() => {
        trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      });
      renderDropdown(true);
      renderDropdown(false);
      expect(cancelled).toContain(50);

      // Case 2: listbox already holds focus, then parent forces controlledOpen=false.
      renderDropdown(true);
      const listbox = requireElement<HTMLDivElement>(host, '#ctrl-dd-listbox');
      const menu = requireElement<HTMLDivElement>(host, '.dropdown-menu');
      listbox.focus();
      expect(document.activeElement).toBe(listbox);
      renderDropdown(false);
      expect(menu.getAttribute('aria-hidden')).toBe('true');
      expect(listbox.contains(document.activeElement)).toBe(false);
    } finally {
      window.requestAnimationFrame = originalRaf;
      window.cancelAnimationFrame = originalCancel;
    }
  });

  it('ThemeFab removes theme-switching class if unmounted before requestAnimationFrame fires', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalCancel = window.cancelAnimationFrame;
    const cancelled: number[] = [];

    window.requestAnimationFrame = () => 99;
    window.cancelAnimationFrame = (id: number) => {
      cancelled.push(id);
    };

    try {
      act(() => {
        root.render(<ThemeFab />);
      });
      expect(document.documentElement.classList.contains('theme-switching')).toBe(true);

      act(() => {
        root.unmount();
      });
      expect(cancelled).toContain(99);
      expect(document.documentElement.classList.contains('theme-switching')).toBe(false);
      // Re-create root so `afterEach` unmounts cleanly.
      root = createRoot(host);
    } finally {
      window.requestAnimationFrame = originalRaf;
      window.cancelAnimationFrame = originalCancel;
    }
  });
});
