import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('préparation du site développeur', () => {
  it('publie les images de la charte et renvoie ses sources au dépôt', () => {
    execFileSync('node', ['scripts/docs/prepare.mjs']);
    const root = resolve('.cache/docs-source/public/reference');
    const html = readFileSync(resolve(root, 'design-system.html'), 'utf8');
    expect(html).not.toMatch(/(?:href|src)="\.\.\/\.\.\//);
    expect(html).toContain('https://github.com/ringotsar/xiangqi-forge/blob/main/src/');
    expect(html).toContain('https://github.com/ringotsar/xiangqi-forge/tree/main/assets-src/');
    const assets = [...html.matchAll(/(?:href|src)="\.\/assets\/([^"]+)"/g)];
    expect(assets.length).toBeGreaterThan(0);
    for (const [, path] of assets) expect(existsSync(resolve(root, 'assets', path!))).toBe(true);
    expect(existsSync(resolve(root, 'design-system-rules.js'))).toBe(true);
  });
});
