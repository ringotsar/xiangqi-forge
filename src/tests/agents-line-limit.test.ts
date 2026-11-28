import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function lintAgents(text: string) {
  return spawnSync(
    process.execPath,
    [resolve('node_modules/eslint/bin/eslint.js'), '--stdin', '--stdin-filename', 'AGENTS.md'],
    { input: text, encoding: 'utf8' },
  );
}

describe('AGENTS.md line limit', () => {
  it('accepts 219 lines including blank lines and Markdown syntax', () => {
    const text = `${'# title\n\n'.repeat(109)}last line`;
    const result = lintAgents(`${text}\n`);

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(lintAgents(text).status).toBe(0);
  });

  it.each(['\n', '\r\n'])('rejects 220 lines with %j endings and no final newline', (ending) => {
    const result = lintAgents(
      Array.from({ length: 220 }, (_, i) => (i === 219 ? 'last' : '')).join(ending),
    );

    expect(result.status).toBe(1);
    expect(result.stdout).toContain('File has too many lines (220). Maximum allowed is 219');
    expect(result.stdout).toContain('max-lines');
  });

  it('rejects 220 lines when the last line ends with a newline', () => {
    const result = lintAgents('line\n'.repeat(220));

    expect(result.status).toBe(1);
    expect(result.stdout).toContain('File has too many lines (220). Maximum allowed is 219');
  });
});
