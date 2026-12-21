/**
 * Tests semantic board overlay token completeness, contrast, fallbacks, and zero hardcoded colors.
 *
 * @packageDocumentation
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'bun:test';
import { UI_INTERFACE_TOKEN_MAP, UI_INTERFACE_TOKENS } from '@xiangqi-forge/design/ui-tokens';
import {
  blendRgbaOverHex,
  classifyContrastRating,
  computeBoardLayerContrast,
  formatContrastRatioFr,
  parseRgbaString,
  resolveArrowCasing,
  thirdVariantAlpha,
} from '@xiangqi-forge/design/contrast';
import {
  BOARD_THEMES,
  CLASSIC_WOOD_BOARD,
  DARK_BOARD_OVERLAY_TOKENS,
  DEFAULT_PIECE_THEME,
  LIGHT_BOARD_OVERLAY_TOKENS,
  PIECE_THEMES,
  computeContrastRatio,
  computeRelativeLuminance,
  resolveBoardOverlayTokens,
  type BoardOverlayTokens,
  type BoardTheme,
} from '@xiangqi-forge/design/themes';

const OVERLAY_ROLES: readonly (keyof BoardOverlayTokens)[] = [
  'lastMoveFrom',
  'lastMoveTo',
  'checkWarning',
  'selectedSquare',
  'legalTargetQuiet',
  'legalTargetCapture',
  'pvArrow',
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const FILL_VALUE_RE = /^(?:none|#[0-9a-fA-F]{6}|rgba\(\d+,\s*\d+,\s*\d+,\s*0?\.\d+\))$/;

describe('Design overlay tokens (C-09)', () => {
  it('resolves all seven semantic overlay roles with valid fill and stroke for every board theme', () => {
    for (const theme of Object.values(BOARD_THEMES)) {
      const tokens = resolveBoardOverlayTokens(theme);
      for (const role of OVERLAY_ROLES) {
        const pair = tokens[role];
        expect(pair.stroke, `${theme.id}.${role}.stroke`).toMatch(HEX_COLOR_RE);
        expect(pair.fill, `${theme.id}.${role}.fill`).toMatch(FILL_VALUE_RE);
      }
    }
  });

  it('guarantees WCAG 2.1 graphical contrast (>= 3.0:1) between every overlay stroke and its board background', () => {
    for (const theme of Object.values(BOARD_THEMES)) {
      const tokens = resolveBoardOverlayTokens(theme);
      for (const role of OVERLAY_ROLES) {
        const ratio = computeContrastRatio(theme.boardBg, tokens[role].stroke);
        expect(ratio, `${theme.id}.${role} on ${theme.boardBg}`).not.toBeNull();
        expect(
          ratio ?? 0,
          `${theme.id}.${role} (${tokens[role].stroke}) on ${theme.boardBg}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('uses distinct crimson-safe non-red check warning on red-lacquer', () => {
    const lacquer = BOARD_THEMES['red-lacquer']!;
    const tokens = resolveBoardOverlayTokens(lacquer);
    expect(tokens.checkWarning.stroke).not.toBe('#ef4444');
    expect(tokens.legalTargetCapture.stroke).not.toBe('#ef4444');
  });

  it('falls back by boardBg luminance for unknown custom themes and supports partial overrides', () => {
    const customDark: BoardTheme = {
      ...BOARD_THEMES['classic-wood']!,
      id: 'custom-night',
      boardBg: '#111827',
    };
    expect(resolveBoardOverlayTokens(customDark)).toEqual(DARK_BOARD_OVERLAY_TOKENS);

    const customLight: BoardTheme = {
      ...BOARD_THEMES['classic-wood']!,
      id: 'custom-ivory',
      boardBg: '#f8fafc',
      overlays: {
        pvArrow: { fill: '#4338ca', stroke: '#4338ca' },
      },
    };
    const resolvedLight = resolveBoardOverlayTokens(customLight);
    expect(resolvedLight.pvArrow).toEqual({ fill: '#4338ca', stroke: '#4338ca' });
    expect(resolvedLight.lastMoveFrom).toEqual(LIGHT_BOARD_OVERLAY_TOKENS.lastMoveFrom);

    // Supports short hex (#rgb) and rgb(...) for custom boardBg luminance fallbacks
    expect(
      resolveBoardOverlayTokens({
        ...CLASSIC_WOOD_BOARD,
        id: 'custom-short-dark',
        boardBg: '#111',
      }),
    ).toEqual(DARK_BOARD_OVERLAY_TOKENS);
    expect(
      resolveBoardOverlayTokens({
        ...CLASSIC_WOOD_BOARD,
        id: 'custom-rgb-light',
        boardBg: 'rgb(248, 250, 252)',
      }),
    ).toEqual(LIGHT_BOARD_OVERLAY_TOKENS);

    expect(computeRelativeLuminance('#fff')).toBeCloseTo(1, 5);
    expect(computeRelativeLuminance('rgba(0, 0, 0, 0.5)')).toBe(0);
    expect(computeRelativeLuminance('#12')).toBeNull();
    expect(computeRelativeLuminance('rgb(999, 0, 0)')).toBeNull();
    expect(computeRelativeLuminance('hsl(0, 0%, 0%)')).toBeNull();
    expect(BOARD_THEMES['classic-wood']).toBe(CLASSIC_WOOD_BOARD);
    expect(PIECE_THEMES['traditional-wood']).toBe(DEFAULT_PIECE_THEME);
  });

  it('keeps BoardHighlights.tsx free of hardcoded hex or rgba color literals', () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/modules/board-ui/BoardHighlights.tsx'),
      'utf-8',
    );
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\s*\(/);
  });
});

const UI_STYLES_CSS = fs.readFileSync(
  path.resolve(process.cwd(), 'packages/ui/src/styles.css'),
  'utf-8',
);
const APP_INDEX_CSS = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf-8');
const DESIGN_INDEX_CSS = fs.readFileSync(
  path.resolve(process.cwd(), 'apps/design-system/src/index.css'),
  'utf-8',
);
const INTERFACE_CSS_VARIABLE = /(--color-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;

/** Extracts the bodies of every top-level CSS block opened by `opener`, respecting nested braces and comments. */
const extractCssBlockBodies = (css: string, opener: RegExp): string[] => {
  const bodies: string[] = [];
  for (const match of css.matchAll(opener)) {
    const start = (match.index ?? 0) + match[0].length;
    let depth = 1;
    let cursor = start;
    while (cursor < css.length && depth > 0) {
      if (css.startsWith('/*', cursor)) {
        const commentEnd = css.indexOf('*/', cursor + 2);
        cursor = commentEnd === -1 ? css.length : commentEnd + 2;
        continue;
      }
      const ch = css[cursor];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      cursor += 1;
    }
    if (depth === 0) bodies.push(css.slice(start, cursor - 1));
  }
  return bodies;
};

