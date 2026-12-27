/**
 * Unit tests for scripts/ci/verify-deployment.ts.
 *
 * The script is the only thing standing between a successful upload and a
 * broken live site, so its retry logic, its header assertions, its integrity
 * comparison and its Zero Trust diagnostic are covered here with a fake `fetch`.
 */
import { describe, it, expect, vi } from 'bun:test';
import {
  DESIGN_ENGINE_FILES,
  DESIGN_REQUIRED_HEADERS,
  ENGINE_FILES,
  REQUIRED_HEADERS,
  buildDeploymentSummary,
  extractAssetUrls,
  isAccessLoginPage,
  main,
  readAccessHeaders,
  runDeploymentChecks,
  sha256Hex,
} from '../../scripts/ci/verify-deployment';
import type { FetchedResponse, FetchLike } from '../../scripts/ci/verify-deployment';

interface Route {
  status?: number;
  body?: string;
  url?: string;
  headers?: Record<string, string>;
}

type FetchInit = Parameters<FetchLike>[1];

const HTML = [
  '<!doctype html><html><head>',
  '<link rel="stylesheet" href="/assets/index-abc.css">',
  '<link rel="icon" href="/favicon.ico">',
  '</head><body><div id="root"></div>',
  '<script type="module" src="/assets/index-xyz.js"></script>',
  '<script src="https://cdn.example.com/analytics.js"></script>',
  '</body></html>',
].join('');

const ACCESS_LOGIN = [
  '<!doctype html><html><head><title>Sign in ・ Cloudflare Access</title></head>',
  '<body><form action="https://acme.cloudflareaccess.com/cdn-cgi/access/authorized">',
  '</form></body></html>',
].join('');

const ENGINE_BODIES = new Map(ENGINE_FILES.map((file) => [file.path, 'x'.repeat(file.minBytes)]));

function toBytes(body: string): ArrayBuffer {
  const encoded = new TextEncoder().encode(body);
  const buffer = new ArrayBuffer(encoded.byteLength);
  new Uint8Array(buffer).set(encoded);
  return buffer;
}

function response(route: Route): FetchedResponse {
  const body = route.body ?? '';
  return {
    status: route.status ?? 200,
    url: route.url ?? '',
    headers: {
      get: (name: string) => {
        const defaults: Record<string, string> = { 'content-type': 'text/html; charset=utf-8' };
        return (route.headers ?? defaults)[name.toLowerCase()] ?? null;
      },
    },
    text: () => Promise.resolve(body),
    arrayBuffer: () => Promise.resolve(toBytes(body)),
  };
}

/** Fake `fetch`: `routes` maps a path to its response, or to a queue of responses. */
function fakeFetch(
  routes: Record<string, Route | Route[]>,
  calls: string[] = [],
  inits: FetchInit[] = [],
): FetchLike {
  return (input, init) => {
    const path = new URL(input).pathname;
    calls.push(path);
    inits.push(init);
    const route = routes[path];
    if (!route) return Promise.resolve(response({ status: 404, body: 'not found' }));
    const next = Array.isArray(route) ? route.shift() : route;
    return Promise.resolve(response(next ?? { status: 500, body: 'exhausted' }));
  };
}

const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
};

function healthySite(): Record<string, Route | Route[]> {
  const routes: Record<string, Route | Route[]> = {
    '/': { body: HTML, headers: HEADERS, url: 'https://alpha.example.com/' },
    '/assets/index-abc.css': { body: 'body{color:red}', headers: {} },
    '/assets/index-xyz.js': { body: 'console.log(1)', headers: {} },
  };
  for (const file of ENGINE_FILES) {
    routes[file.path] = { body: ENGINE_BODIES.get(file.path) ?? '', headers: {} };
  }
  return routes;
}

describe('verify-deployment: extractAssetUrls', () => {
  it('keeps only local bundle references and removes duplicates', () => {
    expect(extractAssetUrls(HTML)).toEqual(['/assets/index-abc.css', '/assets/index-xyz.js']);
    expect(extractAssetUrls(`${HTML}<script src="/assets/index-xyz.js"></script>`)).toEqual([
      '/assets/index-abc.css',
      '/assets/index-xyz.js',
    ]);
  });

  it('returns nothing for a page without a bundle', () => {
    expect(extractAssetUrls('<div id="root"></div>')).toEqual([]);
  });
});

