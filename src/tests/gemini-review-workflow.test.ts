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
const reviewIgnore = readFileSync(resolve(process.cwd(), '.gemini/review-ignore'), 'utf8');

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
const stagingStep = workflowStep('Stage temporary sensitive Gemini diagnostics');
const uploadStep = workflowStep('Upload temporary sensitive Gemini diagnostics');
const diagnosticsStep = workflowStep('Report Gemini execution diagnostics');
const diagnosticsScript = literalBlock(diagnosticsStep, 'script');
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
  notice(message: string): void;
  setFailed(message: string): void;
}

interface DiagnosticsCoreMock {
  notice(message: string): void;
}

interface DiagnosticsProcessMock {
  env: { GEMINI_OUTCOME: string; TELEMETRY_PATH: string };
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
type DiagnosticsScript = (
  require: RequireMock,
  process: DiagnosticsProcessMock,
  core: DiagnosticsCoreMock,
) => Promise<void>;
type DiagnosticsAsyncFunctionConstructor = new (...args: string[]) => DiagnosticsScript;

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
const DiagnosticsAsyncFunction = Object.getPrototypeOf(async function () {})
  .constructor as DiagnosticsAsyncFunctionConstructor;
const runDiagnosticsScript = new DiagnosticsAsyncFunction(
  'require',
  'process',
  'core',
  diagnosticsScript,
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
  const notices: string[] = [];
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
      notice: (message) => notices.push(message),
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

  return { comments, failures, infos, notices };
}

async function runDiagnostics({
  settings = '',
  telemetry = '',
  cliVersion = '0.74.1',
  cliVersionFails = false,
  outcome = 'failure',
}: {
  settings?: string;
  telemetry?: string;
  cliVersion?: string;
  cliVersionFails?: boolean;
  outcome?: string;
}) {
  const telemetryPath = '/tmp/gemini-review-telemetry.log';
  const files: Record<string, string> = { '.gemini/settings.json': settings };
  if (telemetry) files[telemetryPath] = telemetry;
  const notices: string[] = [];
  const removedPaths: string[] = [];
  const fsMock = {
    readFileSync(path: string, encoding: string): string {
      expect(encoding).toBe('utf8');
      if (!Object.prototype.hasOwnProperty.call(files, path)) {
        throw Object.assign(new Error(`Missing file: ${path}`), { code: 'ENOENT' });
      }
      return files[path] ?? '';
    },
    rmSync(path: string, options: { force: boolean }): void {
      expect(options).toEqual({ force: true });
      removedPaths.push(path);
    },
  };

  await runDiagnosticsScript(
    (id) => {
      if (id === 'node:fs') return fsMock;
      if (id === 'node:child_process') {
        return {
          execFileSync: (
            file: string,
            args: string[],
            options: { encoding: string; timeout: number },
          ) => {
            expect(file).toBe('gemini');
            expect(args).toEqual(['--version']);
            expect(options).toEqual({ encoding: 'utf8', timeout: 5000 });
            if (cliVersionFails) throw new Error('Version unavailable');
            return cliVersion;
          },
        };
      }
      throw new Error(`Unexpected module requested by diagnostics script: ${id}`);
    },
    { env: { GEMINI_OUTCOME: outcome, TELEMETRY_PATH: telemetryPath } },
    { notice: (message) => notices.push(message) },
  );

  return { notices, removedPaths, telemetryPath };
}

describe('Gemini manual PR review recovery', () => {
  it('prepares an empty draft and gives Gemini time-boxed incremental write instructions', () => {
    expect(workflow).toContain('    timeout-minutes: 20');
    expect(preparationStep).toContain(': > .gemini-review/review.md');
    expect(geminiStep).toContain('        timeout-minutes: 5\n');
    expect(geminiStep).toContain('        continue-on-error: true');
    expect(geminiStep).toContain('gemini_model: gemini-helium');
    expect(geminiStep).not.toContain('gemini_cli_version:');
    expect(geminiStep).toContain(
      'GEMINI_TELEMETRY_OUTFILE: ${{ runner.temp }}/gemini-review-telemetry.log',
    );

    const settings = JSON.parse(literalBlock(geminiStep, 'settings')) as {
      context: { fileFiltering: { customIgnoreFilePaths: string[] } };
      tools: { exclude: string[] };
      telemetry: {
        enabled: boolean;
        target: string;
        logPrompts: boolean;
        traces: boolean;
      };
    };
    expect(settings.context.fileFiltering.customIgnoreFilePaths).toEqual(['.gemini/review-ignore']);
    expect(settings.tools.exclude).toEqual(['run_shell_command', 'replace']);
    expect(
      reviewIgnore
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#')),
    ).toEqual([
      '!.gemini-review/',
      '.gemini-review/*',
      '!.gemini-review/diff.stat',
      '!.gemini-review/diff.patch',
      '!.gemini-review/review.md',
    ]);
    expect(settings.telemetry).toEqual({
      enabled: true,
      target: 'local',
      logPrompts: true,
      traces: true,
    });
    expect(stagingStep).toContain('gemini-artifacts/stdout.log');
    expect(stagingStep).toContain('gemini-artifacts/stderr.log');
    expect(stagingStep).toContain('"${TELEMETRY_PATH}"');
    expect(uploadStep).toContain(
      'uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2',
    );
    expect(uploadStep).toContain('          retention-days: 1\n');
    expect(uploadStep).toContain('          if-no-files-found: error\n');
    expect(diagnosticsStep).toContain('        continue-on-error: true');
    expect(diagnosticsStep).toContain('core.notice');
    expect(publicationStep).toContain('core.notice');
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
    const diagnostics = result.notices.join('\n');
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
    const diagnostics = result.notices.join('\n');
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
    const diagnostics = result.notices.join('\n');
    expect(diagnostics).toContain('"fileHasSubstantiveContent":false');
    expect(diagnostics).toContain('"selectedSource":"none"');
  });

  it('skips an empty successful review without failing the job', async () => {
    const result = await runPublication({ saved: null, outcome: 'success' });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual([]);
    expect(result.infos).toContain('Empty review, skipping comment.');
    expect(result.notices.join('\n')).toContain('"selectedSource":"none"');
  });
});

describe('Gemini execution diagnostics', () => {
  const record = (attributes: Record<string, unknown>) => JSON.stringify({ attributes }, null, 2);
  const payload = (notices: string[]) => {
    const prefix = 'Gemini execution diagnostics: ';
    expect(notices).toHaveLength(1);
    expect(notices[0]?.startsWith(prefix)).toBe(true);
    return JSON.parse(notices[0]?.slice(prefix.length) ?? '{}') as Record<string, unknown>;
  };

  it('annotates the installed CLI, observed models and allowlisted request parameters', async () => {
    const settings = JSON.stringify({
      context: { fileName: ['AGENTS.md'] },
      tools: { exclude: ['run_shell_command', 'replace'] },
      model: { requestTimeoutMs: 60000 },
      telemetry: { otlpHeaders: { Authorization: 'secret-header' } },
    });
    const telemetry = [
      record({
        'event.name': 'gemini_cli.config',
        model: 'auto',
        approval_mode: 'yolo',
        output_format: 'json',
        core_tools_enabled: 'read_file,write_file',
        debug_mode: false,
        sandbox_enabled: false,
        auth_type: 'gemini-api-key',
        log_user_prompts_enabled: false,
        'session.id': 'secret-session',
        'user.email': 'private@example.com',
      }),
      record({
        'event.name': 'gemini_cli.model_routing',
        decision_model: 'gemini-test-pro',
        decision_source: 'auto-router',
        routing_latency_ms: 123,
        failed: false,
        reasoning: 'sensitive routing reason',
      }),
      record({
        'event.name': 'gen_ai.client.inference.operation.details',
        'gen_ai.request.model': 'gemini-test-pro',
        'gen_ai.request.temperature': 0.2,
        'gen_ai.request.top_p': 0.9,
        'gen_ai.request.top_k': 40,
        'gen_ai.request.choice.count': 1,
        'gen_ai.request.max_tokens': 4096,
        'gen_ai.system_instructions': 'secret system prompt',
        'gen_ai.input.messages': 'secret input',
      }),
      record({
        'event.name': 'gemini_cli.api_request',
        model: 'gemini-test-pro',
        request_text: 'secret request',
      }),
      record({
        'event.name': 'gemini_cli.tool_call',
        function_name: 'read_file',
        function_args: '{"path":"secret.txt"}',
        success: true,
        decision: 'auto_accept',
      }),
    ].join('\n');

    const result = await runDiagnostics({ settings, telemetry });
    const diagnostics = payload(result.notices);

    expect(diagnostics).toMatchObject({
      outcome: 'failure',
      cliVersion: '0.74.1',
      cliVersionError: false,
      configuration: {
        model: 'auto',
        approvalMode: 'yolo',
        outputFormat: 'json',
        coreTools: ['read_file', 'write_file'],
        debugMode: false,
        sandboxEnabled: false,
        authType: 'gemini-api-key',
        logUserPromptsEnabled: false,
      },
      observedModels: ['gemini-test-pro'],
      generationEventCount: 1,
      generationParameters: [
        {
          model: 'gemini-test-pro',
          temperature: 0.2,
          topP: 0.9,
          topK: 40,
          candidateCount: 1,
          maxTokens: 4096,
        },
      ],
      routingDecisions: [
        {
          model: 'gemini-test-pro',
          source: 'auto-router',
          latencyMs: 123,
          failed: false,
        },
      ],
      toolCalls: { count: 1, names: ['read_file'], failedCount: 0 },
      projectSettings: {
        requestTimeoutMs: 60000,
        contextFileNames: ['AGENTS.md'],
        tools: { exclude: ['run_shell_command', 'replace'] },
      },
      settingsError: false,
      telemetry: {
        pathConfigured: true,
        available: true,
        readError: false,
        cleanupError: false,
        records: 5,
        invalidRecords: 0,
        truncated: false,
      },
    });
    expect(result.removedPaths).toEqual([result.telemetryPath]);
    const serialized = result.notices.join('\n');
    for (const sensitive of [
      'secret-session',
      'private@example.com',
      'sensitive routing reason',
      'secret system prompt',
      'secret input',
      'secret request',
      'secret.txt',
      'secret-header',
    ]) {
      expect(serialized).not.toContain(sensitive);
    }
  });

  it('extracts sanitized paths and error categories without leaking tool content', async () => {
    const sensitiveContent = 'top-secret-review-content';
    const sensitiveError =
      "File path '/workspace/.gemini-review/diff.patch' is ignored by configured ignore patterns.";
    const telemetry = [
      record({
        'event.name': 'gemini_cli.tool_call',
        function_name: 'read_file',
        function_args: JSON.stringify({ file_path: '.gemini-review/diff.patch' }),
        success: false,
        duration_ms: 12,
        error_type: 'validation_error',
        'error.message': sensitiveError,
      }),
      record({
        'event.name': 'gemini_cli.tool_call',
        function_name: 'write_file',
        function_args: JSON.stringify({
          file_path: '.gemini-review/review.md',
          content: sensitiveContent,
        }),
        success: true,
        duration_ms: 8,
      }),
    ].join('\n');

    const result = await runDiagnostics({ telemetry });
    const diagnostics = payload(result.notices);

    expect(diagnostics.toolCalls).toMatchObject({
      count: 2,
      names: ['read_file', 'write_file'],
      failedCount: 1,
      selectedDetails: [
        {
          name: 'read_file',
          success: false,
          durationMs: 12,
          path: '.gemini-review/diff.patch',
          argumentKeys: ['file_path'],
          errorType: 'validation_error',
          errorCategory: 'ignored_by_configured_ignore_patterns',
        },
        {
          name: 'write_file',
          success: true,
          durationMs: 8,
          path: '.gemini-review/review.md',
          contentCharacters: sensitiveContent.length,
          argumentKeys: ['content', 'file_path'],
        },
      ],
    });
    const serialized = result.notices.join('\n');
    expect(serialized).not.toContain(sensitiveContent);
    expect(serialized).not.toContain(sensitiveError);
    expect(serialized).not.toContain('/workspace/.gemini-review/diff.patch');
  });

  it('reports missing telemetry and CLI version failures without throwing', async () => {
    const result = await runDiagnostics({ cliVersionFails: true, outcome: 'cancelled' });

    expect(payload(result.notices)).toMatchObject({
      outcome: 'cancelled',
      cliVersion: '',
      cliVersionError: true,
      configuration: null,
      observedModels: [],
      generationEventCount: 0,
      generationParameters: [],
      routingDecisions: [],
      toolCalls: { count: 0, names: [], failedCount: 0 },
      projectSettings: {},
      settingsError: false,
      telemetry: {
        pathConfigured: true,
        available: false,
        readError: false,
        cleanupError: false,
        records: 0,
        invalidRecords: 0,
        truncated: false,
      },
    });
    expect(result.removedPaths).toEqual([result.telemetryPath]);
  });

  it('keeps complete telemetry records when the final record is truncated', async () => {
    const completeRecord = record({
      'event.name': 'gemini_cli.config',
      model: 'auto',
      approval_mode: 'yolo',
    });
    const result = await runDiagnostics({
      telemetry: `${completeRecord}\n{"attributes":`,
    });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'auto', approvalMode: 'yolo' },
      telemetry: {
        available: true,
        records: 1,
        invalidRecords: 0,
        truncated: true,
      },
    });
    expect(result.removedPaths).toEqual([result.telemetryPath]);
  });
});
