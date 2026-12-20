/**
 * Resolves CLI executable names to explicit paths for CI scripts and Node-based tests.
 *
 * @packageDocumentation
 */
import { accessSync, constants, statSync } from 'node:fs';
import path from 'node:path';

const WINDOWS_DIRECT_EXTENSIONS = new Set(['.EXE', '.COM']);

function candidateExtensionsFor(command: string, isWindows: boolean): readonly string[] {
  if (!isWindows || path.extname(command) !== '') return [''];
  const extensions = (process.env.PATHEXT ?? '.EXE;.COM')
    .split(';')
    .map((extension) => extension.trim().toUpperCase())
    .filter((extension) => WINDOWS_DIRECT_EXTENSIONS.has(extension));
  return extensions.length > 0 ? extensions : ['.EXE', '.COM'];
}

function assertBareName(name: string): void {
  if (
    !name ||
    name === '.' ||
    name === '..' ||
    name.includes(path.posix.sep) ||
    name.includes(path.win32.sep)
  ) {
    throw new Error(`Executable name "${name}" must be a bare command name.`);
  }
}

/**
 * Resolves a command name to its first executable file found in `PATH`.
 *
 * @param command - Bare command name (for example `'git'`, `'bun'`, `'node'`, or `'bash'`).
 * @returns Absolute path to the matching executable file.
 * @throws When the executable cannot be found in `PATH`.
 */
export function resolveExecutable(command: string): string {
  assertBareName(command);
  const pathEnv = process.env.PATH ?? '';
  const isWindows = process.platform === 'win32';
  const candidateExtensions = candidateExtensionsFor(command, isWindows);

  for (const directory of pathEnv.split(path.delimiter)) {
    if (!directory || !path.isAbsolute(directory)) continue;
    for (const extension of candidateExtensions) {
      const candidate = path.resolve(directory, `${command}${extension}`);
      try {
        if (!statSync(candidate).isFile()) continue;
        if (!isWindows) accessSync(candidate, constants.X_OK);
        return candidate;
      } catch {
        // Missing or non-executable candidates are skipped.
      }
    }
  }

  throw new Error(`Executable "${command}" was not found in PATH.`);
}

/**
 * Returns the path to a Windows system binary inside `System32`.
 *
 * @param name - Executable file name (for example `'taskkill.exe'`).
 * @returns Full path to the binary under `%SystemRoot%\System32`.
 */
export function windowsSystemExecutable(name: string): string {
  assertBareName(name);
  const candidates = [process.env.SystemRoot, process.env.WINDIR];
  const windowsRoot =
    candidates.find((value): value is string => Boolean(value && path.win32.isAbsolute(value))) ??
    String.raw`C:\Windows`;
  return path.join(windowsRoot, 'System32', name);
}
