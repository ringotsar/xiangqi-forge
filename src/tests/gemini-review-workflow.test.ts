/**
 * Guards the incremental Gemini review draft and its timeout recovery path.
 *
 * The diagnostics and publication modules are imported directly and run with
 * small GitHub mocks, so these tests exercise the deployed files rather than a
 * second implementation extracted from YAML.
 *
 * @packageDocumentation
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'bun:test';
import {
  ALLOWED_EFFORTS,
  ALLOWED_MODELS,
  ALLOWED_TIMEOUT_MINUTES,
  DEFAULT_EFFORT,
  DEFAULT_MODEL,
  DEFAULT_TIMEOUT_MINUTES,
  TIMEOUT_HEADROOM_MINUTES,
  buildGeminiSettings,
  resolveReviewConfig,
  validateModelAndEffort,
  validateTimeoutMinutes,
} from '../../.github/ci/gemini-review-config.mjs';
import { runDiagnostics as runDiagnosticsModule } from '../../.github/ci/gemini-review-diagnostics.mjs';
import { runPublication as runPublicationModule } from '../../.github/ci/gemini-review-publication.mjs';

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

/** Reads a trusted here-document embedded in the preparation step. */
function heredocBlock(step: string, delimiter: string): string {
  const lines = step.split('\n');
  const start = lines.findIndex((line) => line.endsWith(`<<'${delimiter}'`));
  if (start < 0) throw new Error(`Here-document not found: ${delimiter}`);
  const end = lines.indexOf(`          ${delimiter}`, start + 1);
  if (end < 0) throw new Error(`Here-document terminator not found: ${delimiter}`);
  const body = lines.slice(start + 1, end).map((line) => {
    if (line.trim() === '') return '';
    if (!line.startsWith('          ')) {
      throw new Error(`Unexpected here-document indentation: ${delimiter}`);
    }
    return line.slice(10);
  });
  return `${body.join('\n')}\n`;
}

const checkoutTrustedStep = workflowStep('Checkout trusted workflow scripts');
const stageStep = workflowStep('Stage trusted review scripts');
const resolveReviewStep = workflowStep('Resolve review target and options');
const checkoutPullRequestStep = workflowStep('Checkout pull request');
const checkoutPrStep = workflowStep('Checkout target pull request');
const fetchBaseStep = workflowStep('Fetch PR base commit for diff');
const preparationStep = workflowStep('Prepare PR diff and incremental review file');
const reviewPolicy = heredocBlock(preparationStep, 'POLICY');
const reviewIgnore = heredocBlock(preparationStep, 'IGNORE');
const geminiStep = workflowStep('Run Gemini Code Review');
const diagnosticsStep = workflowStep('Report Gemini execution diagnostics');
const publicationStep = workflowStep('Post review comment or recover partial findings');
const removeLabelStep = workflowStep('Remove trigger label');

interface Comment {
  owner: string;
  repo: string;
  issue_number: number;
  body: string;
}

