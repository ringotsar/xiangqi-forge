/**
 * Cross-platform development server service manager.
 *
 * Uses `systemd --user` on Linux when `systemctl` is executable, and falls back
 * to a detached background process with manifest/PID/log tracking on Windows,
 * macOS, and Linux environments without systemd.
 */
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import {
  accessSync,
  constants,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cachedProcessIdentity } from './process-identity-cache.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const id = createHash('sha256').update(root).digest('hex').slice(0, 16);
const serviceName = `xiangqi-forge-dev-${id}`;
const marker = '# Managed by Xiangqi Forge scripts/dev/server.mjs';

/**
 * Returns the first executable file matching `command` in `PATH`, or `null`.
 * Using an explicit file path avoids relying on shell PATH resolution when invoking binaries.
 */
function resolveExecutableInPath(command) {
  const pathEnv = process.env.PATH || '';
  for (const directory of pathEnv.split(path.delimiter)) {
    if (!directory) continue;
    const candidate = path.join(directory, command);
    try {
      if (statSync(candidate).isFile()) {
        accessSync(candidate, constants.X_OK);
        return candidate;
      }
    } catch {
      // Missing or inaccessible candidates do not select systemd.
    }
  }
  return null;
}

/** Selects `systemd` on Linux when `systemctl` is available, otherwise `detached`. */
function resolveBackend() {
  const override = process.env.XIANGQI_DEV_SERVICE_BACKEND;
  if (override === 'systemd' || override === 'detached') return override;
  if (process.platform === 'linux' && resolveExecutableInPath('systemctl')) return 'systemd';
  return 'detached';
}

// --- Linux systemd --user backend ---

const unit = `${serviceName}.service`;
const systemdConfigHome = process.env.XDG_CONFIG_HOME || path.join(homedir(), '.config');
const unitPath = path.join(systemdConfigHome, 'systemd', 'user', unit);

/** Quotes and escapes a value for a systemd unit directive. */
function systemdQuote(value, exec = false) {
  if (/[\r\n]/.test(value)) throw new Error('Paths containing newlines are not supported.');
  const escaped = value
    .replaceAll('\\', String.raw`\\`)
    .replaceAll('"', String.raw`\"`)
    .replaceAll('%', '%%');
  return `"${exec ? escaped.replaceAll('$', '$$') : escaped}"`;
}

/** Escapes a path for a non-command systemd unit directive. */
function systemdPath(value) {
  if (/[\r\n]/.test(value)) throw new Error('Paths containing newlines are not supported.');
  return value.replaceAll('%', '%%');
}

/** Runs `systemctl --user` with the supplied arguments. */
function systemctl(...args) {
  const systemctlPath = resolveExecutableInPath('systemctl') ?? '/usr/bin/systemctl';
  execFileSync(systemctlPath, ['--user', ...args], { stdio: 'inherit' });
}

/** Refuses to modify a systemd unit that this script does not own. */
function assertManagedSystemd() {
  if (existsSync(unitPath) && !readFileSync(unitPath, 'utf8').startsWith(`${marker}\n`)) {
    throw new Error(`Refusing to overwrite or remove an unmanaged service: ${unitPath}`);
  }
}

/** Writes the managed systemd user unit and reloads the user daemon. */
function installSystemd() {
  if (!process.versions.bun) throw new Error('Run the installer with Bun.');
  assertManagedSystemd();
  mkdirSync(path.dirname(unitPath), { recursive: true });
  const content = `${marker}
[Unit]
Description=Xiangqi Forge development server

[Service]
Type=simple
WorkingDirectory=${systemdPath(root)}
ExecStart=${systemdQuote(process.execPath, true)} run dev
Restart=on-failure
`;
  writeFileAtomic(unitPath, content, 0o644);
  systemctl('daemon-reload');
  console.log(`Installed ${unit}. Start it by opening the workspace or running:`);
  console.log('bun scripts/dev/server.mjs start');
}

/** Stops and removes the managed systemd user unit. */
function removeSystemd() {
  assertManagedSystemd();
  if (!existsSync(unitPath)) throw new Error(`Service is not installed: ${unitPath}`);
  systemctl('stop', unit);
  unlinkSync(unitPath);
  systemctl('daemon-reload');
  console.log(`Removed ${unit}.`);
}