/** Returns the single interface block opened by `opener` (the one publishing `--color-surface-paper`). */
const findInterfaceBlock = (css: string, opener: RegExp): string => {
  const matches = extractCssBlockBodies(css, opener).filter((body) =>
    body.includes('--color-surface-paper'),
  );
  expect(matches, opener.source).toHaveLength(1);
  return matches[0]!;
};

const stripCssComments = (css: string): string => {
  let out = '';
  let cursor = 0;
  while (cursor < css.length) {
    if (css.startsWith('/*', cursor)) {
      const commentEnd = css.indexOf('*/', cursor + 2);
      cursor = commentEnd === -1 ? css.length : commentEnd + 2;
      continue;
    }
    out += css[cursor];
    cursor += 1;
  }
  return out;
};

const parseCssColorVariables = (block: string): Map<string, string> => {
  const variables = new Map<string, string>();
  for (const match of stripCssComments(block).matchAll(INTERFACE_CSS_VARIABLE)) {
    variables.set(match[1]!, match[2]!.toLowerCase());
  }
  return variables;
};

describe('Design interface tokens (#207, plan-tokens-design lot 3)', () => {
  it('declares each interface token exactly once, with a CSS variable derived from its name', () => {
    const names = UI_INTERFACE_TOKENS.map((token) => token.name);
    expect(new Set(names).size).toBe(names.length);

    for (const token of UI_INTERFACE_TOKENS) {
      expect(token.cssVariable, token.name).toBe(`--color-${token.name.replaceAll('.', '-')}`);
      expect(UI_INTERFACE_TOKEN_MAP[token.name]).toBe(token);
    }
    expect(Object.keys(UI_INTERFACE_TOKEN_MAP).sort()).toEqual([...names].sort());
  });

  it('gives every interface token a valid light and dark opaque hex appearance', () => {
    for (const token of UI_INTERFACE_TOKENS) {
      expect(token.light, `${token.name}.light`).toMatch(HEX_COLOR_RE);
      expect(token.dark, `${token.name}.dark`).toMatch(HEX_COLOR_RE);
      expect(token.usage.trim().length, `${token.name}.usage`).toBeGreaterThan(0);
      expect(token.source.trim().length, `${token.name}.source`).toBeGreaterThan(0);
      expect(token.source, `${token.name}.source`).not.toContain('home-existing');
    }
  });

  it('imports @xiangqi-forge/ui/styles.css in both web applications', () => {
    expect(APP_INDEX_CSS).toContain("@import '@xiangqi-forge/ui/styles.css';");
    expect(DESIGN_INDEX_CSS).toContain("@import '@xiangqi-forge/ui/styles.css';");
  });

  it('publishes exactly the light interface values in the interface @theme block of packages/ui/src/styles.css', () => {
    const block = findInterfaceBlock(UI_STYLES_CSS, /@theme\s*\{/g);
    const published = parseCssColorVariables(block);
    expect(published.size).toBe(UI_INTERFACE_TOKENS.length);
    for (const token of UI_INTERFACE_TOKENS) {
      expect(published.get(token.cssVariable), token.cssVariable).toBe(token.light.toLowerCase());
    }
  });

  it('ignores commented CSS variables inside interface blocks', () => {
    const parsed = parseCssColorVariables(
      '/* --color-fake-comment: #123456; */\n--color-surface-paper: #faf6ee;',
    );
    expect(parsed.has('--color-fake-comment')).toBe(false);
    expect(parsed.get('--color-surface-paper')).toBe('#faf6ee');
  });

  it('publishes exactly the dark interface values in the interface .dark block of packages/ui/src/styles.css', () => {
    const block = findInterfaceBlock(UI_STYLES_CSS, /\.dark\s*\{/g);
    const published = parseCssColorVariables(block);
    expect(published.size).toBe(UI_INTERFACE_TOKENS.length);
    for (const token of UI_INTERFACE_TOKENS) {
      expect(published.get(token.cssVariable), token.cssVariable).toBe(token.dark.toLowerCase());
    }
  });

  it('enforces a single Option B focus outline colour per theme across modules', () => {
    const focusToken = UI_INTERFACE_TOKEN_MAP['focus.ring'];
    expect(focusToken.light).toBe('#b91c1c');
    expect(focusToken.dark).toBe('#f87171');

    const roots = [
      path.resolve(process.cwd(), 'src/modules'),
      path.resolve(process.cwd(), 'packages/ui/src'),
      path.resolve(process.cwd(), 'apps/design-system/src'),
    ];
    const stack = [...roots];
    const tsxFiles: string[] = [];
    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) stack.push(fullPath);
        else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
          tsxFiles.push(fullPath);
        }
      }
    }

    const legacyFocusRing: string[] = [];
    for (const file of tsxFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      if (/\bfocus(?:-visible)?:ring-/.test(content)) {
        legacyFocusRing.push(path.relative(process.cwd(), file));
      }
    }
    expect(legacyFocusRing).toEqual([]);
  });
});

