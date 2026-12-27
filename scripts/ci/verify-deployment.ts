#!/usr/bin/env bun
/**
 * Checks that a deployed environment actually serves the build CI tested.
 *
 * @remarks
 * A successful upload proves nothing about the live site: Cloudflare may serve
 * the page without the `_headers` entries the WASM engine needs, may answer on a
 * technical host instead of the custom domain, may still serve the previous
 * release while the new one propagates, or may hide everything behind Zero
 * Trust. This script asks the live site and fails with an explicit reason, so a
 * broken deployment turns the run red instead of reaching a player.
 *
 * The HTML hash comparison is the integrity check: when `--dist` is given, the
 * bytes served at `/` must be identical to the `dist/index.html` that was built
 * and tested in the same workflow run.
 *
 * It runs under Bun (`bun scripts/ci/verify-deployment.ts`) so it can import the
 * same pure helpers as the app instead of keeping a private copy; no install is
 * needed, the only imports are Node builtins and one core module.
 *
 * @packageDocumentation
 */
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { trimTrailingSlashes } from '../../packages/core/src/utils/string';

/**
 * Headers the browser requires before it exposes `SharedArrayBuffer`.
 * Both values mirror `public/_headers`; a deployment that loses them starts the
 * engine without its multithreaded workers.
 */
export const REQUIRED_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
});

/** Engine files that must stay reachable, with the smallest believable size. */
export const ENGINE_FILES: readonly EngineFile[] = Object.freeze([
  { path: '/engine/engine-worker.js', minBytes: 512 },
  { path: '/engine/stockfish-nnue.wasm', minBytes: 1_000_000 },
]);

/** Required response headers for the design system app (no WASM worker isolation needed). */
export const DESIGN_REQUIRED_HEADERS: Readonly<Record<string, string>> = Object.freeze({});

/** Static brand asset required for the design system app (`public/engine/` is excluded). */
export const DESIGN_ENGINE_FILES: readonly EngineFile[] = Object.freeze([
  { path: '/images/logo_circle.svg', minBytes: 64 },
]);

/** Deployment verification profile selecting expected headers and engine artifacts. */
export type DeploymentProfile = 'app' | 'design';

/** Host suffix of the Cloudflare Access login service. */
const ACCESS_HOST_SUFFIX = '.cloudflareaccess.com';

/** One line of the report; `detail` is shown to the reader of the run page. */
export interface DeploymentCheck {
  ok: boolean;
  label: string;
  detail: string;
}

/** A file the deployment must serve, and the smallest size that proves it is real. */
export interface EngineFile {
  path: string;
  minBytes: number;
}

