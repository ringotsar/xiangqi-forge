import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const root = process.cwd();
const script = path.join(root, 'scripts/dev/server.mjs');
const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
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

describe('development service', () => {
  it('installs, starts and removes a per-checkout service with failure recovery', () => {
    const { config, log, run } = fixture();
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
    const { config, env, run } = fixture();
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
