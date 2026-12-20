import { execFileSync, spawn, spawnSync } from 'node:child_process';

import { resolveExecutable } from '../../.github/ci/resolve-executable';

const bashBin = (): string => resolveExecutable('bash');
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { TAIL_LINES, buildSummary, readLogs, tail } from '../../.github/ci/failure-summary';

const LOG_RUN_SCRIPT = resolve(process.cwd(), '.github/ci/log-run.sh');

describe('failure summary', () => {
  it('trims trailing whitespace without rescanning long internal whitespace', () => {
    expect(tail(`first${' '.repeat(100_000)}last \n`, 1)).toBe(`first${' '.repeat(100_000)}last`);
    expect(tail('  \t\n')).toBe('');
  });

  it('keeps only the last lines of a command log', () => {
    const lines = Array.from({ length: TAIL_LINES + 10 }, (_, index) => `line ${String(index)}`);
    const kept = tail(lines.join('\n'));
    expect(kept.split('\n')).toHaveLength(TAIL_LINES);
    expect(kept.endsWith(`line ${String(TAIL_LINES + 9)}`)).toBe(true);
    expect(kept.startsWith('line 10')).toBe(true);
  });

  it('renders one collapsible block per failing command', () => {
    const summary = buildSummary([
      { name: 'lint', content: 'src/App.tsx\n  12:1  error  Unexpected any\n' },
      { name: 'typecheck', content: 'src/App.tsx(3,5): error TS2322\n' },
    ]);
    expect(summary).toContain('## Failing command');
    expect(summary).toContain('<summary><code>lint</code></summary>');
    expect(summary).toContain('Unexpected any');
    expect(summary).toContain('<summary><code>typecheck</code></summary>');
    expect(summary).toContain('error TS2322');
  });

  it('says nothing when no command wrote anything', () => {
    expect(buildSummary([])).toBe('');
    expect(buildSummary([{ name: 'lint', content: '   \n' }])).toBe('');
  });

  describe('reading the log directory', () => {
    let directory: string;

    beforeEach(() => {
      directory = mkdtempSync(join(tmpdir(), 'ci-logs-'));
    });

    afterEach(() => {
      rmSync(directory, { recursive: true, force: true });
    });

    it('returns nothing when no command ran', () => {
      expect(readLogs(join(directory, 'absent'))).toEqual([]);
    });

    it('reads every .log file, sorted, ignoring anything else', () => {
      writeFileSync(join(directory, 'typecheck.log'), 'TS2322\n');
      writeFileSync(join(directory, 'lint.log'), 'no-unused-vars\n');
      writeFileSync(join(directory, 'format.out'), 'buffered passing output\n');
      writeFileSync(join(directory, 'notes.txt'), 'ignored\n');
      expect(readLogs(directory)).toEqual([
        { name: 'lint', content: 'no-unused-vars\n' },
        { name: 'typecheck', content: 'TS2322\n' },
      ]);
    });
  });

  describe('log-run.sh sequential and parallel capture', () => {
    let directory: string;

    beforeEach(() => {
      directory = mkdtempSync(join(tmpdir(), 'ci-log-run-'));
    });

    afterEach(() => {
      rmSync(directory, { recursive: true, force: true });
    });

    it('validates shell syntax and rejects missing arguments with exit code 2', () => {
      execFileSync(bashBin(), ['-n', LOG_RUN_SCRIPT]);
      const noArgs = spawnSync(bashBin(), [LOG_RUN_SCRIPT], { cwd: directory, encoding: 'utf8' });
      const quietOnly = spawnSync(bashBin(), [LOG_RUN_SCRIPT, '--quiet', 'lint'], {
        cwd: directory,
        encoding: 'utf8',
      });
      expect(noArgs.status).toBe(2);
      expect(quietOnly.status).toBe(2);
      expect(quietOnly.stderr).toContain('usage: log-run.sh [--quiet] <name> <command> [args...]');
    });

    it('streams sequential output and omits passing commands from .ci-logs/*.log', () => {
      const pass = spawnSync(
        bashBin(),
        [LOG_RUN_SCRIPT, 'format', 'printf', 'All matched files use Prettier code style!\n'],
        { cwd: directory, encoding: 'utf8' },
      );
      expect(pass.status).toBe(0);
      expect(pass.stdout).toContain('All matched files use Prettier code style!');
      expect(existsSync(join(directory, '.ci-logs/format.out'))).toBe(false);
      expect(readLogs(join(directory, '.ci-logs'))).toEqual([]);

      const fail = spawnSync(
        bashBin(),
        [LOG_RUN_SCRIPT, 'typecheck', bashBin(), '-c', 'echo "error TS2322" >&2; exit 3'],
        { cwd: directory, encoding: 'utf8' },
      );
      expect(fail.status).toBe(3);
      expect(existsSync(join(directory, '.ci-logs/typecheck.out'))).toBe(false);
      expect(readLogs(join(directory, '.ci-logs'))).toEqual([
        { name: 'typecheck', content: 'error TS2322\n' },
      ]);
    });

    it('buffers concurrent --quiet checks without interleaving and records only failures in .log', async () => {
      const runQuiet = (name: string, script: string): Promise<number | null> =>
        new Promise((resolveExit, reject) => {
          const child = spawn(
            bashBin(),
            [LOG_RUN_SCRIPT, '--quiet', name, bashBin(), '-c', script],
            {
              cwd: directory,
            },
          );
          child.on('error', reject);
          child.on('close', (code) => resolveExit(code));
        });

      const [formatCode, lintCode, typecheckCode] = await Promise.all([
        runQuiet('format', 'echo "Checking formatting..."; echo "All matched files!"'),
        runQuiet('lint', 'echo "src/App.tsx:12:1 error Unexpected any"; exit 1'),
        runQuiet('typecheck', 'echo "src/App.tsx(3,5): error TS2322"; exit 2'),
      ]);

      expect(formatCode).toBe(0);
      expect(lintCode).toBe(1);
      expect(typecheckCode).toBe(2);

      // Buffered `.out` files exist for all three so the caller can print them in deterministic order...
      expect(readFileSync(join(directory, '.ci-logs/format.out'), 'utf8')).toContain(
        'All matched files!',
      );
      // ...while `.log` files exist strictly for the two failing checks.
      const entries = readLogs(join(directory, '.ci-logs'));
      expect(entries.map((entry) => entry.name)).toEqual(['lint', 'typecheck']);
      const summary = buildSummary(entries);
      expect(summary).not.toContain('<code>format</code>');
      expect(summary).toContain('<code>lint</code>');
      expect(summary).toContain('<code>typecheck</code>');
    });
  });

  describe('workflow CI tools cache and parallel checks wiring', () => {
    const ciWorkflow = readFileSync(resolve(process.cwd(), '.github/workflows/ci.yml'), 'utf8');
    const securityWorkflow = readFileSync(
      resolve(process.cwd(), '.github/workflows/security-audit.yml'),
      'utf8',
    );
    const osvSha = 'fb7dab19a8bd9bbe5c3189f09d4b7ee1820c9553a23bac202648a56efd2f6ee8';
    const actionlintSha = '8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8';

    it('caches ~/.cache/ci-tools in ci.yml and security-audit.yml with SHA-256 verification', () => {
      expect(ciWorkflow).toContain('path: ~/.cache/ci-tools');
      expect(ciWorkflow).toContain('key: ${{ runner.os }}-ci-tools-osv-v2.7.1+actionlint-v1.7.12');
      expect(ciWorkflow).toContain(osvSha);
      expect(ciWorkflow).toContain(actionlintSha);
      expect(ciWorkflow).toContain('sha256sum --check');

      expect(securityWorkflow).toContain('path: ~/.cache/ci-tools');
      expect(securityWorkflow).toContain('key: ${{ runner.os }}-ci-tools-osv-v2.7.1');
      expect(securityWorkflow).toContain('${{ runner.os }}-ci-tools-osv-v2.7.1+');
      expect(securityWorkflow).toContain(osvSha);
      expect(securityWorkflow).toContain('sha256sum --check');
    });

    it('runs all read-only checks in parallel through log-run.sh --quiet and feeds failure-summary.ts', () => {
      const checksBlock = ciWorkflow.slice(
        ciWorkflow.indexOf('      - name: Static, i18n, workflow and release checks (parallel)'),
        ciWorkflow.indexOf('      - name: Detect comment-only TypeScript changes'),
      );
      for (const check of [
        'typecheck',
        'lint',
        'jsx-literals',
        'format',
        'actionlint',
        'shellcheck',
        'release-provenance',
        'rollback-guards',
      ]) {
        expect(checksBlock).toContain(`log-run.sh --quiet ${check} `);
      }
      expect(ciWorkflow).toContain('bun .github/ci/failure-summary.ts');
    });
  });
});
