/**
 * Verifies the compiled design system foundation (`apps/design-system/`):
 * repository links, parity registry disk references, and brand-only asset output
 * with zero engine WASM/GPL files copied into `design-dist/`.
 *
 * @packageDocumentation
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'bun:test';
import { ALLOWED_BRAND_ASSETS } from '../../apps/design-system/vite.config';
import { PARITY_REGISTRY } from '../../apps/design-system/src/content/parity-registry';
import { REPO_LINK_TARGETS, repoFileUrl } from '../../apps/design-system/src/lib/repo-links';

function collectFiles(root: string): string[] {
  if (!existsSync(root)) return [];
  const files: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const full = join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

describe('design system foundation metadata', () => {
  it('builds canonical GitHub URLs with optional fragments', () => {
    expect(repoFileUrl('packages/ui/src/index.ts')).toBe(
      'https://github.com/ringotsar/xiangqi-forge/blob/main/packages/ui/src/index.ts',
    );
    expect(repoFileUrl('/packages/design', 'tree', '#readme')).toBe(
      'https://github.com/ringotsar/xiangqi-forge/tree/main/packages/design#readme',
    );
  });

  it('references only existing repository files in REPO_LINK_TARGETS and PARITY_REGISTRY', () => {
    const cwd = process.cwd();
    const missing: string[] = [];

    for (const relPath of REPO_LINK_TARGETS) {
      if (!existsSync(resolve(cwd, relPath))) {
        missing.push(`REPO_LINK_TARGETS: ${relPath}`);
      }
    }

    const ids = new Set<string>();
    for (const entry of PARITY_REGISTRY) {
      expect(ids.has(entry.id), `Duplicate parity entry id: ${entry.id}`).toBe(false);
      ids.add(entry.id);
      for (const relPath of entry.appFiles) {
        if (!existsSync(resolve(cwd, relPath))) {
          missing.push(`${entry.id}: ${relPath}`);
        }
      }
    }

    expect(missing).toEqual([]);
    expect(PARITY_REGISTRY).toHaveLength(26);
  });

  it('references only existing repository files in direct repoFileUrl(...) calls', () => {
    const cwd = process.cwd();
    const designSrc = resolve(cwd, 'apps/design-system/src');
    const sourceFiles = collectFiles(designSrc).filter(
      (file) => file.endsWith('.ts') || file.endsWith('.tsx'),
    );
    const repoFileCallRe = /repoFileUrl\(\s*['"]([^'"]+)['"]/g;
    const missing: string[] = [];
    let count = 0;

    for (const file of sourceFiles) {
      const content = readFileSync(file, 'utf8');
      for (const match of content.matchAll(repoFileCallRe)) {
        const target = match[1];
        if (!target) continue;
        count += 1;
        const relPath = target.replace(/^\/+/, '');
        if (!existsSync(resolve(cwd, relPath))) {
          missing.push(`${file.slice(cwd.length + 1).replace(/\\/g, '/')}: ${relPath}`);
        }
      }
    }

    expect(count).toBeGreaterThan(10);
    expect(missing).toEqual([]);
  });
});

describe('design system Vite build output', () => {
  it('serves brand assets from public/ in dev only, never from preview', () => {
    // `vite preview` validates the `design-dist/` artifact in CI/E2E: intercepting asset
    // requests there to read `public/` would mask a missing or corrupt copied asset.
    const viteConfig = readFileSync(
      resolve(process.cwd(), 'apps/design-system/vite.config.ts'),
      'utf8',
    );
    expect(viteConfig).toContain('configureServer(server)');
    expect(viteConfig).not.toContain('configurePreviewServer(server)');
    expect(viteConfig).toContain('closeBundle()');
  });

  it('keeps ALLOWED_BRAND_ASSETS in sync with every font URL declared in public/fonts/fonts.css', () => {
    const fontsCss = readFileSync(resolve('public/fonts/fonts.css'), 'utf8');
    const urlMatches = [...fontsCss.matchAll(/url\('([^']+)'\)/g)];
    const referencedAssets = new Set(
      urlMatches.map((match) => {
        const rawUrl = match[1] ?? '';
        const cleanPath = rawUrl.split('?')[0] ?? '';
        return cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
      }),
    );

    expect(referencedAssets.size).toBe(15);
    expect(ALLOWED_BRAND_ASSETS).toContain('fonts/fonts.css');
    expect(ALLOWED_BRAND_ASSETS).toContain('fonts/OFL-1.1.txt');
    for (const asset of referencedAssets) {
      expect(
        ALLOWED_BRAND_ASSETS,
        `font asset ${asset} referenced in public/fonts/fonts.css is missing from ALLOWED_BRAND_ASSETS`,
      ).toContain(asset);
    }
  });

  it('produces design-dist/ with brand assets only and excludes engine WASM files', () => {
    // Build into an isolated temporary folder so parallel docs-site.test.ts runs cannot race on design-dist/.
    const outDir = mkdtempSync(join(tmpdir(), 'xiangqi-design-build-'));
    try {
      execFileSync(process.execPath, ['run', 'design:build'], {
        cwd: process.cwd(),
        env: { ...process.env, DESIGN_OUT_DIR: outDir },
        stdio: 'pipe',
      });

      const htmlPath = join(outDir, 'index.html');
      expect(existsSync(htmlPath)).toBe(true);

      const html = readFileSync(htmlPath, 'utf8');
      expect(html).toContain('id="root"');
      expect(html).toMatch(/(?:src|href)="\/assets\/[^"]+"/);

      const emittedFiles = collectFiles(outDir).map((file) =>
        file.slice(outDir.length + 1).replace(/\\/g, '/'),
      );
      expect(emittedFiles.some((file) => file.startsWith('assets/'))).toBe(true);

      for (const asset of ALLOWED_BRAND_ASSETS) {
        expect(emittedFiles, `Missing brand asset ${asset} in design-dist/`).toContain(asset);
      }

      expect(emittedFiles.filter((file) => file.startsWith('engine/'))).toEqual([]);
      expect(emittedFiles.filter((file) => file.endsWith('.wasm'))).toEqual([]);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  }, 30_000);
});
