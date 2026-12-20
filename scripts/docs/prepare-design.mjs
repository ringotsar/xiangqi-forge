import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Prepares the interactive design reference for standalone static hosting.
 *
 * Reuses the same link/asset rewriting as `scripts/docs/prepare.mjs` so that
 * `public/` images load from `./assets/` and repository links resolve on GitHub,
 * while keeping `docs/reference/design-system.html` untouched as the single source.
 */
export function prepareDesignCharter(
  destinationDir,
  { htmlFilename = 'index.html', clean = false } = {},
) {
  if (clean) rmSync(destinationDir, { recursive: true, force: true });
  mkdirSync(destinationDir, { recursive: true });
  cpSync('docs/reference/design-system-rules.js', `${destinationDir}/design-system-rules.js`);

  function rewriteTarget(target) {
    if (!target.startsWith('../') || /[\r\n]/.test(target)) return target;
    const suffixIndex = target.search(/[?#]/);
    const pathname = suffixIndex === -1 ? target : target.slice(0, suffixIndex);
    const suffix = suffixIndex === -1 ? '' : target.slice(suffixIndex);
    const absolute = resolve('docs/reference', pathname);
    const path = relative(process.cwd(), absolute).split(sep).join('/');
    if (path.startsWith('public/') && statSync(absolute).isFile()) {
      const asset = path.slice('public/'.length);
      const destination = `${destinationDir}/assets/${asset}`;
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
    .replace(/url\(\s*(['"]?)(\.\.\/\.\.\/public\/[^'"\s)]+)\1\s*\)/g, (_match, quote, target) =>
      `url(${quote}${rewriteTarget(target)}${quote})`,
    );
  writeFileSync(`${destinationDir}/${htmlFilename}`, design);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  prepareDesignCharter('design-dist', { htmlFilename: 'index.html', clean: true });
}
