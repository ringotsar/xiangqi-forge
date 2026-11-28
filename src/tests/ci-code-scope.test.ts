import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  changesReachPipeline,
  changesTouchDocumentation,
  isPipelineIgnorablePath,
} from '../../.github/ci/code-scope';
import { changedPaths, isZeroSha } from '../../.github/ci/git-paths';

describe('pipeline scope', () => {
  it.each([
    'docs/reference/ci-cd-architecture.md',
    'docs/README.md',
    'AGENTS.md',
    'README.md',
    'notes.md',
    '.vscode/settings.json',
    '.gitignore',
    'xiangqi-forge.code-workspace',
  ])('treats %s as unable to reach code, tests or the build', (path) => {
    expect(isPipelineIgnorablePath(path)).toBe(true);
  });

  it.each([
    'src/App.tsx',
    'src/tests/board-commands.test.tsx',
    'packages/core/src/xiangqi-core/material.ts',
    '.github/workflows/ci.yml',
    '.github/ci/code-scope.ts',
    'scripts/ci/generate-coverage-summary.mjs',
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
    // scripts/ cannot reach the screen, but it is code covered by Vitest.
    expect(changesReachPipeline(['scripts/generate-coverage-summary.mjs'])).toBe(true);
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

  it('classifies a documentation-only push against its previous commit', () => {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-push-'));
    const git = (...args: string[]): string =>
      execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
    const commit = (message: string): string => {
      git('add', '--all');
      git('commit', '--quiet', '-m', message);
      return git('rev-parse', 'HEAD');
    };

    try {
      git('init', '--quiet');
      git('config', 'user.name', 'Test');
      git('config', 'user.email', 'test@example.invalid');
      git('config', 'commit.gpgsign', 'false');
      writeFileSync(join(repo, 'README.md'), '# Base\n');
      const base = commit('Base');
      writeFileSync(join(repo, 'docs.md'), 'Documentation\n');
      const head = commit('Documentation');

      const outputPath = join(repo, 'github-output.txt');
      execFileSync('bun', [join(process.cwd(), '.github/ci/code-scope.ts')], {
        cwd: repo,
        env: {
          ...process.env,
          GITHUB_OUTPUT: outputPath,
          PUSH_BEFORE_SHA: base,
          PR_BASE_SHA: head,
        },
      });

      expect(readFileSync(outputPath, 'utf8')).toContain('code-changed=false\ndocs-changed=true\n');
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
    expect(step).not.toMatch(/^\s+if:/m);
  });

  it('does not deploy when the production build was skipped', () => {
    const start = workflow.indexOf('  deploy-alpha:\n');
    const end = workflow.indexOf('\n  verify-alpha:\n', start + 1);

    expect(workflow.slice(start, end)).toContain("needs.build.result == 'success'");
  });
});

describe('shared changed paths helper', () => {
  let repo: string;
  let base: string;

  function git(...args: string[]): string {
    return execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  }

  function commit(message: string): string {
    git('add', '--all');
    git('commit', '--quiet', '-m', message);
    return git('rev-parse', 'HEAD');
  }

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'xiangqi-code-scope-'));
    git('init', '--quiet');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'commit.gpgsign', 'false');
    writeFileSync(join(repo, 'README.md'), '# Base\n');
    base = commit('Base');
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
