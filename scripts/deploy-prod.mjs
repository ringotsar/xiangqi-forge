#!/usr/bin/env node
/**
 * Production deployment trigger: sends a POST request to a Cloudflare deploy hook.
 *
 * @remarks
 * **Security invariants**:
 * - Reads the hook URL strictly from the `CLOUDFLARE_DEPLOY_HOOK_URL` environment variable.
 * - Never uses the `VITE_` prefix to prevent Vite from bundling the secret into the client app.
 * - Never prints the secret token or full URL to stdout or stderr (tokens are masked).
 * - Enforces HTTPS and validates the Cloudflare host before making any network call.
 *
 * Usage:
 * ```bash
 * export CLOUDFLARE_DEPLOY_HOOK_URL="https://api.cloudflare.com/client/v4/..."
 * node scripts/deploy-prod.mjs
 * ```
 *
 * @packageDocumentation
 */
import { pathToFileURL } from 'node:url';

/** Cloudflare API hostname allowed for deploy hooks. */
const CLOUDFLARE_ALLOWED_HOST = 'api.cloudflare.com';

/** Expected Cloudflare deploy hook path prefix. */
const CLOUDFLARE_HOOK_PATH_PREFIX = '/client/v4/';

/**
 * Masks a sensitive URL for safe logging, displaying only protocol, host, and a truncated prefix.
 *
 * @param {URL} url - Parsed URL to mask.
 * @returns {string} Safe string representation (e.g. `https://api.cloudflare.com/.../deploy_hooks/fbd8***`).
 */
export function maskDeployHookUrl(url) {
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 0) {
    return `${url.protocol}//${url.host}/...`;
  }
  const lastPart = parts[parts.length - 1];
  const maskedLastPart = lastPart.length > 6
    ? `${lastPart.slice(0, 4)}***`
    : '***';
  const prefix = parts.slice(0, -1).join('/');
  return `${url.protocol}//${url.host}/${prefix ? `${prefix}/` : ''}${maskedLastPart}`;
}

/**
 * Validates the deploy hook URL for security constraints.
 *
 * @param {string | undefined} rawUrl - Raw URL string to validate.
 * @returns {{ url?: URL; error?: string }} Validated URL object or an error message.
 */
export function validateDeployHookUrl(rawUrl) {
  if (!rawUrl || rawUrl.trim().length === 0) {
    return {
      error: 'Environment variable CLOUDFLARE_DEPLOY_HOOK_URL is not set or empty.\n' +
        'Please define CLOUDFLARE_DEPLOY_HOOK_URL with your Cloudflare deploy hook URL.\n' +
        'Example: export CLOUDFLARE_DEPLOY_HOOK_URL="https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/<hook-id>"',
    };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { error: 'CLOUDFLARE_DEPLOY_HOOK_URL is not a valid URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { error: `Invalid protocol "${parsed.protocol}". Deploy hooks must use HTTPS.` };
  }

  if (parsed.hostname !== CLOUDFLARE_ALLOWED_HOST) {
    return {
      error: `Invalid hostname "${parsed.hostname}". Deploy hooks must target "${CLOUDFLARE_ALLOWED_HOST}".`,
    };
  }

  if (!parsed.pathname.startsWith(CLOUDFLARE_HOOK_PATH_PREFIX)) {
    return {
      error: `Invalid path. Cloudflare deploy hooks must start with "${CLOUDFLARE_HOOK_PATH_PREFIX}".`,
    };
  }

  return { url: parsed };
}

/**
 * Triggers a deployment via Cloudflare deploy hook.
 *
 * @param {object} [options] - Execution and injection options.
 * @param {string} [options.hookUrl] - Deploy hook URL.
 * @param {typeof fetch} [options.fetchImpl] - Fetch function.
 * @param {(message: string) => void} [options.log] - Log output stream.
 * @param {(message: string) => void} [options.error] - Error output stream.
 * @returns {Promise<{ success: boolean; statusCode?: number; errorMessage?: string }>}
 */
export async function triggerCloudflareDeploy(options = {}) {
  const {
    hookUrl = process.env.CLOUDFLARE_DEPLOY_HOOK_URL,
    fetchImpl = globalThis.fetch,
    log = console.log,
    error = console.error,
  } = options;

  const validation = validateDeployHookUrl(hookUrl);
  if (validation.error || !validation.url) {
    error(`[deploy] Error: ${validation.error}`);
    return { success: false, errorMessage: validation.error };
  }

  const targetUrl = validation.url;
  const safeTargetName = maskDeployHookUrl(targetUrl);

  log(`[deploy] Triggering deployment hook at ${safeTargetName}...`);

  try {
    const response = await fetchImpl(targetUrl.toString(), {
      method: 'POST',
      headers: {
        'User-Agent': 'xiangqi-forge-deploy/1.0',
      },
    });

    if (response.ok) {
      log(`[deploy] Deployment successfully triggered (HTTP ${response.status}).`);
      return { success: true, statusCode: response.status };
    }

    const failureMsg = `Cloudflare hook returned HTTP ${response.status} ${response.statusText || 'Error'}.`;
    error(`[deploy] Failure: ${failureMsg}`);
    return { success: false, statusCode: response.status, errorMessage: failureMsg };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const sanitizedMessage = targetUrl.pathname.length > 10
      ? message.replaceAll(targetUrl.toString(), safeTargetName).replaceAll(targetUrl.pathname, '/***')
      : message;

    const networkErrorMsg = `Network or fetch error: ${sanitizedMessage}`;
    error(`[deploy] Failure: ${networkErrorMsg}`);
    return { success: false, errorMessage: networkErrorMsg };
  }
}

// CLI entrypoint execution
const isDirectExecution = typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  void triggerCloudflareDeploy()
    .then((result) => {
      process.exit(result.success ? 0 : 1);
    })
    .catch(() => {
      process.exit(1);
    });
}