const CHARTER_HTML = fs.readFileSync(
  path.resolve(process.cwd(), 'docs/reference/design-system.html'),
  'utf-8',
);
const SIX_DIGIT_HEX = /#[0-9a-fA-F]{6}\b/g;

/** Slice of the charter covering §3.1 through §3.5 (up to, but excluding, §3.6). */
const charterSection3 = (() => {
  const start = CHARTER_HTML.indexOf('<h3 id="31-');
  const end = CHARTER_HTML.indexOf('<h3 id="36-');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('design-system.html: unable to locate the §3.1–§3.5 anchors');
  }
  return CHARTER_HTML.slice(start, end);
})();

const charterSection3HexValues = new Set(
  [...charterSection3.matchAll(SIX_DIGIT_HEX)].map((match) => match[0].toLowerCase()),
);

/** Every six-digit hex published by the UI tokens or board CSS palette that the charter §3 may reference. */
const codeHexValues = (() => {
  const hexes = new Set<string>();
  for (const token of UI_INTERFACE_TOKENS) {
    hexes.add(token.light.toLowerCase());
    hexes.add(token.dark.toLowerCase());
  }
  for (const match of UI_STYLES_CSS.matchAll(
    /--color-xiangqi-[a-z-]+\s*:\s*(#[0-9a-fA-F]{6})\s*;/g,
  )) {
    hexes.add(match[1]!.toLowerCase());
  }
  return hexes;
})();

/**
 * Hex values published by the charter §3 that intentionally carry no interface token.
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

describe('Charte ↔ code mechanical sync (C-09 / #207, plan-tokens-design lot 5)', () => {
  it('contains no hex without a code counterpart in the interface tokens or board palette', () => {
    const drift: string[] = [];
    for (const hex of charterSection3HexValues) {
      if (codeHexValues.has(hex)) continue;
      if (CHARTER_HEX_WITHOUT_TOKEN.has(hex)) continue;
      drift.push(hex);
    }
    expect(
      drift,
      `Hex publiés dans la charte §3 sans correspondance dans le code (ajouter le jeton, ou une entrée documentée) : ${drift.join(', ')}`,
    ).toEqual([]);
  });

  it('keeps every allowlist entry justified and actually published by the charter', () => {
    for (const [hex, reason] of CHARTER_HEX_WITHOUT_TOKEN) {
      expect(
        charterSection3HexValues.has(hex),
        `${hex} (${reason}) est périmé : retirer l’entrée`,
      ).toBe(true);
    }
  });

  it('publishes every interface token value (light and dark) in the charter §3', () => {
    for (const token of UI_INTERFACE_TOKENS) {
      expect(
        charterSection3HexValues.has(token.light.toLowerCase()),
        `${token.name}.light (${token.light}) est absent de la charte §3`,
      ).toBe(true);
      expect(
        charterSection3HexValues.has(token.dark.toLowerCase()),
        `${token.name}.dark (${token.dark}) est absent de la charte §3`,
      ).toBe(true);
    }
  });

  it('publishes the §3.4 board palette exactly as declared in the board @theme block', () => {
    const published = new Map<string, string>();
    for (const match of charterSection3.matchAll(
      /(--color-xiangqi-[a-z-]+)<\/code>\s*<\/td>\s*<td>\s*<code><span class="hex-value"><span class="hex-swatch" aria-hidden="true" style="background-color:(#[0-9a-fA-F]{6})"/g,
    )) {
      published.set(match[1]!, match[2]!.toLowerCase());
    }
    expect(published.size).toBe(8);

    const declared = new Map<string, string>();
    for (const match of UI_STYLES_CSS.matchAll(
      /(--color-xiangqi-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g,
    )) {
      declared.set(match[1]!, match[2]!.toLowerCase());
    }
    expect(Object.fromEntries([...declared.entries()].sort())).toEqual(
      Object.fromEntries([...published.entries()].sort()),
    );
  });
});

describe('Board overlay composite contrast helpers (@xiangqi-forge/design/contrast)', () => {
  it('computes thirdVariantAlpha as 80% rounded to two decimals matching E2E contract', () => {
    expect(thirdVariantAlpha(0.75)).toBe(0.6);
    expect(thirdVariantAlpha(0.5)).toBe(0.4);
  });

  it('resolves white casing on dark boards and slate casing on light boards', () => {
    expect(resolveArrowCasing('#70102b').css).toBe('rgba(255,255,255,0.85)');
    expect(resolveArrowCasing('#0f172a').css).toBe('rgba(255,255,255,0.85)');
    expect(resolveArrowCasing('#e9be78').css).toBe('rgba(15,23,42,0.55)');
  });

  it('blends foreground RGBA over background hex and parses rgba strings', () => {
    expect(blendRgbaOverHex('#ffffff', 0.5, '#000000')).toBe('#808080');
    expect(parseRgbaString('rgba(59, 130, 246, 0.45)')).toEqual({ hex: '#3b82f6', alpha: 0.45 });
    expect(parseRgbaString('#abcdef')).toEqual({ hex: '#abcdef', alpha: 1 });
    expect(parseRgbaString('invalid')).toBeNull();
  });

  it('matches the red-lacquer cyan arrow composite contrast case (~2,2 : 1 without casing)', () => {
    const lacquer = BOARD_THEMES['red-lacquer']!;
    const noCasing = computeBoardLayerContrast({
      boardBg: lacquer.boardBg,
      colorHex: '#06b6d4',
      alpha: 0.6,
      isArrow: true,
      useCasing: false,
    });
    expect(formatContrastRatioFr(noCasing.direct)).toBe('2,2 : 1');
    expect(classifyContrastRating(noCasing.direct)).toBe('warn');

    const withCasing = computeBoardLayerContrast({
      boardBg: lacquer.boardBg,
      colorHex: '#06b6d4',
      alpha: 0.6,
      isArrow: true,
      useCasing: true,
    });
    expect(withCasing.onCasing).toBeDefined();
    expect(withCasing.casingOnBoard).toBeDefined();
    expect(withCasing.effective).toBeGreaterThanOrEqual(noCasing.direct);
  });
});
