/**
 * Cross-platform tests for `scripts/dev/server.mjs`, covering the Linux
 * `systemd --user` backend (via a mocked `systemctl`) and the portable
 * detached-process backend across Windows, macOS, and Linux.
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { cachedProcessIdentity } from '../../scripts/dev/process-identity-cache.mjs';
import { resolveExecutable, windowsSystemExecutable } from '../../.github/ci/resolve-executable';
import { afterEach, describe, expect, it } from 'bun:test';

const root = process.cwd();
const script = path.join(root, 'scripts/dev/server.mjs');
const temporaryDirectories: string[] = [];
const spawnedPids: number[] = [];

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

afterEach(() => {
  for (const pid of spawnedPids.splice(0)) {
    try {
      if (process.platform === 'win32') {
        execFileSync(windowsSystemExecutable('taskkill.exe'), ['/PID', String(pid), '/T', '/F'], {
          stdio: 'ignore',
        });
      } else {
        try {
          process.kill(-pid, 'SIGKILL');
        } catch {
          process.kill(pid, 'SIGKILL');
        }
      }
    } catch {
      // Process already exited.
    }
  }
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function systemdFixture() {
  const directory = mkdtempSync(path.join(tmpdir(), 'xiangqi-service-'));
  temporaryDirectories.push(directory);
  const bin = path.join(directory, 'bin');
  const config = path.join(directory, 'config');
  const log = path.join(directory, 'systemctl.log');
  mkdirSync(bin);
  writeFileSync(path.join(bin, 'systemctl'), '#!/bin/sh\nprintf "%s\\n" "$*" >> "$TEST_LOG"\n', {
    mode: 0o755,
  });
  const env = {
    ...process.env,
    PATH: `${bin}${path.delimiter}${process.env.PATH ?? ''}`,
    XDG_CONFIG_HOME: config,
    TEST_LOG: log,
  };
  const run = (action: string) =>
    execFileSync(process.execPath, [script, action], { env, encoding: 'utf8' });
  return { config, env, log, run };
}

function portableFixture() {
  const directory = mkdtempSync(path.join(tmpdir(), 'xiangqi-portable-service-'));
  temporaryDirectories.push(directory);
  const config = path.join(directory, 'config');
  const stateDir = path.join(config, 'xiangqi-forge', 'dev-service');
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    XDG_CONFIG_HOME: config,
    XIANGQI_DEV_SERVICE_BACKEND: 'detached',
    XIANGQI_DEV_SERVICE_ARGS: JSON.stringify(['-e', 'setInterval(() => {}, 1000)']),
  };
  const run = (action: string) =>
    execFileSync(process.execPath, [script, action], { env, encoding: 'utf8' });
  return { stateDir, env, run };
}

/**
 * Mirrors `processIdentity` from `scripts/dev/server.mjs` so fixtures can write
 * owner records that the server itself accepts as live.
 */