describe('verify-deployment: sha256Hex', () => {
  it('matches the known digest of an empty buffer', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('accepts bytes as well as text', () => {
    expect(sha256Hex(new TextEncoder().encode('abc'))).toBe(sha256Hex('abc'));
  });
});

describe('verify-deployment: trimTrailingSlashes (via the URL)', () => {
  it('normalises a trailing slash on the target', async () => {
    const calls: string[] = [];
    await runDeploymentChecks({
      url: 'https://alpha.example.com///',
      fetchImpl: fakeFetch(healthySite(), calls),
    });
    expect(calls.filter((path) => path === '/').length).toBe(1);
  });
});

describe('verify-deployment: runDeploymentChecks', () => {
  it('passes on a healthy deployment with the engine files and the tested hash', async () => {
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      expectedIndexSha256: sha256Hex(HTML),
      fetchImpl: fakeFetch(healthySite()),
    });
    expect(result.checks.filter((check) => !check.ok)).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('fails when the page is served without the WASM isolation headers', async () => {
    const routes = healthySite();
    routes['/'] = { body: HTML, headers: { 'content-type': 'text/html; charset=utf-8' } };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(routes),
    });
    expect(result.ok).toBe(false);
    expect(result.checks.filter((check) => !check.ok).map((check) => check.label)).toEqual(
      Object.keys(REQUIRED_HEADERS),
    );
  });

  it('fails when the served page is not the build that was tested', async () => {
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      expectedIndexSha256: sha256Hex('another build'),
      fetchImpl: fakeFetch(healthySite()),
    });
    expect(result.ok).toBe(false);
    expect(result.checks.find((check) => check.label === 'Empreinte de la page')?.ok).toBe(false);
  });

  it('fails when an asset referenced by the page is missing', async () => {
    const routes = healthySite();
    delete routes['/assets/index-xyz.js'];
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(routes),
    });
    expect(result.ok).toBe(false);
    expect(result.checks.find((check) => check.label === '/assets/index-xyz.js')?.ok).toBe(false);
  });

  it('fails when an engine file is truncated to a placeholder', async () => {
    const routes = healthySite();
    routes['/engine/stockfish-nnue.wasm'] = { body: '', headers: {} };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(routes),
    });
    expect(result.checks.find((check) => check.label === '/engine/stockfish-nnue.wasm')?.ok).toBe(
      false,
    );
  });

  it('flags a redirect to another host', async () => {
    const routes = healthySite();
    routes['/'] = { body: HTML, headers: HEADERS, url: 'https://xiangqi-forge.workers.dev/' };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(routes),
    });
    expect(result.checks.find((check) => check.label === 'Hôte final')?.ok).toBe(false);
  });

  it('retries while the deployment propagates, then passes', async () => {
    const routes = healthySite();
    routes['/'] = [
      { status: 503, body: 'warming up' },
      { status: 404, body: 'no route yet' },
      { body: HTML, headers: HEADERS, url: 'https://alpha.example.com/' },
    ];
    const messages: string[] = [];
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      attempts: 3,
      delayMs: 0,
      fetchImpl: fakeFetch(routes),
      log: (message) => messages.push(message),
    });
    expect(result.ok).toBe(true);
    expect(messages).toHaveLength(2);
  });

  it('gives up with an explicit message when the site never answers', async () => {
    await expect(
      runDeploymentChecks({
        url: 'https://alpha.example.com',
        attempts: 2,
        delayMs: 0,
        fetchImpl: () => Promise.reject(new Error('ENOTFOUND')),
      }),
    ).rejects.toThrow(/injoignable après 2 tentatives/);
  });

  it('rejects a malformed target URL', async () => {
    await expect(
      runDeploymentChecks({ url: 'alpha', fetchImpl: fakeFetch(healthySite()) }),
    ).rejects.toThrow(/URL invalide/);
  });

  it('fails when the page has no bundle reference at all', async () => {
    const routes = healthySite();
    routes['/'] = { body: '<div id="root"></div>', headers: HEADERS };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(routes),
    });
    expect(result.checks.find((check) => check.label === 'Références du bundle')?.ok).toBe(false);
  });
});