async function runPublication({
  saved,
  summary = '',
  outcome,
  diagnosticsOutcome = 'success',
  writeFileSucceededCount = 1,
  writeFileTelemetryComplete = true,
  prNumber,
  contextIssue = { number: 42 },
}: {
  saved: string | null;
  summary?: string;
  outcome: string;
  diagnosticsOutcome?: string;
  writeFileSucceededCount?: number | string;
  writeFileTelemetryComplete?: boolean | string;
  prNumber?: string;
  contextIssue?: { number?: number };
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
  const env: Record<string, string | undefined> = {
    REVIEW_BODY: summary,
    GEMINI_OUTCOME: outcome,
    GEMINI_DIAGNOSTICS_OUTCOME: diagnosticsOutcome,
    WRITE_FILE_SUCCEEDED_COUNT: String(writeFileSucceededCount),
    WRITE_FILE_TELEMETRY_COMPLETE: String(writeFileTelemetryComplete),
  };
  if (prNumber !== undefined) {
    env.PR_NUMBER = prNumber;
  }

  await runPublicationModule({
    fs: fsMock,
    env,
    core: {
      info: (message: string) => infos.push(message),
      notice: (message: string) => notices.push(message),
      setFailed: (message: string) => failures.push(message),
    },
    github: {
      rest: {
        issues: {
          createComment: async (comment: Comment) => {
            comments.push(comment);
          },
        },
      },
    },
    context: {
      repo: { owner: 'owner', repo: 'repo' },
      issue: contextIssue,
    },
  });

  return { comments, failures, infos, notices };
}

async function runDiagnostics({
  settings = '',
  telemetry = '',
  cliVersion = '0.74.1',
  cliVersionFails = false,
  telemetryReadFails = false,
  telemetryCleanupFails = false,
  outcome = 'failure',
  geminiModel,
  geminiEffort,
  onJsonParse,
}: {
  settings?: string;
  telemetry?: string;
  cliVersion?: string;
  cliVersionFails?: boolean;
  telemetryReadFails?: boolean;
  telemetryCleanupFails?: boolean;
  outcome?: string;
  geminiModel?: string;
  geminiEffort?: string;
  onJsonParse?: (text: string) => void;
}) {
  const telemetryPath = '/tmp/gemini-review-telemetry.log';
  const files: Record<string, string> = { '.gemini/settings.json': settings };
  if (telemetry) files[telemetryPath] = telemetry;
  const notices: string[] = [];
  const removedPaths: string[] = [];
  const outputs: Record<string, string> = {};
  const fsMock = {
    readFileSync(path: string, encoding: string): string {
      expect(encoding).toBe('utf8');
      if (path === telemetryPath && telemetryReadFails) {
        throw new Error('Telemetry read failed');
      }
      if (!Object.prototype.hasOwnProperty.call(files, path)) {
        throw Object.assign(new Error(`Missing file: ${path}`), { code: 'ENOENT' });
      }
      return files[path] ?? '';
    },
    rmSync(path: string, options: { force: boolean }): void {
      expect(options).toEqual({ force: true });
      removedPaths.push(path);
      if (telemetryCleanupFails) throw new Error('Telemetry cleanup failed');
    },
  };
  const env: Record<string, string | undefined> = {
    GEMINI_OUTCOME: outcome,
    TELEMETRY_PATH: telemetryPath,
  };
  if (geminiModel !== undefined) env.GEMINI_MODEL = geminiModel;
  if (geminiEffort !== undefined) env.GEMINI_EFFORT = geminiEffort;

  await runDiagnosticsModule({
    fs: fsMock,
    execFileSync: (
      file: string,
      args: string[],
      options: { encoding: string; timeout: number },
    ): string => {
      expect(file).toBe('gemini');
      expect(args).toEqual(['--version']);
      expect(options).toEqual({ encoding: 'utf8', timeout: 5000 });
      if (cliVersionFails) throw new Error('Version unavailable');
      return cliVersion;
    },
    env,
    core: {
      notice: (message: string) => notices.push(message),
      setOutput: (name: string, value: string) => {
        outputs[name] = value;
      },
    },
    json: {
      parse: (text: string) => {
        onJsonParse?.(text);
        return JSON.parse(text) as unknown;
      },
      stringify: JSON.stringify,
    },
  });

  return { notices, removedPaths, telemetryPath, outputs };
}

describe('Gemini manual PR review recovery', () => {
  it('keeps the pull request trigger, adds workflow_dispatch inputs, and preserves least-privilege permissions', () => {
    const header = workflow.slice(0, workflow.indexOf('\njobs:'));

    expect(header).toContain('on:\n  pull_request:\n    types: [labeled]');
    expect(header).toContain('  workflow_dispatch:\n    inputs:');
    expect(header).toContain(
      '      pr_number:\n        description: Pull request number to review\n        required: true\n        type: string',
    );
    expect(header).toContain(
      '      model:\n        description: Gemini model to use\n        required: true\n        type: choice\n        default: gemini-helium',
    );
    expect(header).toContain(
      '        options:\n          - gemini-helium\n          - gemini-4-hydrogen\n          - gemini-4-neon\n          - gemini-4-carbon',
    );
    expect(header).toContain('      effort:');
    expect(header).toContain(
      '        required: true\n        type: choice\n        default: default',
    );
    expect(header).toContain(
      '        options:\n          - default\n          - minimal\n          - low\n          - medium\n          - high\n          - xhigh',
    );
    expect(header).toContain('      timeout_minutes:');
    expect(header).toContain(
      "        required: true\n        type: choice\n        default: '15'\n        options:\n          - '15'\n          - '20'\n          - '30'\n          - '45'\n          - '60'",
    );
    expect(header).not.toMatch(/^\s*pull_request_target:/m);
    expect(header).toContain('permissions:\n  contents: read\n  pull-requests: write\n');
    expect(header.match(/^ {2}[a-z-]+: (?:read|write|none)$/gm)).toEqual([
      '  contents: read',
      '  pull-requests: write',
    ]);
  });

  it('scopes the job filter, concurrency group, trusted script staging, and label cleanup across both triggers', () => {
    const jobHeader = workflow.slice(workflow.indexOf('\njobs:'), workflow.indexOf('    steps:'));

    expect(jobHeader).toContain("github.event_name == 'workflow_dispatch'");
    expect(jobHeader).toContain(
      "(github.event_name == 'pull_request' && github.event.label.name == 'gemini-review')",
    );
    expect(jobHeader).toContain(
      "group: gemini-review-${{ github.event_name == 'workflow_dispatch' && (inputs.pr_number || github.run_id) || github.event.pull_request.number }}",
    );
    expect(checkoutTrustedStep).toContain(
      "ref: ${{ github.event_name == 'pull_request' && github.event.pull_request.base.sha || github.sha }}",
    );
    expect(checkoutTrustedStep).toContain('persist-credentials: false');
    expect(stageStep).toContain('scripts_dir="${RUNNER_TEMP}/gemini-review-scripts"');
    expect(stageStep).toContain('.github/ci/gemini-review-config.mjs');
    expect(stageStep).toContain('.github/ci/gemini-review-diagnostics.mjs');
    expect(stageStep).toContain('.github/ci/gemini-review-publication.mjs');
    expect(workflow.indexOf(checkoutTrustedStep)).toBeLessThan(workflow.indexOf(stageStep));
    expect(workflow.indexOf(stageStep)).toBeLessThan(workflow.indexOf(resolveReviewStep));
    expect(workflow.indexOf(resolveReviewStep)).toBeLessThan(
      workflow.indexOf(checkoutPullRequestStep),
    );
    expect(workflow.indexOf(checkoutPullRequestStep)).toBeLessThan(
      workflow.indexOf(checkoutPrStep),
    );
    expect(workflow.indexOf(checkoutPrStep)).toBeLessThan(workflow.indexOf(fetchBaseStep));
    expect(workflow.indexOf(fetchBaseStep)).toBeLessThan(workflow.indexOf(preparationStep));
    expect(resolveReviewStep).toContain('gemini-review-scripts');
    expect(resolveReviewStep).toContain('gemini-review-config.mjs');
    expect(resolveReviewStep).not.toContain('EVENT_BASE_SHA');
    expect(resolveReviewStep).not.toContain('EVENT_HEAD_SHA');
    expect(checkoutPullRequestStep).toContain("if: github.event_name == 'pull_request'");
    expect(checkoutPullRequestStep).toContain('persist-credentials: false');
    expect(checkoutPrStep).toContain("if: github.event_name == 'workflow_dispatch'");
    expect(checkoutPrStep).toContain('ref: ${{ steps.resolve_review.outputs.head-sha }}');
    expect(fetchBaseStep).toContain("if: github.event_name == 'workflow_dispatch'");
    expect(fetchBaseStep).toContain('git cat-file -e "${DIFF_BASE}^{commit}"');
    expect(fetchBaseStep).toContain('GIT_CONFIG_COUNT=1');
    expect(fetchBaseStep).toContain('http.${GITHUB_SERVER_URL}/.extraheader');
    expect(fetchBaseStep).toContain('git fetch --no-tags origin "${DIFF_BASE}"');
    expect(preparationStep).toContain(
      'SCRIPT_PATH="${RUNNER_TEMP}/gemini-review-scripts/gemini-review-config.mjs"',
    );
    expect(preparationStep).toContain('git diff --stat "${DIFF_BASE}...HEAD"');
    expect(diagnosticsStep).toContain('gemini-review-scripts');
    expect(diagnosticsStep).toContain('gemini-review-diagnostics.mjs');
    expect(publicationStep).toContain('gemini-review-scripts');
    expect(publicationStep).toContain('gemini-review-publication.mjs');
    expect(publicationStep).toContain('PR_NUMBER: ${{ steps.resolve_review.outputs.pr-number }}');
    expect(removeLabelStep).toContain("if: always() && github.event_name == 'pull_request'");
  });

  it('exposes the Gemini API secret only to the CLI step', () => {
    const secret = 'secrets.GEMINI_API_KEY';

    expect(workflow.split(secret)).toHaveLength(2);
    expect(geminiStep).toContain('gemini_api_key: ${{ secrets.GEMINI_API_KEY }}');
    expect(diagnosticsStep).not.toContain(secret);
    expect(publicationStep).not.toContain(secret);
  });

  it('prepares an empty draft and gives Gemini time-boxed incremental write instructions', () => {
    expect(workflow).toContain(
      "    timeout-minutes: ${{ github.event_name == 'workflow_dispatch' && ((inputs.timeout_minutes == '20' && 25) || (inputs.timeout_minutes == '30' && 35) || (inputs.timeout_minutes == '45' && 50) || (inputs.timeout_minutes == '60' && 65) || 20) || 20 }}",
    );
    expect(preparationStep).toContain(': > .gemini-review/review.md');
    expect(geminiStep).toContain(
      "        timeout-minutes: ${{ fromJSON(steps.resolve_review.outputs.timeout-minutes || '15') }}\n",
    );
    expect(geminiStep).toContain('        continue-on-error: true');
    expect(geminiStep).toContain('gemini_model: ${{ steps.resolve_review.outputs.model }}');
    expect(geminiStep).toContain('settings: ${{ steps.prepare_review.outputs.settings }}');
    expect(geminiStep).toContain(
      'gemini_cli_version: ${{ steps.gemini_cli_version.outputs.version }}',
    );
    expect(geminiStep).toContain(
      'GEMINI_TELEMETRY_OUTFILE: ${{ runner.temp }}/gemini-review-telemetry.log',
    );

    const settings = buildGeminiSettings({
      policyPath: '/tmp/gemini-review-config/review-policy.toml',
      ignorePath: '../../_temp/gemini-review-config/review-ignore',
      model: DEFAULT_MODEL,
      effort: DEFAULT_EFFORT,
    }) as {
      policyPaths: string[];
      context: { fileFiltering: { customIgnoreFilePaths: string[] } };
      tools: { exclude: string[] };
      telemetry: {
        enabled: boolean;
        target: string;
        logPrompts: boolean;
        traces: boolean;
      };
    };
    expect(settings.policyPaths).toEqual(['/tmp/gemini-review-config/review-policy.toml']);
    expect(settings.context.fileFiltering.customIgnoreFilePaths).toEqual([
      '../../_temp/gemini-review-config/review-ignore',
    ]);
    expect(preparationStep).toContain('policy_dir="${RUNNER_TEMP}/gemini-review-config"');
    expect(preparationStep).toContain('realpath --relative-to="${PWD}"');
    expect(preparationStep).toContain('test -s "${policy_dir}/review-policy.toml"');
    expect(preparationStep).toContain('test -s "${policy_dir}/review-ignore"');
    expect(preparationStep).toContain('buildGeminiSettings');
    expect(settings.tools.exclude).toEqual(['run_shell_command', 'replace']);
    expect(reviewPolicy).toContain('toolName = "write_file"');
    expect(reviewPolicy).toContain(
      'argsPattern = \'\\x00"file_path":"\\.gemini-review/review\\.md"\\x00\'',
    );
    expect(reviewPolicy).toContain('decision = "allow"\npriority = 999');
    expect(reviewPolicy).toContain('decision = "deny"\npriority = 998');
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
      logPrompts: false,
      traces: false,
    });
    expect(diagnosticsStep).toContain('        continue-on-error: true');
    expect(diagnosticsStep).toContain('gemini-review-diagnostics.mjs');
    expect(publicationStep).toContain('gemini-review-publication.mjs');
    expect(diagnosticsStep).not.toContain('const parseJsonStream');
    expect(publicationStep).not.toContain('const sanitizeMarkdown');
    const prompt = literalBlock(geminiStep, 'prompt');
    expect(prompt).toContain(
      'Focus on:\n0. Discrepancies between what the PR claims to achieve vs what it really does.\n1. Potential bugs and unhandled edge cases.',
    );
    expect(prompt).toContain('For every finding, follow this order strictly');
    expect(prompt).toContain('Do not wait for final confirmation');
    expect(prompt).toContain('Never write only an HTML comment');
    expect(prompt).toContain('an affected file and line number');
    expect(prompt).toContain('"Analyse en cours"');
    expect(prompt).toContain('.gemini-review/review.md');
  });

  it('uses one resolved CLI version for the cache and installer without an older-cache fallback', () => {
    const resolveStep = workflowStep('Resolve Gemini CLI version');
    const cacheStep = workflowStep('Cache npm packages for Gemini CLI');

    expect(resolveStep).toContain('id: gemini_cli_version');
    expect(resolveStep).toContain('npm view @google/gemini-cli@latest version');
    expect(resolveStep).toContain('[[ ! "${version}" =~');
    expect(resolveStep).toContain('echo "version=${version}" >> "${GITHUB_OUTPUT}"');
    expect(cacheStep).toContain(
      'key: ${{ runner.os }}-gemini-cli-npm-${{ steps.gemini_cli_version.outputs.version }}',
    );
    expect(cacheStep).not.toContain('restore-keys:');
    expect(geminiStep).toContain(
      'gemini_cli_version: ${{ steps.gemini_cli_version.outputs.version }}',
    );
    expect(workflow.indexOf(resolveStep)).toBeLessThan(workflow.indexOf(cacheStep));
    expect(workflow.indexOf(cacheStep)).toBeLessThan(workflow.indexOf(geminiStep));
  });

  it('allowlists only read, search and draft tools and disables background writers', () => {
    const settings = buildGeminiSettings({
      policyPath: '/tmp/gemini-review-config/review-policy.toml',
      ignorePath: '../../_temp/gemini-review-config/review-ignore',
      model: DEFAULT_MODEL,
      effort: DEFAULT_EFFORT,
    }) as {
      tools: { core: string[]; exclude: string[] };
    };

    expect(settings.tools).toEqual({
      core: ['read_file', 'grep_search', 'write_file'],
      exclude: ['run_shell_command', 'replace'],
    });
    expect(settings).toMatchObject({
      hooksConfig: { enabled: false },
      useWriteTodos: false,
      general: { plan: { enabled: false } },
      experimental: {
        enableAgents: false,
        taskTracker: false,
        autoMemory: false,
      },
      skills: { enabled: false },
    });
    expect(reviewPolicy).toContain(
      'settings.tools.core allowlists only read_file, grep_search and write_file',
    );
  });

  it('runs recovery after a failed or cancelled Gemini step, but not after an earlier step failure', () => {
    expect(diagnosticsStep).toContain('if: ${{ !cancelled() &&');
    expect(diagnosticsStep).toContain("steps.gemini_review.outcome == 'success'");
    expect(diagnosticsStep).toContain("steps.gemini_review.outcome == 'failure'");
    expect(diagnosticsStep).toContain("steps.gemini_review.outcome == 'cancelled'");
    expect(diagnosticsStep).toContain('id: gemini_diagnostics');
    expect(publicationStep).toContain('if: ${{ !cancelled() &&');
    expect(publicationStep).toContain(
      'WRITE_FILE_SUCCEEDED_COUNT: ${{ steps.gemini_diagnostics.outputs.write-file-succeeded-count }}',
    );
    expect(publicationStep).toContain(
      'WRITE_FILE_TELEMETRY_COMPLETE: ${{ steps.gemini_diagnostics.outputs.write-file-telemetry-complete }}',
    );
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

  it.each(['failure', 'cancelled', ''])(
    'blocks publication when the diagnostics outcome is %s',
    async (diagnosticsOutcome) => {
      const result = await runPublication({
        saved: '### Constat légitime',
        outcome: 'success',
        diagnosticsOutcome,
      });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini diagnostics did not complete successfully; review publication was blocked.',
      ]);
    },
  );

  it('blocks publication when successful diagnostics produced no outputs', async () => {
    expect(publicationStep).toContain(
      'GEMINI_DIAGNOSTICS_OUTCOME: ${{ steps.gemini_diagnostics.outcome }}',
    );
    const result = await runPublication({
      saved: '',
      summary: '### Résumé de secours légitime',
      outcome: 'success',
      writeFileSucceededCount: '',
      writeFileTelemetryComplete: '',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual([
      'Gemini diagnostics did not complete successfully; review publication was blocked.',
    ]);
  });

  it('fails closed when complete telemetry shows no successful confined write', async () => {
    const result = await runPublication({
      saved: '### Constat légitime',
      outcome: 'success',
      writeFileSucceededCount: 0,
      writeFileTelemetryComplete: true,
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual([
      'Gemini produced review content without a successful confined draft write.',
    ]);
  });

  it('does not let a summary fallback hide a complete zero-write telemetry proof', async () => {
    const result = await runPublication({
      saved: '',
      summary: '### Résumé de secours légitime',
      outcome: 'success',
      writeFileSucceededCount: 0,
      writeFileTelemetryComplete: true,
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual([
      'Gemini produced review content without a successful confined draft write.',
    ]);
    expect(result.notices.join('\n')).toContain('"selectedSource":"summary"');
  });

  it.each(['abc', '-1', '1.5'])(
    'rejects the malformed write count %s with complete telemetry',
    async (writeFileSucceededCount) => {
      const result = await runPublication({
        saved: '### Constat légitime',
        outcome: 'success',
        writeFileSucceededCount,
        writeFileTelemetryComplete: true,
      });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini diagnostics did not complete successfully; review publication was blocked.',
      ]);
    },
  );

  it('rejects malformed write counts even when telemetry is incomplete', async () => {
    for (const writeFileSucceededCount of ['abc', '-1', '1.5']) {
      const result = await runPublication({
        saved: '### Constat légitime',
        outcome: 'success',
        writeFileSucceededCount,
        writeFileTelemetryComplete: false,
      });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini diagnostics did not complete successfully; review publication was blocked.',
      ]);
    }
  });

  it.each(['yes', 'True', '1'])(
    'rejects the unexpected telemetry completeness value %s',
    async (writeFileTelemetryComplete) => {
      const result = await runPublication({
        saved: '### Constat légitime',
        outcome: 'success',
        writeFileSucceededCount: 0,
        writeFileTelemetryComplete,
      });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini diagnostics did not complete successfully; review publication was blocked.',
      ]);
    },
  );

  it('allows a substantive summary fallback when write telemetry is incomplete', async () => {
    const result = await runPublication({
      saved: '',
      summary: '### Résumé de secours légitime',
      outcome: 'success',
      writeFileSucceededCount: 0,
      writeFileTelemetryComplete: false,
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Résumé de secours légitime');
    expect(result.notices.join('\n')).toContain('"selectedSource":"summary"');
  });

  it('allows recovery when telemetry cannot prove the write count', async () => {
    const result = await runPublication({
      saved: '### Découverte partielle',
      outcome: 'failure',
      writeFileSucceededCount: 0,
      writeFileTelemetryComplete: false,
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Découverte partielle');
  });

  it.each(['failure', 'cancelled'])(
    'recovers a substantive draft after %s when batched telemetry missed its write',
    async (outcome) => {
      const result = await runPublication({
        saved: '### Découverte partielle',
        outcome,
        writeFileSucceededCount: 0,
        writeFileTelemetryComplete: true,
      });

      expect(result.failures).toEqual([]);
      expect(result.comments).toHaveLength(1);
      expect(result.comments[0]?.body).toContain('## Revue de code Gemini — résultats partiels');
      expect(result.comments[0]?.body).toContain('### Découverte partielle');
      expect(result.notices.join('\n')).toContain('"selectedSource":"file"');
    },
  );

  it.each(['failure', 'cancelled'])(
    'keeps blocking a summary-only fallback after %s with complete zero-write telemetry',
    async (outcome) => {
      const result = await runPublication({
        saved: '',
        summary: '### Résumé de secours légitime',
        outcome,
        writeFileSucceededCount: 0,
        writeFileTelemetryComplete: true,
      });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini produced review content without a successful confined draft write.',
      ]);
      expect(result.notices.join('\n')).toContain('"selectedSource":"summary"');
    },
  );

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
    const result = await runPublication({ saved: null, outcome: 'failure' });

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

  it('rejects unclosed HTML comments instead of publishing their fragments', async () => {
    const result = await runPublication({
      saved: '<!-- review draft',
      summary: '<!-- another placeholder',
      outcome: 'failure',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
    const diagnostics = result.notices.join('\n');
    expect(diagnostics).toContain('"fileHasSubstantiveContent":false');
    expect(diagnostics).toContain('"summaryHasSubstantiveContent":false');
    expect(diagnostics).toContain('"selectedSource":"none"');
  });

  it('recovers findings after an unclosed HTML marker cited in Markdown code', async () => {
    const examples = ['```md\n<!--\n```\n\n### Constat légitime', '`<!--`\n\n### Constat légitime'];
    for (const saved of examples) {
      const result = await runPublication({ saved, outcome: 'failure' });

      expect(result.failures).toEqual([]);
      expect(result.comments).toHaveLength(1);
      expect(result.comments[0]?.body).toContain('### Constat légitime');
      expect(result.notices.join('\n')).toContain('"fileHasSubstantiveContent":true');
    }
  });

  it.each(['<!-->', '<!--->'])(
    'recovers a finding after an empty HTML comment: %s',
    async (marker) => {
      const result = await runPublication({
        saved: `${marker}\n### Constat légitime`,
        outcome: 'failure',
      });

      expect(result.failures).toEqual([]);
      expect(result.comments).toHaveLength(1);
      expect(result.comments[0]?.body).toContain('### Constat légitime');
      expect(result.comments[0]?.body).not.toContain(marker);
    },
  );

  it('recovers findings after a backtick fence-like inline span', async () => {
    const result = await runPublication({
      saved: '```inline```\n\n### Constat légitime',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
  });

  it.each([
    '`\n\n```ts\n`x`\n```\n\n### Constat légitime',
    '`\n\n```ts\nx\n```\n`\n\n### Constat légitime',
  ])('does not pair inline backticks across a fenced block: %s', async (saved) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(result.notices.join('\n')).toContain('"fileHasSubstantiveContent":true');
  });

  it('removes an unclosed comment after an unmatched backtick before a fence', async () => {
    const result = await runPublication({
      saved: '### Constat légitime\n`\n<!-- brouillon\n```ts\n`x`\n```\n\n### Constat masqué',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(result.comments[0]?.body).not.toContain('brouillon');
    expect(result.comments[0]?.body).not.toContain('```ts');
    expect(result.comments[0]?.body).not.toContain('Constat masqué');
  });

  it('does not pair inline code across a fence cited inside an HTML comment', async () => {
    const saved = '<!--\n```ts\n-->\n`\n```ts\n// example src/app.ts:42\n```\n`';
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
    expect(result.notices.join('\n')).toContain('"fileHasSubstantiveContent":false');
  });

  it('does not treat an escaped backtick as an inline code opener', async () => {
    const result = await runPublication({
      saved: '\\` littéral\nTexte visible `',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('Texte visible');
    expect(result.notices.join('\n')).toContain('"fileHasSubstantiveContent":true');
  });

  it('removes an unclosed comment after an escaped backtick opener', async () => {
    const result = await runPublication({
      saved: '### Constat légitime\n\\` littéral\n<!-- brouillon\n`',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(result.comments[0]?.body).not.toContain('brouillon');
    expect(result.comments[0]?.body).not.toContain('<!--');
  });

  it('does not absorb a block HTML comment into an inline code span', async () => {
    const result = await runPublication({
      saved: '`foo\n<!-- comment -->\nbar`\n\n### Constat légitime',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(result.comments[0]?.body).not.toContain('<!-- comment -->');
  });

  it('still recognizes an escaped backtick as a closer inside an open code span', async () => {
    const saved = '`' + 'src/app.ts:42' + '\\' + '`';
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('src/app.ts:42');
    expect(result.notices.join('\n')).toContain('"fileHasSubstantiveContent":true');
  });

  it.each([
    ['inline HTML comment hiding a real block fence', 'texte <!--\n```ts\n-->\n`src/app.ts:42`'],
    [
      'words from an inline comment before a nested block comment',
      'Initialisation <!-- brouillon secret\n<!-- inner -->\n-->',
    ],
    [
      'repeated inline comment openers before a block fence',
      `${'<!--'.repeat(5000)}\n\`\`\`ts\n-->`,
    ],
    [
      'ambiguous comment and fence nesting without a real finding',
      '<!-- comment\n```ts\n-->\n`inline code with <!--`\n```\n### Constat légitime',
    ],
  ])('rejects non-substantive interrupted draft: %s', async (_label, saved) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
    expect(result.notices.join('\n')).toContain('"fileHasSubstantiveContent":false');
  });

  it('removes an inline comment prefix before a nested block comment', async () => {
    const result = await runPublication({
      saved: '### Constat légitime\nInitialisation <!-- brouillon secret\n<!-- inner -->\n-->',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(result.comments[0]?.body).not.toContain('<!--');
    expect(result.comments[0]?.body).not.toContain('-->');
    expect(result.comments[0]?.body).not.toContain('brouillon secret');
  });

  it('scans repeated openers after a non-space prefix without quadratic rescans', async () => {
    const result = await runPublication({
      saved: `x ${'<!--'.repeat(15000)}`,
      outcome: 'failure',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
  });

  it('does not search for a close behind every escaped comment opener', async () => {
    const result = await runPublication({
      saved: '\\<!--'.repeat(15000),
      outcome: 'failure',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
  });

  it('suppresses an ambiguous comment close after consecutive block comments', async () => {
    const result = await runPublication({
      saved:
        '### Constat légitime\nNote <!-- brouillon secret\n<!-- inner -->\n<!-- second -->\n-->\n### Constat suivant',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('### Constat légitime');
    expect(body).toContain('### Constat suivant');
    expect(body).not.toContain('brouillon secret');
    expect(body).not.toContain('-->');
  });

  it('suppresses draft text between an interrupting fence and its comment close', async () => {
    const result = await runPublication({
      saved:
        '### Constat légitime\nNote <!-- brouillon secret\n```ts\nconst a = 1;\n```\nsuite brouillon -->\n### Constat suivant',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('### Constat légitime');
    expect(body).toContain('### Constat suivant');
    expect(body).toContain('const a = 1;');
    expect(body).not.toContain('brouillon secret');
    expect(body).not.toContain('suite brouillon');
    expect(body).not.toContain('-->');
  });

  it.each([
    ['fence', 'Texte <!-- brouillon outer\n<!-- inner -->\n```ts\n-->\n```\n\n### Constat suivant'],
    ['inline code', 'Texte <!-- brouillon outer\n<!-- inner -->\n`-->`\n\n### Constat suivant'],
  ])('does not use a close inside %s to suppress the following finding', async (_name, saved) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat suivant');
    expect(result.comments[0]?.body).not.toContain('brouillon outer');
  });

  it('resumes after a complete inline comment following an interrupting fence', async () => {
    const result = await runPublication({
      saved: 'foo <!--\n```js\nx\n```\nbar <!-- a -->\nBogue réel dans src/a.ts:10',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('Bogue réel dans src/a.ts:10');
    expect(body).not.toContain('bar <!-- a -->');
  });

  it('does not pair a fence backtick with a later inline code span', async () => {
    const result = await runPublication({
      saved:
        'prefix <!--\n~~~\n`unclosed in fence\n~~~\nHIDDEN PLACEHOLDER\n--> `after`\nBogue réel dans src/a.ts:10',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('Bogue réel dans src/a.ts:10');
    expect(body).not.toContain('HIDDEN PLACEHOLDER');
    expect(body).not.toContain('-->');
    expect(body).toContain('`after`');
  });

  it.each([
    'prefix <!--\n```\n``` `unclosed in fence\n```\nHIDDEN\n--> `after`\nBogue réel dans src/a.ts:10',
    'prefix <!--\n<!-- `unclosed in block -->\nHIDDEN\n--> `after`\nBogue réel dans src/a.ts:10',
    '### Titre\nprefix <!--\n    `unclosed indented\nHIDDEN\n--> `after`\nBogue réel dans src/a.ts:10',
  ])('keeps code block backticks out of the inline close index %#', async (saved) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('Bogue réel dans src/a.ts:10');
    expect(body).not.toContain('HIDDEN');
    expect(body).not.toContain('-->');
  });

  it.each(['<!-->', '<!--->'])(
    'does not let an inline abrupt empty comment close an outer draft: %s',
    async (marker) => {
      const result = await runPublication({
        saved: `préfixe <!-- brouillon\n\`\`\`ts\nconst a = 1;\n\`\`\`\nfoo ${marker} suite brouillon -->\nBogue réel dans src/a.ts:10`,
        outcome: 'failure',
      });

      expect(result.failures).toEqual([]);
      expect(result.comments).toHaveLength(1);
      const body = result.comments[0]?.body ?? '';
      expect(body).toContain('Bogue réel dans src/a.ts:10');
      expect(body).not.toContain('suite brouillon');
      expect(body).not.toContain(marker);
      expect(body).not.toContain('-->');
    },
  );

  it('preserves an unclosed comment opener inside an indented code block', async () => {
    const result = await runPublication({
      saved:
        '### Constat légitime\n\n    <!-- literal <tag>\n    Texte du snippet\n\n### Constat suivant',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('    <!-- literal <tag>');
    expect(result.comments[0]?.body).toContain('    Texte du snippet');
    expect(result.comments[0]?.body).toContain('### Constat suivant');
  });

  it.each([
    [
      'leading indented code instead of trimming it into an HTML comment',
      '    <!-- literal\n\n### Constat légitime\n',
      ['    <!-- literal', '### Constat légitime'],
    ],
    [
      'a closed comment inside a tab-indented code block',
      '### Constat légitime\n\n\t<!-- literal -->\n\tTexte du snippet',
      ['\t<!-- literal -->', '\tTexte du snippet'],
    ],
    [
      'an escaped HTML comment opener as literal text',
      '### Constat légitime\n\\<!-- littéral\nTexte visible',
      ['\\<!-- littéral', 'Texte visible'],
    ],
  ])('preserves %s', async (_label, saved, expectedFragments) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    for (const fragment of expectedFragments) {
      expect(result.comments[0]?.body).toContain(fragment);
    }
  });

  it('does not let an earlier inline comment skip an indented code block', async () => {
    const result = await runPublication({
      saved: 'Texte <!-- outer\n\n    <!-- inner\n\n### Constat suivant',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('    <!-- inner');
    expect(result.comments[0]?.body).toContain('### Constat suivant');
    expect(result.comments[0]?.body).not.toContain('Texte <!-- outer');
  });

  it('does not mistake a four-space paragraph continuation for indented code', async () => {
    const result = await runPublication({
      saved: 'Texte du paragraphe\n    <!-- literal -->\nSuite visible',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('Texte du paragraphe');
    expect(result.comments[0]?.body).toContain('Suite visible');
    expect(result.comments[0]?.body).not.toContain('<!-- literal -->');
  });

  it('treats an unmatched backtick as text and removes a later unclosed comment', async () => {
    const result = await runPublication({
      saved: '### Constat légitime\n\n`foo <!-- brouillon',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(result.comments[0]?.body).not.toContain('brouillon');
    expect(result.comments[0]?.body).not.toContain('<!--');
  });

  it.each([
    'Initialisation de la revue de code (`diff.patch`) <!-- brouillon',
    '`<!--`',
    '`foo <!-- brouillon',
    '```md\n<!--\n```',
  ])('rejects code or an unclosed comment without a finding: %s', async (saved) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
  });

  it('removes an unclosed comment after a substantive finding before publication', async () => {
    const result = await runPublication({
      saved: '### Constat légitime\n\nDétails vérifiables.\n<!-- brouillon',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(result.comments[0]?.body).toContain('Détails vérifiables.');
    expect(result.comments[0]?.body).not.toContain('brouillon');
    expect(result.comments[0]?.body).not.toContain('<!--');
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

  it('rejects progress variants and placeholders in French and English', async () => {
    const result = await runPublication({
      saved:
        '## Analyse en cours…\n### Initialisation\n\nReview in progress...\nAnalyzing the changes\nTODO\nRevue en cours\nInitialisation en cours\nRevue partielle\nRevue de la PR en cours',
      outcome: 'failure',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
  });

  it.each(['## Revue de code Gemini', '## Revue de code Gemini — résultats partiels'])(
    'rejects the exact Gemini progress header: %s',
    async (header) => {
      const result = await runPublication({
        saved: `${header}\n\n### Analyse en cours`,
        outcome: 'failure',
      });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini was interrupted before writing any review findings.',
      ]);
    },
  );

  it.each(['### Analyse incorrecte du coup de canon', '### Analyse de sécurité manquante'])(
    'preserves a short finding that starts with Analyse: %s',
    async (saved) => {
      const result = await runPublication({ saved, outcome: 'failure' });

      expect(result.failures).toEqual([]);
      expect(result.comments).toHaveLength(1);
      expect(result.comments[0]?.body).toContain(saved);
    },
  );

  it.each([
    'src/app.ts:42',
    '(src/app.ts:42)',
    '.env:3',
    '.gitignore:12',
    'Makefile:42',
    'Dockerfile:10',
    '.github/CODEOWNERS:12',
    'v1.0/Makefile:10',
    '`src/app.ts#L42`',
    '### `src/app.ts:42`',
    '- `src/app.ts:42`',
    '1. Constat',
  ])('recognizes a structured finding before splitting sentence punctuation: %s', async (saved) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain(saved);
    expect(result.notices.join('\n')).toContain('"fileHasSubstantiveContent":true');
  });

  it.each(['1.2:3', 'v1.0:10', '1. 2.', '- 1', '### 42', '### v1.0:10'])(
    'rejects a numeric version, ratio or marker as a finding: %s',
    async (saved) => {
      const result = await runPublication({ saved, outcome: 'failure' });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini was interrupted before writing any review findings.',
      ]);
    },
  );

  it.each([
    'https://example.com:8080',
    '- https://example.com:8080',
    '### https://example.com:8080',
  ])('rejects a URL without a finding as substantive content: %s', async (saved) => {
    const result = await runPublication({ saved, outcome: 'failure' });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
  });

  it('preserves a finding that mentions a URL', async () => {
    const result = await runPublication({
      saved: 'Constat sur https://example.com:8080',
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toContain('Constat sur https://example.com:8080');
  });

  it.each(['1. Analyse en cours', '### 1. Analyse en cours'])(
    'does not mistake a numbered progress marker for a finding: %s',
    async (saved) => {
      const result = await runPublication({ saved, outcome: 'failure' });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual([
        'Gemini was interrupted before writing any review findings.',
      ]);
    },
  );

  it('rejects a long punctuation line without quadratic backtracking', async () => {
    const result = await runPublication({
      saved: 'a.'.repeat(25000),
      outcome: 'failure',
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Gemini was interrupted before writing any review findings.']);
  });

  it('bounds published comments to the GitHub body limit', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\n${'a'.repeat(70000)}`,
      outcome: 'failure',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toHaveLength(65000);
    expect(result.comments[0]?.body).toContain('### Constat légitime');
    expect(
      result.comments[0]?.body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]'),
    ).toBe(true);
  });

  it('escapes active Markdown when truncating a published comment', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\n<details>\n<pre>\n<?xml?>\n<!DOCTYPE html>\n<![CDATA[\n$$\n\\sum_{i=1}^{n} i\n${'a'.repeat(70000)}`,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('&lt;details>');
    expect(body).toContain('&lt;pre>');
    expect(body).not.toContain('<details>');
    expect(body).not.toContain('<pre>');
    expect(body).toContain('&lt;?xml?>');
    expect(body).toContain('&lt;!DOCTYPE html>');
    expect(body).toContain('&lt;![CDATA[');
    expect(body).not.toContain('<?xml');
    expect(body).not.toContain('<!DOCTYPE');
    expect(body).not.toContain('<![CDATA[');
    expect(body).toContain('\\$\\$');
    expect(body).toContain('sum_{i=1}^{n} i');
    expect(body).not.toContain('$$');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
  });

  it('does not split a surrogate pair when bounding a published comment', async () => {
    const header = '## Revue de code Gemini\n\n';
    const suffix = '\n\n[... résumé tronqué car dépassant la limite GitHub]';
    const maxBodyLength = 65000 - header.length - suffix.length;
    const prefix = '### Constat légitime\n';
    const saved = `${prefix}${'a'.repeat(maxBodyLength - prefix.length - 1)}😀${'tail'.repeat(100)}`;
    const result = await runPublication({ saved, outcome: 'success' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]?.body).toHaveLength(64999);
    expect(result.comments[0]?.body.endsWith(suffix)).toBe(true);
    expect(result.comments[0]?.body).not.toContain('😀');
  });

  it('escapes a code fence instead of repairing it during truncation', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\n\`\`\`ts\n${'a'.repeat(70000)}\n\`\`\``,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('### Constat légitime');
    expect(body).toContain('\\');
    expect(body).not.toContain('```');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
  });

  it('escapes a tilde fence instead of repairing it during truncation', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\n~~~ts\n${'a'.repeat(70000)}\n~~~`,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('\\');
    expect(body).not.toContain('~~~');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
  });

  it('escapes inline code and HTML comments cut by truncation', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\n\`${'a'.repeat(1000)}<!-- brouillon${'a'.repeat(70000)}\``,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('&lt;!-- brouillon');
    expect(body).not.toContain('<!--');
    expect(body).toContain('\\`');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
  });

  it('escapes an inline opener before a blank line during truncation', async () => {
    const suffix = '\n\n[... résumé tronqué car dépassant la limite GitHub]';
    const result = await runPublication({
      saved: `### Constat légitime\n\n\`foo\n\n${'a'.repeat(70000)}\``,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('\\`foo\n\n');
    expect(body.endsWith(`aa${suffix}`)).toBe(true);
  });

  it('escapes every backtick when an earlier unmatched delimiter precedes truncation', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\nUn backtick isolé \` ici.\n\n\`\`\`ts\n${'a'.repeat(70000)}\n\`\`\``,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('Un backtick isolé \\` ici.');
    expect(body).not.toContain('```');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
  });

  it('escapes multi-backtick delimiters and comments during truncation', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\n\`\`foo \`bar\` <!--${'a'.repeat(70000)}\`\``,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('\\`\\`foo \\`bar\\` &lt;!--');
    expect(body).not.toContain('<!--');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
  });

  it('bounds truncation at an inline opener without structural closing', async () => {
    const header = '## Revue de code Gemini\n\n';
    const suffix = '\n\n[... résumé tronqué car dépassant la limite GitHub]';
    const maxBodyLength = 65000 - header.length - suffix.length;
    const prefix = '### Constat légitime\n\n';
    const saved = `${prefix}${'a'.repeat(maxBodyLength - prefix.length - 2)}\`\`${'tail'.repeat(100)}\`\``;
    const result = await runPublication({ saved, outcome: 'success' });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    expect(body).toContain('### Constat légitime');
    expect(body).not.toContain('``');
    expect(body).toContain('\\`');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
  });

  it('keeps a bounded prefix when truncation input contains only escapable characters', async () => {
    const result = await runPublication({
      saved: `### Constat légitime\n\n${'\\`~'.repeat(30000)}`,
      outcome: 'success',
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    const body = result.comments[0]?.body ?? '';
    const prefix = body.slice('## Revue de code Gemini\n\n'.length);
    expect(prefix.length).toBeGreaterThan(60000);
    expect(prefix).toContain('\\`');
    expect(prefix).toContain('\\~');
    expect(body.length).toBeLessThanOrEqual(65000);
    expect(body.endsWith('\n\n[... résumé tronqué car dépassant la limite GitHub]')).toBe(true);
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
      policyPaths: ['/tmp/gemini-review-config/review-policy.toml'],
      context: {
        fileName: ['AGENTS.md'],
        fileFiltering: {
          customIgnoreFilePaths: ['../../_temp/gemini-review-config/review-ignore'],
        },
      },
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
        'event.name': 'gemini_cli.model_routing',
        decision_model: 'gemini-test-pro',
        decision_source: 'auto-router',
        routing_latency_ms: 456,
        failed: false,
        reasoning: 'another sensitive routing reason',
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
      record({
        'event.name': 'gemini_cli.tool_call',
        function_name: 'write_file',
        function_args: '{"file_path":".gemini-review/review.md","content":"secret draft"}',
        success: true,
        decision: 'auto_accept',
      }),
      record({
        'event.name': 'gemini_cli.tool_call',
        function_name: 'write_file',
        function_args: '{"file_path":"/private/absolute/path","content":"secret canary"}',
        success: false,
        decision: 'reject',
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
      routingEventCount: 2,
      routingDecisions: [
        {
          model: 'gemini-test-pro',
          source: 'auto-router',
          failed: false,
        },
      ],
      toolCalls: {
        count: 3,
        names: ['read_file', 'write_file'],
        failedCount: 1,
        writeFileCalls: { count: 2, succeededCount: 1, failedCount: 1 },
      },
      projectSettings: {
        policyPaths: ['/tmp/gemini-review-config/review-policy.toml'],
        contextFileNames: ['AGENTS.md'],
        customIgnoreFilePaths: ['../../_temp/gemini-review-config/review-ignore'],
        tools: { exclude: ['run_shell_command', 'replace'] },
      },
      settingsError: false,
      telemetry: {
        pathConfigured: true,
        available: true,
        readError: false,
        cleanupError: false,
        records: 8,
        invalidRecords: 0,
        truncated: false,
      },
    });
    expect(result.removedPaths).toEqual([result.telemetryPath]);
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '1',
      'write-file-telemetry-complete': 'true',
    });
    const serialized = result.notices.join('\n');
    expect(serialized).not.toContain('latencyMs');
    expect(serialized).not.toContain('requestTimeoutMs');
    for (const sensitive of [
      'secret-session',
      'private@example.com',
      'sensitive routing reason',
      'another sensitive routing reason',
      'secret system prompt',
      'secret input',
      'secret request',
      'secret.txt',
      'secret draft',
      'secret canary',
      '/private/absolute/path',
      'secret-header',
    ]) {
      expect(serialized).not.toContain(sensitive);
    }
  });

  it('bounds annotated collections while preserving total event counts', async () => {
    const config = record({
      'event.name': 'gemini_cli.config',
      core_tools_enabled: Array.from({ length: 25 }, (_, index) => `tool-${index}`).join(','),
    });
    const generations = Array.from({ length: 25 }, (_, index) =>
      record({
        'event.name': 'gen_ai.client.inference.operation.details',
        'gen_ai.request.model': `model-${index}`,
      }),
    );
    const routings = Array.from({ length: 25 }, (_, index) =>
      record({
        'event.name': 'gemini_cli.model_routing',
        decision_model: `route-${index}`,
        decision_source: 'test',
      }),
    );
    const tools = Array.from({ length: 25 }, (_, index) =>
      record({
        'event.name': 'gemini_cli.tool_call',
        function_name: `tool-${index}`,
        success: true,
      }),
    );
    const result = await runDiagnostics({
      telemetry: [config, ...generations, ...routings, ...tools].join('\n'),
    });
    const diagnostics = payload(result.notices);

    expect(diagnostics).toMatchObject({
      configuration: {
        coreTools: Array.from({ length: 20 }, (_, index) => `tool-${index}`),
      },
    });
    expect(diagnostics.observedModels).toHaveLength(20);
    expect(diagnostics.generationEventCount).toBe(25);
    expect(diagnostics.generationParameters).toHaveLength(20);
    expect(diagnostics.routingEventCount).toBe(25);
    expect(diagnostics.routingDecisions).toHaveLength(20);
    expect(diagnostics).toMatchObject({
      toolCalls: {
        count: 25,
        names: Array.from({ length: 20 }, (_, index) => `tool-${index}`),
      },
    });
  });

  it('normalizes and bounds primitive diagnostic values', async () => {
    const huge = 'x'.repeat(1000);
    const secret = { secret: 'secret-marker' };
    const config = record({
      'event.name': 'gemini_cli.config',
      model: huge,
      approval_mode: secret,
      core_tools_enabled: `${huge},read_file`,
      debug_mode: 'true',
      sandbox_enabled: true,
      auth_type: huge,
      log_user_prompts_enabled: false,
    });
    const generation = record({
      'event.name': 'gen_ai.client.inference.operation.details',
      'gen_ai.request.model': huge,
      'gen_ai.request.temperature': huge,
      'gen_ai.request.top_p': 0.5,
      'gen_ai.output.type': secret,
    });
    const routing = record({
      'event.name': 'gemini_cli.model_routing',
      decision_model: huge,
      decision_source: secret,
      failed: 'false',
    });
    const tool = record({
      'event.name': 'gemini_cli.tool_call',
      function_name: huge,
      success: true,
    });
    const result = await runDiagnostics({
      settings: JSON.stringify({ policyPaths: [huge] }),
      telemetry: [config, generation, routing, tool].join('\n'),
      cliVersion: huge,
    });
    const diagnostics = payload(result.notices);
    const serialized = result.notices.join('\n');

    expect(serialized).not.toContain('secret-marker');
    expect(serialized).not.toContain('x'.repeat(201));
    expect(diagnostics.cliVersion).toBe('x'.repeat(200));
    expect(diagnostics.configuration).toEqual({
      model: 'x'.repeat(200),
      coreTools: ['x'.repeat(200), 'read_file'],
      sandboxEnabled: true,
      authType: 'x'.repeat(200),
      logUserPromptsEnabled: false,
    });
    expect(diagnostics.observedModels).toEqual(['x'.repeat(200)]);
    expect(diagnostics.generationParameters).toEqual([{ model: 'x'.repeat(200), topP: 0.5 }]);
    expect(diagnostics.routingDecisions).toEqual([{ model: 'x'.repeat(200) }]);
    expect(diagnostics).toMatchObject({
      toolCalls: { names: ['x'.repeat(200)] },
      projectSettings: { policyPaths: ['x'.repeat(200)] },
    });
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
      routingEventCount: 0,
      routingDecisions: [],
      toolCalls: {
        count: 0,
        names: [],
        failedCount: 0,
        writeFileCalls: { count: 0, succeededCount: 0, failedCount: 0 },
      },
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
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '0',
      'write-file-telemetry-complete': 'false',
    });
  });

  it('reports settings, telemetry read and cleanup errors while attempting removal', async () => {
    const result = await runDiagnostics({
      settings: '{invalid',
      telemetryReadFails: true,
      telemetryCleanupFails: true,
    });

    expect(payload(result.notices)).toMatchObject({
      settingsError: true,
      telemetry: {
        pathConfigured: true,
        available: false,
        readError: true,
        cleanupError: true,
        records: 0,
        invalidRecords: 0,
        truncated: false,
      },
    });
    expect(result.removedPaths).toEqual([result.telemetryPath]);
  });

  it('normalizes and bounds settings arrays before annotation', async () => {
    const policyPaths = Array.from({ length: 25 }, (_, index) => `policy-${index}`);
    const settings = JSON.stringify({
      policyPaths: [...policyPaths, 42],
      context: {
        fileName: { unexpected: 'not-array' },
        fileFiltering: {
          customIgnoreFilePaths: [
            '../../_temp/gemini-review-config/review-ignore',
            null,
            42,
            'AGENTS.md',
          ],
        },
      },
      tools: {
        core: [...policyPaths, 42],
        include: [...policyPaths, { unexpected: 'not-a-tool' }],
        exclude: ['run_shell_command', null, 42, 'replace'],
      },
    });
    const result = await runDiagnostics({ settings });
    const diagnostics = payload(result.notices);

    expect(diagnostics).toMatchObject({
      projectSettings: {
        policyPaths: policyPaths.slice(0, 20),
        customIgnoreFilePaths: ['../../_temp/gemini-review-config/review-ignore', 'AGENTS.md'],
        tools: {
          core: policyPaths.slice(0, 20),
          include: policyPaths.slice(0, 20),
          exclude: ['run_shell_command', 'replace'],
        },
      },
    });
    expect(JSON.stringify(diagnostics)).not.toContain('contextFileNames');
    expect(JSON.stringify(diagnostics)).not.toContain('not-array');
    expect(JSON.stringify(diagnostics)).not.toContain('not-a-tool');
  });

  it('does not treat whitespace-only telemetry as a complete write proof', async () => {
    const result = await runDiagnostics({ telemetry: '  \n\t' });

    expect(payload(result.notices)).toMatchObject({
      telemetry: {
        available: true,
        records: 0,
        invalidRecords: 0,
        truncated: false,
      },
    });
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '0',
      'write-file-telemetry-complete': 'false',
    });
  });

  it('recognizes native metric envelopes separately from log records', async () => {
    const config = record({ 'event.name': 'gemini_cli.config', model: 'gemini-helium' });
    const write = record({
      'event.name': 'gemini_cli.tool_call',
      function_name: 'write_file',
      success: true,
    });
    const metric = JSON.stringify(
      {
        resource: { attributes: { 'service.name': 'gemini-cli' } },
        scopeMetrics: [
          {
            scope: { name: 'gemini-sdk' },
            metrics: [
              {
                descriptor: { name: 'gemini_cli.duration' },
                dataPointType: 0,
                dataPoints: [{ value: 1 }],
              },
            ],
          },
        ],
      },
      null,
      2,
    );
    const result = await runDiagnostics({
      telemetry: `${config}\n${write}\n${metric}`,
    });

    expect(payload(result.notices)).toMatchObject({
      telemetry: {
        records: 3,
        recognizedRecords: 3,
        logRecords: 2,
        spanRecords: 0,
        metricRecords: 1,
        cliEventCount: 2,
        unrecognizedRecords: 0,
      },
    });
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '1',
      'write-file-telemetry-complete': 'true',
    });
  });

  it('does not count span attributes as CLI log events or write proofs', async () => {
    const config = record({ 'event.name': 'gemini_cli.config', model: 'gemini-helium' });
    const span = JSON.stringify(
      {
        name: 'gemini_cli.tool_call',
        kind: 0,
        _spanContext: { traceId: 'trace-id', spanId: 'span-id', traceFlags: 1 },
        parentSpanContext: { spanId: 'parent-span-id' },
        startTime: [1, 0],
        endTime: [1, 1],
        status: { code: 0 },
        attributes: {
          'event.name': 'gemini_cli.tool_call',
          function_name: 'write_file',
          success: true,
        },
        links: [],
        events: [],
        _duration: [0, 1],
        _ended: true,
        resource: { attributes: {} },
        instrumentationScope: { name: 'gemini-sdk' },
      },
      null,
      2,
    );
    const result = await runDiagnostics({ telemetry: `${config}\n${span}` });

    expect(payload(result.notices)).toMatchObject({
      toolCalls: { count: 0, writeFileCalls: { count: 0, succeededCount: 0 } },
      telemetry: {
        records: 2,
        recognizedRecords: 2,
        logRecords: 1,
        spanRecords: 1,
        metricRecords: 0,
        cliEventCount: 1,
        unrecognizedRecords: 0,
      },
    });
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '0',
      'write-file-telemetry-complete': 'true',
    });
  });

  it.each([
    ['array', '[{"attributes":{"event.name":"gemini_cli.config"}}]'],
    ['empty array', '[]'],
    ['object without attributes', '{}'],
    ['malformed metric envelope', '{"resource":{},"scopeMetrics":[{}]}'],
    [
      'malformed span with attributes',
      '{"attributes":{"event.name":"gemini_cli.tool_call"},"startTime":[1,0]}',
    ],
  ])('marks an unrecognized telemetry format as incomplete: %s', async (_name, telemetry) => {
    const result = await runDiagnostics({ telemetry });

    expect(payload(result.notices)).toMatchObject({
      telemetry: {
        records: 1,
        recognizedRecords: 0,
        cliEventCount: 0,
        unrecognizedRecords: 1,
      },
    });
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '0',
      'write-file-telemetry-complete': 'false',
    });
  });

  it('marks telemetry with any unrecognized record as incomplete', async () => {
    const valid = record({ 'event.name': 'gemini_cli.config', model: 'gemini-helium' });
    const result = await runDiagnostics({ telemetry: `${valid}\n{}` });

    expect(payload(result.notices)).toMatchObject({
      telemetry: {
        records: 2,
        recognizedRecords: 1,
        cliEventCount: 1,
        unrecognizedRecords: 1,
      },
    });
    expect(result.outputs['write-file-telemetry-complete']).toBe('false');
  });

  it('accepts one leading UTF-8 BOM in telemetry', async () => {
    const valid = JSON.stringify({
      attributes: { 'event.name': 'gemini_cli.config', model: 'gemini-helium' },
    });
    const result = await runDiagnostics({ telemetry: `\uFEFF${valid}` });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'gemini-helium' },
      telemetry: {
        available: true,
        records: 1,
        invalidRecords: 0,
        truncated: false,
      },
    });
  });

  it.each(['\v', '\f', '\u00a0'])(
    'marks non-JSON Unicode whitespace as incomplete telemetry: %s',
    async (prefix) => {
      const valid = JSON.stringify({
        attributes: { 'event.name': 'gemini_cli.config', model: 'gemini-helium' },
      });
      const result = await runDiagnostics({ telemetry: `${prefix}${valid}` });

      expect(payload(result.notices)).toMatchObject({
        telemetry: {
          available: true,
          records: 0,
          invalidRecords: 0,
          truncated: true,
        },
      });
      expect(result.outputs['write-file-telemetry-complete']).toBe('false');
    },
  );

  it('marks prefixed non-JSON telemetry incomplete while recovering valid records', async () => {
    const complete = record({
      'event.name': 'gemini_cli.config',
      model: 'gemini-helium',
    });
    const prefixed = `WARN ${record({
      'event.name': 'gemini_cli.tool_call',
      function_name: 'write_file',
      success: true,
    })}`;
    const result = await runDiagnostics({ telemetry: `${complete}\n${prefixed}` });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'gemini-helium' },
      telemetry: {
        available: true,
        records: 1,
        invalidRecords: 0,
        truncated: true,
      },
    });
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '0',
      'write-file-telemetry-complete': 'false',
    });
  });

  it('recovers valid records after unmatched text and mismatched delimiters', async () => {
    const first = record({
      'event.name': 'gen_ai.client.inference.operation.details',
      'gen_ai.request.model': 'gemini-test-pro',
    });
    const second = record({
      'event.name': 'gen_ai.client.inference.operation.details',
      'gen_ai.request.model': 'gemini-helium',
    });
    const malformed = '{"attributes":{"event.name":"broken","items":[}}';
    const result = await runDiagnostics({
      telemetry: `noise {\n${first}\n${malformed}\n${second}`,
    });

    expect(payload(result.notices)).toMatchObject({
      observedModels: ['gemini-test-pro', 'gemini-helium'],
      generationEventCount: 2,
      telemetry: {
        available: true,
        records: 2,
        invalidRecords: 1,
        truncated: true,
      },
    });
  });

  it('recovers the next record after a literal newline in an unclosed JSON string', async () => {
    const valid = record({
      'event.name': 'gemini_cli.config',
      model: 'gemini-helium',
    });
    const result = await runDiagnostics({
      telemetry: `{"attributes":{"event.name":"broken\n${valid}`,
    });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'gemini-helium' },
      telemetry: {
        available: true,
        records: 1,
        invalidRecords: 1,
        truncated: true,
      },
    });
    expect(result.outputs['write-file-telemetry-complete']).toBe('false');
  });

  it('recovers after a mismatched delimiter with nested active roots', async () => {
    const valid = record({
      'event.name': 'gemini_cli.config',
      model: 'gemini-helium',
    });
    const result = await runDiagnostics({
      telemetry: `{"a":\n{"a":]\n${valid}`,
    });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'gemini-helium' },
      telemetry: {
        available: true,
        records: 1,
        invalidRecords: 1,
        truncated: true,
      },
    });
    expect(result.outputs['write-file-telemetry-complete']).toBe('false');
  });

  it('parses compact and unindented JSON records without treating nested braces as roots', async () => {
    const compact = JSON.stringify({
      attributes: {
        'event.name': 'gen_ai.client.inference.operation.details',
        'gen_ai.request.model': 'gemini-test-pro',
      },
    });
    const unindented = `{
"attributes":
{
"event.name": "gemini_cli.config",
"model": "gemini-helium",
"approval_mode": "yolo"
}
}`;
    const result = await runDiagnostics({ telemetry: `${compact}\n${unindented}` });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'gemini-helium', approvalMode: 'yolo' },
      observedModels: ['gemini-test-pro'],
      telemetry: {
        available: true,
        records: 2,
        invalidRecords: 0,
        truncated: false,
      },
    });
  });

  it('parses compact records concatenated on the same line', async () => {
    const first = JSON.stringify({
      attributes: { 'event.name': 'gemini_cli.config', model: 'gemini-helium' },
    });
    const second = JSON.stringify({
      attributes: {
        'event.name': 'gemini_cli.tool_call',
        function_name: 'write_file',
        success: true,
      },
    });
    const result = await runDiagnostics({ telemetry: `${first}${second}` });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'gemini-helium' },
      toolCalls: { writeFileCalls: { count: 1, succeededCount: 1, failedCount: 0 } },
      telemetry: {
        available: true,
        records: 2,
        invalidRecords: 0,
        truncated: false,
      },
    });
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '1',
      'write-file-telemetry-complete': 'true',
    });
  });

  it('parses JSON roots separated by whitespace and indented at line starts', async () => {
    const config = JSON.stringify({
      attributes: { 'event.name': 'gemini_cli.config', model: 'gemini-helium' },
    });
    const write = JSON.stringify({
      attributes: {
        'event.name': 'gemini_cli.tool_call',
        function_name: 'write_file',
        success: true,
      },
    });
    const result = await runDiagnostics({
      telemetry: `${config} \t${write}\n  ${config}\n\t${write}`,
    });

    expect(payload(result.notices)).toMatchObject({
      configuration: { model: 'gemini-helium' },
      toolCalls: { writeFileCalls: { count: 2, succeededCount: 2, failedCount: 0 } },
      telemetry: {
        available: true,
        records: 4,
        invalidRecords: 0,
        truncated: false,
      },
    });
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '2',
      'write-file-telemetry-complete': 'true',
    });
  });

  it('does not reparse nested candidates of a malformed outer record', async () => {
    const depth = 200;
    const telemetry = `${'{"a":\n'.repeat(depth)}tru\n${'}\n'.repeat(depth)}`;
    const parsedLengths: number[] = [];
    const result = await runDiagnostics({
      telemetry,
      onJsonParse: (text) => parsedLengths.push(text.length),
    });

    expect(parsedLengths).toEqual([telemetry.trimEnd().length]);
    expect(payload(result.notices)).toMatchObject({
      telemetry: {
        available: true,
        records: 0,
        invalidRecords: 1,
        truncated: false,
      },
    });
    expect(result.outputs['write-file-telemetry-complete']).toBe('false');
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
    expect(result.outputs).toEqual({
      'write-file-succeeded-count': '0',
      'write-file-telemetry-complete': 'false',
    });
  });

  it('reports allowlisted model overrides and requested model/effort without leaking extra fields', async () => {
    const settings = JSON.stringify({
      modelConfigs: {
        customOverrides: [
          {
            match: { model: 'gemini-4-neon', secretField: 'must-not-leak' },
            modelConfig: {
              apiKey: 'must-not-leak-2',
              generateContentConfig: {
                thinkingConfig: {
                  thinkingLevel: 'HIGH',
                  thinkingBudget: 1234,
                },
              },
            },
          },
        ],
      },
    });
    const result = await runDiagnostics({
      settings,
      geminiModel: 'gemini-4-neon',
      geminiEffort: 'high',
    });
    const diagnostics = payload(result.notices);
    const serialized = result.notices.join('\n');

    expect(diagnostics).toMatchObject({
      requestedModel: 'gemini-4-neon',
      requestedEffort: 'high',
      projectSettings: {
        modelOverrides: [{ model: 'gemini-4-neon', thinkingLevel: 'HIGH' }],
      },
    });
    expect(serialized).not.toContain('must-not-leak');
    expect(serialized).not.toContain('thinkingBudget');
  });
});

