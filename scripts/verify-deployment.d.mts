/**
 * Type declarations for scripts/verify-deployment.mjs.
 */

export interface DeploymentCheck {
  ok: boolean;
  label: string;
  detail: string;
}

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

export type FetchLike = (
  input: string,
  init?: { redirect?: 'follow' | 'error' | 'manual' },
) => Promise<FetchedResponse>;

export interface DeploymentCheckOptions {
  url: string;
  expectedIndexSha256?: string | undefined;
  attempts?: number | undefined;
  delayMs?: number | undefined;
  fetchImpl?: FetchLike | undefined;
  headers?: Readonly<Record<string, string>> | undefined;
  engineFiles?: ReadonlyArray<EngineFile> | undefined;
  log?: ((message: string) => void) | undefined;
}

export interface DeploymentCheckResult {
  checks: DeploymentCheck[];
  ok: boolean;
}

export const REQUIRED_HEADERS: Readonly<Record<string, string>>;

export const ENGINE_FILES: ReadonlyArray<EngineFile>;

export function sleep(delayMs: number): Promise<void>;

export function sha256Hex(value: string | Uint8Array): string;

export function extractAssetUrls(html: string): string[];

export function runDeploymentChecks(
  options: DeploymentCheckOptions,
): Promise<DeploymentCheckResult>;

export function buildDeploymentSummary(result: {
  url: string;
  checks: readonly DeploymentCheck[];
  ok: boolean;
}): string;

export function main(
  argv?: readonly string[],
  env?: Record<string, string | undefined>,
): Promise<number>;
