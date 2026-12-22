import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'bun:test';
import {
  changesReachApp,
  changesReachPipeline,
  changesTouchDocumentation,
  isPipelineIgnorablePath,
  runCodeScope,
} from '../../.github/ci/code-scope';
import { changedPaths, isZeroSha } from '../../.github/ci/git-paths';
import { resolveExecutable } from '../../.github/ci/resolve-executable';

const gitBin = (): string => resolveExecutable('git');

let templateRepo: string;
let templateBase: string;

function gitIn(cwd: string, ...args: string[]): string {
  return execFileSync(gitBin(), args, { cwd, encoding: 'utf8' }).trim();
}

/** Fetcher stubbing the GitHub API sequence of `latestVerifiedAlphaSha` for `deployedSha`. */
function verifiedAlphaFetcher(deployedSha: string, runId: number): typeof fetch {
  const responses = [
    new Response(JSON.stringify([{ id: runId, sha: deployedSha }])),
    new Response(JSON.stringify([{ state: 'success' }])),
    new Response(
      JSON.stringify({
        workflow_runs: [
          {
            id: runId,
            head_sha: deployedSha,
            head_branch: 'main',
            event: 'push',
            status: 'completed',
            conclusion: 'success',
          },
        ],
      }),
    ),
    new Response(
      JSON.stringify({
        jobs: [
          { name: 'Deploy Alpha', conclusion: 'success' },
          { name: 'Verify Alpha deployment', conclusion: 'success' },
        ],
      }),
    ),
  ];
  return Object.assign(
    async () => {
      const response = responses.shift();
      if (!response) throw new Error('Unexpected GitHub API request.');
      return response;
    },
    { preconnect: () => {} },
  );
}

beforeAll(() => {
  templateRepo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-template-'));
  gitIn(templateRepo, 'init', '--quiet');
  gitIn(templateRepo, 'config', 'user.name', 'Test');
  gitIn(templateRepo, 'config', 'user.email', 'test@example.invalid');
  gitIn(templateRepo, 'config', 'commit.gpgsign', 'false');
  writeFileSync(join(templateRepo, 'README.md'), '# Base\n');
  gitIn(templateRepo, 'add', '--all');
  gitIn(templateRepo, 'commit', '--quiet', '-m', 'Base');
  templateBase = gitIn(templateRepo, 'rev-parse', 'HEAD');
});

afterAll(() => rmSync(templateRepo, { recursive: true, force: true }));