describe('Gemini review publication target resolution', () => {
  it('publishes using env.PR_NUMBER when context.issue is absent', async () => {
    const result = await runPublication({
      saved: '### Constat manuel',
      outcome: 'success',
      prNumber: '123',
      contextIssue: {},
    });

    expect(result.failures).toEqual([]);
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]).toMatchObject({
      owner: 'owner',
      repo: 'repo',
      issue_number: 123,
      body: '## Revue de code Gemini\n\n### Constat manuel',
    });
  });

  it.each(['abc', '0', '-5', '12.5', '#42', '   ', ' 123 '])(
    'fails closed on malformed PR_NUMBER %s',
    async (bad) => {
      const result = await runPublication({
        saved: '### Constat manuel',
        outcome: 'success',
        prNumber: bad,
        contextIssue: { number: 42 },
      });

      expect(result.comments).toEqual([]);
      expect(result.failures).toEqual(['Invalid PR_NUMBER for review publication.']);
    },
  );

  it('fails closed when neither PR_NUMBER nor context.issue.number is available', async () => {
    const result = await runPublication({
      saved: '### Constat manuel',
      outcome: 'success',
      contextIssue: {},
    });

    expect(result.comments).toEqual([]);
    expect(result.failures).toEqual(['Missing pull request number for review publication.']);
  });
});

