/**
 * Type declarations for scripts/deploy-prod.mjs.
 */

export interface TriggerDeployOptions {
  /** The deploy hook URL string, defaults to `process.env.CLOUDFLARE_DEPLOY_HOOK_URL`. */
  hookUrl?: string | undefined;
  /** Injectable fetch implementation (for testing). Defaults to global fetch. */
  fetchImpl?: typeof fetch | undefined;
  /** Injectable log output stream. Defaults to console.log. */
  log?: (message: string) => void;
  /** Injectable error output stream. Defaults to console.error. */
  error?: (message: string) => void;
}

export interface TriggerDeployResult {
  success: boolean;
  statusCode?: number | undefined;
  errorMessage?: string | undefined;
}

export interface UrlValidationResult {
  url?: URL | undefined;
  error?: string | undefined;
}

export function maskDeployHookUrl(url: URL): string;

export function validateDeployHookUrl(rawUrl: string | undefined): UrlValidationResult;

export function triggerCloudflareDeploy(
  options?: TriggerDeployOptions,
): Promise<TriggerDeployResult>;
