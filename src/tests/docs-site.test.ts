import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'bun:test';

describe('préparation du site développeur', () => {
  it('prépare .cache/docs-source sans copier d’ancien HTML de charte statique', () => {
    execFileSync(process.execPath, ['scripts/docs/prepare.mjs']);
    expect(existsSync(resolve('.cache/docs-source/index.md'))).toBe(true);
    expect(existsSync(resolve('.cache/docs-source/reference/ci-cd-architecture.md'))).toBe(true);
    expect(existsSync(resolve('.cache/docs-source/public/reference/design-system.html'))).toBe(
      false,
    );
  });

  it('pointe l’entrée « Charte graphique » de VitePress vers design.xiangqiforge.com', async () => {
    execFileSync(process.execPath, ['scripts/docs/prepare.mjs']);
    writeFileSync('.cache/docs-source/navigation.json', '[]');
    const { default: config } = await import('../../docs/.vitepress/config');
    const sidebar = config.themeConfig?.sidebar;
    expect(Array.isArray(sidebar)).toBe(true);
    if (!Array.isArray(sidebar)) return;
    const charter = sidebar
      .flatMap((section: unknown) => {
        if (typeof section !== 'object' || section === null || !('items' in section)) return [];
        const items = section.items;
        return Array.isArray(items) ? items : [];
      })
      .find((item: unknown) => {
        if (typeof item !== 'object' || item === null) return false;
        return 'text' in item && item.text === 'Charte graphique';
      });
    const link =
      typeof charter === 'object' && charter !== null && 'link' in charter
        ? charter.link
        : undefined;
    expect(link).toBe('https://design.xiangqiforge.com');
  });
});