describe('pipeline scope', () => {
  it.each([
    'docs/reference/ci-cd-architecture.md',
    'docs/README.md',
    'AGENTS.md',
    'README.md',
    'notes.md',
    'assets-src/home-backdrop/xiangqi_forge_fond_clair_1920x1080.png',
    'LICENSE',
    '.vscode/settings.json',
    '.agents/agents/reviewer.md',
    '.opencode/agents/reviewer.md',
    '.gitignore',
    '.gitattributes',
    '.editorconfig',
    'xiangqi-forge.code-workspace',
  ])('treats %s as unable to reach code, tests or the build', (path) => {
    expect(isPipelineIgnorablePath(path)).toBe(true);
  });

  it.each([
    'src/App.tsx',
    'src/tests/board-commands.test.tsx',
    'packages/core/src/xiangqi-core/material.ts',
    'apps/design-system/src/App.tsx',
    'wrangler.design.json',
    '.github/workflows/ci.yml',
    '.github/ci/code-scope.ts',
    'scripts/ci/generate-coverage-summary.mjs',
    'bunfig.toml',
    '.prettierrc.json',
    '.prettierignore',
    'osv-scanner.toml',
    'package.json',
    'bun.lock',
    'vite.config.ts',
    'index.html',
    'public/engine/engine.wasm',
    '',
  ])('treats %s as reaching the pipeline', (path) => {
    expect(isPipelineIgnorablePath(path)).toBe(false);
  });

  it('runs the pipeline as soon as one file is not documentation', () => {
    expect(changesReachPipeline(['docs/a.md', 'README.md'])).toBe(false);
    expect(changesReachPipeline(['docs/a.md', 'src/App.tsx'])).toBe(true);
    expect(changesReachPipeline(['docs/a.md', 'unknown-file.bin'])).toBe(true);
  });

  it('never decides without paths', () => {
    expect(changesReachPipeline([])).toBe(false);
    expect(isPipelineIgnorablePath('')).toBe(false);
  });

  it('separates design-only paths from app-reaching paths', () => {
    // A charter-only change reaches the *pipeline* (design build/E2E) but never the app
    // bundle or the Alpha deployment.
    expect(changesReachPipeline(['apps/design-system/src/App.tsx'])).toBe(true);
    expect(changesReachApp(['apps/design-system/src/App.tsx'])).toBe(false);
    expect(changesReachApp(['e2e/design-system.spec.ts'])).toBe(false);
    expect(changesReachApp(['wrangler.design.json'])).toBe(false);
    expect(changesReachApp(['docs/a.md', 'apps/design-system/src/App.tsx'])).toBe(false);
    expect(changesReachApp(['src/App.tsx'])).toBe(true);
    expect(changesReachApp(['packages/ui/src/Button.tsx'])).toBe(true);
    expect(changesReachApp([])).toBe(false);
  });

  it.each(['docs/reference/settings-taxonomy.md', 'docs/README.md', 'README.md', 'AGENTS.md'])(
    'asks the documentation guards to run for %s',
    (path) => {
      // The two questions are independent: these paths are inert for the build, yet they are
      // exactly what docs-integrity.test.ts reads. Answering only the first question used to send
      // a documentation-only pull request to a green check that ran nothing.
      expect(isPipelineIgnorablePath(path)).toBe(true);
      expect(changesTouchDocumentation([path])).toBe(true);
    },
  );

  it.each([['src/App.tsx'], ['packages/core/src/xiangqi-core/material.ts'], ['bun.lock']])(
    'does not ask the documentation guards to run for %s',
    (path) => {
      expect(changesTouchDocumentation([path])).toBe(false);
    },
  );

  it('asks the documentation guards to run as soon as one file is documentation', () => {
    expect(changesTouchDocumentation(['src/App.tsx', 'docs/a.md'])).toBe(true);
    expect(changesTouchDocumentation(['docs/a.md', 'README.md'])).toBe(true);
    expect(changesTouchDocumentation([])).toBe(false);
  });

  it('differs from the rendering scope: a deploy script is not inert here', () => {
    // scripts/ cannot reach the screen, but it is code covered by bun test.
    expect(changesReachPipeline(['scripts/ci/generate-coverage-summary.mjs'])).toBe(true);
  });
});