describe('verify-deployment: Cloudflare Access', () => {
  it('reports one explicit sentence instead of a list when Access intercepts', async () => {
    const routes = healthySite();
    routes['/'] = {
      body: ACCESS_LOGIN,
      headers: { 'content-type': 'text/html; charset=utf-8' },
      url: 'https://acme.cloudflareaccess.com/cdn-cgi/access/login?redirect_url=…',
    };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(routes),
    });
    expect(result.ok).toBe(false);
    expect(result.checks).toHaveLength(1);
    expect(result.checks[0]?.label).toBe('Cloudflare Access');
    expect(result.checks[0]?.detail).toMatch(/CF_ACCESS_CLIENT_ID/);
    expect(result.checks[0]?.detail).toMatch(/cloudflare-deployment\.md/);
  });

  it('detects the login page even when the redirect target is the same host', async () => {
    const routes = healthySite();
    routes['/'] = { body: ACCESS_LOGIN, headers: { 'content-type': 'text/html; charset=utf-8' } };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(routes),
    });
    expect(result.checks).toHaveLength(1);
    expect(result.checks[0]?.detail).toMatch(/Cible protégée par Cloudflare Access/);
  });

  it('says the token was rejected when Access still answers with credentials', async () => {
    const routes = healthySite();
    routes['/'] = { body: ACCESS_LOGIN, url: 'https://acme.cloudflareaccess.com/login' };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      accessHeaders: {
        'CF-Access-Client-Id': 'id.access',
        'CF-Access-Client-Secret': 'secret',
      },
      fetchImpl: fakeFetch(routes),
    });
    expect(result.checks[0]?.detail).toMatch(/Jeton de service refusé/);
  });

  it('sends the service-token headers on every request', async () => {
    const inits: FetchInit[] = [];
    const accessHeaders = {
      'CF-Access-Client-Id': 'id.access',
      'CF-Access-Client-Secret': 'secret',
    };
    const result = await runDeploymentChecks({
      url: 'https://alpha.example.com',
      accessHeaders,
      fetchImpl: fakeFetch(healthySite(), [], inits),
    });
    expect(result.ok).toBe(true);
    expect(inits.length).toBeGreaterThan(3);
    for (const init of inits) {
      expect(init?.headers).toEqual(accessHeaders);
    }
  });

  it('sends no custom header when no token is configured', async () => {
    const inits: FetchInit[] = [];
    await runDeploymentChecks({
      url: 'https://alpha.example.com',
      fetchImpl: fakeFetch(healthySite(), [], inits),
    });
    expect(inits.every((init) => init?.headers === undefined)).toBe(true);
  });

  it('does not mistake a normal page for a login page', () => {
    expect(
      isAccessLoginPage(response({ body: HTML, url: 'https://alpha.example.com/' }), HTML),
    ).toBe(false);
  });
});

describe('verify-deployment: readAccessHeaders', () => {
  it('returns both headers when both variables are present', () => {
    expect(
      readAccessHeaders({ CF_ACCESS_CLIENT_ID: 'id.access', CF_ACCESS_CLIENT_SECRET: 'secret' }),
    ).toEqual({ 'CF-Access-Client-Id': 'id.access', 'CF-Access-Client-Secret': 'secret' });
  });

  it('ignores an unset secret, which GitHub passes as an empty string', () => {
    expect(
      readAccessHeaders({ CF_ACCESS_CLIENT_ID: 'id.access', CF_ACCESS_CLIENT_SECRET: '' }),
    ).toBe(undefined);
    expect(readAccessHeaders({})).toBe(undefined);
  });

  it('trims accidental whitespace from pasted values', () => {
    expect(
      readAccessHeaders({
        CF_ACCESS_CLIENT_ID: ' id.access ',
        CF_ACCESS_CLIENT_SECRET: 'secret\n',
      }),
    ).toEqual({ 'CF-Access-Client-Id': 'id.access', 'CF-Access-Client-Secret': 'secret' });
  });
});

describe('verify-deployment: buildDeploymentSummary', () => {
  it('lists every check with its outcome', () => {
    const summary = buildDeploymentSummary({
      url: 'https://alpha.example.com',
      ok: false,
      checks: [
        { ok: true, label: 'Page d’accueil', detail: 'HTTP 200' },
        { ok: false, label: 'cross-origin-opener-policy', detail: 'absent' },
      ],
    });
    expect(summary).toContain('## Vérification du déploiement');
    expect(summary).toContain('| Page d’accueil | ✅ | HTTP 200 |');
    expect(summary).toContain('| cross-origin-opener-policy | ❌ | absent |');
    expect(summary).toContain('❌ non conforme');
  });
});

describe('verify-deployment: rollback index argument', () => {
  it('rejects a missing or malformed hash and a conflicting dist option', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await main(['--url', 'https://example.test', '--index-sha256'], {})).toBe(1);
      expect(await main(['--url', 'https://example.test', '--index-sha256', 'bad'], {})).toBe(1);
      expect(
        await main(
          ['--url', 'https://example.test', '--index-sha256', 'a'.repeat(64), '--dist', 'dist'],
          {},
        ),
      ).toBe(1);
    } finally {
      error.mockRestore();
    }
  });

  it('rejects an unknown --profile value', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await main(['--url', 'https://design.example.test', '--profile', 'invalid'], {})).toBe(
        1,
      );
    } finally {
      error.mockRestore();
    }
  });
});

