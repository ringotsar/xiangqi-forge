import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { changesReachPipeline, isPipelineIgnorablePath } from '../../.github/ci/code-scope';
import { changedPaths, isZeroSha } from '../../.github/ci/git-paths';

describe('pipeline scope', () => {
  it.each([
    'docs/architecture/ci-cd-architecture.md',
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

  it('reports a documentation-only change as ignorable', () => {
    writeFileSync(join(repo, 'README.md'), '# Updated\n');
    commit('Edit the readme');

    expect(changesReachPipeline(changedPaths(repo, base))).toBe(false);
  });

  it('throws on an unknown base so the caller can fall back to running the pipeline', () => {
    expect(() => changedPaths(repo, 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef')).toThrow();
  });
});