describe('push base detection', () => {
  it.each([undefined, '', '0000000000000000000000000000000000000000'])(
    'treats %s as a missing base',
    (sha) => {
      expect(isZeroSha(sha)).toBe(true);
    },
  );

  it('accepts a real commit sha', () => {
    expect(isZeroSha('9d5ee93556496e4afff194c6443747f2ac385636')).toBe(false);
  });

  it('classifies a documentation-only push against its previous commit', async () => {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-push-'));
    cpSync(templateRepo, repo, { recursive: true });
    const commit = (message: string): string => {
      gitIn(repo, 'add', '--all');
      gitIn(repo, 'commit', '--quiet', '-m', message);
      return gitIn(repo, 'rev-parse', 'HEAD');
    };

    try {
      const base = templateBase;
      writeFileSync(join(repo, 'docs.md'), 'Documentation\n');
      const head = commit('Documentation');

      const outputPath = join(repo, 'github-output.txt');
      const responses = [
        new Response(JSON.stringify([{ id: 2, sha: base }])),
        new Response(JSON.stringify([{ state: 'success' }])),
        new Response(
          JSON.stringify({
            workflow_runs: [
              {
                id: 7,
                head_sha: base,
                head_branch: 'main',
                event: 'push',
                status: 'completed',
                conclusion: 'success',
              },
            ],
          }),
        ),
        new Response(
          JSON.stringify({
            jobs: [
              { name: 'Deploy Alpha', conclusion: 'success' },
              { name: 'Verify Alpha deployment', conclusion: 'success' },
            ],
          }),
        ),
      ];
      const requestedUrls: string[] = [];
      const fetcher: typeof fetch = Object.assign(
        async (input: URL | RequestInfo) => {
          requestedUrls.push(String(input));
          const response = responses.shift();
          if (!response) throw new Error('Unexpected GitHub API request.');
          return response;
        },
        { preconnect: () => {} },
      );

      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'push',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_REPOSITORY: 'owner/repo',
          GITHUB_TOKEN: 'test-token',
          PUSH_BEFORE_SHA: base,
          PR_BASE_SHA: head,
        },
        repo,
        fetcher,
      );

      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=false\ndocs-changed=true\napp-changed=false\napp-catchup=false\n',
      );
      expect(responses).toHaveLength(0);
      expect(requestedUrls).toEqual([
        'https://api.github.com/repos/owner/repo/deployments?environment=alpha&per_page=1',
        'https://api.github.com/repos/owner/repo/deployments/2/statuses?per_page=1',
        `https://api.github.com/repos/owner/repo/actions/workflows/ci.yml/runs?branch=main&event=push&head_sha=${base}&sort=created&direction=desc&per_page=1`,
        'https://api.github.com/repos/owner/repo/actions/runs/7/jobs?per_page=100',
      ]);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('runs the build for docs after code not yet verified on Alpha', async () => {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-undelivered-'));
    cpSync(templateRepo, repo, { recursive: true });
    const commit = (message: string): string => {
      gitIn(repo, 'add', '--all');
      gitIn(repo, 'commit', '--quiet', '-m', message);
      return gitIn(repo, 'rev-parse', 'HEAD');
    };

    try {
      const deployed = templateBase;
      writeFileSync(join(repo, 'App.tsx'), 'export const app = true;\n');
      const codePush = commit('Code push that did not reach Alpha');
      writeFileSync(join(repo, 'docs.md'), 'Documentation\n');
      const head = commit('Documentation push');

      const outputPath = join(repo, 'github-output.txt');
      const responses = [
        new Response(JSON.stringify([{ id: 1, sha: deployed }])),
        new Response(JSON.stringify([{ state: 'success' }])),
        new Response(
          JSON.stringify({
            workflow_runs: [
              {
                id: 8,
                head_sha: deployed,
                head_branch: 'main',
                event: 'push',
                status: 'completed',
                conclusion: 'success',
              },
            ],
          }),
        ),
        new Response(
          JSON.stringify({
            jobs: [
              { name: 'Deploy Alpha', conclusion: 'success' },
              { name: 'Verify Alpha deployment', conclusion: 'success' },
            ],
          }),
        ),
      ];
      const fetcher: typeof fetch = Object.assign(
        async () => {
          const response = responses.shift();
          if (!response) throw new Error('Unexpected GitHub API request.');
          return response;
        },
        { preconnect: () => {} },
      );

      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'push',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_REPOSITORY: 'owner/repo',
          GITHUB_TOKEN: 'test-token',
          PUSH_BEFORE_SHA: codePush,
          PR_BASE_SHA: head,
        },
        repo,
        fetcher,
      );

      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=true\napp-changed=true\napp-catchup=true\n',
      );
      expect(responses).toHaveLength(0);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('does not use an older successful revision after the latest Alpha verification fails', async () => {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-failed-verification-'));
    cpSync(templateRepo, repo, { recursive: true });
    const commit = (message: string): string => {
      gitIn(repo, 'add', '--all');
      gitIn(repo, 'commit', '--quiet', '-m', message);
      return gitIn(repo, 'rev-parse', 'HEAD');
    };

    try {
      writeFileSync(join(repo, 'App.tsx'), 'export const app = "verified";\n');
      commit('Previously verified Alpha code');
      writeFileSync(join(repo, 'App.tsx'), 'export const app = "deployed but unverified";\n');
      const deployedUnverified = commit('Deployment with failed verification');
      writeFileSync(join(repo, 'App.tsx'), 'export const app = "verified";\n');
      const correctivePush = commit('Restore verified application code');
      writeFileSync(join(repo, 'docs.md'), 'Documentation\n');
      const head = commit('Documentation push replaces corrective push');

      const outputPath = join(repo, 'github-output.txt');
      const responses = [
        new Response(JSON.stringify([{ id: 9, sha: deployedUnverified }])),
        new Response(JSON.stringify([{ state: 'success' }])),
        new Response(
          JSON.stringify({
            workflow_runs: [
              {
                id: 9,
                head_sha: deployedUnverified,
                head_branch: 'main',
                event: 'push',
                status: 'completed',
                conclusion: 'success',
              },
            ],
          }),
        ),
        new Response(
          JSON.stringify({
            jobs: [
              { name: 'Deploy Alpha', conclusion: 'success' },
              { name: 'Verify Alpha deployment', conclusion: 'failure' },
            ],
          }),
        ),
      ];
      const fetcher: typeof fetch = Object.assign(
        async () => {
          const response = responses.shift();
          if (!response) throw new Error('Unexpected GitHub API request.');
          return response;
        },
        { preconnect: () => {} },
      );

      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'push',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_REPOSITORY: 'owner/repo',
          GITHUB_TOKEN: 'test-token',
          PUSH_BEFORE_SHA: correctivePush,
          PR_BASE_SHA: head,
        },
        repo,
        fetcher,
      );

      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=true\napp-changed=true\napp-catchup=true\n',
      );
      expect(responses).toHaveLength(0);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('rejects a completed CI run with a non-success conclusion even if Alpha jobs succeeded', async () => {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-failed-run-conclusion-'));
    cpSync(templateRepo, repo, { recursive: true });
    const commit = (message: string): string => {
      gitIn(repo, 'add', '--all');
      gitIn(repo, 'commit', '--quiet', '-m', message);
      return gitIn(repo, 'rev-parse', 'HEAD');
    };

    try {
      const base = templateBase;
      writeFileSync(join(repo, 'docs.md'), 'Documentation\n');
      const head = commit('Documentation push after partial CI failure');

      const outputPath = join(repo, 'github-output.txt');
      const responses = [
        new Response(JSON.stringify([{ id: 10, sha: base }])),
        new Response(JSON.stringify([{ state: 'success' }])),
        new Response(
          JSON.stringify({
            workflow_runs: [
              {
                id: 10,
                head_sha: base,
                head_branch: 'main',
                event: 'push',
                status: 'completed',
                conclusion: 'failure',
              },
            ],
          }),
        ),
        // Intentionally omit a fourth `/jobs` response: `code-scope.ts` must short-circuit
        // on `conclusion !== 'success'`, and the fetcher throws on any unexpected request.
      ];
      const fetcher: typeof fetch = Object.assign(
        async () => {
          const response = responses.shift();
          if (!response) throw new Error('Unexpected GitHub API request.');
          return response;
        },
        { preconnect: () => {} },
      );

      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'push',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_REPOSITORY: 'owner/repo',
          GITHUB_TOKEN: 'test-token',
          PUSH_BEFORE_SHA: base,
          PR_BASE_SHA: head,
        },
        repo,
        fetcher,
      );

      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=true\napp-changed=true\napp-catchup=true\n',
      );
      expect(responses).toHaveLength(0);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('uses PR_BASE_SHA on pull_request.synchronize even when PUSH_BEFORE_SHA is populated', async () => {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-pr-sync-'));
    cpSync(templateRepo, repo, { recursive: true });
    const commit = (message: string): string => {
      gitIn(repo, 'add', '--all');
      gitIn(repo, 'commit', '--quiet', '-m', message);
      return gitIn(repo, 'rev-parse', 'HEAD');
    };

    try {
      const prBase = templateBase;
      writeFileSync(join(repo, 'src.ts'), 'export const broken = 1;\n');
      const previousPrHead = commit('Code commit on PR branch');
      writeFileSync(join(repo, 'docs.md'), 'Trailing documentation commit\n');
      commit('Docs commit pushed via pull_request.synchronize');

      const outputPath = join(repo, 'github-output.txt');
      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'pull_request',
          GITHUB_REF: 'refs/pull/225/merge',
          PR_BASE_SHA: prBase,
          PUSH_BEFORE_SHA: previousPrHead,
        },
        repo,
      );

      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=true\napp-changed=true\napp-catchup=false\n',
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('fails safe on pull_request when PR_BASE_SHA is missing despite a populated PUSH_BEFORE_SHA', async () => {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-pr-missing-base-'));
    cpSync(templateRepo, repo, { recursive: true });
    const commit = (message: string): string => {
      gitIn(repo, 'add', '--all');
      gitIn(repo, 'commit', '--quiet', '-m', message);
      return gitIn(repo, 'rev-parse', 'HEAD');
    };

    try {
      const previousPrHead = templateBase;
      writeFileSync(join(repo, 'docs.md'), 'Docs only\n');
      commit('Docs commit');

      const outputPath = join(repo, 'github-output.txt');
      const summaryPath = join(repo, 'summary.md');
      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_STEP_SUMMARY: summaryPath,
          GITHUB_EVENT_NAME: 'pull_request',
          PR_BASE_SHA: '',
          PUSH_BEFORE_SHA: previousPrHead,
        },
        repo,
      );

      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=true\napp-changed=true\napp-catchup=false\n',
      );
      expect(readFileSync(summaryPath, 'utf8')).toContain(
        'No usable base commit, so the pipeline runs as usual.',
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

describe('design-only scope branches', () => {
  function makeRepo(): { repo: string; commit: (message: string) => string } {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-design-'));
    cpSync(templateRepo, repo, { recursive: true });
    const commit = (message: string): string => {
      gitIn(repo, 'add', '--all');
      gitIn(repo, 'commit', '--quiet', '-m', message);
      return gitIn(repo, 'rev-parse', 'HEAD');
    };
    return { repo, commit };
  }

  it('keeps the pipeline but skips the app build for a charter-only pull request', async () => {
    const { repo, commit } = makeRepo();
    try {
      const outDir = join(repo, 'apps', 'design-system', 'src');
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'App.tsx'), 'export const charter = true;\n');
      commit('Charter only');

      const outputPath = join(repo, 'github-output.txt');
      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'pull_request',
          GITHUB_REF: 'refs/pull/310/merge',
          PR_BASE_SHA: templateBase,
          PUSH_BEFORE_SHA: templateBase,
        },
        repo,
      );
      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=false\napp-changed=false\napp-catchup=false\n',
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('deploys no app change for a charter-only push to main', async () => {
    const { repo, commit } = makeRepo();
    try {
      const outDir = join(repo, 'apps', 'design-system', 'src');
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'App.tsx'), 'export const charter = true;\n');
      commit('Charter only push');

      const outputPath = join(repo, 'github-output.txt');
      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'push',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_REPOSITORY: 'owner/repo',
          GITHUB_TOKEN: 'test-token',
          PUSH_BEFORE_SHA: templateBase,
          PR_BASE_SHA: templateBase,
        },
        repo,
        verifiedAlphaFetcher(templateBase, 11),
      );
      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=false\napp-changed=false\napp-catchup=false\n',
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('sets app-catchup=true for a charter-only push after an unverified app commit on main', async () => {
    const { repo, commit } = makeRepo();
    try {
      writeFileSync(join(repo, 'App.tsx'), 'export const app = true;\n');
      const appPush = commit('App push whose Alpha deploy failed');
      const outDir = join(repo, 'apps', 'design-system', 'src');
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'App.tsx'), 'export const charter = true;\n');
      commit('Trailing charter-only push');

      const outputPath = join(repo, 'github-output.txt');
      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'push',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_REPOSITORY: 'owner/repo',
          GITHUB_TOKEN: 'test-token',
          PUSH_BEFORE_SHA: appPush,
          PR_BASE_SHA: templateBase,
        },
        repo,
        verifiedAlphaFetcher(templateBase, 13),
      );
      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=true\ndocs-changed=false\napp-changed=true\napp-catchup=true\n',
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('skips the pipeline for a documentation push after a charter-only push', async () => {
    const { repo, commit } = makeRepo();
    try {
      const outDir = join(repo, 'apps', 'design-system', 'src');
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'App.tsx'), 'export const charter = true;\n');
      const charterPush = commit('Charter only push (no Alpha deployment)');
      writeFileSync(join(repo, 'docs.md'), 'Documentation\n');
      commit('Documentation push');

      const outputPath = join(repo, 'github-output.txt');
      await runCodeScope(
        {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          GITHUB_EVENT_NAME: 'push',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_REPOSITORY: 'owner/repo',
          GITHUB_TOKEN: 'test-token',
          PUSH_BEFORE_SHA: charterPush,
          PR_BASE_SHA: templateBase,
        },
        repo,
        verifiedAlphaFetcher(templateBase, 12),
      );
      // The charter-only commit never deployed Alpha, but it must not keep relaunching
      // checks + unit tests on every later documentation push.
      expect(readFileSync(outputPath, 'utf8')).toContain(
        'code-changed=false\ndocs-changed=true\napp-changed=false\napp-catchup=false\n',
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

describe('CI workflow scope wiring', () => {
  const workflow = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8');

  it('classifies pushes using their previous commit', () => {
    const start = workflow.indexOf('      - name: Classify the change');
    const end = workflow.indexOf('\n      - name:', start + 1);
    const step = workflow.slice(start, end);

    expect(step).toContain('PUSH_BEFORE_SHA: ${{ github.event.before }}');
    expect(step.split('\n').some((line) => /^\s+if:/.test(line))).toBe(false);
    expect(step).toContain('GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}');
  });

  it('uses the GitHub API to compare documentation pushes with the last verified deployment', () => {
    expect(workflow).toContain('actions: read');
    expect(workflow).toContain('deployments: read');
    expect(workflow).toContain('GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}');
  });

  it('runs build in parallel with checks and skips compilation on docs-only changes', () => {
    const start = workflow.indexOf('  build:\n');
    const end = workflow.indexOf('\n  unit-tests:\n', start + 1);
    const buildJob = workflow.slice(start, end);

    expect(buildJob.split('\n').some((line) => /^\s+needs:/.test(line))).toBe(false);
    expect(buildJob).toContain('fetch-depth: 0');
    expect(buildJob).toContain('actions: read');
    expect(buildJob).toContain('deployments: read');
    expect(buildJob).toContain('bun .github/ci/code-scope.ts');
    expect(buildJob).toContain("if: steps.classify-code.outputs.app-changed != 'false'");
    expect(buildJob).toContain('code-changed: ${{ steps.classify-code.outputs.code-changed }}');
    expect(buildJob).toContain('app-changed: ${{ steps.classify-code.outputs.app-changed }}');
  });

  it('does not deploy when the production build was skipped or code-changed is false', () => {
    const start = workflow.indexOf('  deploy-alpha:\n');
    const end = workflow.indexOf('\n  verify-alpha:\n', start + 1);
    const deployJob = workflow.slice(start, end);

    expect(deployJob).toContain("needs.checks.outputs.code-changed != 'false'");
    expect(deployJob).toContain("needs.build.outputs.code-changed != 'false'");
    expect(deployJob).toContain("needs.build.result == 'success'");
  });

  it('keeps static checks and unit tests alive for a pending design catch-up', () => {
    // `code-scope.ts` reports `code-changed=false` for a documentation push after a
    // charter-only push; the design catch-up (`design-changed=true`) must still run the
    // static checks in `checks` and the `unit-tests` job.
    expect(workflow).toContain(
      "steps.classify-code.outputs.code-changed != 'false' || steps.classify-design.outputs.design-changed != 'false'",
    );
    const unitStart = workflow.indexOf('  unit-tests:\n');
    const e2eStart = workflow.indexOf('\n  e2e-ui:\n', unitStart + 1);
    const unitJob = workflow.slice(unitStart, e2eStart);
    expect(unitJob).toContain(
      "(needs.checks.outputs.code-changed != 'false' || needs.checks.outputs.design-changed != 'false')",
    );
  });

  it('guards every browser job against a skipped build when code-changed is false', () => {
    const jobBoundaries: ReadonlyArray<readonly [string, string]> = [
      ['  e2e-ui:\n', '\n  e2e-engine:\n'],
      ['  e2e-engine:\n', '\n  e2e-mobile-chrome:\n'],
      ['  e2e-mobile-chrome:\n', '\n  e2e-mobile-safari:\n'],
      ['  e2e-mobile-safari:\n', '\n  e2e-design:\n'],
    ];

    for (const [startMarker, endMarker] of jobBoundaries) {
      const start = workflow.indexOf(startMarker);
      const end = workflow.indexOf(endMarker, start + 1);
      const jobBlock = workflow.slice(start, end);
      expect(jobBlock).toContain("needs.checks.outputs.code-changed != 'false'");
      expect(jobBlock).toContain("needs.build.outputs.code-changed != 'false'");
    }
  });
});

describe('shared changed paths helper', () => {
  let repo: string;
  let base: string;

  function commit(message: string): string {
    gitIn(repo, 'add', '--all');
    gitIn(repo, 'commit', '--quiet', '-m', message);
    return gitIn(repo, 'rev-parse', 'HEAD');
  }

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-'));
    cpSync(templateRepo, repo, { recursive: true });
    base = templateBase;
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('lists the cumulative paths of several commits', () => {
    writeFileSync(join(repo, 'docs.md'), 'documentation\n');
    commit('Add documentation');
    writeFileSync(join(repo, 'app.ts'), 'export const x = 1;\n');
    commit('Add code');

    expect(changedPaths(repo, base)).toEqual(['app.ts', 'docs.md']);
    expect(changesReachPipeline(changedPaths(repo, base))).toBe(true);
  });

  it('reports a documentation-only change as ignorable, but not as unguarded', () => {
    writeFileSync(join(repo, 'README.md'), '# Updated\n');
    commit('Edit the readme');

    const paths = changedPaths(repo, base);
    // Ignorable for the build and the tests...
    expect(changesReachPipeline(paths)).toBe(false);
    // ...but the documentation guards must still run, because this is what they read.
    expect(changesTouchDocumentation(paths)).toBe(true);
  });

  it('throws on an unknown base so the caller can fall back to running the pipeline', () => {
    expect(() => changedPaths(repo, 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef')).toThrow();
  });
});