describe('Gemini review configuration and target validation', () => {
  const baseSha = '1'.repeat(40);
  const headSha = 'a'.repeat(40);

  async function runResolve({
    env,
    prData,
    pullsError,
  }: {
    env: Record<string, string | undefined>;
    prData?: {
      base?: { ref?: string; sha?: string };
      head?: { sha?: string; repo?: { full_name?: string } | null };
    };
    pullsError?: unknown;
  }) {
    const outputs: Record<string, string> = {};
    const failures: string[] = [];
    const infos: string[] = [];
    const calls: Array<{ owner: string; repo: string; pull_number: number }> = [];

    await resolveReviewConfig({
      env,
      core: {
        setOutput: (name: string, value: string) => {
          outputs[name] = value;
        },
        setFailed: (message: string) => {
          failures.push(message);
        },
        info: (message: string) => {
          infos.push(message);
        },
      },
      github: {
        rest: {
          pulls: {
            get: async (params: { owner: string; repo: string; pull_number: number }) => {
              calls.push(params);
              if (pullsError !== undefined) throw pullsError;
              return { data: prData ?? {} };
            },
          },
        },
      },
      context: { repo: { owner: 'owner', repo: 'repo' } },
    });

    return { outputs, failures, infos, calls };
  }

  it('exposes the expected default and allowlisted models and efforts', () => {
    expect(DEFAULT_MODEL).toBe('gemini-helium');
    expect(DEFAULT_EFFORT).toBe('default');
    expect(ALLOWED_MODELS).toEqual([
      'gemini-helium',
      'gemini-4-hydrogen',
      'gemini-4-neon',
      'gemini-4-carbon',
    ]);
    expect(ALLOWED_EFFORTS).toEqual(['default', 'minimal', 'low', 'medium', 'high', 'xhigh']);
  });

  it('omits modelConfigs when effort is default', () => {
    const settings = buildGeminiSettings({
      policyPath: '/tmp/policy.toml',
      ignorePath: '../../_temp/review-ignore',
      model: 'gemini-4-neon',
      effort: 'default',
    });

    expect(settings).not.toHaveProperty('modelConfigs');
  });

  it.each([
    ['gemini-helium', 'minimal', 'MINIMAL'],
    ['gemini-helium', 'xhigh', 'XHIGH'],
    ['gemini-4-hydrogen', 'high', 'HIGH'],
    ['gemini-4-neon', 'high', 'HIGH'],
    ['gemini-4-carbon', 'medium', 'MEDIUM'],
  ])('maps %s + %s to uppercase thinkingLevel override %s', (model, effort, expectedLevel) => {
    const settings = buildGeminiSettings({
      policyPath: '/tmp/policy.toml',
      ignorePath: '../../_temp/review-ignore',
      model,
      effort,
    });

    expect(settings).toMatchObject({
      modelConfigs: {
        customOverrides: [
          {
            match: { model },
            modelConfig: {
              generateContentConfig: {
                thinkingConfig: { thinkingLevel: expectedLevel },
              },
            },
          },
        ],
      },
    });
  });

  it.each([
    ['unknown-model', 'default'],
    ['gemini-4-hydrogen', 'minimal'],
    ['gemini-4-neon', 'minimal'],
    ['gemini-4-carbon', 'minimal'],
    ['gemini-4-carbon', 'xhigh'],
  ])('rejects invalid model/effort pair %s + %s', (model, effort) => {
    expect(validateModelAndEffort(model, effort).ok).toBe(false);
    expect(() =>
      buildGeminiSettings({
        policyPath: '/tmp/policy.toml',
        ignorePath: '../../_temp/review-ignore',
        model,
        effort,
      }),
    ).toThrow();
  });

  it('throws when policyPath or ignorePath is empty or whitespace-only', () => {
    for (const invalidPath of ['', '   ']) {
      expect(() =>
        buildGeminiSettings({
          policyPath: invalidPath,
          ignorePath: '../../_temp/review-ignore',
          model: DEFAULT_MODEL,
          effort: DEFAULT_EFFORT,
        }),
      ).toThrow('policyPath must be a non-empty string.');
      expect(() =>
        buildGeminiSettings({
          policyPath: '/tmp/policy.toml',
          ignorePath: invalidPath,
          model: DEFAULT_MODEL,
          effort: DEFAULT_EFFORT,
        }),
      ).toThrow('ignorePath must be a non-empty string.');
    }
  });

  it('resolves pull_request events with default model, effort, and origin/<baseRef> diff base', async () => {
    const result = await runResolve({
      env: {
        EVENT_NAME: 'pull_request',
        EVENT_PR_NUMBER: '77',
        EVENT_BASE_REF: 'main',
      },
    });

    expect(result.failures).toEqual([]);
    expect(result.calls).toEqual([]);
    expect(result.outputs).toEqual({
      'pr-number': '77',
      'diff-base': 'origin/main',
      model: 'gemini-helium',
      effort: 'default',
      'timeout-minutes': '15',
    });
  });

  it.each(['', '0', 'abc', '   '])(
    'rejects invalid pull_request EVENT_PR_NUMBER: %s',
    async (eventPrNumber) => {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'pull_request',
          EVENT_PR_NUMBER: eventPrNumber,
          EVENT_BASE_REF: 'main',
        },
      });

      expect(result.outputs).toEqual({});
      expect(result.failures).toEqual([
        'Invalid or missing pull request number for pull_request event.',
      ]);
    },
  );

  it('trims surrounding whitespace on pull_request EVENT_PR_NUMBER', async () => {
    const result = await runResolve({
      env: {
        EVENT_NAME: 'pull_request',
        EVENT_PR_NUMBER: ' 42 ',
        EVENT_BASE_REF: 'main',
      },
    });

    expect(result.failures).toEqual([]);
    expect(result.outputs['pr-number']).toBe('42');
  });

  it.each(['', '   '])(
    'rejects missing or blank pull_request EVENT_BASE_REF: %s',
    async (eventBaseRef) => {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'pull_request',
          EVENT_PR_NUMBER: '77',
          EVENT_BASE_REF: eventBaseRef,
        },
      });

      expect(result.outputs).toEqual({});
      expect(result.failures).toEqual(['Missing base branch reference for pull_request event.']);
    },
  );

  it('resolves workflow_dispatch events with immutable SHAs and requested model/effort', async () => {
    const result = await runResolve({
      env: {
        EVENT_NAME: 'workflow_dispatch',
        PR_NUMBER_INPUT: '128',
        MODEL_INPUT: 'gemini-4-neon',
        EFFORT_INPUT: 'high',
      },
      prData: {
        base: { ref: 'main', sha: baseSha },
        head: { sha: headSha, repo: { full_name: 'Owner/Repo' } },
      },
    });

    expect(result.failures).toEqual([]);
    expect(result.calls).toEqual([{ owner: 'owner', repo: 'repo', pull_number: 128 }]);
    expect(result.outputs).toEqual({
      'pr-number': '128',
      'diff-base': baseSha,
      'head-sha': headSha,
      model: 'gemini-4-neon',
      effort: 'high',
      'timeout-minutes': '15',
    });
  });

  it('resolves workflow_dispatch events with an overridden timeout', async () => {
    const result = await runResolve({
      env: {
        EVENT_NAME: 'workflow_dispatch',
        PR_NUMBER_INPUT: '128',
        MODEL_INPUT: 'gemini-4-neon',
        EFFORT_INPUT: 'high',
        TIMEOUT_MINUTES_INPUT: '45',
      },
      prData: {
        base: { ref: 'main', sha: baseSha },
        head: { sha: headSha, repo: { full_name: 'Owner/Repo' } },
      },
    });

    expect(result.failures).toEqual([]);
    expect(result.outputs['timeout-minutes']).toBe('45');
  });

  it('exposes and validates the allowlisted timeout values with 5-minute headroom', () => {
    expect(DEFAULT_TIMEOUT_MINUTES).toBe(15);
    expect(TIMEOUT_HEADROOM_MINUTES).toBe(5);
    expect(ALLOWED_TIMEOUT_MINUTES).toEqual({
      '15': 15,
      '20': 20,
      '30': 30,
      '45': 45,
      '60': 60,
    });
    expect(validateTimeoutMinutes(undefined)).toEqual({
      ok: true,
      timeoutMinutes: 15,
      jobTimeoutMinutes: 20,
    });
    expect(validateTimeoutMinutes('')).toEqual({
      ok: true,
      timeoutMinutes: 15,
      jobTimeoutMinutes: 20,
    });
    expect(validateTimeoutMinutes('   ')).toEqual({
      ok: true,
      timeoutMinutes: 15,
      jobTimeoutMinutes: 20,
    });
    expect(validateTimeoutMinutes(' 45 ')).toEqual({
      ok: true,
      timeoutMinutes: 45,
      jobTimeoutMinutes: 50,
    });
    expect(validateTimeoutMinutes('30')).toEqual({
      ok: true,
      timeoutMinutes: 30,
      jobTimeoutMinutes: 35,
    });
    for (const invalid of ['99', 'abc']) {
      expect(validateTimeoutMinutes(invalid).ok, JSON.stringify(invalid)).toBe(false);
    }
  });

  it('keeps workflow timeout_minutes options and job headroom expression in lockstep with ALLOWED_TIMEOUT_MINUTES', () => {
    const header = workflow.slice(0, workflow.indexOf('\njobs:'));
    const timeoutBlock = header.slice(header.indexOf('      timeout_minutes:'));
    const optionKeys = [...timeoutBlock.matchAll(/^\s+- '(\d+)'$/gm)].map((match) => match[1]);
    expect(optionKeys).toEqual(Object.keys(ALLOWED_TIMEOUT_MINUTES));

    const jobTimeoutLine = workflow
      .split('\n')
      .find((line) => line.startsWith('    timeout-minutes: '));
    expect(jobTimeoutLine).toBeDefined();

    const mappedPairs = Object.fromEntries(
      [...(jobTimeoutLine ?? '').matchAll(/\(inputs\.timeout_minutes == '(\d+)' && (\d+)\)/g)].map(
        (match) => [match[1], Number(match[2])],
      ),
    );
    const expectedNonDefaultPairs = Object.fromEntries(
      Object.entries(ALLOWED_TIMEOUT_MINUTES)
        .filter(([, minutes]) => minutes !== DEFAULT_TIMEOUT_MINUTES)
        .map(([key, minutes]) => [key, minutes + TIMEOUT_HEADROOM_MINUTES]),
    );
    expect(mappedPairs).toEqual(expectedNonDefaultPairs);
    const defaultJobTimeout = DEFAULT_TIMEOUT_MINUTES + TIMEOUT_HEADROOM_MINUTES;
    expect(jobTimeoutLine).toContain(`|| ${defaultJobTimeout}) || ${defaultJobTimeout} }}`);
  });

  it('rejects unsupported workflow_dispatch timeout values', async () => {
    const result = await runResolve({
      env: {
        EVENT_NAME: 'workflow_dispatch',
        PR_NUMBER_INPUT: '128',
        MODEL_INPUT: 'gemini-helium',
        EFFORT_INPUT: 'default',
        TIMEOUT_MINUTES_INPUT: '99',
      },
    });

    expect(result.calls).toEqual([]);
    expect(result.failures).toEqual([
      "Unsupported timeout '99'. Allowed values (minutes): 15, 20, 30, 45, 60.",
    ]);
  });

  it.each(['0', '-1', 'abc', '12.3', '#42', '', '   '])(
    'rejects invalid workflow_dispatch PR number: %s',
    async (prNumberInput) => {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'workflow_dispatch',
          PR_NUMBER_INPUT: prNumberInput,
          MODEL_INPUT: 'gemini-helium',
          EFFORT_INPUT: 'default',
        },
      });

      expect(result.calls).toEqual([]);
      expect(result.failures).toEqual(['Invalid PR number: expected a positive integer.']);
    },
  );

  it.each([' 128 ', '128 '])(
    'trims surrounding whitespace on workflow_dispatch PR number: %s',
    async (prNumberInput) => {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'workflow_dispatch',
          PR_NUMBER_INPUT: prNumberInput,
          MODEL_INPUT: 'gemini-helium',
          EFFORT_INPUT: 'default',
        },
        prData: {
          base: { ref: 'main', sha: baseSha },
          head: { sha: headSha, repo: { full_name: 'Owner/Repo' } },
        },
      });

      expect(result.failures).toEqual([]);
      expect(result.outputs['pr-number']).toBe('128');
    },
  );

  it('reports 404 when the requested PR does not exist', async () => {
    const result = await runResolve({
      env: {
        EVENT_NAME: 'workflow_dispatch',
        PR_NUMBER_INPUT: '999',
        MODEL_INPUT: 'gemini-helium',
        EFFORT_INPUT: 'default',
      },
      pullsError: { status: 404 },
    });

    expect(result.failures).toEqual(['Pull request #999 was not found.']);
  });

  it('reports a generic failure on non-404 API errors', async () => {
    for (const pullsError of [{ status: 500 }, new Error('boom')]) {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'workflow_dispatch',
          PR_NUMBER_INPUT: '999',
          MODEL_INPUT: 'gemini-helium',
          EFFORT_INPUT: 'default',
        },
        pullsError,
      });

      expect(result.outputs).toEqual({});
      expect(result.failures).toEqual(['Failed to load pull request #999.']);
    }
  });

  it('rejects fork PRs and deleted head repositories', async () => {
    for (const repo of [{ full_name: 'attacker/fork' }, null]) {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'workflow_dispatch',
          PR_NUMBER_INPUT: '55',
          MODEL_INPUT: 'gemini-helium',
          EFFORT_INPUT: 'default',
        },
        prData: {
          base: { ref: 'main', sha: baseSha },
          head: { sha: headSha, repo },
        },
      });

      expect(result.failures).toEqual([
        'Pull request #55 comes from a fork or unavailable head repository and cannot be reviewed via manual workflow dispatch.',
      ]);
      expect(result.outputs).toEqual({});
    }
  });

  it.each(['', '   '])(
    'rejects PR responses with missing or blank base.ref: %s',
    async (baseRef) => {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'workflow_dispatch',
          PR_NUMBER_INPUT: '55',
          MODEL_INPUT: 'gemini-helium',
          EFFORT_INPUT: 'default',
        },
        prData: {
          base: { ref: baseRef, sha: baseSha },
          head: { sha: headSha, repo: { full_name: 'owner/repo' } },
        },
      });

      expect(result.failures).toEqual([
        'Pull request #55 is missing a valid base branch reference.',
      ]);
      expect(result.outputs).toEqual({});
    },
  );

  it.each([
    { baseShaValue: 'not-a-sha', headShaValue: headSha },
    { baseShaValue: baseSha, headShaValue: 'not-a-sha' },
  ])(
    'rejects PR responses with malformed commit SHAs (%j)',
    async ({ baseShaValue, headShaValue }) => {
      const result = await runResolve({
        env: {
          EVENT_NAME: 'workflow_dispatch',
          PR_NUMBER_INPUT: '55',
          MODEL_INPUT: 'gemini-helium',
          EFFORT_INPUT: 'default',
        },
        prData: {
          base: { ref: 'main', sha: baseShaValue },
          head: { sha: headShaValue, repo: { full_name: 'owner/repo' } },
        },
      });

      expect(result.failures).toEqual(['Pull request #55 returned invalid commit SHAs.']);
      expect(result.outputs).toEqual({});
    },
  );

  it('fails closed on unsupported trigger events', async () => {
    const result = await runResolve({ env: { EVENT_NAME: 'push' } });

    expect(result.failures).toEqual(['Unsupported trigger event: push.']);
  });
});
