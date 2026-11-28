import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TAIL_LINES, buildSummary, readLogs, tail } from '../../.github/ci/failure-summary';

describe('failure summary', () => {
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
      writeFileSync(join(directory, 'notes.txt'), 'ignored\n');
      expect(readLogs(directory)).toEqual([
        { name: 'lint', content: 'no-unused-vars\n' },
        { name: 'typecheck', content: 'TS2322\n' },
      ]);
    });
  });
});
