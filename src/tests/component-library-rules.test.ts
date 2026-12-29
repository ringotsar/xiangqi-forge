import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'bun:test';

const PRIMITIVES_DIR = path.resolve(__dirname, '../../packages/ui/src');
const MODULES_DIR = path.resolve(__dirname, '../modules');
const DESIGN_APP_DIR = path.resolve(__dirname, '../../apps/design-system/src');
const TESTS_DIR = path.resolve(__dirname);

function collectSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (full === PRIMITIVES_DIR) continue;
      results.push(...collectSourceFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('@xiangqi-forge/ui component library rules', () => {
  const files = fs
    .readdirSync(PRIMITIVES_DIR)
    .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));

  it('forbids literal hex or rgb(a) colours in @xiangqi-forge/ui components', () => {
    const colorLiteral = /#[0-9a-fA-F]{3,8}\b|rgba?\(/g;
    // Piece artwork is illustration, not component chrome: its SVG fills are
    // theme-driven with literal fallbacks, and child-drawing-palette.ts is a
    // colour palette module (like player-colors.ts).
    const artworkFiles = new Set([
      'PieceArtwork.tsx',
      'PieceIcon.tsx',
      'ChildDrawingArmyPieces.tsx',
      'ChildDrawingCourtPieces.tsx',
      'ChildDrawingPieceIcon.tsx',
      'child-drawing-palette.ts',
    ]);
    for (const file of files) {
      if (file === 'player-colors.ts' || file === 'Button.tsx' || artworkFiles.has(file)) continue;
      const content = fs.readFileSync(path.join(PRIMITIVES_DIR, file), 'utf8');
      const matches = content.match(colorLiteral);
      expect(matches, `${file} should not contain literal hex/rgb(a) colours`).toBeNull();
    }
  });

  it('enforces leaf-module boundary: @xiangqi-forge/ui imports only shared packages, icons, or siblings', () => {
    const importRe = /from\s+['"]([^'"]+)['"]/g;
    for (const file of files) {
      const content = fs.readFileSync(path.join(PRIMITIVES_DIR, file), 'utf8');
      let match: RegExpExecArray | null;
      while ((match = importRe.exec(content)) !== null) {
        const spec = match[1];
        // Host-agnostic leaf: React, lucide icons and the shared packages
        // (design tokens/themes, core presentation data) — never a host app
        // module (time-control excluded: the clock label is pre-formatted
        // by the caller); localized strings stay caller-supplied props.
        const allowed =
          (spec === 'react' ||
            spec === 'react-dom' ||
            spec === 'lucide-react' ||
            spec.startsWith('@xiangqi-forge/design') ||
            spec.startsWith('@xiangqi-forge/core') ||
            spec.startsWith('./')) &&
          !spec.startsWith('@xiangqi-forge/core/time-control');
        expect(allowed, `${file} has disallowed import "${spec}"`).toBe(true);
      }
    }
  });

  it('requires a behavioural test file for every primitive component exported from index.ts', async () => {
    const barrel = await import('@xiangqi-forge/ui');
    const componentNames = Object.keys(barrel).filter(
      (name) => /^[A-Z][a-z]/.test(name) && !name.startsWith('ADAPTIVE_'),
    );
    const toKebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    const sharedFieldControls = new Set(['Input', 'Select', 'Textarea']);

    expect(componentNames.length).toBeGreaterThan(0);
    for (const name of componentNames) {
      const testFile = sharedFieldControls.has(name)
        ? 'field.test.tsx'
        : `${toKebab(name)}.test.tsx`;
      expect(
        fs.existsSync(path.join(TESTS_DIR, testFile)),
        `Missing behavioural test ${testFile} for exported primitive ${name}`,
      ).toBe(true);
    }
  });

  it('forbids reintroducing extracted primitive class patterns outside @xiangqi-forge/ui', () => {
    const extractedPatterns = [
      'ui-btn-primary',
      'ui-btn-secondary',
      'ui-btn-discreet',
      'ui-segmented-default',
      'ui-segmented-pill',
      'ui-segmented-thumb',
      'ui-segmented-btn',
      'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm',
    ];
    const consumerFiles = [
      ...collectSourceFiles(MODULES_DIR),
      ...collectSourceFiles(DESIGN_APP_DIR),
    ];
    for (const file of consumerFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const pattern of extractedPatterns) {
        expect(
          content.includes(pattern),
          `${path.relative(process.cwd(), file)} should use @xiangqi-forge/ui instead of duplicating "${pattern}"`,
        ).toBe(false);
      }
    }
  });
});
