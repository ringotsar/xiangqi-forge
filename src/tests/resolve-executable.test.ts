// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'bun:test';
import { resolveExecutable, windowsSystemExecutable } from '../../.github/ci/resolve-executable';

const originalPath = process.env.PATH;
const originalPathExt = process.env.PATHEXT;
const originalSystemRoot = process.env.SystemRoot;
const originalWinDir = process.env.WINDIR;
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'resolve-exec-test-'));
  tempDirs.push(dir);
  return dir;
}

function restoreEnv(name: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

afterEach(() => {
  restoreEnv('PATH', originalPath);
  restoreEnv('PATHEXT', originalPathExt);
  restoreEnv('SystemRoot', originalSystemRoot);
  restoreEnv('WINDIR', originalWinDir);
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('resolveExecutable', () => {
  it('rejects command names containing path separators', () => {
    expect(() => resolveExecutable('../git')).toThrow('must be a bare command name');
    expect(() => resolveExecutable('bin\\git')).toThrow('must be a bare command name');
    expect(() => resolveExecutable('')).toThrow('must be a bare command name');
  });

  it('throws when the executable is missing from PATH', () => {
    process.env.PATH = makeTempDir();
    expect(() => resolveExecutable('definitely-missing-binary-xyz')).toThrow(
      'Executable "definitely-missing-binary-xyz" was not found in PATH.',
    );
  });

  it('ignores empty and relative PATH segments and resolves in an absolute directory', () => {
    const dir = makeTempDir();
    const isWindows = process.platform === 'win32';
    const fileName = isWindows ? 'sample-tool.EXE' : 'sample-tool';
    const fullPath = path.resolve(dir, fileName);
    writeFileSync(fullPath, 'binary-placeholder', isWindows ? undefined : { mode: 0o755 });

    process.env.PATH = `${path.delimiter}.${path.delimiter}relative/bin${path.delimiter}${dir}${path.delimiter}`;
    if (isWindows) process.env.PATHEXT = '.EXE;.COM';

    expect(resolveExecutable('sample-tool')).toBe(fullPath);
  });

  it.skipIf(process.platform === 'win32')('skips non-executable files on POSIX', () => {
    const dir = makeTempDir();
    writeFileSync(path.resolve(dir, 'non-exec-tool'), '#!/bin/sh\n', { mode: 0o644 });
    process.env.PATH = dir;

    expect(() => resolveExecutable('non-exec-tool')).toThrow(
      'Executable "non-exec-tool" was not found in PATH.',
    );
  });

  it.skipIf(process.platform !== 'win32')(
    'skips .CMD/.BAT shims and resolves direct executables on Windows',
    () => {
      const dir = makeTempDir();
      const cmdPath = path.resolve(dir, 'ordered-tool.CMD');
      const exePath = path.resolve(dir, 'ordered-tool.EXE');
      writeFileSync(cmdPath, '@echo off\n');
      writeFileSync(exePath, 'stub');

      process.env.PATH = dir;
      process.env.PATHEXT = '.CMD;.BAT;.EXE;.COM';
      expect(resolveExecutable('ordered-tool')).toBe(exePath);
    },
  );
});

describe('windowsSystemExecutable', () => {
  it('rejects invalid binary names', () => {
    expect(() => windowsSystemExecutable('../taskkill.exe')).toThrow('must be a bare command name');
    expect(() => windowsSystemExecutable('System32\\taskkill.exe')).toThrow(
      'must be a bare command name',
    );
    expect(() => windowsSystemExecutable('..')).toThrow('must be a bare command name');
    expect(() => windowsSystemExecutable('')).toThrow('must be a bare command name');
  });

  it('uses absolute SystemRoot, then WINDIR, then the default Windows directory', () => {
    process.env.SystemRoot = 'relative\\win';
    process.env.WINDIR = 'E:\\AltWin';
    expect(windowsSystemExecutable('taskkill.exe')).toBe(
      path.join('E:\\AltWin', 'System32', 'taskkill.exe'),
    );

    process.env.SystemRoot = 'D:\\CustomWin';
    delete process.env.WINDIR;
    expect(windowsSystemExecutable('taskkill.exe')).toBe(
      path.join('D:\\CustomWin', 'System32', 'taskkill.exe'),
    );

    delete process.env.SystemRoot;
    delete process.env.WINDIR;
    expect(windowsSystemExecutable('taskkill.exe')).toBe(
      path.join('C:\\Windows', 'System32', 'taskkill.exe'),
    );
  });
});
