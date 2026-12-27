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
import { ALLOWED_BRAND_ASSETS, extractDesignHeaders } from '../../apps/design-system/vite.config';
import { PARITY_REGISTRY } from '../../apps/design-system/src/content/parity-registry';
import { REPO_LINK_TARGETS, repoFileUrl } from '../../apps/design-system/src/lib/repo-links';
import { LOGO_SVG_URL } from '../modules/app-shell/brand-assets';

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

  it('keeps ALLOWED_BRAND_ASSETS and public/fonts/ in sync with every font URL and ?v= query', () => {
    const fontsCss = readFileSync(resolve('public/fonts/fonts.css'), 'utf8');
    const urlMatches = [...fontsCss.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/g)];
    const referencedAssets = new Set<string>();
    const woff2Versions = new Set<string>();

    for (const match of urlMatches) {
      const rawUrl = match[1] ?? '';
      const [rawPath = '', rawQuery = ''] = rawUrl.split('?');
      const assetPath = rawPath.startsWith('/') ? rawPath.slice(1) : rawPath;
      referencedAssets.add(assetPath);

      const version = new URLSearchParams(rawQuery).get('v');
      expect(version, `font URL ${rawUrl} must carry a ?v=... cache-busting query`).toMatch(
        /^\d{8}$/,
      );
      if (version) {
        woff2Versions.add(version);
      }
    }

    const diskWoff2Assets = new Set(
      readdirSync(resolve('public/fonts'))
        .filter((file) => file.endsWith('.woff2'))
        .map((file) => `fonts/${file}`),
    );

    expect(referencedAssets.size).toBe(15);
    expect(diskWoff2Assets).toEqual(referencedAssets);
    expect(ALLOWED_BRAND_ASSETS).toContain('fonts/fonts.css');
    expect(ALLOWED_BRAND_ASSETS).toContain('fonts/OFL-1.1.txt');
    for (const asset of referencedAssets) {
      expect(
        ALLOWED_BRAND_ASSETS,
        `font asset ${asset} referenced in public/fonts/fonts.css is missing from ALLOWED_BRAND_ASSETS`,
      ).toContain(asset);
    }

    const readFontsCssVersion = (htmlPath: string): string => {
      const html = readFileSync(resolve(htmlPath), 'utf8');
      const match = html.match(/href="\/fonts\/fonts\.css\?v=(\d{8})"/);
      expect(match?.[1], `${htmlPath} must reference /fonts/fonts.css?v=YYYYMMDD`).toBeDefined();
      return match?.[1] ?? '';
    };

    expect(woff2Versions.size).toBe(1);
    const expectedVersion = [...woff2Versions][0] ?? '';
    expect(readFontsCssVersion('index.html')).toBe(expectedVersion);
    expect(readFontsCssVersion('apps/design-system/index.html')).toBe(expectedVersion);
  });

  it('keeps the logo cache-busting ?v= version in sync across HTML and design-system sources', () => {
    const logoMatch = LOGO_SVG_URL.match(/^\/images\/logo_circle\.svg\?v=(\d{8})$/);
    expect(
      logoMatch?.[1],
      'LOGO_SVG_URL must match /images/logo_circle.svg?v=YYYYMMDD',
    ).toBeDefined();

    const cwd = process.cwd();
    const scanFiles = [
      resolve(cwd, 'index.html'),
      resolve(cwd, 'apps/design-system/index.html'),
      ...collectFiles(resolve(cwd, 'src')).filter((file) => {
        const rel = file.slice(cwd.length + 1).replace(/\\/g, '/');
        return (
          (rel.endsWith('.ts') || rel.endsWith('.tsx')) &&
          !rel.startsWith('src/tests/') &&
          rel !== 'src/modules/app-shell/brand-assets.ts'
        );
      }),
      ...collectFiles(resolve(cwd, 'apps/design-system/src')).filter(
        (file) => file.endsWith('.ts') || file.endsWith('.tsx'),
      ),
    ];

    const urlRe = /["'](\/(?:images\/)?logo_circle\.svg[^"']*)["']/g;
    const mismatches: string[] = [];
    let matchedCount = 0;

    for (const absPath of scanFiles) {
      const relPath = absPath.slice(cwd.length + 1).replace(/\\/g, '/');
      const content = readFileSync(absPath, 'utf8');
      for (const match of content.matchAll(urlRe)) {
        const foundUrl = match[1] ?? '';
        matchedCount += 1;
        if (foundUrl !== LOGO_SVG_URL) {
          mismatches.push(`${relPath}: ${foundUrl} (expected ${LOGO_SVG_URL})`);
        }
      }
    }

    expect(matchedCount).toBeGreaterThanOrEqual(6);
    expect(mismatches).toEqual([]);

    const expectedVersion = logoMatch?.[1] ?? '';
    for (const htmlPath of ['index.html', 'apps/design-system/index.html']) {
      const html = readFileSync(resolve(cwd, htmlPath), 'utf8');
      expect(html, `${htmlPath} must version /favicon.png with ?v=${expectedVersion}`).toContain(
        `href="/favicon.png?v=${expectedVersion}"`,
      );
      expect(
        html,
        `${htmlPath} must version /apple-touch-icon.png with ?v=${expectedVersion}`,
      ).toContain(`href="/apple-touch-icon.png?v=${expectedVersion}"`);
    }
  });

  it('extracts only /fonts/* header rules without COOP/COEP for design-dist/_headers', () => {
    const publicHeaders = readFileSync(resolve('public/_headers'), 'utf8');
    const designHeaders = extractDesignHeaders(publicHeaders);

    expect(designHeaders).toContain('/fonts/*.woff2');
    expect(designHeaders).toContain('max-age=31536000, immutable');
    expect(designHeaders).toContain('/fonts/fonts.css');
    expect(designHeaders).toContain('stale-while-revalidate=604800');
    expect(designHeaders).not.toContain('Cross-Origin-Opener-Policy');
    expect(designHeaders).not.toContain('Cross-Origin-Embedder-Policy');
    expect(designHeaders).not.toMatch(/^\/\*$/m);
    expect(() => extractDesignHeaders('/*\n  Cross-Origin-Opener-Policy: same-origin\n')).toThrow(
      /No \/fonts\/ header rules/,
    );
    expect(() =>
      extractDesignHeaders('/fonts/*.woff2\n  Cross-Origin-Opener-Policy: same-origin\n'),
    ).toThrow(/COOP\/COEP/);
    expect(() =>
      extractDesignHeaders('/fonts/fonts.css\n  Cross-Origin-Embedder-Policy: require-corp\n'),
    ).toThrow(/COOP\/COEP/);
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

      const headersPath = join(outDir, '_headers');
      expect(existsSync(headersPath), 'Missing _headers in design-dist/').toBe(true);
      const emittedHeaders = readFileSync(headersPath, 'utf8');
      expect(emittedHeaders).toBe(extractDesignHeaders(readFileSync('public/_headers', 'utf8')));
      expect(emittedHeaders).not.toContain('Cross-Origin-Opener-Policy');
      expect(emittedHeaders).not.toContain('Cross-Origin-Embedder-Policy');

      expect(emittedFiles.filter((file) => file.startsWith('engine/'))).toEqual([]);
      expect(emittedFiles.filter((file) => file.endsWith('.wasm'))).toEqual([]);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  }, 30_000);
});
