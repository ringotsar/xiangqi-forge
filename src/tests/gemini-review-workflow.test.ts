/**
 * Guards the incremental Gemini review draft and its timeout recovery path.
 *
 * The publication JavaScript is extracted from the workflow itself and run with
 * small GitHub mocks, so these tests exercise the deployed script rather than a
 * second implementation of its decision logic.
 *
 * @packageDocumentation
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(
  resolve(process.cwd(), '.github/workflows/gemini-manual-pr-review.yml'),
  'utf8',
);

function workflowStep(name: string): string {
  const marker = `      - name: ${name}\n`;
  const start = workflow.indexOf(marker);
  if (start < 0) throw new Error(`Workflow step not found: ${name}`);
  const end = workflow.indexOf('\n      - name:', start + marker.length);
  return workflow.slice(start, end < 0 ? workflow.length : end);
}

/** Reads a literal YAML block belonging to one extracted workflow step. */
function literalBlock(step: string, key: string): string {
  const lines = step.split('\n');
  const start = lines.indexOf(`          ${key}: |`);
  if (start < 0) throw new Error(`Workflow block not found: ${key}`);
  const body: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim() === '') {
      body.push('');
    } else if (line.startsWith('            ')) {
      body.push(line.slice(12));
    } else {
      break;
    }
  }
  return body.join('\n');
}

const preparationStep = workflowStep('Prepare PR diff and incremental review file');
const geminiStep = workflowStep('Run Gemini Code Review');
const publicationStep = workflowStep('Post review comment or recover partial findings');
const publicationScript = literalBlock(publicationStep, 'script');

interface Comment {
  owner: string;
  repo: string;
  issue_number: number;
  body: string;
}

interface CoreMock {
  info(message: string): void;
  setFailed(message: string): void;
}

interface GithubMock {
  rest: {
    issues: {
      createComment(comment: Comment): Promise<void>;
    };
  };
}

interface ContextMock {
  repo: { owner: string; repo: string };
  issue: { number: number };
}

interface ProcessMock {
  env: { REVIEW_BODY: string; GEMINI_OUTCOME: string };
}

type RequireMock = (id: string) => unknown;
type PublicationScript = (
  require: RequireMock,
  process: ProcessMock,
  core: CoreMock,
  github: GithubMock,
  context: ContextMock,
) => Promise<void>;
type AsyncFunctionConstructor = new (...args: string[]) => PublicationScript;

// actions/github-script wraps its input in an async function, including top-level return.
const AsyncFunction = Object.getPrototypeOf(async function () {})
  .constructor as AsyncFunctionConstructor;
const runPublicationScript = new AsyncFunction(
  'require',
  'process',
  'core',
  'github',
  'context',
  publicationScript,
);

async function runPublication({
  saved,
  summary = '',
  outcome,
}: {
  saved: string | null;
  summary?: string;
  outcome: string;
}) {
  const comments: Comment[] = [];
  const failures: string[] = [];
  const infos: string[] = [];
  const fsMock = {
    existsSync(path: string): boolean {
      expect(path).toBe('.gemini-review/review.md');
      return saved !== null;
    },
    readFileSync(path: string, encoding: string): string {
      expect(path).toBe('.gemini-review/review.md');
      expect(encoding).toBe('utf8');
      return saved ?? '';
    },
  };

  await runPublicationScript(
    (id) => {
      if (id === 'node:fs') return fsMock;
      throw new Error(`Unexpected module requested by publication script: ${id}`);
    },
    { env: { REVIEW_BODY: summary, GEMINI_OUTCOME: outcome } },
    {
      info: (message) => infos.push(message),
      setFailed: (message) => failures.push(message),
    },
    {
      rest: {
        issues: {
          createComment: async (comment) => {
            comments.push(comment);
          },
        },
      },
    },
    { repo: { owner: 'owner', repo: 'repo' }, issue: { number: 42 } },
  );

  return { comments, failures, infos };
}

