import { defineConfig } from 'vitepress';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

interface NavigationItem {
  title: string;
  path?: string;
  children?: NavigationItem[];
}

const root = resolve(process.cwd(), '.cache/docs-source');
const sections = [
  ['reference', 'Référence'],
  ['how-to', 'Guides pratiques'],
  ['explanation', 'Explications'],
  ['tutorials', 'Tutoriels'],
] as const;

function removeMarkdownExtension(name: string): string {
  return name.endsWith('.md') ? name.slice(0, -3) : name;
}

function apiItem(item: NavigationItem): { text: string; link?: string; collapsed?: boolean; items?: ReturnType<typeof apiItem>[] } {
  return {
    text: item.title,
    ...(item.path ? { link: `/api/${removeMarkdownExtension(item.path)}` } : {}),
    ...(item.children?.length ? { collapsed: true, items: item.children.map(apiItem) } : {}),
  };
}

const navigation = JSON.parse(readFileSync(resolve(root, 'navigation.json'), 'utf8')) as NavigationItem[];

export default defineConfig({
  title: 'Xiangqi Forge',
  description: 'Documentation développeur',
  lang: 'fr',
  outDir: resolve(process.cwd(), 'docs-dist'),
  ignoreDeadLinks: true,
  markdown: {
    config(md) {
      // Documents outside the published sections remain accessible in the repository.
      md.core.ruler.after('inline', 'repository-links', (state) => {
        const page = state.env.relativePath as string | undefined;
        if (!page || !sections.some(([folder]) => page.startsWith(`${folder}/`))) return;
        for (const block of state.tokens) {
          for (const token of block.children ?? []) {
            if (token.type !== 'link_open') continue;
            const href = token.attrGet('href');
            if (!href || /^(?:[a-z]+:|\/\/|#)/i.test(href)) continue;
            const [path, fragment] = href.split('#', 2);
            if (!path) continue;
            const target = path.startsWith('/')
              ? resolve(process.cwd(), 'docs', `.${decodeURI(path.split('?')[0])}`)
              : resolve(process.cwd(), 'docs', dirname(page), decodeURI(path.split('?')[0]));
            if (target === resolve(process.cwd(), 'docs/reference/design-system.html')) {
              token.attrSet('target', '_self');
              continue;
            }
            if (path.startsWith('/')) continue;
            const repoPath = relative(process.cwd(), target).split(sep).join('/');
            if (repoPath.startsWith('../') || !existsSync(target)) continue;
            if (sections.some(([folder]) => repoPath.startsWith(`docs/${folder}/`))) continue;
            const kind = statSync(target).isDirectory() ? 'tree' : 'blob';
            token.attrSet('href', `https://github.com/ringotsar/xiangqi-forge/${kind}/main/${repoPath}${fragment ? `#${fragment}` : ''}`);
          }
        }
      });
      const render = md.renderer.rules.code_inline!;
      md.renderer.rules.code_inline = (tokens, index, options, env, self) =>
        `<span v-pre>${render(tokens, index, options, env, self)}</span>`;
    },
  },
  themeConfig: {
    search: { provider: 'local' },
    nav: [{ text: 'Accueil', link: '/' }, { text: 'API', link: '/api/README' }],
    sidebar: [
      ...sections.map(([folder, label]) => ({
        text: label,
        collapsed: false,
        items: readdirSync(resolve(root, folder))
          .filter((file) => file.endsWith('.md'))
          .sort()
          .map<{ text: string; link: string; target?: string }>((file) => ({ text: removeMarkdownExtension(file), link: `/${folder}/${removeMarkdownExtension(file)}` }))
          .concat(folder === 'reference' ? [{ text: 'Charte graphique', link: '/reference/design-system.html', target: '_self' }] : []),
      })),
      { text: 'API', collapsed: true, items: navigation.map(apiItem) },
    ],
  },
});
