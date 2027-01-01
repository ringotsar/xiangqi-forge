/**
 * Guards the HomeScreen migration onto the semantic interface tokens
 * (C-09 / issue #207, `docs/roadmap/archive/plan-tokens-design.md`, lot 4):
 * no arbitrary hex color utility may remain on the reference screen, and every
 * semantic color class it consumes must resolve to a published token from
 * `@xiangqi-forge/design/ui-tokens` (verified against `src/index.css` by
 * `src/tests/design-tokens.test.ts`).
 *
 * @packageDocumentation
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'bun:test';
import { UI_INTERFACE_TOKENS } from '@xiangqi-forge/design/ui-tokens';

const SOURCE_PATH = path.resolve(process.cwd(), 'src/modules/app-shell/HomeScreen.tsx');
const MORE_SHEET_SOURCE_PATH = path.resolve(
  process.cwd(),
  'src/modules/app-shell/HomeMoreSheet.tsx',
);
const BUTTON_SOURCE_PATH = path.resolve(process.cwd(), 'packages/ui/src/Button.tsx');
const SOURCE = [
  fs.readFileSync(SOURCE_PATH, 'utf-8'),
  fs.readFileSync(MORE_SHEET_SOURCE_PATH, 'utf-8'),
  fs.readFileSync(BUTTON_SOURCE_PATH, 'utf-8'),
].join('\n');

const ARBITRARY_HEX_COLOR_UTILITY =
  /(?:bg|text|border|ring-offset|ring|from|via|to|fill|stroke|selection|decoration|divide|outline|accent)-\[#[0-9a-fA-F]{3,8}\b/g;

const PUBLISHED_INTERFACE_VARIABLES: ReadonlySet<string> = new Set(
  UI_INTERFACE_TOKENS.map((token) => `--color-${token.name.replaceAll('.', '-')}`),
);

describe('HomeScreen interface token migration (#207, plan-tokens-design lot 4)', () => {
  it('declares no arbitrary hex color utility anywhere in the screen', () => {
    const matches = SOURCE.match(ARBITRARY_HEX_COLOR_UTILITY) ?? [];
    expect(matches, matches.join(', ')).toEqual([]);
  });

  it('consumes the semantic interface tokens for every migrated surface', () => {
    const expected = [
      // Backdrop gradient + primary text (root container)
      'from-surface-paper',
      'to-surface-paper-end',
      'text-text-primary',
      // Header capsules (theme toggle + language selector)
      'border-border-warm-strong',
      'bg-surface-card/95',
      'hover:bg-surface-card-hover',
      // Hero ornament (diamond) and tagline
      'bg-brand-accent',
      'text-text-accroche',
      // Principal action card (secondary surfaces)
      'hover:bg-surface-card-hover',
      'border-border-warm',
      'text-text-secondary',
      // CTA gradient — identical in both appearances (charter §3.5)
      'from-brand-cinnabar-start',
      'via-brand-cinnabar',
      'to-brand-cinnabar-end',
      'hover:from-brand-highlight',
      // Pastille iconography of the secondary cards
      'bg-surface-badge-warm',
      'border-border-badge-warm',
      // « Plus » trigger (tertiary action)
      'bg-surface-card-muted/90',
      'hover:bg-surface-card-muted-hover',
      'border-border-warm-muted',
      // « Plus » sheet: gradient panel + secondary Button items
      'from-surface-paper',
      'to-surface-paper-end',
      'bg-surface-card/95',
      'border-border-warm',
    ];
    for (const cls of expected) {
      expect(SOURCE, cls).toContain(cls);
    }
  });

  it('keeps the principal action gradient free of any appearance-specific override', () => {
    // Charter §3.5: the red CTA gradient is the same in light and dark mode.
    expect(SOURCE).not.toMatch(/dark:[a-z0-9:-]*(?:from|via|to)-brand-/);
  });

  it('references only published interface tokens from @xiangqi-forge/design/ui-tokens', () => {
    const utilityPattern =
      /(?:bg|text|border|ring-offset|ring|from|via|to|fill|stroke|outline|accent|decoration|divide)-([a-z][a-z0-9-]*)/g;
    for (const match of SOURCE.matchAll(utilityPattern)) {
      const candidate = match[0];
      const key = match[1] ?? '';
      if (!/^(surface|text|border|brand)-/.test(key)) continue;
      const variable = `--color-${key}`;
      expect(
        PUBLISHED_INTERFACE_VARIABLES.has(variable),
        `${candidate} → ${variable} is not published by UI_INTERFACE_TOKENS`,
      ).toBe(true);
    }
  });

  it('keeps the dark-only color utilities needed for the warm appearances listed in the charter', () => {
    // Opacity asymmetry published by the charter (clair 95 % / 90 %, sombre 90 % / 85 %).
    expect(SOURCE).toContain('dark:bg-surface-card/90');
    expect(SOURCE).toContain('dark:bg-surface-card/85');
    expect(SOURCE).toContain('home-more-sheet');
    expect(SOURCE).not.toContain('focus-visible:ring-');
    expect(SOURCE).toContain('FOCUS_OUTLINE_CLASS');
  });
});
