/**
 * Resolves CLI executable names to explicit paths for CI scripts and Node-based tests.
 *
 * @packageDocumentation
 */
import { accessSync, constants, statSync } from 'node:fs';
import path from 'node:path';

/**
 * Resolves a command name to its first executable file found in `PATH`.
 *
 * @param command - Bare command name (for example `'git'`, `'bun'`, `'node'`, or `'bash'`).
 * @returns Absolute path to the matching executable file.
 * @throws When the executable cannot be found in `PATH`.
 */
export function resolveExecutable(command: string): string {
  const pathEnv = process.env.PATH ?? '';
  const isWindows = process.platform === 'win32';
  const hasExtension = isWindows && path.extname(command) !== '';
  const extensions =
    isWindows && !hasExtension
      ? (process.env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM')
          .split(';')
          .map((extension) => extension.trim())
          .filter(Boolean)
      : [''];

  for (const directory of pathEnv.split(path.delimiter)) {
    if (!directory) continue;
    for (const extension of extensions) {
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
  const windowsRoot = process.env.SystemRoot || process.env.WINDIR || 'C:\\Windows';
  return path.join(windowsRoot, 'System32', name);
}
