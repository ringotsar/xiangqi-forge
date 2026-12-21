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
    const sidebar = config.themeConfig!.sidebar as Array<{
      items?: Array<{ text: string; link: string }>;
    }>;
    const charter = sidebar
      .flatMap((section) => section.items ?? [])
      .find((item) => item.text === 'Charte graphique');
    expect(charter?.link).toBe('https://design.xiangqiforge.com');
  });
});