function processIdentityOf(pid: number): string | null {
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
        process.env.SystemRoot || 'C:\\Windows',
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

interface LockWatcher {
  /** Resolves with the first observed `owner.json`, or throws when none appeared. */
  observe: () => Promise<Record<string, unknown>>;
}

/**
 * Watches `lockDir/owner.json` from a dedicated child process.
 *
 * The lock directory only exists while an action runs, so polling from the test
 * process can miss it when CI preempts the test for longer than the action
 * lasts. The watcher reports readiness first, guaranteeing it is already
 * polling before the command under test starts.
 */
function startLockWatcher(lockDir: string, timeoutMs = 15000): Promise<LockWatcher> {
  const directory = mkdtempSync(path.join(tmpdir(), 'xiangqi-lock-watcher-'));
  temporaryDirectories.push(directory);
  const readyFile = path.join(directory, 'ready');
  const observationFile = path.join(directory, 'observation.json');
  const watcherScript = path.join(directory, 'watcher.cjs');
  writeFileSync(
    watcherScript,
    `
const fs = require('node:fs');
const path = require('node:path');
const [lockDir, readyFile, observationFile, timeoutMs] = process.argv.slice(2);
fs.writeFileSync(readyFile, 'ready');
const deadline = Date.now() + Number(timeoutMs);
function attempt() {
  try {
    fs.writeFileSync(observationFile, fs.readFileSync(path.join(lockDir, 'owner.json'), 'utf8'));
    process.exit(0);
  } catch {
    if (Date.now() >= deadline) process.exit(1);
    setTimeout(attempt, 1);
  }
}
attempt();
`,
  );
  const watcher = spawn(
    process.execPath,
    [watcherScript, lockDir, readyFile, observationFile, String(timeoutMs)],
    { stdio: 'ignore' },
  );
  if (watcher.pid) spawnedPids.push(watcher.pid);
  const closed = new Promise<number | null>((resolve, reject) => {
    watcher.on('error', reject);
    watcher.on('close', resolve);
  });
  return (async () => {
    await expect.poll(() => existsSync(readyFile), { timeout: 10000 }).toBe(true);
    return {
      observe: async () => {
        const code = await closed;
        if (code !== 0 || !existsSync(observationFile)) {
          throw new Error(
            `Lock watcher did not observe ${path.join(lockDir, 'owner.json')} (exit ${code}).`,
          );
        }
        return JSON.parse(readFileSync(observationFile, 'utf8')) as Record<string, unknown>;
      },
    };
  })();
}

describe('development service', () => {
  it('refreshes the cached process identity when the lock owner identity changes', () => {
    const cache = { pid: null, ownerIdentity: null, checkedAt: 0, identity: null };
    const identities = ['boot:before-pid-reuse', 'boot:after-pid-reuse'];
    const lookedUpPids: number[] = [];
    const readIdentity = (pid: number) => {
      lookedUpPids.push(pid);
      return identities.shift() ?? null;
    };

    expect(
      cachedProcessIdentity(cache, 4242, 'boot:before-pid-reuse', 1000, 500, readIdentity),
    ).toBe('boot:before-pid-reuse');
    expect(
      cachedProcessIdentity(cache, 4242, 'boot:after-pid-reuse', 1100, 500, readIdentity),
    ).toBe('boot:after-pid-reuse');
    expect(
      cachedProcessIdentity(cache, 4242, 'boot:after-pid-reuse', 1200, 500, readIdentity),
    ).toBe('boot:after-pid-reuse');
    expect(lookedUpPids).toEqual([4242, 4242]);
  });

  it('refreshes the cached process identity when the refresh interval expires', () => {
    const cache = { pid: null, ownerIdentity: null, checkedAt: 0, identity: null };
    const identities = ['boot:first-check', 'boot:second-check'];
    const readIdentity = () => identities.shift() ?? null;

    expect(cachedProcessIdentity(cache, 4242, 'owner', 1000, 500, readIdentity)).toBe(
      'boot:first-check',
    );
    // Still within the interval: the cached value is returned without a lookup.
    expect(cachedProcessIdentity(cache, 4242, 'owner', 1400, 500, readIdentity)).toBe(
      'boot:first-check',
    );
    // The interval has expired: a fresh lookup runs even though nothing else changed.
    expect(cachedProcessIdentity(cache, 4242, 'owner', 1500, 500, readIdentity)).toBe(
      'boot:second-check',
    );
    expect(identities).toEqual([]);
  });

  it('refreshes the cached process identity when the PID changes', () => {
    const cache = { pid: null, ownerIdentity: null, checkedAt: 0, identity: null };
    const readIdentity = (pid: number) => `boot:pid-${pid}`;

    expect(cachedProcessIdentity(cache, 4242, 'owner', 1000, 500, readIdentity)).toBe(
      'boot:pid-4242',
    );
    // A different PID must not reuse the previous PID's cached identity.
    expect(cachedProcessIdentity(cache, 4343, 'owner', 1100, 500, readIdentity)).toBe(
      'boot:pid-4343',
    );
    expect(cachedProcessIdentity(cache, 4343, 'owner', 1200, 500, readIdentity)).toBe(
      'boot:pid-4343',
    );
  });

  describe.skipIf(process.platform !== 'linux')('systemd backend (Linux)', () => {
    it('installs, starts and removes a per-checkout service with failure recovery', () => {
      const { config, log, run } = systemdFixture();
      run('install');
      const unitDirectory = path.join(config, 'systemd/user');
      const files = readdirSync(unitDirectory);
      expect(files).toHaveLength(1);
      const unit = files[0];
      expect(unit).toMatch(/^xiangqi-forge-dev-[0-9a-f]{16}\.service$/);
      const content = readFileSync(path.join(unitDirectory, unit), 'utf8');
      expect(content).toContain(`WorkingDirectory=${root.replaceAll('%', '%%')}\n`);
      expect(content).toContain(' run dev\n');
      expect(content).toContain('Restart=on-failure\n');
      expect(content).not.toContain('StartLimit');

      run('start');
      run('remove');
      expect(readdirSync(unitDirectory)).toEqual([]);
      expect(readFileSync(log, 'utf8').trim().split('\n')).toEqual([
        '--user daemon-reload',
        `--user start ${unit}`,
        `--user stop ${unit}`,
        '--user daemon-reload',
      ]);
    });

    it.each(['file', 'directory'])('falls back when systemctl is a non-executable %s', (kind) => {
      const directory = mkdtempSync(path.join(tmpdir(), 'xiangqi-path-'));
      temporaryDirectories.push(directory);
      const candidate = path.join(directory, 'systemctl');
      if (kind === 'file') writeFileSync(candidate, '', { mode: 0o644 });
      else mkdirSync(candidate);
      const env: NodeJS.ProcessEnv = {
        ...process.env,
        PATH: directory,
        XDG_CONFIG_HOME: path.join(directory, 'config'),
      };
      delete env.XIANGQI_DEV_SERVICE_BACKEND;
      const bun = resolveExecutable('bun');
      execFileSync(bun, [script, 'install'], { env });
      expect(existsSync(path.join(directory, 'config', 'xiangqi-forge', 'dev-service'))).toBe(true);
    });

    it('reports a missing service and refuses to replace or remove an unmanaged service', () => {
      const { config, env, run } = systemdFixture();
      const missing = spawnSync(process.execPath, [script, 'start'], { env, encoding: 'utf8' });
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toContain('Service is not installed');

      run('install');
      const unitDirectory = path.join(config, 'systemd/user');
      const unitPath = path.join(unitDirectory, readdirSync(unitDirectory)[0]);
      writeFileSync(unitPath, 'Unmanaged service\n');
      for (const action of ['install', 'start', 'remove']) {
        const result = spawnSync(process.execPath, [script, action], { env, encoding: 'utf8' });
        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain('unmanaged service');
        expect(readFileSync(unitPath, 'utf8')).toBe('Unmanaged service\n');
      }
    });
  });

  describe('portable detached backend (cross-platform)', () => {
    it('installs, starts idempotently, and removes a detached process', async () => {
      const { stateDir, run } = portableFixture();
      run('install');
      const files = readdirSync(stateDir);
      expect(files).toHaveLength(1);
      const manifestFile = files[0];
      expect(manifestFile).toMatch(/^xiangqi-forge-dev-[0-9a-f]{16}\.json$/);
      const manifest = JSON.parse(readFileSync(path.join(stateDir, manifestFile), 'utf8'));
      expect(manifest.root).toBe(root);

      const startOut = run('start');
      const pidFile = manifestFile.replace(/\.json$/, '.pid');
      const pid = JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid;
      spawnedPids.push(pid);
      expect(pid).toBeGreaterThan(0);
      expect(startOut).toContain(`PID ${pid}`);
      expect(isAlive(pid)).toBe(true);

      const secondStartOut = run('start');
      expect(secondStartOut).toContain('already running');
      expect(secondStartOut).toContain(String(pid));

      run('remove');
      expect(existsSync(path.join(stateDir, manifestFile))).toBe(false);
      expect(existsSync(path.join(stateDir, pidFile))).toBe(false);
      expect(readdirSync(stateDir)).toEqual([]);
      await expect.poll(() => isAlive(pid), { timeout: 2000 }).toBe(false);
    }, 30000);

    it.each(['legacy PID', 'invalid JSON'])(
      'refuses to remove tracking for a %s file',
      (format) => {
        const { stateDir, env, run } = portableFixture();
        run('install');
        const manifestFile = readdirSync(stateDir)[0];
        const pidPath = path.join(stateDir, manifestFile.replace(/\.json$/, '.pid'));
        writeFileSync(pidPath, format === 'legacy PID' ? String(process.pid) : '{not-json');
        const result = spawnSync(process.execPath, [script, 'remove'], { env, encoding: 'utf8' });
        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain('Cannot verify legacy or invalid PID file');
        expect(existsSync(pidPath)).toBe(true);
      },
      20000,
    );

    it('rejects invalid arguments and does not record an immediately exiting child', () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      env.XIANGQI_DEV_SERVICE_ARGS = JSON.stringify({ invalid: true });
      const invalidArgs = spawnSync(process.execPath, [script, 'start'], { env, encoding: 'utf8' });
      expect(invalidArgs.status).not.toBe(0);
      expect(invalidArgs.stderr).toContain('must be a JSON array of strings');
      expect(readdirSync(stateDir)).toHaveLength(1);

      env.XIANGQI_DEV_SERVICE_ARGS = JSON.stringify(['-e', 'process.exit(1)']);
      const immediateExit = spawnSync(process.execPath, [script, 'start'], {
        env,
        encoding: 'utf8',
      });
      expect(immediateExit.status).not.toBe(0);
      expect(immediateExit.stderr).toMatch(
        /exited immediately|Cannot verify the started process identity/,
      );
      expect(readdirSync(stateDir).some((file) => file.endsWith('.pid'))).toBe(false);
    }, 20000);

    it('rejects an invalid lock timeout override instead of silently using the default', () => {
      const { env, run } = portableFixture();
      run('install');
      for (const value of ['0', '-5', 'abc']) {
        const result = spawnSync(process.execPath, [script, 'start'], {
          env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: value },
          encoding: 'utf8',
        });
        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain(
          'XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS must be a positive integer',
        );
      }
    }, 20000);

    it('does not signal an unrelated process referenced by a stale PID', () => {
      const { stateDir, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const pidPath = path.join(stateDir, manifestFile.replace(/\.json$/, '.pid'));
      writeFileSync(
        pidPath,
        JSON.stringify({ pid: process.pid, identity: 'not-the-current-identity' }),
      );
      run('remove');
      expect(isAlive(process.pid)).toBe(true);
    }, 20000);

    it('serializes simultaneous starts', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const launch = () =>
        new Promise<{ code: number | null; output: string }>((resolve, reject) => {
          const child = spawn(process.execPath, [script, 'start'], { env });
          let output = '';
          child.stdout.on('data', (data) => {
            output += data;
          });
          child.stderr.on('data', (data) => {
            output += data;
          });
          child.on('error', reject);
          child.on('close', (code) => resolve({ code, output }));
        });
      const results = await Promise.all([launch(), launch()]);
      const pidFile = readdirSync(stateDir).find((file) => file.endsWith('.pid'));
      if (pidFile)
        spawnedPids.push(JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid);
      expect(results.map((result) => result.code)).toEqual([0, 0]);
      expect(results.filter((result) => result.output.includes('already running'))).toHaveLength(1);
      run('remove');
    }, 25000);

    it('records process identity and ownership token before running the action', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir).find((file) => file.endsWith('.json'))!;
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      const watcher = await startLockWatcher(lockDir);
      const startPromise = new Promise<{
        pid: number | undefined;
        code: number | null;
        output: string;
      }>((resolve, reject) => {
        const child = spawn(process.execPath, [script, 'start'], { env });
        let output = '';
        child.stdout.on('data', (data) => {
          output += data;
        });
        child.stderr.on('data', (data) => {
          output += data;
        });
        child.on('error', reject);
        child.on('close', (code) => resolve({ pid: child.pid, code, output }));
      });

      const [owner, result] = await Promise.all([watcher.observe(), startPromise]);
      expect(owner).toMatchObject({
        pid: expect.any(Number),
        identity: expect.any(String),
        token: expect.any(String),
      });
      expect(owner.pid).toBe(result.pid);
      const pidFile = readdirSync(stateDir).find((file) => file.endsWith('.pid'));
      if (pidFile)
        spawnedPids.push(JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid);
      expect(result.code).toBe(0);
      expect(result.output).toContain('Started');
      run('remove');
    }, 25000);

    describe.skipIf(process.platform === 'win32')('termination signals during startup', () => {
      it.each<[NodeJS.Signals, number]>([
        ['SIGINT', 130],
        ['SIGTERM', 143],
        ['SIGHUP', 129],
      ])(
        'handles %s during startup and keeps the launched process tracked until cleanup',
        async (signal, expectedCode) => {
          const { stateDir, env, run } = portableFixture();
          run('install');
          const manifestFile = readdirSync(stateDir).find((file) => file.endsWith('.json'))!;
          const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
          const watcher = await startLockWatcher(lockDir);
          const command = spawn(process.execPath, [script, 'start'], { env });
          let output = '';
          command.stdout.on('data', (data) => {
            output += data;
          });
          command.stderr.on('data', (data) => {
            output += data;
          });
          const completed = new Promise<number | null>((resolve, reject) => {
            command.on('error', reject);
            command.on('close', resolve);
          });

          // The signal handlers are installed before the lock is taken, so an
          // observed owner record guarantees the signal is handled, not fatal.
          const owner = await watcher.observe();
          expect(owner).toMatchObject({ pid: command.pid, identity: expect.any(String) });
          command.kill(signal);

          const code = await completed;
          const pidFile = path.join(stateDir, manifestFile.replace(/\.json$/, '.pid'));
          expect(code).toBe(expectedCode);
          expect(output).toContain('Started');
          expect(existsSync(pidFile)).toBe(true);
          const serverPid = JSON.parse(readFileSync(pidFile, 'utf8')).pid;
          spawnedPids.push(serverPid);
          expect(isAlive(serverPid)).toBe(true);
          expect(existsSync(lockDir)).toBe(false);
          run('remove');
          await expect.poll(() => isAlive(serverPid), { timeout: 2000 }).toBe(false);
        },
        25000,
      );
    });

    it('fails closed when concurrent commands encounter an abandoned control lock and names it in the error', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir).find((file) => file.endsWith('.json'))!;
      const controlLockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.control.lock'));
      const exited = spawnSync(process.execPath, ['-e', 'process.exit(0)']);
      expect(exited.status).toBe(0);
      const abandonedOwner = {
        pid: exited.pid,
        identity: 'dead-control-owner',
        token: 'abandoned-control-token',
        acquiredAt: Date.now() - 30000,
      };
      mkdirSync(controlLockDir);
      writeFileSync(path.join(controlLockDir, 'owner.json'), JSON.stringify(abandonedOwner));
      const past = new Date(Date.now() - 30000);
      utimesSync(controlLockDir, past, past);

      const launch = () =>
        new Promise<{ code: number | null; stderr: string }>((resolve, reject) => {
          const child = spawn(process.execPath, [script, 'start'], {
            env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: '350' },
          });
          let stderr = '';
          child.stderr.on('data', (data) => {
            stderr += data;
          });
          child.on('error', reject);
          child.on('close', (code) => resolve({ code, stderr }));
        });
      const results = await Promise.all([launch(), launch()]);

      expect(results).toHaveLength(2);
      for (const result of results) {
        expect(result.code).not.toBe(0);
        expect(result.stderr).toContain('Service lock is busy');
        expect(result.stderr).toContain(controlLockDir);
      }
      expect(existsSync(controlLockDir)).toBe(true);
      expect(JSON.parse(readFileSync(path.join(controlLockDir, 'owner.json'), 'utf8'))).toEqual(
        abandonedOwner,
      );
    }, 15000);

    it('serializes simultaneous stale-lock recoveries without starting twice', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      const exited = spawnSync(process.execPath, ['-e', 'process.exit(0)']);
      expect(exited.status).toBe(0);
      mkdirSync(lockDir);
      writeFileSync(
        path.join(lockDir, 'owner.json'),
        JSON.stringify({ pid: exited.pid, identity: 'dead-process', acquiredAt: Date.now() }),
      );

      const launch = () =>
        new Promise<{ code: number | null; output: string }>((resolve, reject) => {
          const child = spawn(process.execPath, [script, 'start'], { env });
          let output = '';
          child.stdout.on('data', (data) => {
            output += data;
          });
          child.stderr.on('data', (data) => {
            output += data;
          });
          child.on('error', reject);
          child.on('close', (code) => resolve({ code, output }));
        });
      const results = await Promise.all([launch(), launch()]);
      const pidFile = readdirSync(stateDir).find((file) => file.endsWith('.pid'));
      if (pidFile)
        spawnedPids.push(JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid);
      expect(results.map((result) => result.code)).toEqual([0, 0]);
      expect(results.filter((result) => result.output.includes('already running'))).toHaveLength(1);
      expect(existsSync(lockDir)).toBe(false);
      run('remove');
    }, 25000);

    it('reclaims a stale lock left by a dead process', () => {
      const { stateDir, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      const exited = spawnSync(process.execPath, ['-e', 'process.exit(0)']);
      expect(exited.status).toBe(0);
      mkdirSync(lockDir);
      writeFileSync(
        path.join(lockDir, 'owner.json'),
        JSON.stringify({ pid: exited.pid, identity: 'dead-process', acquiredAt: Date.now() }),
      );

      const out = run('start');
      const pidFile = manifestFile.replace(/\.json$/, '.pid');
      const pid = JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid;
      spawnedPids.push(pid);
      expect(out).toContain(`PID ${pid}`);
      expect(existsSync(lockDir)).toBe(false);
      run('remove');
    }, 20000);

    it.skipIf(process.platform !== 'win32')(
      'recovers a primary lock after its owner is forcefully terminated',
      async () => {
        const { stateDir, run } = portableFixture();
        run('install');
        const manifestFile = readdirSync(stateDir).find((file) => file.endsWith('.json'))!;
        const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
        const owner = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
        spawnedPids.push(owner.pid!);
        await expect.poll(() => isAlive(owner.pid!), { timeout: 5000 }).toBe(true);
        mkdirSync(lockDir);
        writeFileSync(
          path.join(lockDir, 'owner.json'),
          JSON.stringify({
            pid: owner.pid,
            identity: 'identity-before-forced-termination',
            token: 'force-killed-owner',
            acquiredAt: Date.now(),
          }),
        );
        const ownerClosed = new Promise<void>((resolve, reject) => {
          owner.on('error', reject);
          owner.on('close', () => resolve());
        });

        execFileSync(
          windowsSystemExecutable('taskkill.exe'),
          ['/PID', String(owner.pid), '/T', '/F'],
          { stdio: 'ignore' },
        );
        await ownerClosed;

        const output = run('start');
        const pidFile = manifestFile.replace(/\.json$/, '.pid');
        const serverPid = JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid;
        spawnedPids.push(serverPid);
        expect(output).toContain(`PID ${serverPid}`);
        expect(existsSync(lockDir)).toBe(false);
        run('remove');
      },
      25000,
    );

    it('reclaims a stale empty lock directory after the grace period', () => {
      const { stateDir, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      mkdirSync(lockDir);
      const past = new Date(Date.now() - 5000);
      utimesSync(lockDir, past, past);

      const out = run('start');
      const pidFile = manifestFile.replace(/\.json$/, '.pid');
      const pid = JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid;
      spawnedPids.push(pid);
      expect(out).toContain(`PID ${pid}`);
      expect(existsSync(lockDir)).toBe(false);
      run('remove');
    }, 20000);

    it('applies the grace period to a live lock whose owner record has no identity', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      const ownerPath = path.join(lockDir, 'owner.json');
      const liveHolder = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
      spawnedPids.push(liveHolder.pid!);
      await expect.poll(() => isAlive(liveHolder.pid!), { timeout: 5000 }).toBe(true);
      mkdirSync(lockDir);
      writeFileSync(
        ownerPath,
        JSON.stringify({
          pid: liveHolder.pid,
          token: 'identity-less-token',
          acquiredAt: Date.now(),
        }),
      );

      // Fresh record: the live PID cannot be told apart from a reused one, so the
      // lock survives until the grace period expires instead of forever.
      const fresh = spawnSync(process.execPath, [script, 'start'], {
        env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: '400' },
        encoding: 'utf8',
      });
      expect(fresh.status).not.toBe(0);
      expect(fresh.stderr).toContain('Service lock is busy');
      expect(existsSync(lockDir)).toBe(true);

      const past = new Date(Date.now() - 5000);
      utimesSync(ownerPath, past, past);
      const out = run('start');
      const pidFile = manifestFile.replace(/\.json$/, '.pid');
      const pid = JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid;
      spawnedPids.push(pid);
      expect(out).toContain(`PID ${pid}`);
      expect(existsSync(lockDir)).toBe(false);
      run('remove');
    }, 20000);

    it('reclaims a lock whose PID was reused with a different identity', () => {
      const { stateDir, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      mkdirSync(lockDir);
      writeFileSync(
        path.join(lockDir, 'owner.json'),
        JSON.stringify({
          pid: process.pid,
          identity: 'stale-previous-identity',
          acquiredAt: Date.now(),
        }),
      );

      const out = run('start');
      const pidFile = manifestFile.replace(/\.json$/, '.pid');
      const pid = JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid;
      spawnedPids.push(pid);
      expect(out).toContain(`PID ${pid}`);
      expect(existsSync(lockDir)).toBe(false);
      run('remove');
    }, 20000);

    it('refuses to steal a fresh lock within the grace period', () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      mkdirSync(lockDir);

      const result = spawnSync(process.execPath, [script, 'start'], {
        env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: '300' },
        encoding: 'utf8',
      });
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('Service lock is busy');
      // The primary lock is what blocked every attempt, so it must be named.
      expect(result.stderr).toContain(lockDir);
      expect(existsSync(lockDir)).toBe(true);
    });

    it('refuses to steal an aged control lock held by a live suspended process', () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const controlLockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.control.lock'));
      const liveHolder = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
      spawnedPids.push(liveHolder.pid!);
      mkdirSync(controlLockDir);
      const past = new Date(Date.now() - 30000);
      writeFileSync(
        path.join(controlLockDir, 'owner.json'),
        JSON.stringify({
          pid: liveHolder.pid,
          token: 'live-control-token',
          acquiredAt: past.getTime(),
        }),
      );
      utimesSync(controlLockDir, past, past);

      const result = spawnSync(process.execPath, [script, 'start'], {
        env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: '400' },
        encoding: 'utf8',
      });
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('Service lock is busy');
      expect(existsSync(controlLockDir)).toBe(true);
      expect(JSON.parse(readFileSync(path.join(controlLockDir, 'owner.json'), 'utf8')).token).toBe(
        'live-control-token',
      );
    });

    it('does not delete a successor active lock owned by a live process', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));

      // The successor owns the primary lock with its real, verifiable identity.
      // Waiting for the successor to be alive replaces the previous fixed sleep,
      // and the recorded identity exercises the successor-identity check rather
      // than only the PID-liveness probe.
      const liveSuccessor = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
      spawnedPids.push(liveSuccessor.pid!);
      await expect.poll(() => isAlive(liveSuccessor.pid!), { timeout: 5000 }).toBe(true);
      const identity = processIdentityOf(liveSuccessor.pid!);
      expect(identity).toBeTruthy();
      mkdirSync(lockDir);
      writeFileSync(
        path.join(lockDir, 'owner.json'),
        JSON.stringify({
          pid: liveSuccessor.pid,
          identity,
          token: 'successor-token',
          acquiredAt: Date.now(),
        }),
      );

      const result = spawnSync(process.execPath, [script, 'start'], {
        env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: '600' },
        encoding: 'utf8',
      });
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('Service lock is busy');
      expect(result.stderr).toContain(lockDir);
      expect(existsSync(lockDir)).toBe(true);
      expect(JSON.parse(readFileSync(path.join(lockDir, 'owner.json'), 'utf8')).token).toBe(
        'successor-token',
      );
    }, 15000);

    it.skipIf(process.platform !== 'win32')(
      'stops the launched process when identity lookup fails',
      async () => {
        const { stateDir, env, run } = portableFixture();
        const readyFile = path.join(stateDir, 'launched.pid');
        const identityLookupShim = path.join(stateDir, 'fail-child-identity.cjs');
        run('install');
        writeFileSync(
          identityLookupShim,
          `
const { syncBuiltinESMExports } = require('node:module');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const originalExecFileSync = childProcess.execFileSync;
childProcess.execFileSync = function (file, args, ...rest) {
  if (typeof file === 'string' && file.toLowerCase().endsWith('powershell.exe')) {
    const command = args?.find((argument) => typeof argument === 'string' && argument.includes('Get-Process -Id '));
    const requestedPid = command?.split('Get-Process -Id ')[1]?.split(' ')[0];
    if (requestedPid && Number(requestedPid) !== process.pid) {
      const readyFile = process.env.XIANGQI_DEV_SERVICE_IDENTITY_READY_FILE;
      const deadline = Date.now() + 5000;
      while (readyFile && !fs.existsSync(readyFile) && Date.now() < deadline) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
      }
      return '';
    }
  }
  return originalExecFileSync.call(this, file, args, ...rest);
};
syncBuiltinESMExports();
`,
        );
        const result = spawnSync(
          resolveExecutable('node'),
          ['--require', identityLookupShim, script, 'start'],
          {
            env: {
              ...env,
              XIANGQI_DEV_SERVICE_IDENTITY_READY_FILE: readyFile,
              XIANGQI_DEV_SERVICE_ARGS: JSON.stringify([
                '-e',
                `require('node:fs').writeFileSync(${JSON.stringify(readyFile)}, String(process.pid)); setInterval(() => {}, 1000);`,
              ]),
            },
            encoding: 'utf8',
          },
        );
        if (existsSync(readyFile)) {
          const launchedPid = Number.parseInt(readFileSync(readyFile, 'utf8').trim(), 10);
          spawnedPids.push(launchedPid);
        }
        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain('Cannot verify the started process identity');
        expect(existsSync(readyFile)).toBe(true);
        expect(
          readdirSync(stateDir).some((file) => file.endsWith('.pid') && file !== 'launched.pid'),
        ).toBe(false);
        if (existsSync(readyFile)) {
          const launchedPid = Number.parseInt(readFileSync(readyFile, 'utf8').trim(), 10);
          await expect.poll(() => isAlive(launchedPid), { timeout: 2000 }).toBe(false);
        }
      },
    );

    it.skipIf(process.platform !== 'linux')(
      'retains tracking while a descendant ignores SIGTERM',
      async () => {
        const { stateDir, env, run } = portableFixture();
        const childFile = path.join(stateDir, 'child-ready');
        env.XIANGQI_DEV_SERVICE_CHILD_FILE = childFile;
        env.XIANGQI_DEV_SERVICE_ARGS = JSON.stringify([
          '-e',
          `
        process.on('SIGTERM', () => {});
        const { spawn } = require('node:child_process');
        spawn(
          process.execPath,
          [
            '-e',
            "process.on('SIGTERM', () => {}); require('node:fs').writeFileSync(process.env.XIANGQI_DEV_SERVICE_CHILD_FILE, String(process.pid)); setInterval(() => {}, 1000);",
          ],
          { stdio: 'ignore' },
        );
        setInterval(() => {}, 1000);
      `,
        ]);
        run('install');
        run('start');
        const pidFile = readdirSync(stateDir).find((file) => file.endsWith('.pid'))!;
        const pid = JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid;
        spawnedPids.push(pid);
        await expect.poll(() => existsSync(childFile), { timeout: 5000 }).toBe(true);
        const result = spawnSync(process.execPath, [script, 'remove'], { env, encoding: 'utf8' });
        expect(result.status).not.toBe(0);
        expect(existsSync(path.join(stateDir, pidFile))).toBe(true);
        const retry = spawnSync(process.execPath, [script, 'remove'], { env, encoding: 'utf8' });
        expect(retry.status).not.toBe(0);
        expect(existsSync(path.join(stateDir, pidFile))).toBe(true);
      },
      15000,
    );

    it.skipIf(process.platform !== 'linux')('retains tracking if termination fails', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const pidPath = path.join(stateDir, manifestFile.replace(/\.json$/, '.pid'));
      // An unrelated process with a valid identity but no matching process group
      // makes the group signal fail, without risking a signal to the test runner.
      const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
      spawnedPids.push(child.pid!);
      await expect.poll(() => existsSync(`/proc/${child.pid}/stat`), { timeout: 5000 }).toBe(true);
      const stat = readFileSync(`/proc/${child.pid}/stat`, 'utf8');
      const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
      const boot = readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();
      writeFileSync(pidPath, JSON.stringify({ pid: child.pid, identity: `${boot}:${fields[19]}` }));
      const result = spawnSync(process.execPath, [script, 'remove'], { env, encoding: 'utf8' });
      expect(result.status).not.toBe(0);
      expect(existsSync(pidPath)).toBe(true);
      expect(existsSync(path.join(stateDir, manifestFile))).toBe(true);
    });

    it('reports a missing service and refuses to replace or remove an unmanaged service', () => {
      const { stateDir, env, run } = portableFixture();
      const missing = spawnSync(process.execPath, [script, 'start'], { env, encoding: 'utf8' });
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toContain('Service is not installed');
      const missingRemove = spawnSync(process.execPath, [script, 'remove'], {
        env,
        encoding: 'utf8',
      });
      expect(missingRemove.status).not.toBe(0);
      expect(missingRemove.stderr).toContain('Service is not installed');

      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const manifestPath = path.join(stateDir, manifestFile);
      writeFileSync(manifestPath, 'Unmanaged service\n');
      for (const action of ['install', 'start', 'remove']) {
        const result = spawnSync(process.execPath, [script, action], { env, encoding: 'utf8' });
        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain('unmanaged service');
        expect(readFileSync(manifestPath, 'utf8')).toBe('Unmanaged service\n');
      }
    }, 25000);
  });

  it('runs the bounded start command when VS Code opens the folder', () => {
    const tasks = JSON.parse(readFileSync(path.join(root, '.vscode/tasks.json'), 'utf8'));
    expect(tasks.tasks).toContainEqual(
      expect.objectContaining({
        command: 'bun',
        args: ['scripts/dev/server.mjs', 'start'],
        runOptions: { runOn: 'folderOpen' },
      }),
    );
  });
});
