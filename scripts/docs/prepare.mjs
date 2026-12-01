import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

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
cpSync('docs/reference/design-system-rules.js', `${root}/public/reference/design-system-rules.js`);
// Only the published copy is rewritten; the original remains usable on GitHub.
const design = readFileSync('docs/reference/design-system.html', 'utf8').replace(
  /((?:href|src)=")\.\.\/\.\.\/([^"#]+)(#[^"]*)?"/g,
  (_match, attribute, path, fragment = '') => {
    if (path.startsWith('public/') && statSync(path).isFile()) {
      const destination = `${root}/public/reference/assets/${path.slice('public/'.length)}`;
      mkdirSync(dirname(destination), { recursive: true });
      cpSync(path, destination);
      return `${attribute}./assets/${path.slice('public/'.length)}${fragment}"`;
    }
    const kind = statSync(path).isDirectory() ? 'tree' : 'blob';
    return `${attribute}https://github.com/ringotsar/xiangqi-forge/${kind}/main/${path}${fragment}"`;
  },
);
writeFileSync(`${root}/public/reference/design-system.html`, design);
writeFileSync(`${root}/index.md`, `# Documentation développeur\n\nGuides du projet et référence API générée à partir du code TypeScript.\n\nLa documentation source et les commentaires du code restent les références de ce site.\n`);
