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
import { afterEach, describe, expect, it } from 'vitest';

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
        execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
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
  const run = (action: string) => execFileSync('bun', [script, action], { env, encoding: 'utf8' });
  return { config, env, log, run };
}

function portableFixture() {
  const directory = mkdtempSync(path.join(tmpdir(), 'xiangqi-portable-service-'));
  temporaryDirectories.push(directory);
  const config = path.join(directory, 'config');
  const stateDir = path.join(config, 'xiangqi-forge', 'dev-service');
  const env = {
    ...process.env,
    XDG_CONFIG_HOME: config,
    XIANGQI_DEV_SERVICE_BACKEND: 'detached',
    XIANGQI_DEV_SERVICE_ARGS: JSON.stringify(['-e', 'setInterval(() => {}, 1000)']),
  };
  const run = (action: string) => execFileSync('bun', [script, action], { env, encoding: 'utf8' });
  return { stateDir, env, run };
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
      const bun = execFileSync('which', ['bun'], { encoding: 'utf8' }).trim();
      execFileSync(bun, [script, 'install'], { env });
      expect(existsSync(path.join(directory, 'config', 'xiangqi-forge', 'dev-service'))).toBe(true);
    });

    it('reports a missing service and refuses to replace or remove an unmanaged service', () => {
      const { config, env, run } = systemdFixture();
      const missing = spawnSync('bun', [script, 'start'], { env, encoding: 'utf8' });
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toContain('Service is not installed');

      run('install');
      const unitDirectory = path.join(config, 'systemd/user');
      const unitPath = path.join(unitDirectory, readdirSync(unitDirectory)[0]);
      writeFileSync(unitPath, 'Unmanaged service\n');
      for (const action of ['install', 'start', 'remove']) {
        const result = spawnSync('bun', [script, action], { env, encoding: 'utf8' });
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
        const result = spawnSync('bun', [script, 'remove'], { env, encoding: 'utf8' });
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
      const invalidArgs = spawnSync('bun', [script, 'start'], { env, encoding: 'utf8' });
      expect(invalidArgs.status).not.toBe(0);
      expect(invalidArgs.stderr).toContain('must be a JSON array of strings');
      expect(readdirSync(stateDir)).toHaveLength(1);

      env.XIANGQI_DEV_SERVICE_ARGS = JSON.stringify(['-e', 'process.exit(1)']);
      const immediateExit = spawnSync('bun', [script, 'start'], { env, encoding: 'utf8' });
      expect(immediateExit.status).not.toBe(0);
      expect(immediateExit.stderr).toMatch(
        /exited immediately|Cannot verify the started process identity/,
      );
      expect(readdirSync(stateDir).some((file) => file.endsWith('.pid'))).toBe(false);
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
          const child = spawn('bun', [script, 'start'], { env });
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
      const startPromise = new Promise<{ code: number | null; output: string }>(
        (resolve, reject) => {
          const child = spawn('bun', [script, 'start'], { env });
          let output = '';
          child.stdout.on('data', (data) => {
            output += data;
          });
          child.stderr.on('data', (data) => {
            output += data;
          });
          child.on('error', reject);
          child.on('close', (code) => resolve({ code, output }));
        },
      );

      let observationError: unknown;
      try {
        await expect
          .poll(
            () => {
              try {
                return JSON.parse(readFileSync(path.join(lockDir, 'owner.json'), 'utf8'));
              } catch {
                return null;
              }
            },
            { interval: 1, timeout: 10000 },
          )
          .toMatchObject({
            pid: expect.any(Number),
            identity: expect.any(String),
            token: expect.any(String),
          });
      } catch (error) {
        observationError = error;
      }

      const result = await startPromise;
      const pidFile = readdirSync(stateDir).find((file) => file.endsWith('.pid'));
      if (pidFile)
        spawnedPids.push(JSON.parse(readFileSync(path.join(stateDir, pidFile), 'utf8')).pid);
      if (observationError) throw observationError;
      expect(result.code).toBe(0);
      expect(result.output).toContain('Started');
      run('remove');
    }, 25000);

    it.skipIf(process.platform === 'win32')(
      'handles SIGTERM during startup and keeps the launched process tracked until cleanup',
      async () => {
        const { stateDir, env, run } = portableFixture();
        run('install');
        const manifestFile = readdirSync(stateDir).find((file) => file.endsWith('.json'))!;
        const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
        const command = spawn('bun', [script, 'start'], { env });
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

        await expect
          .poll(
            () => {
              try {
                return JSON.parse(readFileSync(path.join(lockDir, 'owner.json'), 'utf8'));
              } catch {
                return null;
              }
            },
            { interval: 1, timeout: 10000 },
          )
          .toMatchObject({ pid: command.pid, identity: expect.any(String) });
        command.kill('SIGTERM');

        const code = await completed;
        const pidFile = path.join(stateDir, manifestFile.replace(/\.json$/, '.pid'));
        expect(code).not.toBe(0);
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
          const child = spawn('bun', [script, 'start'], {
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
          const child = spawn('bun', [script, 'start'], { env });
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

        execFileSync('taskkill', ['/PID', String(owner.pid), '/T', '/F'], { stdio: 'ignore' });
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

      const result = spawnSync('bun', [script, 'start'], {
        env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: '300' },
        encoding: 'utf8',
      });
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('Service lock is busy');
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

      const result = spawnSync('bun', [script, 'start'], {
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

    it('does not delete a successor active lock acquired while control lock was held', async () => {
      const { stateDir, env, run } = portableFixture();
      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const lockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.lock'));
      const controlLockDir = path.join(stateDir, manifestFile.replace(/\.json$/, '.control.lock'));

      // Initially lockDir belongs to a dead owner, while a live holder owns controlLockDir.
      const exited = spawnSync(process.execPath, ['-e', 'process.exit(0)']);
      expect(exited.status).toBe(0);
      mkdirSync(lockDir);
      writeFileSync(
        path.join(lockDir, 'owner.json'),
        JSON.stringify({ pid: exited.pid, identity: 'dead-a', token: 'dead-token', acquiredAt: 1 }),
      );

      const liveSuccessor = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
      spawnedPids.push(liveSuccessor.pid!);
      mkdirSync(controlLockDir);
      writeFileSync(
        path.join(controlLockDir, 'owner.json'),
        JSON.stringify({ pid: liveSuccessor.pid, token: 'control-token', acquiredAt: Date.now() }),
      );

      const waiterPromise = new Promise<{ code: number | null; stderr: string }>(
        (resolve, reject) => {
          const child = spawn('bun', [script, 'start'], {
            env: { ...env, XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS: '1500' },
          });
          let stderr = '';
          child.stderr.on('data', (data) => {
            stderr += data;
          });
          child.on('error', reject);
          child.on('close', (code) => resolve({ code, stderr }));
        },
      );

      // While the waiter is blocked on controlLockDir, simulate successor C replacing lockDir
      // with a live lock and then releasing controlLockDir.
      await new Promise((resolve) => setTimeout(resolve, 250));
      writeFileSync(
        path.join(lockDir, 'owner.json'),
        JSON.stringify({
          pid: liveSuccessor.pid,
          token: 'successor-token',
          acquiredAt: Date.now(),
        }),
      );
      rmSync(controlLockDir, { recursive: true, force: true });

      const result = await waiterPromise;
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('Service lock is busy');
      expect(existsSync(lockDir)).toBe(true);
      expect(JSON.parse(readFileSync(path.join(lockDir, 'owner.json'), 'utf8')).token).toBe(
        'successor-token',
      );
    });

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
        const result = spawnSync('node', ['--require', identityLookupShim, script, 'start'], {
          env: {
            ...env,
            XIANGQI_DEV_SERVICE_IDENTITY_READY_FILE: readyFile,
            XIANGQI_DEV_SERVICE_ARGS: JSON.stringify([
              '-e',
              `require('node:fs').writeFileSync(${JSON.stringify(readyFile)}, String(process.pid)); setInterval(() => {}, 1000);`,
            ]),
          },
          encoding: 'utf8',
        });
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
        env.XIANGQI_DEV_SERVICE_ARGS = JSON.stringify([
          '-e',
          `
        process.on('SIGTERM', () => {});
        const { spawn } = require('node:child_process');
        spawn(process.execPath, ['-e', ${JSON.stringify(`process.on('SIGTERM', () => {}); require('fs').writeFileSync(${JSON.stringify(childFile)}, String(process.pid)); setInterval(() => {}, 1000)`)}], { stdio: 'ignore' });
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
      const result = spawnSync('bun', [script, 'remove'], { env, encoding: 'utf8' });
      expect(result.status).not.toBe(0);
      expect(existsSync(pidPath)).toBe(true);
      expect(existsSync(path.join(stateDir, manifestFile))).toBe(true);
    });

    it('reports a missing service and refuses to replace or remove an unmanaged service', () => {
      const { stateDir, env, run } = portableFixture();
      const missing = spawnSync('bun', [script, 'start'], { env, encoding: 'utf8' });
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toContain('Service is not installed');
      const missingRemove = spawnSync('bun', [script, 'remove'], { env, encoding: 'utf8' });
      expect(missingRemove.status).not.toBe(0);
      expect(missingRemove.stderr).toContain('Service is not installed');

      run('install');
      const manifestFile = readdirSync(stateDir)[0];
      const manifestPath = path.join(stateDir, manifestFile);
      writeFileSync(manifestPath, 'Unmanaged service\n');
      for (const action of ['install', 'start', 'remove']) {
        const result = spawnSync('bun', [script, action], { env, encoding: 'utf8' });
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
