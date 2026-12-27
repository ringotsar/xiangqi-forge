import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'bun:test';
import config from '../../wrangler.json';
import designConfig from '../../wrangler.design.json';

const targets = [
  ['xiangqi-forge', config, ['xiangqiforge.com', 'www.xiangqiforge.com']],
  ['xiangqi-forge-alpha', config.env.alpha, ['alpha.xiangqiforge.com']],
  ['xiangqi-forge-beta', config.env.beta, ['beta.xiangqiforge.com']],
] as const;

describe('Cloudflare deployment configuration', () => {
  it.each(targets)('uses only custom domains for %s', (name, target, domains) => {
    expect(target.name).toBe(name);
    expect(target.workers_dev).toBe(false);
    expect(target.preview_urls).toBe(false);
    expect(target.routes).toEqual(domains.map((pattern) => ({ pattern, custom_domain: true })));
  });

  it('serves the static SPA build', () => {
    expect(config.assets).toEqual({
      directory: './dist',
      not_found_handling: 'single-page-application',
    });
  });

  it('configures dedicated Workers for design.xiangqiforge.com and design.alpha.xiangqiforge.com', () => {
    expect(designConfig.name).toBe('xiangqi-forge-design');
    expect(designConfig.workers_dev).toBe(false);
    expect(designConfig.preview_urls).toBe(false);
    expect(designConfig.routes).toEqual([
      { pattern: 'design.xiangqiforge.com', custom_domain: true },
    ]);
    expect(designConfig.assets).toEqual({
      directory: './design-dist',
      not_found_handling: 'single-page-application',
    });
    expect(designConfig.env.alpha.name).toBe('xiangqi-forge-design-alpha');
    expect(designConfig.env.alpha.workers_dev).toBe(false);
    expect(designConfig.env.alpha.preview_urls).toBe(false);
    expect(designConfig.env.alpha.routes).toEqual([
      { pattern: 'design.alpha.xiangqiforge.com', custom_domain: true },
    ]);
  });

  it('emits content-hashed filenames for every JS and CSS asset under /assets/ (safe for 1y immutable)', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'xiangqi-app-build-'));
    try {
      execFileSync(process.execPath, ['x', 'vite', 'build', '--outDir', outDir], {
        cwd: process.cwd(),
        stdio: 'pipe',
      });

      const assetsDir = join(outDir, 'assets');
      expect(existsSync(assetsDir)).toBe(true);

      const viteConfig = readFileSync(join(process.cwd(), 'vite.config.ts'), 'utf8');
      expect(viteConfig).not.toMatch(/\b(?:entryFileNames|chunkFileNames|assetFileNames)\s*:/);

      const assets = readdirSync(assetsDir);
      expect(assets.some((file) => /^vendor-react-[0-9a-zA-Z_-]{8}\.js$/.test(file))).toBe(true);
      expect(assets.some((file) => /^vendor-zod-[0-9a-zA-Z_-]{8}\.js$/.test(file))).toBe(true);
      expect(assets).not.toContain('vendor-react.js');
      expect(assets).not.toContain('vendor-zod.js');

      const unhashed = assets.filter((file) => !/-[0-9a-zA-Z_-]{8}\.[^.]+$/.test(file));
      expect(unhashed).toEqual([]);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  }, 30_000);

  it('keeps public/_headers coherent with COOP/COEP, immutable hashed routes, and existing brand files', () => {
    const publicDir = join(process.cwd(), 'public');
    const headers = readFileSync(join(publicDir, '_headers'), 'utf8');

    expect(headers).toContain('Cross-Origin-Opener-Policy: same-origin');
    expect(headers).toContain('Cross-Origin-Embedder-Policy: require-corp');
    expect(headers).toMatch(/^\/assets\/\*\s*\n\s*Cache-Control:.*immutable/m);
    expect(headers).toMatch(/^\/fonts\/\*\.woff2\s*\n\s*Cache-Control:.*immutable/m);

    for (const removed of ['/logo_circle.png', '/favicon.ico', '/logo_circle.svg']) {
      expect(headers).not.toMatch(new RegExp(`^${removed.replace('.', '\\.')}$`, 'm'));
    }

    const routePaths = headers
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.startsWith('/') && !line.includes('*') && !line.startsWith('#'));
    expect(routePaths.length).toBeGreaterThanOrEqual(3);
    for (const route of routePaths) {
      expect(existsSync(join(publicDir, route.slice(1))), `Missing public${route}`).toBe(true);
    }
  });
});
