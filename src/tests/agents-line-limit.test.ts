import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function lintAgents(text: string) {
  const [report] = await eslint.lintText(text, { filePath: 'AGENTS.md' });
  if (!report) throw new Error('ESLint returned no report for AGENTS.md');
  return report;
}

describe('AGENTS.md line limit', () => {
  it('accepts 219 lines including blank lines and Markdown syntax', async () => {
    const text = `${'# title\n\n'.repeat(109)}last line`;
    const withNewline = await lintAgents(`${text}\n`);
    const withoutNewline = await lintAgents(text);

    expect(withNewline.errorCount).toBe(0);
    expect(withNewline.warningCount).toBe(0);
    expect(withoutNewline.errorCount).toBe(0);
    expect(withoutNewline.warningCount).toBe(0);
  });

  it.each(['\n', '\r\n'])(
    'rejects 220 lines with %j endings and no final newline',
    async (ending) => {
      const report = await lintAgents(
        Array.from({ length: 220 }, (_, i) => (i === 219 ? 'last' : '')).join(ending),
      );

      expect(report.errorCount).toBe(1);
      expect(report.messages[0]?.ruleId).toBe('max-lines');
      expect(report.messages[0]?.message).toContain(
        'File has too many lines (220). Maximum allowed is 219',
      );
    },
  );

  it('rejects 220 lines when the last line ends with a newline', async () => {
    const report = await lintAgents('line\n'.repeat(220));

    expect(report.errorCount).toBe(1);
    expect(report.messages[0]?.ruleId).toBe('max-lines');
    expect(report.messages[0]?.message).toContain(
      'File has too many lines (220). Maximum allowed is 219',
    );
  });
});