/** Starts the previously installed systemd user unit. */
function startSystemd() {
  if (!existsSync(unitPath)) {
    throw new Error('Service is not installed. Run: bun run dev:service:install');
  }
  assertManagedSystemd();
  systemctl('start', unit);
}

// --- Portable detached-process backend (Windows, macOS, Linux fallback) ---

/** Resolves the per-user directory used for portable service state. */
function getPortableStateDir() {
  if (process.env.XDG_CONFIG_HOME) {
    return path.join(process.env.XDG_CONFIG_HOME, 'xiangqi-forge', 'dev-service');
  }
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(homedir(), 'AppData', 'Local');
    return path.join(localAppData, 'xiangqi-forge', 'dev-service');
  }
  if (process.platform === 'darwin') {
    return path.join(homedir(), 'Library', 'Application Support', 'xiangqi-forge', 'dev-service');
  }
  return path.join(homedir(), '.config', 'xiangqi-forge', 'dev-service');
}

const portableStateDir = getPortableStateDir();
const portableServicePath = path.join(portableStateDir, `${serviceName}.json`);
const portablePidPath = path.join(portableStateDir, `${serviceName}.pid`);
const portableLogPath = path.join(portableStateDir, `${serviceName}.log`);

/** Reads and validates the portable manifest, returning `null` when absent. */
function readPortableManifest() {
  if (!existsSync(portableServicePath)) return null;
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(portableServicePath, 'utf8'));
  } catch {
    throw new Error(`Refusing to overwrite or remove an unmanaged service: ${portableServicePath}`);
  }
  if (!parsed || typeof parsed !== 'object' || parsed.managedBy !== marker) {
    throw new Error(`Refusing to overwrite or remove an unmanaged service: ${portableServicePath}`);
  }
  return parsed;
}

/** Returns the Windows system root used to locate system tools. */
function getWindowsRoot() {
  return process.env.SystemRoot || String.raw`C:\Windows`;
}

/**
 * Returns a stable, OS-specific creation identity for `pid`, or `null` if unavailable.
 * A PID alone can be reused after a crash or reboot; fail closed if creation time is unknown.
 */
