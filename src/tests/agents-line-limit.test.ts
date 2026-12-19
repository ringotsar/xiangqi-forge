import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'bun:test';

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
  it(`keeps the repository AGENTS.md within ${MAX_AGENTS_LINES} lines`, () => {
    const content = readFileSync(resolve(process.cwd(), 'AGENTS.md'), 'utf8');
    const lineCount = countLines(content);

    expect(
      lineCount,
      `AGENTS.md has too many lines (${lineCount}). Maximum allowed is ${MAX_AGENTS_LINES}`,
    ).toBeLessThanOrEqual(MAX_AGENTS_LINES);
  });

  it(`accepts ${MAX_AGENTS_LINES} lines including blank lines and Markdown syntax`, () => {
    const text = Array.from({ length: MAX_AGENTS_LINES }, (_, i) =>
      i % 2 === 0 ? '# title' : '',
    ).join('\n');

    expect(countLines(`${text}\n`)).toBe(MAX_AGENTS_LINES);
    expect(countLines(text)).toBe(MAX_AGENTS_LINES);
  });

  it.each(['\n', '\r\n'])(
    `rejects ${MAX_AGENTS_LINES + 1} lines with %j endings and no final newline`,
    (ending) => {
      const text = Array.from({ length: MAX_AGENTS_LINES + 1 }, (_, i) =>
        i === MAX_AGENTS_LINES ? 'last' : '',
      ).join(ending);

      expect(countLines(text)).toBe(MAX_AGENTS_LINES + 1);
      expect(countLines(text)).toBeGreaterThan(MAX_AGENTS_LINES);
    },
  );

  it(`rejects ${MAX_AGENTS_LINES + 1} lines when the last line ends with a newline`, () => {
    const text = 'line\n'.repeat(MAX_AGENTS_LINES + 1);

    expect(countLines(text)).toBe(MAX_AGENTS_LINES + 1);
    expect(countLines(text)).toBeGreaterThan(MAX_AGENTS_LINES);
  });
});
