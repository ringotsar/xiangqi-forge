import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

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
function rewriteTarget(target) {
  const match = /^([^?#]*)([?#].*)?$/.exec(target);
  if (!match || !match[1].startsWith('../')) return target;
  const absolute = resolve('docs/reference', match[1]);
  const path = relative(process.cwd(), absolute).split(sep).join('/');
  const suffix = match[2] ?? '';
  if (path.startsWith('public/') && statSync(absolute).isFile()) {
    const asset = path.slice('public/'.length);
    const destination = `${root}/public/reference/assets/${asset}`;
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(absolute, destination);
    return `./assets/${asset}${suffix}`;
  }
  const kind = statSync(absolute).isDirectory() ? 'tree' : 'blob';
  return `https://github.com/ringotsar/xiangqi-forge/${kind}/main/${path}${suffix}`;
}

const design = readFileSync('docs/reference/design-system.html', 'utf8')
  .replace(/((?:href|src)=")([^" ]+)(")/g, (_match, prefix, target, suffix) =>
    `${prefix}${rewriteTarget(target)}${suffix}`,
  )
  .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (_match, quote, target) =>
    `url(${quote}${rewriteTarget(target)}${quote})`,
  );
writeFileSync(`${root}/public/reference/design-system.html`, design);
writeFileSync(`${root}/index.md`, `# Documentation développeur\n\nGuides du projet et référence API générée à partir du code TypeScript.\n\nLa documentation source et les commentaires du code restent les références de ce site.\n`);
