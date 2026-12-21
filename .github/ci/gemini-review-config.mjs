// @ts-check
/**
 * Shared configuration, validation, and settings builder for the Gemini PR review workflow.
 *
 * @typedef {{ setOutput(name: string, value: string): void, setFailed(message: string): void, info(message: string): void }} ConfigCore
 * @typedef {{ owner: string, repo: string, pull_number: number }} PullRequestParams
 * @typedef {{
 *   base?: { ref?: string, sha?: string },
 *   head?: { sha?: string, repo?: { full_name?: string } | null }
 * }} PullRequestResponseData
 * @typedef {{ rest: { pulls: { get(params: PullRequestParams): Promise<{ data: PullRequestResponseData }> } } }} ConfigGithub
 * @typedef {{ repo: { owner: string, repo: string } }} ConfigContext
 */

export const DEFAULT_MODEL = 'gemini-helium';
export const DEFAULT_EFFORT = 'default';

/** @type {Readonly<Record<string, readonly string[]>>} */
export const MODEL_THINKING_LEVELS = Object.freeze({
  'gemini-helium': Object.freeze(['minimal', 'low', 'medium', 'high', 'xhigh']),
  'gemini-4-hydrogen': Object.freeze(['low', 'medium', 'high', 'xhigh']),
  'gemini-4-neon': Object.freeze(['low', 'medium', 'high', 'xhigh']),
  'gemini-4-carbon': Object.freeze(['low', 'medium', 'high']),
});

export const ALLOWED_MODELS = Object.freeze(Object.keys(MODEL_THINKING_LEVELS));
export const ALLOWED_EFFORTS = Object.freeze([
  'default',
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh',
]);

const SHA_PATTERN = /^[0-9a-f]{40}$/i;

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Parses a strictly positive base-10 safe integer string.
 * @param {string | undefined} raw
 * @returns {number | null}
 */
