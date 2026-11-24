import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const id = createHash('sha256').update(root).digest('hex').slice(0, 16);
const unit = `xiangqi-forge-dev-${id}.service`;
const configHome = process.env.XDG_CONFIG_HOME || path.join(homedir(), '.config');
const unitPath = path.join(configHome, 'systemd', 'user', unit);
const marker = '# Managed by Xiangqi Forge scripts/dev/server.mjs';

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

function assertManaged() {
  if (existsSync(unitPath) && !readFileSync(unitPath, 'utf8').startsWith(`${marker}\n`)) {
    throw new Error(`Refusing to overwrite or remove an unmanaged service: ${unitPath}`);
  }
}

function install() {
  if (!process.versions.bun) throw new Error('Run the installer with Bun.');
  assertManaged();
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

function remove() {
  assertManaged();
  if (!existsSync(unitPath)) throw new Error(`Service is not installed: ${unitPath}`);
  systemctl('stop', unit);
  unlinkSync(unitPath);
  systemctl('daemon-reload');
  console.log(`Removed ${unit}.`);
}

function start() {
  if (!existsSync(unitPath)) {
    throw new Error('Service is not installed. Run: bun run dev:service:install');
  }
  assertManaged();
  systemctl('start', unit);
}

const action = process.argv[2];
if (action === 'install') install();
else if (action === 'remove') remove();
else if (action === 'start') start();
else throw new Error('Usage: bun scripts/dev/server.mjs <install|start|remove>');