/** The subset of `Response` the checks rely on, so tests can supply a fake. */
export interface FetchedResponse {
  status: number;
  url: string;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** The subset of `fetch` the checks rely on. */
export type FetchLike = (
  input: string,
  init?: { redirect?: 'follow' | 'error' | 'manual'; headers?: Readonly<Record<string, string>> },
) => Promise<FetchedResponse>;

/** Everything the checks need to run. */
export interface DeploymentCheckOptions {
  url: string;
  expectedIndexSha256?: string | undefined;
  attempts?: number | undefined;
  delayMs?: number | undefined;
  fetchImpl?: FetchLike | undefined;
  headers?: Readonly<Record<string, string>> | undefined;
  engineFiles?: readonly EngineFile[] | undefined;
  accessHeaders?: Readonly<Record<string, string>> | undefined;
  log?: ((message: string) => void) | undefined;
}

/** The individual checks and the overall outcome. */
export interface DeploymentResult {
  checks: DeploymentCheck[];
  ok: boolean;
}

type Get = (target: string) => Promise<FetchedResponse>;

/** Waits between two attempts while a deployment propagates. */
export function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

/** Hex SHA-256 of a string or a byte buffer. */
export function sha256Hex(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Asset URLs referenced by the built `index.html` (`/assets/…`). */
export function extractAssetUrls(html: string): string[] {
  const urls = new Set<string>();
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    const url = match[1];
    if (url) urls.add(url);
  }
  return [...urls];
}

/**
 * Service-token headers for a target behind Cloudflare Zero Trust.
 *
 * @remarks
 * Both variables must be present: sending only one produces a 403 that looks
 * like a broken deployment. Empty values (an unset repository secret) are
 * treated as absent, which keeps the diagnostic explicit instead of silently
 * degrading.
 *
 * @param env - Process environment, injectable for tests
 * @returns The two Access headers, or `undefined` when no token is configured
 */
export function readAccessHeaders(
  env: Readonly<Record<string, string | undefined>>,
): Readonly<Record<string, string>> | undefined {
  const clientId = env.CF_ACCESS_CLIENT_ID?.trim();
  const clientSecret = env.CF_ACCESS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return undefined;
  return { 'CF-Access-Client-Id': clientId, 'CF-Access-Client-Secret': clientSecret };
}

/** Host of an absolute URL, or `undefined` when the value is not a URL. */
function hostOf(value: string): string | undefined {
  try {
    return new URL(value).host;
  } catch {
    return undefined;
  }
}

/**
 * Whether the answer is the Cloudflare Access login page rather than the app.
 *
 * @remarks
 * The markers are narrow on purpose: a bare "access" in the page would produce
 * false positives, while the login host and the product name do not appear in a
 * build of this app.
 */
export function isAccessLoginPage(response: FetchedResponse, body: string): boolean {
  const host = hostOf(response.url);
  if (host?.endsWith(ACCESS_HOST_SUFFIX)) return true;
  if (body.includes('id="root"')) return false;
  return /cloudflareaccess\.com|Cloudflare Access/i.test(body);
}

function pass(label: string, detail: string): DeploymentCheck {
  return { ok: true, label, detail };
}

function fail(label: string, detail: string): DeploymentCheck {
  return { ok: false, label, detail };
}

/**
 * Fetches the home page, retrying while a fresh deployment propagates.
 *
 * @remarks
 * A custom domain attached a minute ago answers `404` or `5xx` until the route
 * and the certificate are ready; failing on the first attempt would report a
 * working deployment as broken.
 */
async function fetchIndexWithRetry(
  get: Get,
  options: {
    base: string;
    attempts: number;
    delayMs: number;
    log: (message: string) => void;
  },
): Promise<FetchedResponse> {
  const { base, attempts, delayMs, log } = options;
  let lastError = 'inconnue';

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await get(`${base}/`);
      if (response.status === 200 || (response.status < 500 && response.status !== 404)) {
        return response;
      }
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    if (attempt < attempts) {
      log(
        `Tentative ${attempt}/${attempts} : ${lastError}. Nouvel essai dans ${delayMs / 1000} s.`,
      );
      await sleep(delayMs);
    }
  }
  throw new Error(`Site injoignable après ${attempts} tentatives (${lastError}).`);
}

/** Checks the home page itself: status, type, shell, isolation headers, hash, host. */
function checkIndexDocument(
  response: FetchedResponse,
  body: string,
  options: {
    headers: Readonly<Record<string, string>>;
    baseHost: string;
    expectedIndexSha256: string | undefined;
    assetCount: number;
  },
): DeploymentCheck[] {
  const { headers, baseHost, expectedIndexSha256, assetCount } = options;
  const checks: DeploymentCheck[] = [];

  checks.push(
    response.status === 200
      ? pass('Page d’accueil', `HTTP ${response.status}`)
      : fail('Page d’accueil', `HTTP ${response.status} au lieu de 200`),
  );

  const contentType = response.headers.get('content-type') ?? '';
  checks.push(
    contentType.includes('text/html')
      ? pass('Type de contenu', contentType)
      : fail('Type de contenu', `« ${contentType || 'absent'} » au lieu de text/html`),
  );

  checks.push(
    body.includes('id="root"')
      ? pass('Coquille de l’application', 'élément racine présent')
      : fail('Coquille de l’application', 'id="root" absent de la page servie'),
  );

  for (const [name, expected] of Object.entries(headers)) {
    const actual = (response.headers.get(name) ?? '').trim().toLowerCase();
    checks.push(
      actual === expected.toLowerCase()
        ? pass(name, actual)
        : fail(name, `« ${actual || 'absent'} » au lieu de « ${expected} »`),
    );
  }

  const finalHost = response.url ? hostOf(response.url) : undefined;
  if (finalHost) {
    checks.push(
      finalHost === baseHost
        ? pass('Hôte final', finalHost)
        : fail('Hôte final', `redirection vers ${finalHost} au lieu de ${baseHost}`),
    );
  }

  if (expectedIndexSha256) {
    const actual = sha256Hex(body);
    checks.push(
      actual === expectedIndexSha256
        ? pass('Empreinte de la page', 'identique au build testé')
        : fail(
            'Empreinte de la page',
            `${actual} au lieu de ${expectedIndexSha256} : le site ne sert pas le build testé`,
          ),
    );
  }

  checks.push(
    assetCount > 0
      ? pass('Références du bundle', `${assetCount} fichier(s) /assets/`)
      : fail('Références du bundle', 'aucun /assets/ dans la page servie'),
  );

  return checks;
}