function processIdentity(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return null;
  try {
    if (process.platform === 'linux') {
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
      const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
      const bootId = readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();
      return `${bootId}:${fields[19]}`;
    }
    if (process.platform === 'darwin') {
      return (
        execFileSync('/bin/ps', ['-p', String(pid), '-o', 'lstart='], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim() || null
      );
    }
    if (process.platform === 'win32') {
      const powershell = path.join(
        getWindowsRoot(),
        'System32',
        'WindowsPowerShell',
        'v1.0',
        'powershell.exe',
      );
      return (
        execFileSync(
          powershell,
          [
            '-NoProfile',
            '-NonInteractive',
            '-Command',
            `$p = Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if ($p) { $p.StartTime.ToUniversalTime().ToString('o') }`,
          ],
          { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
        ).trim() || null
      );
    }
  } catch {
    return null;
  }
  return null;
}

/** Reports whether `pid` is a zombie on platforms that expose that state. */
function isZombie(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  if (process.platform === 'linux') {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
      return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[0] === 'Z';
    } catch {
      return false;
    }
  }
  if (process.platform === 'darwin') {
    try {
      const state = execFileSync('/bin/ps', ['-p', String(pid), '-o', 'state='], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      return state.startsWith('Z');
    } catch {
      return false;
    }
  }
  return false;
}

/** Validates the PID record and returns it only for the recorded process identity. */
function readRunningProcess() {
  if (!existsSync(portablePidPath)) return null;
  let record;
  try {
    record = JSON.parse(readFileSync(portablePidPath, 'utf8'));
  } catch {
    throw new Error(
      `Cannot verify legacy or invalid PID file: ${portablePidPath}. Inspect it before removing it manually.`,
    );
  }
  if (
    !Number.isSafeInteger(record?.pid) ||
    record.pid <= 0 ||
    typeof record.identity !== 'string' ||
    !record.identity
  ) {
    throw new Error(
      `Cannot verify legacy or invalid PID file: ${portablePidPath}. Inspect it before removing it manually.`,
    );
  }
  const identity = processIdentity(record.pid);
  if (identity === record.identity) {
    if (!isZombie(record.pid)) return record;
    // On Linux the zombie still reserves its PID and process group, so checking
    // remaining group members here cannot accidentally target a reused group ID.
    assertNoRemainingGroup(record);
    return null;
  }
  // If the leader has disappeared, do not probe its old process-group ID: that ID
  // may already have been reused by an unrelated process group.
  // If a process exists but its identity cannot be determined, fail closed.
  if (identity === null) {
    try {
      process.kill(record.pid, 0);
    } catch (error) {
      if (error?.code === 'ESRCH') return null;
    }
    throw new Error(`Cannot verify process ${record.pid}; retaining ${portablePidPath}.`);
  }
  return null;
}

/** Waits asynchronously so queued termination signals can run between bounded retries. */
function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Checks whether the recorded process has stopped or its PID has been reused. */
function processStopped(record) {
  const identity = processIdentity(record.pid);
  if (identity !== null) {
    if (identity !== record.identity) return true;
    return isZombie(record.pid);
  }
  try {
    process.kill(record.pid, 0);
    return false;
  } catch (error) {
    return error?.code === 'ESRCH';
  }
}

/** Checks whether a `/proc` entry is a live member of process group `pid`. */
function isProcEntryInGroup(entry, pid) {
  if (!/^\d+$/.test(entry)) return false;
  try {
    const stat = readFileSync(`/proc/${entry}/stat`, 'utf8');
    const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    return Number(fields[2]) === pid && fields[0] !== 'Z' && fields[0] !== 'X';
  } catch (error) {
    if (error?.code !== 'ENOENT' && error?.code !== 'ESRCH') throw error;
    return false;
  }
}

/** Scans `/proc` for a live process in the specified process group. */
function linuxGroupAlive(pid) {
  for (const entry of readdirSync('/proc')) {
    if (isProcEntryInGroup(entry, pid)) return true;
  }
  return false;
}

/**
 * Checks whether any member of the detached process group `pid` is still alive.
 * Never call this after losing the leader's identity, because a reused PGID could
 * belong to an unrelated service.
 */
function groupAlive(pid) {
  if (process.platform === 'win32') return false;
  if (process.platform === 'linux') return linuxGroupAlive(pid);
  try {
    process.kill(-pid, 0);
    return true;
  } catch (error) {
    if (error?.code === 'ESRCH') return false;
    // EPERM means the group exists but is not signalable by this user. Treat it as
    // alive so remove retains its tracking files rather than claiming success.
    if (error?.code === 'EPERM') return true;
    throw error;
  }
}

/** Throws if any live process remains in the recorded process group. */
function assertNoRemainingGroup(record) {
  if (groupAlive(record.pid)) {
    throw new Error(`Process group ${record.pid} still exists; retaining service files for inspection.`);
  }
}

/** Sends a termination signal to the process tree rooted at `pid`. */
function killProcessTree(pid) {
  if (process.platform === 'win32') {
    const taskkill = path.join(getWindowsRoot(), 'System32', 'taskkill.exe');
    try {
      execFileSync(taskkill, ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      // Fallback for restricted Windows environments where taskkill is unavailable.
      process.kill(pid);
    }
    return;
  }
  process.kill(-pid, 'SIGTERM');
}

/** Uses signal zero to determine whether a process ID currently exists. */
function isPidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code !== 'ESRCH';
  }
}

let uniqueSequence = 0;

/** Creates a per-process unique suffix for temporary files and ownership tokens. */
function nextUniqueSuffix() {
  uniqueSequence += 1;
  return `${process.pid}-${Date.now()}-${process.hrtime.bigint()}-${uniqueSequence}`;
}

/** Writes a temporary file and renames it into place to avoid partial state files. */
function writeFileAtomic(filePath, content, mode = 0o600) {
  const tempPath = `${filePath}.${nextUniqueSuffix()}.tmp`;
  try {
    writeFileSync(tempPath, content, { mode });
    renameSync(tempPath, filePath);
  } catch (error) {
    try {
      rmSync(tempPath, { force: true });
    } catch {
      // Best-effort temp cleanup.
    }
    throw error;
  }
}

/** Stops a launch whose process identity cannot be verified, retaining evidence if needed. */
async function terminateUnverifiedLaunch(pid) {
  try {
    killProcessTree(pid);
  } catch {
    // Confirm actual exit below before deciding whether tracking must be kept.
  }
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    if ((!isPidAlive(pid) || isZombie(pid)) && !groupAlive(pid)) return;
    await pause(50);
  }
  try {
    writeFileAtomic(portablePidPath, `${JSON.stringify({ pid, unverified: true })}\n`, 0o600);
  } catch {
    // Best effort: still surface the unstopped PID in the error below.
  }
  throw new Error(
    `Cannot verify the started process identity and failed to stop PID ${pid}; inspect ${portablePidPath}.`,
  );
}

