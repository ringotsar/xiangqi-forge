#!/usr/bin/env node
/**
 * Checks that a deployed environment actually serves the build CI tested.
 *
 * @remarks
 * A successful upload proves nothing about the live site: Cloudflare may serve
 * the page without the `_headers` entries the WASM engine needs, may answer on a
 * technical host instead of the custom domain, or may still serve the previous
 * release while the new one propagates. This script asks the live site and fails
 * with an explicit reason, so a broken deployment turns the run red instead of
 * reaching a player.
 *
 * The HTML hash comparison is the integrity check: when `--dist` is given, the
 * bytes served at `/` must be identical to the `dist/index.html` that was built
 * and tested in the same workflow run.
 *
 * @packageDocumentation
 */
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Headers the browser requires before it exposes `SharedArrayBuffer`.
 * Both values mirror `public/_headers`; a deployment that loses them starts the
 * engine without its multithreaded workers.
 */
export const REQUIRED_HEADERS = Object.freeze({
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
});

/** Engine files that must stay reachable, with the smallest believable size. */
export const ENGINE_FILES = Object.freeze([
  { path: '/engine/engine-worker.js', minBytes: 512 },
  { path: '/engine/stockfish-nnue.wasm', minBytes: 1_000_000 },
]);

/** Waits between two attempts while a deployment propagates. */
export function sleep(delayMs) {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

/** Hex SHA-256 of a string or a byte buffer. */
export function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

/** Asset URLs referenced by the built `index.html` (`/assets/…`). */
export function extractAssetUrls(html) {
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    const url = match[1];
    if (url) urls.add(url);
  }
  return [...urls];
}

/** Host of an absolute URL, or `undefined` when the value is not a URL. */
function hostOf(value) {
  try {
    return new URL(value).host;
  } catch {
    return undefined;
  }
}

function pass(label, detail) {
  return { ok: true, label, detail };
}

function fail(label, detail) {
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
export async function fetchIndexWithRetry(options) {
  const { base, attempts = 8, delayMs = 10_000, fetchImpl, log = () => {} } = options;
  let lastError = 'inconnue';

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetchImpl(`${base}/`, { redirect: 'follow' });
      if (response.status === 200 || (response.status < 500 && response.status !== 404)) {
        return response;
      }
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    if (attempt < attempts) {
      log(`Tentative ${attempt}/${attempts} : ${lastError}. Nouvel essai dans ${delayMs / 1000} s.`);
      await sleep(delayMs);
    }
  }
  throw new Error(`Site injoignable après ${attempts} tentatives (${lastError}).`);
}

/** Checks the home page itself: status, type, shell, isolation headers, hash, host. */
function checkIndexDocument(response, body, options) {
  const { headers, baseHost, expectedIndexSha256, assetCount } = options;
  const checks = [];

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

/** Fetches a file and reports its status and size. */
async function checkFile(url, fetchImpl, minBytes = 1) {
  let response;
  let bytes = new Uint8Array();
  try {
    response = await fetchImpl(url, { redirect: 'follow' });
    bytes = new Uint8Array(await response.arrayBuffer());
  } catch (error) {
    return { status: 0, size: 0, error: error instanceof Error ? error.message : String(error) };
  }
  return { status: response.status, size: bytes.byteLength, ok: bytes.byteLength >= minBytes };
}

/** Checks the bundle files referenced by the page, then the engine files. */
async function checkReferencedFiles(base, assetUrls, engineFiles, fetchImpl) {
  const checks = [];

  for (const assetUrl of assetUrls) {
    const file = await checkFile(`${base}${assetUrl}`, fetchImpl);
    checks.push(
      file.status === 200 && file.size > 0
        ? pass(assetUrl, `${file.size} octets`)
        : fail(assetUrl, file.error ?? `HTTP ${file.status}, ${file.size} octet(s)`),
    );
  }

  for (const { path, minBytes } of engineFiles) {
    const file = await checkFile(`${base}${path}`, fetchImpl, minBytes);
    checks.push(
      file.status === 200 && file.ok
        ? pass(path, `${file.size} octets`)
        : fail(
            path,
            file.error ?? `HTTP ${file.status}, ${file.size} octet(s), ${minBytes} attendus`,
          ),
    );
  }

  return checks;
}

/**
 * Asks the live site and returns every check, passing or failing.
 *
 * @param options - Target URL, optional expected HTML hash, attempts and delay
 * @returns The individual checks and the overall outcome
 */
export async function runDeploymentChecks(options) {
  const {
    url,
    expectedIndexSha256,
    attempts = 8,
    delayMs = 10_000,
    fetchImpl = globalThis.fetch,
    headers = REQUIRED_HEADERS,
    engineFiles = ENGINE_FILES,
    log = () => {},
  } = options;

  const base = url.replace(/\/+$/, '');
  const baseHost = hostOf(base);
  if (!baseHost) throw new Error(`URL invalide : ${url}`);
  if (typeof fetchImpl !== 'function') throw new Error('fetch indisponible');

  const index = await fetchIndexWithRetry({ base, attempts, delayMs, fetchImpl, log });
  const body = await index.text();
  const assetUrls = extractAssetUrls(body);

  const checks = [
    ...checkIndexDocument(index, body, {
      headers,
      baseHost,
      expectedIndexSha256,
      assetCount: assetUrls.length,
    }),
    ...(await checkReferencedFiles(base, assetUrls, engineFiles, fetchImpl)),
  ];

  return { checks, ok: checks.every((check) => check.ok) };
}

/** Markdown summary appended to the run page. */
export function buildDeploymentSummary({ url, checks, ok }) {
  const lines = [
    '## Vérification du déploiement',
    '',
    `- Cible : ${url}`,
    `- Résultat : ${ok ? '✅ conforme' : '❌ non conforme'}`,
    '',
    '| Contrôle | Résultat | Détail |',
    '| :--- | :--- | :--- |',
    ...checks.map(
      (check) => `| ${check.label} | ${check.ok ? '✅' : '❌'} | ${String(check.detail)} |`,
    ),
    '',
  ];
  return lines.join('\n');
}

/** Entry point: parses the arguments, runs the checks and sets the exit code. */
export async function main(argv = process.argv.slice(2), env = process.env) {
  const readArgument = (name) => {
    const index = argv.indexOf(name);
    return index >= 0 ? argv[index + 1] : undefined;
  };

  const url = readArgument('--url') ?? env.DEPLOYMENT_URL;
  const distDir = readArgument('--dist');
  if (!url) {
    console.error('Usage : node scripts/verify-deployment.mjs --url <https://…> [--dist <dossier>]');
    return 1;
  }

  const expectedIndexSha256 = distDir ? sha256Hex(readFileSync(join(distDir, 'index.html'))) : undefined;
  const result = await runDeploymentChecks({
    url,
    ...(expectedIndexSha256 ? { expectedIndexSha256 } : {}),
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
    (error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    },
  );
}
