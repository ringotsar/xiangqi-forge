import {
  copyFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolveAllowedHosts } from '../../vite.config.ts';

const APP_ROOT = import.meta.dirname;
const REPO_ROOT = path.resolve(APP_ROOT, '../..');
const PUBLIC_ROOT = path.join(REPO_ROOT, 'public');
const OUT_DIR = path.join(REPO_ROOT, 'design-dist');

/**
 * Explicit allowlist of brand assets needed by the design system.
 * `publicDir` stays disabled so third-party engine WASM/GPL files in
 * `public/engine/` are never copied into `design-dist/`.
 */
export const ALLOWED_BRAND_ASSETS: readonly string[] = [
  'logo_circle.svg',
  'logo_circle.png',
  'favicon.ico',
  'favicon.png',
  'apple-touch-icon.png',
  'images/home-backdrop/xiangqi_forge_fond_clair_1920x1080.webp',
  'images/home-backdrop/xiangqi_forge_fond_clair_mobile_1080x1920.webp',
  'images/home-backdrop/xiangqi_forge_fond_sombre_1920x1080.webp',
  'images/home-backdrop/xiangqi_forge_fond_sombre_mobile_1080x1920.webp',
  'fonts/fonts.css',
  'fonts/OFL-1.1.txt',
  'fonts/cinzel-latin-600.woff2',
  'fonts/cinzel-latin-ext-600.woff2',
  'fonts/inter-cyrillic-400.woff2',
  'fonts/inter-cyrillic-ext-400.woff2',
  'fonts/inter-latin-400.woff2',
  'fonts/inter-latin-ext-400.woff2',
  'fonts/inter-vietnamese-400.woff2',
  'fonts/jetbrains-mono-cyrillic-400.woff2',
  'fonts/jetbrains-mono-cyrillic-ext-400.woff2',
  'fonts/jetbrains-mono-latin-400.woff2',
  'fonts/jetbrains-mono-latin-ext-400.woff2',
  'fonts/jetbrains-mono-vietnamese-400.woff2',
  'fonts/noto-serif-sc-subset-600.woff2',
  'fonts/outfit-latin-400.woff2',
  'fonts/outfit-latin-ext-400.woff2',
];

const MIME_TYPES: Readonly<Record<string, string>> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function serveAllowlistedAsset(
  middlewares: {
    use: (handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
  },
  allowedSet: ReadonlySet<string>,
): void {
  middlewares.use((req, res, next) => {
    const rawUrl = (req.url ?? '').split('?')[0] ?? '';
    const relPath = rawUrl.startsWith('/') ? rawUrl.slice(1) : rawUrl;
    if (!allowedSet.has(relPath)) {
      next();
      return;
    }
    const sourcePath = path.join(PUBLIC_ROOT, relPath);
    if (!existsSync(sourcePath) || !statSync(sourcePath).isFile()) {
      next();
      return;
    }
    const contentType = MIME_TYPES[path.extname(relPath).toLowerCase()];
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }
    res.statusCode = 200;
    createReadStream(sourcePath).pipe(res);
  });
}

/**
 * Extracts only the `/fonts/*` route blocks from `public/_headers` so `design-dist/`
 * inherits the exact two-tier font caching policy without copying `COOP`/`COEP`.
 */
export function extractDesignHeaders(publicHeadersContent: string): string {
  const blocks: string[] = [];
  let currentPath: string | null = null;
  let currentLines: string[] = [];

  const flush = (): void => {
    if (currentPath && currentPath.startsWith('/fonts/') && currentLines.length > 1) {
      blocks.push(currentLines.join('\n'));
    }
    currentPath = null;
    currentLines = [];
  };

  for (const rawLine of publicHeadersContent.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flush();
      continue;
    }
    if (trimmed.startsWith('#')) {
      continue;
    }
    if (!/^\s/.test(rawLine)) {
      flush();
      currentPath = trimmed;
      currentLines = [trimmed];
    } else if (currentPath) {
      currentLines.push(rawLine);
    }
  }
  flush();

  if (blocks.length === 0) {
    throw new Error('No /fonts/ header rules found in public/_headers for design-dist');
  }

  const result = `${blocks.join('\n\n')}\n`;
  if (/Cross-Origin-Opener-Policy|Cross-Origin-Embedder-Policy/i.test(result)) {
    throw new Error('COOP/COEP headers must not be emitted into design-dist/_headers');
  }
  return result;
}

function brandAssetsPlugin(targetDir: string): Plugin {
  const allowedSet = new Set(ALLOWED_BRAND_ASSETS);

  return {
    name: 'xiangqi-design-brand-assets',
    configureServer(server) {
      serveAllowlistedAsset(server.middlewares, allowedSet);
    },
    // No `configurePreviewServer`: `vite preview` must serve the copied assets from the
    // build output (`design-dist/` via `closeBundle` below), never from `public/`, so a
    // missing or corrupt asset in the artifact cannot be masked during E2E preview runs.
    closeBundle() {
      for (const relPath of ALLOWED_BRAND_ASSETS) {
        const sourcePath = path.join(PUBLIC_ROOT, relPath);
        if (!existsSync(sourcePath)) {
          throw new Error(`Missing allowlisted brand asset for design-dist: ${relPath}`);
        }
        const targetPath = path.join(targetDir, relPath);
        mkdirSync(path.dirname(targetPath), { recursive: true });
        copyFileSync(sourcePath, targetPath);
      }

      const publicHeadersPath = path.join(PUBLIC_ROOT, '_headers');
      if (!existsSync(publicHeadersPath)) {
        throw new Error('Missing public/_headers needed to emit design-dist/_headers');
      }
      const designHeaders = extractDesignHeaders(readFileSync(publicHeadersPath, 'utf8'));
      mkdirSync(targetDir, { recursive: true });
      writeFileSync(path.join(targetDir, '_headers'), designHeaders, 'utf8');
    },
  };
}

export default defineConfig(() => {
  const allowedHosts = resolveAllowedHosts(process.env);
  const outDir = process.env.DESIGN_OUT_DIR
    ? path.resolve(REPO_ROOT, process.env.DESIGN_OUT_DIR)
    : OUT_DIR;

  return {
    root: APP_ROOT,
    publicDir: false as const,
    plugins: [tailwindcss(), react(), brandAssetsPlugin(outDir)],
    server: {
      port: 5174,
      strictPort: true,
      allowedHosts: allowedHosts.dev,
    },
    preview: {
      port: 5174,
      strictPort: true,
      allowedHosts: allowedHosts.preview,
    },
    build: {
      outDir,
      emptyOutDir: true,
      sourcemap: false,
      rolldownOptions: {
        output: {
          comments: {
            legal: false,
          },
          minify:
            process.env.NODE_ENV === 'production'
              ? {
                  compress: {
                    dropConsole: true,
                    dropDebugger: true,
                  },
                }
              : false,
        },
      },
    },
  };
});