describe('Gemini manual PR review recovery', () => {
  it('prepares an empty draft and gives Gemini time-boxed incremental write instructions', () => {
    expect(workflow).toContain('    timeout-minutes: 20');
    expect(preparationStep).toContain(': > .gemini-review/review.md');
    expect(geminiStep).toContain('        timeout-minutes: 15');
    expect(geminiStep).toContain('        continue-on-error: true');

    const settings = JSON.parse(literalBlock(geminiStep, 'settings')) as {
      tools: { exclude: string[] };
    };
    expect(settings.tools.exclude).toEqual(['run_shell_command', 'replace']);
    const prompt = literalBlock(geminiStep, 'prompt');
    expect(prompt).toContain('For every finding, follow this order strictly');
    expect(prompt).toContain('Do not wait for final confirmation');
    expect(prompt).toContain('Never write only an HTML comment');
    expect(prompt).toContain('an affected file and line number');
    expect(prompt).toContain('"Analyse en cours"');
    expect(prompt).toContain('.gemini-review/review.md');
  });

  it('runs recovery after a failed or cancelled Gemini step, but not after an earlier step failure', () => {
    expect(publicationStep).toContain('if: ${{ !cancelled() &&');
    expect(publicationStep).toContain("steps.gemini_review.outcome == 'success'");
    expect(publicationStep).toContain("steps.gemini_review.outcome == 'failure'");
    expect(publicationStep).toContain("steps.gemini_review.outcome == 'cancelled'");
  });

  it('prefers the incremental draft over the action summary', async () => {
    const result = await runPublication({
      saved: '### Constat du fichier',
      summary: 'Ancien résumé',
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]).toMatchObject({
      owner: 'owner',
      repo: 'repo',
      issue_number: 42,
      body: '## Revue de code Gemini\n\n### Constat du fichier',
    });
  });

  it('falls back to the action summary when the draft is empty', async () => {
    const result = await runPublication({
      saved: '',
      summary: '### Résumé de secours',
      outcome: 'success',
    });

    expect(result.comments[0]?.body).toBe('## Revue de code Gemini\n\n### Résumé de secours');
    expect(result.failures).toEqual([]);
  });

  it('uses a substantive summary when the draft contains only an HTML comment', async () => {
    const saved = '<!-- review draft -->';
    const summary = '### Résumé récupéré';
    const result = await runPublication({ saved, summary, outcome: 'failure' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('## Revue de code Gemini — résultats partiels');
    expect(result.comments[0]?.body).toContain('### Résumé récupéré');
    expect(result.comments[0]?.body).not.toContain('<!-- review draft -->');
    const diagnostics = result.infos.join('\n');
    expect(diagnostics).toContain('"outcome":"failure"');
    expect(diagnostics).toContain(`"fileCharacters":${saved.length}`);
    expect(diagnostics).toContain(`"summaryCharacters":${summary.length}`);
    expect(diagnostics).toContain('"fileHasSubstantiveContent":false');
    expect(diagnostics).toContain('"summaryHasSubstantiveContent":true');
    expect(diagnostics).toContain('"selectedSource":"summary"');
    expect(diagnostics).not.toContain('Résumé récupéré');
    expect(diagnostics).not.toContain('review draft');
  });

  it.each(['failure', 'cancelled'])(
    'publishes saved findings as partial results after %s',
    async (outcome) => {
      const result = await runPublication({ saved: '### Découverte partielle', outcome });

      expect(result.failures).toEqual([]);
      expect(result.comments).toHaveLength(1);
      expect(result.comments[0]?.body).toContain('## Revue de code Gemini — résultats partiels');
      expect(result.comments[0]?.body).toContain('### Découverte partielle');
      expect(result.comments[0]?.body).toContain('Revue partielle');
    },
  );

  it('fails explicitly when an interrupted review saved no findings', async () => {
    const result = await runPublication({ saved: '', outcome: 'failure' });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
  });

  it('rejects HTML-only content from both sources after an interruption', async () => {
    const result = await runPublication({
      saved: '<!-- review draft -->',
      summary: '<!-- another placeholder -->',
      outcome: 'failure',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
    const diagnostics = result.infos.join('\n');
    expect(diagnostics).toContain('"fileHasSubstantiveContent":false');
    expect(diagnostics).toContain('"summaryHasSubstantiveContent":false');
    expect(diagnostics).toContain('"selectedSource":"none"');
  });

  it('rejects progress-only Markdown instead of publishing it as partial findings', async () => {
    const result = await runPublication({
      saved:
        '# Revue de code PR\n\n## Analyse en cours\n\nInitialisation de la revue de code. Analyse des modifications en cours.',
      outcome: 'failure',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
    const diagnostics = result.infos.join('\n');
    expect(diagnostics).toContain('"fileHasSubstantiveContent":false');
    expect(diagnostics).toContain('"selectedSource":"none"');
  });

  it('skips an empty successful review without failing the job', async () => {
    const result = await runPublication({ saved: null, outcome: 'success' });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual([]);
    expect(result.infos).toContain('Empty review, skipping comment.');
    expect(result.infos.join('\n')).toContain('"selectedSource":"none"');
  });
});