describe('verify-deployment: design profile', () => {
  const healthyDesignRoutes = (): Record<string, Route> => ({
    '/': {
      body: HTML,
      headers: { 'content-type': 'text/html; charset=utf-8' },
      url: 'https://design.alpha.example.com/',
    },
    '/assets/index-abc.css': {
      body: 'body{color:red}',
      headers: { 'content-type': 'text/css; charset=utf-8' },
    },
    '/assets/index-xyz.js': {
      body: 'console.log(1)',
      headers: { 'content-type': 'application/javascript; charset=utf-8' },
    },
    '/images/logo_circle.svg': {
      body: '<svg xmlns="http://www.w3.org/2000/svg"></svg>'.padEnd(64, ' '),
      headers: { 'content-type': 'image/svg+xml' },
    },
  });

  it('passes without COOP/COEP headers or engine WASM files when using the design profile', async () => {
    const result = await runDeploymentChecks({
      url: 'https://design.alpha.example.com',
      expectedIndexSha256: sha256Hex(HTML),
      headers: DESIGN_REQUIRED_HEADERS,
      engineFiles: DESIGN_ENGINE_FILES,
      fetchImpl: fakeFetch(healthyDesignRoutes()),
    });
    expect(result.checks.filter((check) => !check.ok)).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('fails when an /assets/* file or brand asset falls back to HTML (SPA 200 text/html)', async () => {
    const assetFallback = healthyDesignRoutes();
    assetFallback['/assets/index-xyz.js'] = {
      body: HTML,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    };
    const assetResult = await runDeploymentChecks({
      url: 'https://design.alpha.example.com',
      expectedIndexSha256: sha256Hex(HTML),
      headers: DESIGN_REQUIRED_HEADERS,
      engineFiles: DESIGN_ENGINE_FILES,
      fetchImpl: fakeFetch(assetFallback),
    });
    expect(assetResult.ok).toBe(false);
    expect(
      assetResult.checks.find((check) => check.label === '/assets/index-xyz.js')?.detail,
    ).toMatch(/repli SPA inattendu/);

    const missingBrand = healthyDesignRoutes();
    delete missingBrand['/images/logo_circle.svg'];
    const missingResult = await runDeploymentChecks({
      url: 'https://design.alpha.example.com',
      expectedIndexSha256: sha256Hex(HTML),
      headers: DESIGN_REQUIRED_HEADERS,
      engineFiles: DESIGN_ENGINE_FILES,
      fetchImpl: fakeFetch(missingBrand),
    });
    expect(missingResult.ok).toBe(false);
    expect(
      missingResult.checks.find((check) => check.label === '/images/logo_circle.svg')?.ok,
    ).toBe(false);

    const brandFallback = healthyDesignRoutes();
    brandFallback['/images/logo_circle.svg'] = {
      body: HTML,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    };
    const brandResult = await runDeploymentChecks({
      url: 'https://design.alpha.example.com',
      expectedIndexSha256: sha256Hex(HTML),
      headers: DESIGN_REQUIRED_HEADERS,
      engineFiles: DESIGN_ENGINE_FILES,
      fetchImpl: fakeFetch(brandFallback),
    });
    expect(brandResult.ok).toBe(false);
    expect(
      brandResult.checks.find((check) => check.label === '/images/logo_circle.svg')?.detail,
    ).toMatch(/repli SPA inattendu/);
  });

  it('still fails on wrong index hash, missing asset, or Access login page', async () => {
    const wrongHash = await runDeploymentChecks({
      url: 'https://design.alpha.example.com',
      expectedIndexSha256: sha256Hex('mismatch'),
      headers: DESIGN_REQUIRED_HEADERS,
      engineFiles: DESIGN_ENGINE_FILES,
      fetchImpl: fakeFetch(healthyDesignRoutes()),
    });
    expect(wrongHash.ok).toBe(false);
    expect(wrongHash.checks.find((check) => check.label === 'Empreinte de la page')?.ok).toBe(
      false,
    );

    const accessBlocked = await runDeploymentChecks({
      url: 'https://design.alpha.example.com',
      headers: DESIGN_REQUIRED_HEADERS,
      engineFiles: DESIGN_ENGINE_FILES,
      fetchImpl: fakeFetch({
        '/': {
          body: ACCESS_LOGIN,
          headers: { 'content-type': 'text/html; charset=utf-8' },
          url: 'https://acme.cloudflareaccess.com/login',
        },
      }),
    });
    expect(accessBlocked.ok).toBe(false);
    expect(accessBlocked.checks[0]?.label).toBe('Cloudflare Access');
  });
});
