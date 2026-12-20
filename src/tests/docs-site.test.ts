import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createMarkdownRenderer } from 'vitepress';
import { describe, expect, it } from 'bun:test';

describe('préparation du site développeur', () => {
  it('publie les images de la charte et renvoie ses sources au dépôt', () => {
    execFileSync(process.execPath, ['scripts/docs/prepare.mjs']);
    const root = resolve('.cache/docs-source/public/reference');
    const html = readFileSync(resolve(root, 'design-system.html'), 'utf8');
    expect(html).not.toMatch(/(?:href|src)="\.\.\//);
    expect(html).not.toMatch(/url\(['"]?\.\.\/\.\.\/public\//);
    expect(html).toContain('https://github.com/ringotsar/xiangqi-forge/blob/main/src/');
    expect(html).toContain('https://github.com/ringotsar/xiangqi-forge/tree/main/assets-src/');
    expect(html).toContain(
      'https://github.com/ringotsar/xiangqi-forge/blob/main/docs/roadmap/deferred/visual-analysis-aids.md',
    );
    const assets = [...html.matchAll(/(?:href|src)="\.\/assets\/([^"]+)"/g)];
    const backgrounds = [...html.matchAll(/url\(['"]\.\/assets\/([^'"]+)['"]\)/g)];
    expect(assets.length).toBeGreaterThan(0);
    expect(backgrounds.length).toBeGreaterThan(0);
    for (const [, path] of [...assets, ...backgrounds])
      expect(existsSync(resolve(root, 'assets', path!))).toBe(true);
    expect(existsSync(resolve(root, 'design-system-rules.js'))).toBe(true);
  });

  it('prépare le site autonome de la charte graphique dans design-dist/', () => {
    execFileSync(process.execPath, ['scripts/docs/prepare-design.mjs']);
    const root = resolve('design-dist');
    const html = readFileSync(resolve(root, 'index.html'), 'utf8');
    expect(html).not.toMatch(/(?:href|src)="\.\.\//);
    expect(html).not.toMatch(/url\(['"]?\.\.\/\.\.\/public\//);
    expect(html).toContain('https://github.com/ringotsar/xiangqi-forge/blob/main/src/');
    const assets = [...html.matchAll(/(?:href|src)="\.\/assets\/([^"]+)"/g)];
    const backgrounds = [...html.matchAll(/url\(['"]\.\/assets\/([^'"]+)['"]\)/g)];
    expect(assets.length).toBeGreaterThan(0);
    expect(backgrounds.length).toBeGreaterThan(0);
    for (const [, path] of [...assets, ...backgrounds])
      expect(existsSync(resolve(root, 'assets', path!))).toBe(true);
    expect(existsSync(resolve(root, 'design-system-rules.js'))).toBe(true);
  });

  it('charge la charte comme page statique depuis le sommaire et les guides', async () => {
    execFileSync(process.execPath, ['scripts/docs/prepare.mjs']);
    writeFileSync('.cache/docs-source/navigation.json', '[]');
    const { default: config } = await import('../../docs/.vitepress/config');
    const sidebar = config.themeConfig!.sidebar as Array<{
      items?: Array<{ link: string; target?: string }>;
    }>;
    const charter = sidebar
      .flatMap((section) => section.items ?? [])
      .find((item) => item.link === '/reference/design-system.html');
    expect(charter?.target).toBe('_self');
    const md = await createMarkdownRenderer(process.cwd(), config.markdown);
    const result = md.render('[Charte](./design-system.html#echiquier)', {
      relativePath: 'reference/board-contrast-algorithm.md',
    });
    expect(result).toContain('href="./design-system.html#echiquier" target="_self"');
  });
});