/** Fetches one file and reports its status, size, and normalized Content-Type. */
async function inspectFile(
  get: Get,
  url: string,
): Promise<{ status: number; size: number; contentType: string; error?: string }> {
  try {
    const response = await get(url);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const contentType = (response.headers.get('content-type') ?? '').trim().toLowerCase();
    return { status: response.status, size: bytes.byteLength, contentType };
  } catch (error) {
    return {
      status: 0,
      size: 0,
      contentType: '',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Checks the bundle files referenced by the page, then the engine/brand files. */
async function checkReferencedFiles(
  get: Get,
  base: string,
  assetUrls: readonly string[],
  engineFiles: readonly EngineFile[],
): Promise<DeploymentCheck[]> {
  const checks: DeploymentCheck[] = [];

  for (const assetUrl of assetUrls) {
    const file = await inspectFile(get, `${base}${assetUrl}`);
    if (file.status === 200 && file.contentType.includes('text/html')) {
      checks.push(fail(assetUrl, `« ${file.contentType} » (repli SPA inattendu)`));
    } else {
      checks.push(
        file.status === 200 && file.size > 0
          ? pass(assetUrl, `${file.size} octets`)
          : fail(assetUrl, file.error ?? `HTTP ${file.status}, ${file.size} octet(s)`),
      );
    }
  }

  for (const { path, minBytes } of engineFiles) {
    const file = await inspectFile(get, `${base}${path}`);
    if (file.status === 200 && file.contentType.includes('text/html')) {
      checks.push(fail(path, `« ${file.contentType} » (repli SPA inattendu)`));
    } else {
      checks.push(
        file.status === 200 && file.size >= minBytes
          ? pass(path, `${file.size} octets`)
          : fail(
              path,
              file.error ?? `HTTP ${file.status}, ${file.size} octet(s), ${minBytes} attendus`,
            ),
      );
    }
  }

  return checks;
}

/**
 * Asks the live site and returns every check, passing or failing.
 *
 * @param options - Target URL, optional expected HTML hash, attempts and delay
 * @returns The individual checks and the overall outcome
 */
export async function runDeploymentChecks(
  options: DeploymentCheckOptions,
): Promise<DeploymentResult> {
  const {
    url,
    expectedIndexSha256,
    attempts = 8,
    delayMs = 10_000,
    fetchImpl = globalThis.fetch as unknown as FetchLike,
    headers: requiredHeaders = REQUIRED_HEADERS,
    engineFiles = ENGINE_FILES,
    accessHeaders,
    log = () => {},
  } = options;

  const base = trimTrailingSlashes(url);
  const baseHost = hostOf(base);
  if (!baseHost) throw new Error(`URL invalide : ${url}`);
  if (typeof fetchImpl !== 'function') throw new Error('fetch indisponible');

  const get: Get = (target) =>
    accessHeaders
      ? fetchImpl(target, { redirect: 'follow', headers: accessHeaders })
      : fetchImpl(target, { redirect: 'follow' });

  const index = await fetchIndexWithRetry(get, { base, attempts, delayMs, log });
  const body = await index.text();

  // One explicit sentence beats six failing checks that all say the same thing.
  if (isAccessLoginPage(index, body)) {
    const detail = accessHeaders
      ? 'Jeton de service refusé : vérifier la politique « Service Auth » de l’application Access et la validité du jeton.'
      : 'Cible protégée par Cloudflare Access : définir CF_ACCESS_CLIENT_ID et CF_ACCESS_CLIENT_SECRET, voir docs/reference/cloudflare-deployment.md (« Vérifier une cible protégée par Zero Trust »).';
    return { checks: [fail('Cloudflare Access', detail)], ok: false };
  }

  const assetUrls = extractAssetUrls(body);
  const checks = [
    ...checkIndexDocument(index, body, {
      headers: requiredHeaders,
      baseHost,
      expectedIndexSha256,
      assetCount: assetUrls.length,
    }),
    ...(await checkReferencedFiles(get, base, assetUrls, engineFiles)),
  ];

  return { checks, ok: checks.every((check) => check.ok) };
}

/** Markdown summary appended to the run page. */
export function buildDeploymentSummary(result: {
  url: string;
  checks: readonly DeploymentCheck[];
  ok: boolean;
}): string {
  const lines = [
    '## Vérification du déploiement',
    '',
    `- Cible : ${result.url}`,
    `- Résultat : ${result.ok ? '✅ conforme' : '❌ non conforme'}`,
    '',
    '| Contrôle | Résultat | Détail |',
    '| :--- | :--- | :--- |',
    ...result.checks.map(
      (check) => `| ${check.label} | ${check.ok ? '✅' : '❌'} | ${String(check.detail)} |`,
    ),
    '',
  ];
  return lines.join('\n');
}

/** Entry point: parses the arguments, runs the checks and sets the exit code. */
export async function main(
  argv: readonly string[] = process.argv.slice(2),
  env: Readonly<Record<string, string | undefined>> = process.env,
): Promise<number> {
  const readArgument = (name: string): string | undefined => {
    const index = argv.indexOf(name);
    return index >= 0 ? argv[index + 1] : undefined;
  };

  const url = readArgument('--url') ?? env.DEPLOYMENT_URL;
  const distDir = readArgument('--dist');
  const indexSha256 = readArgument('--index-sha256');
  const profileArg = readArgument('--profile') ?? 'app';
  if (profileArg !== 'app' && profileArg !== 'design') {
    console.error(`Profil invalide : « ${profileArg} » (attendu : app ou design).`);
    return 1;
  }
  const profile: DeploymentProfile = profileArg;
  if (!url) {
    console.error(
      'Usage : bun scripts/ci/verify-deployment.ts --url <https://…> [--profile app|design] [--dist <dossier> | --index-sha256 <empreinte>]',
    );
    return 1;
  }

  if (
    (distDir && indexSha256) ||
    (argv.includes('--index-sha256') && (!indexSha256 || !/^[0-9a-f]{64}$/.test(indexSha256)))
  ) {
    console.error('Utiliser soit --dist, soit une empreinte SHA-256 valide avec --index-sha256.');
    return 1;
  }
  const expectedIndexSha256 = distDir
    ? sha256Hex(readFileSync(join(distDir, 'index.html')))
    : indexSha256;
  const accessHeaders = readAccessHeaders(env);
  const result = await runDeploymentChecks({
    url,
    headers: profile === 'design' ? DESIGN_REQUIRED_HEADERS : REQUIRED_HEADERS,
    engineFiles: profile === 'design' ? DESIGN_ENGINE_FILES : ENGINE_FILES,
    ...(expectedIndexSha256 ? { expectedIndexSha256 } : {}),
    ...(accessHeaders ? { accessHeaders } : {}),
    log: (message) => console.log(message),
  });

  for (const check of result.checks) {
    console.log(`${check.ok ? '✅' : '❌'} ${check.label} — ${String(check.detail)}`);
  }
  console.log(result.ok ? '\nDéploiement conforme.' : '\nDéploiement non conforme.');

  if (env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      env.GITHUB_STEP_SUMMARY,
      `${buildDeploymentSummary({ url, checks: result.checks, ok: result.ok })}\n`,
    );
  }
  return result.ok ? 0 : 1;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    },
  );
}
