import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';

const root = '.cache/docs-source';
rmSync(root, { recursive: true, force: true });
mkdirSync(`${root}/.vitepress`, { recursive: true });
cpSync('docs/.vitepress/config.ts', `${root}/.vitepress/config.ts`);
for (const section of ['reference', 'how-to', 'explanation', 'tutorials']) {
  cpSync(`docs/${section}`, `${root}/${section}`, {
    recursive: true,
    filter: (source) => !/\.(html|js)$/.test(source),
  });
}
mkdirSync(`${root}/public/reference`, { recursive: true });
for (const file of ['design-system.html', 'design-system-rules.js']) {
  cpSync(`docs/reference/${file}`, `${root}/public/reference/${file}`);
}
writeFileSync(`${root}/index.md`, `# Documentation développeur\n\nGuides du projet et référence API générée à partir du code TypeScript.\n\nLa documentation source et les commentaires du code restent les références de ce site.\n`);
