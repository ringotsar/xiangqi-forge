#!/usr/bin/env bun
/**
 * Real-browser load benchmark (Playwright/Chromium) — local manual tool.
 *
 * Loads the production build in headless Chromium several times per profile
 * (desktop / mobile) with a cold cache and reports median/min/max of FCP
 * (first-contentful-paint), LCP (largest-contentful-paint), "CLS (raw sum)"
 * (layout-shift values summed, excluding input-caused shifts — not the
 * session-windowed web-vitals CLS, so use it for before/after comparison
 * only), long-task time,
 * navigation milestones (TTFB, DOMContentLoaded, load) and resource payload
 * totals. This is the user-perceived counterpart of the happy-dom render
 * micro-benchmarks in render-bench.test.tsx, which cannot measure paint.
 *
 * Prerequisites (once, on a machine with network access):
 *   bun install
 *   bunx playwright install chromium
 *
 * Usage:
 *   node scripts/benchmarks/load-bench.mjs [options]
 *   bun  scripts/benchmarks/load-bench.mjs --url http://localhost:4173 --runs 7
 *
 * Options:
 *   --dist <dir>     dist directory to serve locally (default: <repo>/dist)
 *   --url <url>      benchmark an already-served origin instead of --dist
 *   --runs <n>       cold navigations per profile (default: 5)
 *   --profile <p>    desktop | mobile | both (default: both)
 *   --preset <p>     throttling for every profile: none | 4g
 *                    (default: none on desktop, 4g + CPU x4 on mobile)
 *   --json <path>    also write raw per-run results as JSON
 *   --help
 *
 * Caveats:
 * - Throttling is *applied* via CDP (Network.emulateNetworkConditions +
 *   CPU x4), not Lighthouse-style simulated throttling: absolute values are
 *   indicative; compare before/after under identical conditions only.
 * - The built-in static server mirrors the app's COOP/COEP isolation headers
 *   (vite.config.ts / public/_headers) so engine behaviour stays comparable,
 *   but sends files uncompressed. For production-like transfer sizes point
 *   --url at an origin that serves gzip/br (e.g. the deployed site or a
 *   compressing preview server); remaining differences: compression and
 *   cache headers.
 * - Requires a downloadable Chromium: this cannot run in network-restricted
 *   sandboxes. It is a local, manual tool — intentionally not wired into CI.
 * - LCP is read after load + network idle + a settle delay; the value locks
 *   at the last LCP candidate before first input.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const USAGE = `Usage: node scripts/benchmarks/load-bench.mjs [options]

Options:
  --dist <dir>     dist directory to serve locally (default: <repo>/dist)
  --url <url>      benchmark an already-served origin instead of --dist
  --runs <n>       cold navigations per profile (default: 5)
  --profile <p>    desktop | mobile | both (default: both)
  --preset <p>     throttling for every profile: none | 4g
  --json <path>    also write raw per-run results as JSON
  --help

Prerequisite (once): bunx playwright install chromium
`;

const PROFILES = {
  desktop: {
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    userAgent: undefined,
    preset: 'none',
  },
  mobile: {
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    preset: '4g',
  },
};

function fail(message, exitCode = 2) {
  const err = new Error(message);
  err.exitCode = exitCode;
  return err;
}

function parseArgs(argv) {
  const args = { runs: 5, profile: 'both', preset: null, dist: null, url: null, json: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw fail(`Missing value for ${arg}\n\n${USAGE}`);
      i += 1;
      return argv[i];
    };
    switch (arg) {
      case '--runs':
        args.runs = Number(next());
        break;
      case '--profile':
        args.profile = next();
        break;
      case '--preset':
        args.preset = next();
        break;
      case '--dist':
        args.dist = next();
        break;
      case '--url':
        args.url = next();
        break;
      case '--json':
        args.json = next();
        break;
      case '--help':
      case '-h':
        args.help = true;
        break;
      default:
        throw fail(`Unknown argument: ${arg}\n\n${USAGE}`);
    }
  }
  if (!Number.isInteger(args.runs) || args.runs < 1) throw fail(`--runs must be a positive integer\n\n${USAGE}`);
  if (!['desktop', 'mobile', 'both'].includes(args.profile)) throw fail(`--profile must be desktop | mobile | both\n\n${USAGE}`);
  if (args.preset !== null && !['none', '4g'].includes(args.preset)) throw fail(`--preset must be none | 4g\n\n${USAGE}`);
  return args;
}

async function loadChromium() {
  for (const specifier of ['@playwright/test', 'playwright', 'playwright-core']) {
    try {
      const mod = await import(specifier);
      if (mod.chromium && typeof mod.chromium.launch === 'function') return mod.chromium;
    } catch {
      // try the next candidate
    }
  }
  throw fail(
    'No Playwright library resolvable (@playwright/test, playwright or playwright-core).\n' +
      'Install the dev dependency and the browser once:\n  bun install\n  bunx playwright install chromium',
  );
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function isWithin(root, target) {
  const rel = path.relative(root, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
}

function serveDist(distDir) {
  const root = fs.realpathSync(distDir);
  return new Promise((resolvePromise, rejectPromise) => {
    const server = http.createServer((req, res) => {
      try {
        let urlPath;
        try {
          urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
        } catch (err) {
          if (err instanceof URIError || err instanceof TypeError) {
            res.writeHead(400).end('bad request');
            return;
          }
          throw err;
        }
        const candidate = path.resolve(root, `.${urlPath}`);
        if (!isWithin(root, candidate)) {
          res.writeHead(403).end();
          return;
        }
        let filePath = candidate;
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          if (path.extname(urlPath)) {
            res.writeHead(404).end('not found');
            return;
          }
          filePath = path.join(root, 'index.html');
        }
        const realPath = fs.realpathSync(filePath);
        if (!isWithin(root, realPath)) {
          res.writeHead(403).end();
          return;
        }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(realPath)] ?? 'application/octet-stream',
          'Cache-Control': 'no-cache',
          // Mirror the app's isolation headers (vite.config.ts / public/_headers) so the
          // local server stays comparable to production (SharedArrayBuffer / WASM engine).
          'Cross-Origin-Opener-Policy': 'same-origin',
          'Cross-Origin-Embedder-Policy': 'require-corp',
        });
        const stream = fs.createReadStream(realPath);
        stream.on('error', () => {
          if (!res.headersSent) res.writeHead(500);
          res.end();
        });
        stream.pipe(res);
      } catch (err) {
        res.writeHead(500).end(String(err));
      }
    });
    server.once('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolvePromise({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

async function applyThrottling(cdp, preset) {
  if (!preset || preset === 'none') return;
  if (preset === '4g') {
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
}

async function collectMetrics(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const paints = {};
        const longTasks = [];
        let cls = 0;
        let lcp = null;
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) paints[entry.name] = entry.startTime;
          }).observe({ type: 'paint', buffered: true });
        } catch {
          // paint entries are also read back below
        }
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) lcp = Math.max(lcp ?? 0, entry.startTime);
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            // Raw sum of shift values, not session-windowed CLS: consistent
            // before/after, but not comparable to lab/web-vitals CLS numbers.
            if (!entry.hadRecentInput) cls += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              longTasks.push({ startTime: entry.startTime, duration: entry.duration });
            }
          }).observe({ type: 'longtask', buffered: true });
        } catch {
          // longtask unsupported: stays empty
        }
        setTimeout(() => {
          for (const entry of performance.getEntriesByType('paint')) paints[entry.name] = entry.startTime;
          const navEntry = performance.getEntriesByType('navigation')[0];
          resolve({
            paints,
            lcp,
            cls,
            longTasks,
            nav: navEntry
              ? {
                  responseStart: navEntry.responseStart,
                  domContentLoaded: navEntry.domContentLoadedEventEnd,
                  load: navEntry.loadEventEnd,
                }
              : null,
            resources: performance.getEntriesByType('resource').map((r) => ({
              name: r.name,
              type: r.initiatorType,
              transferSize: r.transferSize,
              encodedBodySize: r.encodedBodySize,
              decodedBodySize: r.decodedBodySize,
              duration: r.duration,
            })),
          });
        }, 600);
      }),
  );
}

function sumBy(items, key) {
  return (items ?? []).reduce((total, item) => total + (item[key] ?? 0), 0);
}

function deriveMetrics(raw) {
  const nav = raw.nav ?? {};
  return {
    fcp: raw.paints?.['first-contentful-paint'] ?? null,
    lcp: raw.lcp ?? null,
    cls: raw.cls ?? 0,
    ttfb: nav.responseStart ?? null,
    domContentLoaded: nav.domContentLoaded ?? null,
    load: nav.load ?? null,
    longTaskMs: sumBy(raw.longTasks, 'duration'),
    longTaskCount: (raw.longTasks ?? []).length,
    resourceCount: (raw.resources ?? []).length,
    resourceTransferBytes: sumBy(raw.resources, 'transferSize'),
    resourceEncodedBytes: sumBy(raw.resources, 'encodedBodySize'),
    resources: raw.resources ?? [],
  };
}

const METRIC_KEYS = [
  'fcp',
  'lcp',
  'cls',
  'ttfb',
  'domContentLoaded',
  'load',
  'longTaskMs',
  'longTaskCount',
  'resourceCount',
  'resourceTransferBytes',
  'resourceEncodedBytes',
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function summarize(runs) {
  const summary = {};
  for (const key of METRIC_KEYS) {
    const values = runs.map((run) => run[key]).filter((v) => typeof v === 'number' && Number.isFinite(v));
    summary[key] = values.length
      ? { median: median(values), min: Math.min(...values), max: Math.max(...values) }
      : null;
  }
  return summary;
}

const fmtMs = (v) => (v == null ? 'n/a' : `${v.toFixed(1)} ms`);
const fmtCls = (v) => (v == null ? 'n/a' : v.toFixed(3));
const fmtNum = (v) => (v == null ? 'n/a' : String(Math.round(v)));
const fmtBytes = (v) => (v == null ? 'n/a' : `${Math.round(v).toLocaleString('en-US')} B`);

const ROWS = [
  ['FCP', 'fcp', fmtMs],
  ['LCP', 'lcp', fmtMs],
  ['CLS (raw sum)', 'cls', fmtCls],
  ['TTFB', 'ttfb', fmtMs],
  ['DOMContentLoaded', 'domContentLoaded', fmtMs],
  ['load', 'load', fmtMs],
  ['Long tasks (total)', 'longTaskMs', fmtMs],
  ['Long tasks (count)', 'longTaskCount', fmtNum],
  ['Requests', 'resourceCount', fmtNum],
  ['Transfer size', 'resourceTransferBytes', fmtBytes],
  ['Encoded body', 'resourceEncodedBytes', fmtBytes],
];

function printSummary(profileName, preset, summary, runsCount) {
  console.log(`\n=== ${profileName} (preset: ${preset}, ${runsCount} cold run${runsCount === 1 ? '' : 's'}) ===`);
  console.log(`${'metric'.padEnd(22)} ${'median'.padStart(14)} ${'min'.padStart(14)} ${'max'.padStart(14)}`);
  for (const [label, key, fmt] of ROWS) {
    const s = summary[key];
    console.log(`${label.padEnd(22)} ${fmt(s?.median).padStart(14)} ${fmt(s?.min).padStart(14)} ${fmt(s?.max).padStart(14)}`);
  }
}

async function runProfile(browser, baseUrl, profileName, preset, runsCount) {
  const profile = PROFILES[profileName];
  const runs = [];
  for (let i = 0; i < runsCount; i++) {
    const contextOptions = {
      viewport: profile.viewport,
      deviceScaleFactor: profile.deviceScaleFactor,
      isMobile: profile.isMobile,
      hasTouch: profile.hasTouch,
    };
    if (profile.userAgent) contextOptions.userAgent = profile.userAgent;
    const context = await browser.newContext(contextOptions);
    try {
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await applyThrottling(cdp, preset);
      await page.goto(baseUrl, { waitUntil: 'load', timeout: 120000 });
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      runs.push(deriveMetrics(await collectMetrics(page)));
    } finally {
      await context.close();
    }
  }
  return runs;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
    return;
  }

  const chromium = await loadChromium();

  let server = null;
  let baseUrl = args.url;
  if (!baseUrl) {
    const distDir = args.dist ? path.resolve(process.cwd(), args.dist) : path.join(REPO_ROOT, 'dist');
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      throw fail(`No index.html in ${distDir}.\nBuild first (bunx vite build) or pass --url <origin> / --dist <dir>.`);
    }
    ({ server, url: baseUrl } = await serveDist(distDir));
  }

  let browser = null;
  try {
    try {
      browser = await chromium.launch({ headless: true });
    } catch (err) {
      if (/Executable doesn't exist|playwright install/i.test(String(err))) {
        throw fail('Chromium is not downloaded yet. Run once:\n  bunx playwright install chromium');
      }
      throw err;
    }

    console.log(`load-bench: ${baseUrl}${server ? ' (local dist, uncompressed)' : ''}`);
    const profileNames = args.profile === 'both' ? ['desktop', 'mobile'] : [args.profile];
    const report = {
      tool: 'load-bench',
      generatedAt: new Date().toISOString(),
      baseUrl,
      profiles: {},
    };

    for (const profileName of profileNames) {
      const preset = args.preset ?? PROFILES[profileName].preset;
      const runs = await runProfile(browser, baseUrl, profileName, preset, args.runs);
      const summary = summarize(runs);
      printSummary(profileName, preset, summary, runs.length);
      report.profiles[profileName] = { preset, summary, runs };
    }

    if (args.json) {
      const jsonPath = path.resolve(process.cwd(), args.json);
      fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
      console.log(`\nJSON results written to ${jsonPath}`);
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await new Promise((resolvePromise) => server.close(resolvePromise));
  }
}

main().catch((err) => {
  console.error(err?.message ?? err);
  process.exit(err?.exitCode ?? 1);
});
