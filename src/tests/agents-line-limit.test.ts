import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const MAX_AGENTS_LINES = 223;

function countLines(text: string): number {
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  if (normalized.length === 0) return 0;
  return normalized.split(/\r?\n/).length;
}

describe('AGENTS.md line limit', () => {
  it('keeps the repository AGENTS.md within 223 lines', () => {
    const content = readFileSync(resolve(process.cwd(), 'AGENTS.md'), 'utf8');
    const lineCount = countLines(content);

    expect(
      lineCount,
      `AGENTS.md has too many lines (${lineCount}). Maximum allowed is ${MAX_AGENTS_LINES}`,
    ).toBeLessThanOrEqual(MAX_AGENTS_LINES);
  });

  it('accepts 223 lines including blank lines and Markdown syntax', () => {
    const text = `${'# title\n\n'.repeat(111)}last line`;

    expect(countLines(`${text}\n`)).toBe(MAX_AGENTS_LINES);
    expect(countLines(text)).toBe(MAX_AGENTS_LINES);
  });

  it.each(['\n', '\r\n'])('rejects 224 lines with %j endings and no final newline', (ending) => {
    const text = Array.from({ length: 224 }, (_, i) => (i === 223 ? 'last' : '')).join(ending);

    expect(countLines(text)).toBe(224);
    expect(countLines(text)).toBeGreaterThan(MAX_AGENTS_LINES);
  });

  it('rejects 224 lines when the last line ends with a newline', () => {
    const text = 'line\n'.repeat(224);

    expect(countLines(text)).toBe(224);
    expect(countLines(text)).toBeGreaterThan(MAX_AGENTS_LINES);
  });
});