/** Stops the recorded process tree and verifies termination before returning. */
async function stopProcess(record) {
  if (processIdentity(record.pid) !== record.identity) {
    throw new Error(`Cannot verify process ${record.pid}; retaining service files.`);
  }
  try {
    killProcessTree(record.pid);
  } catch (error) {
    if (!processStopped(record) || groupAlive(record.pid)) {
      throw new Error(`Failed to stop process ${record.pid}; retaining service files.`, {
        cause: error,
      });
    }
  }
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    if (processStopped(record) && !groupAlive(record.pid)) return;
    // Windows identity checks invoke PowerShell; poll less frequently to keep
    // shutdown bounded without repeatedly spawning PowerShell every 50 ms.
    await pause(250);
  }
  throw new Error(`Process ${record.pid} did not stop; retaining service files.`);
}

const DEFAULT_LOCK_TIMEOUT_MS = 15000;
const LOCK_MISSING_OWNER_GRACE_MS = 2000;
const IDENTITY_CHECK_INTERVAL_MS = 500;

/**
 * Resolves the positive lock-wait override or falls back to the default timeout.
 * Invalid values fail explicitly instead of silently falling back, matching how
 * `resolveDevArgs` reports a malformed `XIANGQI_DEV_SERVICE_ARGS`.
 */
function resolveLockTimeoutMs() {
  const raw = process.env.XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS;
  if (!raw) return DEFAULT_LOCK_TIMEOUT_MS;
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(
      'XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS must be a positive integer number of milliseconds.',
    );
  }
  return parsed;
}

/** Determines whether lock metadata identifies an exited, replaced, or aged owner. */
function isLockOwnerDead(lockDir, ownerPath, now, getSelfIdentity, identityCache) {
  let rawOwner;
  try {
    rawOwner = readFileSync(ownerPath, 'utf8');
  } catch (error) {
    if (error?.code !== 'ENOENT') return false;
    try {
      const lockStat = statSync(lockDir);
      // Allow a brief grace period for a new lock holder to write owner.json;
      // anything older is either a crash mid-acquire or a legacy empty lock dir.
      return now - lockStat.mtimeMs >= LOCK_MISSING_OWNER_GRACE_MS;
    } catch {
      return false;
    }
  }

  let owner;
  try {
    owner = JSON.parse(rawOwner);
  } catch {
    try {
      const ownerStat = statSync(ownerPath);
      return now - ownerStat.mtimeMs >= LOCK_MISSING_OWNER_GRACE_MS;
    } catch {
      return false;
    }
  }

  if (!Number.isSafeInteger(owner?.pid) || owner.pid <= 0) {
    try {
      const ownerStat = statSync(ownerPath);
      return now - ownerStat.mtimeMs >= LOCK_MISSING_OWNER_GRACE_MS;
    } catch {
      return false;
    }
  }

  if (typeof owner.identity !== 'string' || !owner.identity) {
    // A missing or invalid identity cannot prove the owner is dead or alive,
    // whether the recorded PID is our own or someone else's. Apply the same
    // grace period used for an empty lock directory instead of refusing (or
    // deciding) forever: after the grace period the record is treated as stale.
    try {
      const ownerStat = statSync(ownerPath);
      return now - ownerStat.mtimeMs >= LOCK_MISSING_OWNER_GRACE_MS;
    } catch {
      return false;
    }
  }

  if (owner.pid === process.pid) {
    // The current process cannot already hold this lock; the PID was reused.
    const selfIdentity = getSelfIdentity();
    return !selfIdentity || owner.identity !== selfIdentity;
  }

  if (!isPidAlive(owner.pid) || isZombie(owner.pid)) return true;

  const identity = cachedProcessIdentity(
    identityCache,
    owner.pid,
    owner.identity,
    now,
    IDENTITY_CHECK_INTERVAL_MS,
    processIdentity,
  );
  if (identity !== null && identity !== owner.identity) return true;

  return false;
}

