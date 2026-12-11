/**
 * Reads a process identity from a small cache, refreshing it when the PID or the
 * identity recorded by the current lock owner changes.
 *
 * A PID may be reused before the periodic refresh interval expires. Including the
 * lock owner's identity in the cache key ensures that a successor's owner record
 * cannot be compared against the previous process's cached identity.
 *
 * @param {{ pid: number | null, ownerIdentity: string | null, checkedAt: number, identity: string | null }} cache
 * @param {number} pid
 * @param {string} ownerIdentity
 * @param {number} now
 * @param {number} intervalMs
 * @param {(pid: number) => string | null} readIdentity
 * @returns {string | null}
 */
export function cachedProcessIdentity(cache, pid, ownerIdentity, now, intervalMs, readIdentity) {
  if (
    cache.pid !== pid ||
    cache.ownerIdentity !== ownerIdentity ||
    now - cache.checkedAt >= intervalMs
  ) {
    cache.pid = pid;
    cache.ownerIdentity = ownerIdentity;
    cache.checkedAt = now;
    cache.identity = readIdentity(pid);
  }
  return cache.identity;
}
