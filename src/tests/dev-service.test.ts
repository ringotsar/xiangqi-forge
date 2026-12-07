import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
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
    if (!isAlive(pid)) continue;
    try {
      if (process.platform === 'win32') {
        execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        process.kill(pid, 'SIGTERM');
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
      const pid = Number.parseInt(readFileSync(path.join(stateDir, pidFile), 'utf8').trim(), 10);
      expect(pid).toBeGreaterThan(0);
      spawnedPids.push(pid);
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
    });

    it('reports a missing service and refuses to replace or remove an unmanaged service', () => {
      const { stateDir, env, run } = portableFixture();
      const missing = spawnSync('bun', [script, 'start'], { env, encoding: 'utf8' });
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toContain('Service is not installed');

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
    });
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