/** Renames and best-effort removes a lock directory already identified as stale. */
function tryReclaimStaleLock(lockDir) {
  const stalePath = `${lockDir}.stale.${nextUniqueSuffix()}`;
  try {
    // Atomic rename ensures two concurrent waiters cannot delete each other's newly acquired lock.
    renameSync(lockDir, stalePath);
  } catch (error) {
    if (error?.code === 'ENOENT') return true;
    if (error?.code === 'EPERM' || error?.code === 'EACCES' || error?.code === 'EBUSY') {
      return false;
    }
    throw error;
  }
  try {
    rmSync(stalePath, { recursive: true, force: true });
  } catch {
    // Best-effort cleanup of the renamed stale directory.
  }
  return true;
}

/** Creates a lock directory and atomically writes its process ownership record. */
function acquireLockWithOwner(lockDir, ownerPath, token, identity) {
  mkdirSync(lockDir);
  try {
    writeFileAtomic(
      ownerPath,
      `${JSON.stringify({ pid: process.pid, identity, token, acquiredAt: Date.now() })}\n`,
      0o600,
    );
  } catch (error) {
    try {
      rmSync(lockDir, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup.
    }
    throw error;
  }
}

/** Removes a lock only when its current owner record contains the given token. */
function releaseOwnedLock(lockDir, ownerPath, token) {
  try {
    const currentOwner = JSON.parse(readFileSync(ownerPath, 'utf8'));
    if (currentOwner?.token !== token) return;
  } catch {
    return;
  }
  const releasingPath = `${lockDir}.releasing.${token}`;
  try {
    renameSync(lockDir, releasingPath);
  } catch (error) {
    // Common on Windows when a third party briefly reads owner.json (EBUSY/EPERM).
    // Report it instead of swallowing it: a leftover primary lock is reclaimed
    // automatically after this process exits, while a leftover control lock
    // needs manual removal after verifying no command is running.
    console.warn(
      `Could not rename ${lockDir} while releasing it: ${error?.message ?? error}. ` +
        'If the directory persists, verify no command is running before removing it manually.',
    );
    return;
  }
  try {
    rmSync(releasingPath, { recursive: true, force: true });
  } catch {
    // Best-effort cleanup; an inert *.releasing.* directory needs no owner check.
    // Primary locks can be reclaimed automatically; an abandoned control lock
    // requires manual removal after verifying no command is active.
  }
}

/**
 * Runs `fn` while holding the control lock, or reports contention without changing it.
 * Abandoned control locks fail closed because reclaiming them is not atomic with acquisition.
 */
function tryWithControlLock(controlDir, identity, fn) {
  const controlOwnerPath = path.join(controlDir, 'owner.json');
  const controlToken = createLockToken();
  try {
    acquireLockWithOwner(controlDir, controlOwnerPath, controlToken, identity);
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error;
    return { acquired: false, value: undefined };
  }

  try {
    return { acquired: true, value: fn() };
  } finally {
    releaseOwnedLock(controlDir, controlOwnerPath, controlToken);
  }
}

/** Retries control-lock acquisition until the callback runs or the timeout expires. */
async function withControlLock(controlDir, timeoutMs, identity, fn) {
  const deadline = Date.now() + timeoutMs;
  while (true) {
    const attempt = tryWithControlLock(controlDir, identity, fn);
    if (attempt.acquired) return attempt.value;
    if (Date.now() >= deadline) {
      throw new Error(
        `Service lock is busy: ${controlDir}. If no command is running, remove it manually.`,
      );
    }
    await pause(50);
  }
}

/** Creates a unique ownership token for a lock directory. */
function createLockToken() {
  return nextUniqueSuffix();
}

/**
 * Runs a service action under the portable per-checkout lock.
 * Primary-lock transitions are serialized by a control lock that is never auto-reclaimed.
 */
async function withPortableLock(operation) {
  mkdirSync(portableStateDir, { recursive: true, mode: 0o700 });
  const lock = path.join(portableStateDir, `${serviceName}.lock`);
  const controlLock = path.join(portableStateDir, `${serviceName}.control.lock`);
  const ownerPath = path.join(lock, 'owner.json');
  const lockToken = createLockToken();
  const selfIdentity = processIdentity(process.pid);
  if (!selfIdentity) {
    // Deliberately fail closed for every portable action, install and remove
    // included: an owner record without a verifiable identity cannot be told
    // apart from a reused PID, which would let another command steal a live
    // lock. On Windows this costs one PowerShell invocation per command.
    throw new Error('Cannot verify the current process identity; refusing to acquire service locks.');
  }
  const lockIdentityCache = { pid: null, ownerIdentity: null, checkedAt: 0, identity: null };
  const timeoutMs = resolveLockTimeoutMs();
  const deadline = Date.now() + timeoutMs;

  let terminationSignal;
  const signals = process.platform === 'win32' ? ['SIGINT', 'SIGTERM'] : ['SIGINT', 'SIGTERM', 'SIGHUP'];
  const signalHandlers = signals.map((signal) => {
    const handler = () => {
      // Finish the action's state/tracking writes and lock cleanup before exiting.
      terminationSignal = signal;
      if (signal === 'SIGINT') {
        process.exitCode = 130;
      } else if (signal === 'SIGHUP') {
        process.exitCode = 129;
      } else {
        process.exitCode = 143;
      }
    };
    process.on(signal, handler);
    return [signal, handler];
  });

  const releaseLock = async () => {
    try {
      // Check the token and rename the lock while recovery is excluded. Waiting
      // uses the same resolved timeout as acquisition so the override applies
      // consistently to both phases.
      await withControlLock(controlLock, timeoutMs, selfIdentity, () => {
        releaseOwnedLock(lock, ownerPath, lockToken);
      });
    } catch (error) {
      // Releasing the primary lock without the control lock can race with recovery.
      // Leave it for automatic stale-owner recovery after this process exits, but
      // never fail silently: an operator should know the lock was not released.
      console.warn(
        `Could not release ${lock} under ${controlLock}: ${error?.message ?? error}. ` +
          'If the control lock persists, verify no command is running before removing it manually.',
      );
    }
  };

  let ownsPrimaryLock = false;
  let primaryBlockedAttempts = 0;
  let controlBlockedAttempts = 0;
  try {
    while (true) {
      if (terminationSignal) return;
      // Perform each primary-lock state transition while holding the control lock.
      const attempt = tryWithControlLock(controlLock, selfIdentity, () => {
        try {
          acquireLockWithOwner(lock, ownerPath, lockToken, selfIdentity);
          return true;
        } catch (error) {
          if (error?.code !== 'EEXIST') throw error;
        }
        if (!isLockOwnerDead(lock, ownerPath, Date.now(), () => selfIdentity, lockIdentityCache)) {
          return false;
        }
        if (!tryReclaimStaleLock(lock)) return false;
        try {
          acquireLockWithOwner(lock, ownerPath, lockToken, selfIdentity);
          return true;
        } catch (acquireError) {
          if (acquireError?.code !== 'EEXIST') throw acquireError;
          return false;
        }
      });

      if (attempt.acquired && attempt.value) {
        ownsPrimaryLock = true;
        break;
      }

      // Count every blocked cycle so a timeout is attributed to the lock that
      // actually held up the command, not merely the state of the final cycle.
      if (attempt.acquired) primaryBlockedAttempts += 1;
      else controlBlockedAttempts += 1;

      if (Date.now() >= deadline) {
        const blockedLock =
          controlBlockedAttempts > primaryBlockedAttempts ? controlLock : lock;
        throw new Error(
          `Service lock is busy: ${blockedLock}. If no command is running, remove it manually.`,
        );
      }
      await pause(50);
    }

    await operation();
  } finally {
    if (ownsPrimaryLock) await releaseLock();
    // Give queued OS signal callbacks a chance to run before removing handlers.
    await pause(0);
    for (const [signal, handler] of signalHandlers) {
      process.off(signal, handler);
    }
  }
}

/** Writes the managed service manifest for the detached-process backend. */
function installPortable() {
  if (!process.versions.bun) throw new Error('Run the installer with Bun.');
  readPortableManifest();
  mkdirSync(portableStateDir, { recursive: true, mode: 0o700 });
  const manifest = {
    managedBy: marker,
    root,
    execPath: process.execPath,
  };
  writeFileAtomic(portableServicePath, `${JSON.stringify(manifest, null, 2)}\n`, 0o600);
  console.log(`Installed ${serviceName}. Start it by opening the workspace or running:`);
  console.log('bun scripts/dev/server.mjs start');
}

/** Parses optional JSON-array launch arguments, defaulting to `bun run dev`. */
function resolveDevArgs() {
  if (!process.env.XIANGQI_DEV_SERVICE_ARGS) return ['run', 'dev'];
  let parsed;
  try {
    parsed = JSON.parse(process.env.XIANGQI_DEV_SERVICE_ARGS);
  } catch {
    throw new Error('XIANGQI_DEV_SERVICE_ARGS must be a JSON array of strings.');
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      // Only pass strings to the detached process's argument list.
      (arg) => typeof arg === 'string',
    )
  ) {
    throw new Error('XIANGQI_DEV_SERVICE_ARGS must be a JSON array of strings.');
  }
  return parsed;
}

