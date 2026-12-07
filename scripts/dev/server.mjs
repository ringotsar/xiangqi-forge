import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const id = createHash('sha256').update(root).digest('hex').slice(0, 16);
const serviceName = `xiangqi-forge-dev-${id}`;
const marker = '# Managed by Xiangqi Forge scripts/dev/server.mjs';

function hasExecutableInPath(command) {
  const pathEnv = process.env.PATH || '';
  for (const directory of pathEnv.split(path.delimiter)) {
    if (!directory) continue;
    if (existsSync(path.join(directory, command))) return true;
  }
  return false;
}

function resolveBackend() {
  const override = process.env.XIANGQI_DEV_SERVICE_BACKEND;
  if (override === 'systemd' || override === 'detached') return override;
  if (process.platform === 'linux' && hasExecutableInPath('systemctl')) return 'systemd';
  return 'detached';
}

// --- Linux systemd --user backend ---

const unit = `${serviceName}.service`;
const systemdConfigHome = process.env.XDG_CONFIG_HOME || path.join(homedir(), '.config');
const unitPath = path.join(systemdConfigHome, 'systemd', 'user', unit);

function systemdQuote(value, exec = false) {
  if (/[\r\n]/.test(value)) throw new Error('Paths containing newlines are not supported.');
  const escaped = value
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('%', '%%');
  return `"${exec ? escaped.replaceAll('$', '$$') : escaped}"`;
}

function systemdPath(value) {
  if (/[\r\n]/.test(value)) throw new Error('Paths containing newlines are not supported.');
  return value.replaceAll('%', '%%');
}

function systemctl(...args) {
  execFileSync('systemctl', ['--user', ...args], { stdio: 'inherit' });
}

function assertManagedSystemd() {
  if (existsSync(unitPath) && !readFileSync(unitPath, 'utf8').startsWith(`${marker}\n`)) {
    throw new Error(`Refusing to overwrite or remove an unmanaged service: ${unitPath}`);
  }
}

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
  writeFileSync(unitPath, content);
  systemctl('daemon-reload');
  console.log(`Installed ${unit}. Start it by opening the workspace or running:`);
  console.log('bun scripts/dev/server.mjs start');
}

function removeSystemd() {
  assertManagedSystemd();
  if (!existsSync(unitPath)) throw new Error(`Service is not installed: ${unitPath}`);
  systemctl('stop', unit);
  unlinkSync(unitPath);
  systemctl('daemon-reload');
  console.log(`Removed ${unit}.`);
}

function startSystemd() {
  if (!existsSync(unitPath)) {
    throw new Error('Service is not installed. Run: bun run dev:service:install');
  }
  assertManagedSystemd();
  systemctl('start', unit);
}

// --- Portable detached-process backend (Windows, macOS, Linux fallback) ---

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

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === 'EPERM';
  }
}

function readRunningPid() {
  if (!existsSync(portablePidPath)) return null;
  const pid = Number.parseInt(readFileSync(portablePidPath, 'utf8').trim(), 10);
  if (isProcessAlive(pid)) return pid;
  try {
    unlinkSync(portablePidPath);
  } catch {
    // Ignore stale PID cleanup failures.
  }
  return null;
}

function stopPid(pid) {
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      // Fallback if taskkill is unavailable or blocked.
    }
    if (isProcessAlive(pid)) {
      try {
        process.kill(pid);
      } catch {
        // Process may have already exited.
      }
    }
    return;
  }
  try {
    process.kill(-pid, 'SIGTERM');
  } catch {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      // Process may have already exited.
    }
  }
}

function installPortable() {
  if (!process.versions.bun) throw new Error('Run the installer with Bun.');
  readPortableManifest();
  mkdirSync(portableStateDir, { recursive: true });
  const manifest = {
    managedBy: marker,
    root,
    execPath: process.execPath,
  };
  writeFileSync(portableServicePath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Installed ${serviceName}. Start it by opening the workspace or running:`);
  console.log('bun scripts/dev/server.mjs start');
}

function startPortable() {
  const manifest = readPortableManifest();
  if (!manifest) {
    throw new Error('Service is not installed. Run: bun run dev:service:install');
  }
  const runningPid = readRunningPid();
  if (runningPid !== null) {
    console.log(`Service ${serviceName} is already running (PID ${runningPid}).`);
    return;
  }
  const execPath =
    typeof manifest.execPath === 'string' && manifest.execPath ? manifest.execPath : process.execPath;
  const devArgs = process.env.XIANGQI_DEV_SERVICE_ARGS
    ? JSON.parse(process.env.XIANGQI_DEV_SERVICE_ARGS)
    : ['run', 'dev'];
  mkdirSync(portableStateDir, { recursive: true });
  const logFd = openSync(portableLogPath, 'a');
  try {
    const child = spawn(execPath, devArgs, {
      cwd: root,
      detached: true,
      windowsHide: true,
      stdio: ['ignore', logFd, logFd],
    });
    child.unref();
    if (child.pid) {
      writeFileSync(portablePidPath, `${child.pid}\n`);
    }
    console.log(`Started ${serviceName} (PID ${child.pid}). Logs: ${portableLogPath}`);
  } finally {
    closeSync(logFd);
  }
}

function removePortable() {
  const manifest = readPortableManifest();
  if (!manifest) throw new Error(`Service is not installed: ${portableServicePath}`);
  const runningPid = readRunningPid();
  if (runningPid !== null) stopPid(runningPid);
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
  handlers[action]();
} else {
  throw new Error('Usage: bun scripts/dev/server.mjs <install|start|remove>');
}