export function parsePositiveInteger(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Validates that the requested model is allowlisted and supports the requested thinking effort.
 * @param {string | undefined} modelInput
 * @param {string | undefined} effortInput
 * @returns {{ ok: true, model: string, effort: string, thinkingLevel: string } | { ok: false, error: string }}
 */
export function validateModelAndEffort(modelInput, effortInput) {
  const model = (modelInput ?? '').trim() || DEFAULT_MODEL;
  const effort = (effortInput ?? '').trim() || DEFAULT_EFFORT;

  if (!Object.prototype.hasOwnProperty.call(MODEL_THINKING_LEVELS, model)) {
    return {
      ok: false,
      error: `Unsupported model '${model}'. Allowed models: ${ALLOWED_MODELS.join(', ')}.`,
    };
  }

  const supported = MODEL_THINKING_LEVELS[model];
  if (!supported) {
    return {
      ok: false,
      error: `Unsupported model '${model}'. Allowed models: ${ALLOWED_MODELS.join(', ')}.`,
    };
  }

  if (effort !== DEFAULT_EFFORT && !supported.includes(effort)) {
    return {
      ok: false,
      error: `Effort '${effort}' is not supported by model '${model}'. Supported efforts: ${DEFAULT_EFFORT}, ${supported.join(', ')}.`,
    };
  }

  return {
    ok: true,
    model,
    effort,
    thinkingLevel: effort === DEFAULT_EFFORT ? '' : effort.toUpperCase(),
  };
}

/**
 * Builds the Gemini CLI settings payload written by `run-gemini-cli`.
 * @param {{ policyPath: string | undefined, ignorePath: string | undefined, model: string | undefined, effort: string | undefined }} options
 * @returns {Record<string, unknown>}
 */
export function buildGeminiSettings({ policyPath, ignorePath, model, effort }) {
  const trimmedPolicyPath = (policyPath ?? '').trim();
  const trimmedIgnorePath = (ignorePath ?? '').trim();
  if (!trimmedPolicyPath) {
    throw new Error('policyPath must be a non-empty string.');
  }
  if (!trimmedIgnorePath) {
    throw new Error('ignorePath must be a non-empty string.');
  }

  const validated = validateModelAndEffort(model, effort);
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  /** @type {Record<string, unknown>} */
  const settings = {
    policyPaths: [trimmedPolicyPath],
    context: {
      fileName: ['AGENTS.md'],
      fileFiltering: {
        customIgnoreFilePaths: [trimmedIgnorePath],
      },
    },
    tools: {
      core: ['read_file', 'grep_search', 'write_file'],
      exclude: ['run_shell_command', 'replace'],
    },
    hooksConfig: { enabled: false },
    useWriteTodos: false,
    general: { plan: { enabled: false } },
    experimental: {
      enableAgents: false,
      taskTracker: false,
      autoMemory: false,
    },
    skills: { enabled: false },
    telemetry: {
      enabled: true,
      target: 'local',
      logPrompts: false,
      traces: false,
    },
  };

  if (validated.effort !== DEFAULT_EFFORT) {
    // Only emit modelConfigs when overriding the model's native default thinking level.
    settings.modelConfigs = {
      customOverrides: [
        {
          match: { model: validated.model },
          modelConfig: {
            generateContentConfig: {
              thinkingConfig: {
                thinkingLevel: validated.thinkingLevel,
              },
            },
          },
        },
      ],
    };
  }

  return settings;
}

/**
 * Resolves the target pull request, immutable diff/checkout references, model, and effort
 * for both `pull_request` (labeled) and `workflow_dispatch` runs.
 * @param {{
 *   env: Record<string, string | undefined>,
 *   core: ConfigCore,
 *   github: ConfigGithub,
 *   context: ConfigContext
 * }} dependencies
 */
export async function resolveReviewConfig({ env, core, github, context }) {
  const eventName = (env.EVENT_NAME ?? '').trim();

  if (eventName === 'pull_request') {
    const prNumber = parsePositiveInteger(env.EVENT_PR_NUMBER);
    if (prNumber === null) {
      core.setFailed('Invalid or missing pull request number for pull_request event.');
      return;
    }
    const baseRef = (env.EVENT_BASE_REF ?? '').trim();
    if (!baseRef) {
      core.setFailed('Missing base branch reference for pull_request event.');
      return;
    }
    const headSha = (env.EVENT_HEAD_SHA ?? '').trim();
    core.setOutput('pr-number', String(prNumber));
    core.setOutput('base-ref', baseRef);
    core.setOutput('diff-base', `origin/${baseRef}`);
    core.setOutput('head-sha', headSha);
    core.setOutput('model', DEFAULT_MODEL);
    core.setOutput('effort', DEFAULT_EFFORT);
    core.setOutput('thinking-level', '');
    core.info(
      `Resolved pull_request review target: PR #${prNumber}, model=${DEFAULT_MODEL}, effort=${DEFAULT_EFFORT}.`,
    );
    return;
  }

  if (eventName === 'workflow_dispatch') {
    const validated = validateModelAndEffort(env.MODEL_INPUT, env.EFFORT_INPUT);
    if (!validated.ok) {
      core.setFailed(validated.error);
      return;
    }
    const prNumber = parsePositiveInteger(env.PR_NUMBER_INPUT);
    if (prNumber === null) {
      core.setFailed('Invalid PR number: expected a positive integer.');
      return;
    }

    /** @type {PullRequestResponseData} */
    let pr;
    try {
      const response = await github.rest.pulls.get({
        owner: context.repo.owner,
        repo: context.repo.repo,
        pull_number: prNumber,
      });
      pr = response.data;
    } catch (error) {
      if (isObject(error) && error.status === 404) {
        core.setFailed(`Pull request #${prNumber} was not found.`);
      } else {
        core.setFailed(`Failed to load pull request #${prNumber}.`);
      }
      return;
    }

    // Refuse fork PRs and deleted head repositories to avoid exposing secrets to untrusted code.
    const expectedRepo = `${context.repo.owner}/${context.repo.repo}`.toLowerCase();
    const headRepoFullName = pr.head?.repo?.full_name?.toLowerCase() ?? '';
    if (!headRepoFullName || headRepoFullName !== expectedRepo) {
      core.setFailed(
        `Pull request #${prNumber} comes from a fork or unavailable head repository and cannot be reviewed via manual workflow dispatch.`,
      );
      return;
    }

    const baseRef = typeof pr.base?.ref === 'string' ? pr.base.ref.trim() : '';
    if (!baseRef) {
      core.setFailed(`Pull request #${prNumber} is missing a valid base branch reference.`);
      return;
    }

    const baseSha = typeof pr.base?.sha === 'string' ? pr.base.sha.trim() : '';
    const headSha = typeof pr.head?.sha === 'string' ? pr.head.sha.trim() : '';
    if (!SHA_PATTERN.test(baseSha) || !SHA_PATTERN.test(headSha)) {
      core.setFailed(`Pull request #${prNumber} returned invalid commit SHAs.`);
      return;
    }

    core.setOutput('pr-number', String(prNumber));
    core.setOutput('base-ref', baseRef);
    core.setOutput('diff-base', baseSha);
    core.setOutput('head-sha', headSha);
    core.setOutput('model', validated.model);
    core.setOutput('effort', validated.effort);
    core.setOutput('thinking-level', validated.thinkingLevel);
    core.info(
      `Resolved workflow_dispatch review target: PR #${prNumber}, model=${validated.model}, effort=${validated.effort}.`,
    );
    return;
  }

  core.setFailed(`Unsupported trigger event: ${eventName || '(empty)'}.`);
}