/** Atomically records a launched process and terminates it if tracking cannot be saved. */
function writePidRecord(pid, identity) {
  try {
    writeFileAtomic(portablePidPath, `${JSON.stringify({ pid, identity })}\n`, 0o600);
  } catch (error) {
    if (processIdentity(pid) === identity && !isZombie(pid)) {
      try {
        killProcessTree(pid);
      } catch {
        // The child may already have exited.
      }
    }
    throw error;
  }
}

/** Starts the detached server unless a verified instance is already running. */
async function startPortable() {
  const manifest = readPortableManifest();
  if (!manifest) {
    throw new Error('Service is not installed. Run: bun run dev:service:install');
  }
  const runningProcess = readRunningProcess();
  if (runningProcess !== null) {
    console.log(`Service ${serviceName} is already running (PID ${runningProcess.pid}).`);
    return;
  }
  const execPath =
    typeof manifest.execPath === 'string' && manifest.execPath
      ? manifest.execPath
      : process.execPath;
  const devArgs = resolveDevArgs();
  mkdirSync(portableStateDir, { recursive: true, mode: 0o700 });
  // Keep the current run's output without allowing repeated starts to grow the log forever.
  const logFd = openSync(portableLogPath, 'w');
  try {
    const child = spawn(execPath, devArgs, {
      cwd: root,
      detached: true,
      windowsHide: true,
      stdio: ['ignore', logFd, logFd],
    });
    if (!child.pid) throw new Error('Failed to start the development server.');
    const identity = processIdentity(child.pid);
    if (!identity || isZombie(child.pid)) {
      await terminateUnverifiedLaunch(child.pid);
      throw new Error('Cannot verify the started process identity.');
    }
    // Catch a command that exits during process creation (for example, an invalid
    // executable) before reporting a successful start or writing stale tracking.
    await pause(50);
    if (processIdentity(child.pid) !== identity || isZombie(child.pid)) {
      throw new Error('The development server exited immediately after launch.');
    }
    writePidRecord(child.pid, identity);
    child.unref();
    console.log(`Started ${serviceName} (PID ${child.pid}). Logs: ${portableLogPath}`);
  } finally {
    closeSync(logFd);
  }
}

/** Stops the verified service and removes its portable state files. */
async function removePortable() {
  const manifest = readPortableManifest();
  if (!manifest) throw new Error(`Service is not installed: ${portableServicePath}`);
  const runningProcess = readRunningProcess();
  if (runningProcess !== null) await stopProcess(runningProcess);
  for (const file of [portablePidPath, portableLogPath, portableServicePath]) {
    if (existsSync(file)) unlinkSync(file);
  }
  console.log(`Removed ${serviceName}.`);
}

// --- CLI dispatch ---

const backend = resolveBackend();
const action = process.argv[2];

const handlers =
  backend === 'systemd'
    ? { install: installSystemd, start: startSystemd, remove: removeSystemd }
    : { install: installPortable, start: startPortable, remove: removePortable };

if (action === 'install' || action === 'start' || action === 'remove') {
  if (backend === 'detached') await withPortableLock(handlers[action]);
  else handlers[action]();
} else {
  throw new Error('Usage: bun scripts/dev/server.mjs <install|start|remove>');
}
