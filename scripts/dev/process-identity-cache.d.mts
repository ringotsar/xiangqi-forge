export interface ProcessIdentityCache {
  pid: number | null;
  ownerIdentity: string | null;
  checkedAt: number;
  identity: string | null;
}

export function cachedProcessIdentity(
  cache: ProcessIdentityCache,
  pid: number,
  ownerIdentity: string,
  now: number,
  intervalMs: number,
  readIdentity: (pid: number) => string | null,
): string | null;
