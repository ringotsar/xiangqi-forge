/**
 * Turns the output of the failing `checks` commands into a job summary, so a red run explains itself
 * on its own page instead of hiding the reason in a log archive.
 *
 * @remarks
 * `checks` already pays a full billed minute for roughly forty seconds of work: reading a handful of
 * files it has just written costs nothing. The alternative — a model summarising the failure inside
 * the same job — would push the job past its minute and charge the extra minute to every failing run,
 * which is why this script only formats what the commands left behind.
 *
 * @packageDocumentation
 */
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Where `.github/ci/log-run.sh` writes the output of each failing command. */
export const LOG_DIRECTORY = '.ci-logs';

/** How many trailing lines of a log are kept. Enough for `bun lint`, `bun check` and `bun fmt` alike. */
export const TAIL_LINES = 40;

/** A log file, already read, ready to be formatted. */
export interface LogEntry {
  /** Command name, taken from the file name without its extension. */
  readonly name: string;
  /** Full content of the log. */
  readonly content: string;
}

/** The last `count` lines of a text, without a trailing newline. */
export function tail(text: string, count: number = TAIL_LINES): string {
  const lines = text.trimEnd().split('\n');
  return lines.slice(Math.max(0, lines.length - count)).join('\n');
}

/**
 * Markdown block listing the tail of every failing command.
 *
 * Empty logs are skipped: a command that failed without writing anything has nothing to add, and an
 * empty fence in the summary would suggest the output was lost.
 */
export function buildSummary(entries: readonly LogEntry[]): string {
  const rendered = entries
    .filter((entry) => entry.content.trim().length > 0)
    .map(
      (entry) =>
        `<details><summary><code>${entry.name}</code></summary>\n\n` +
        '```text\n' +
        `${tail(entry.content)}\n` +
        '```\n</details>',
    );
  if (rendered.length === 0) return '';
  return ['## Failing command', '', ...rendered, ''].join('\n');
}

/** Reads every log left by `.github/ci/log-run.sh`, sorted by name for a stable summary. */
export function readLogs(directory: string = LOG_DIRECTORY): LogEntry[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((file) => file.endsWith('.log'))
    .sort((a, b) => a.localeCompare(b))
    .map((file) => ({
      name: basename(file, '.log'),
      content: readFileSync(join(directory, file), 'utf8'),
    }));
}

function main(): void {
  const summary = buildSummary(readLogs());
  if (summary === '') {
    console.log('No command log to summarise.');
    return;
  }
  const target = process.env.GITHUB_STEP_SUMMARY;
  if (target) appendFileSync(target, summary);
  console.log(summary);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
