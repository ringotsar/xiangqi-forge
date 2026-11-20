import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { affectsRenderedUi, changedPaths, isRenderingInertPath } from '../../.github/ci/ui-scope';

describe('mobile suite scope', () => {
  it.each([
    '.github/workflows/ci.yml',
    '.github/ci/ui-scope.ts',
    'scripts/deploy-prod.mjs',
    'docs/architecture/ci-cd-architecture.md',
    'AGENTS.md',
    'README.md',
    'src/tests/board-commands.test.tsx',
    'src/modules/board-ui/manifest.d.ts',
    'packages/core/src/xiangqi-core/material.ts',
    'packages/core/src/engine/parser.ts',
    'sonar-project.properties',
    '.gitignore',
  ])('treats %s as unable to change the rendered UI', (path) => {
    expect(isRenderingInertPath(path)).toBe(true);
  });

  it.each([
    'src/App.tsx',
    'src/index.css',
    'src/modules/board-ui/GameControls.tsx',
    'packages/core/src/game-mode/app-screen.ts',
    'packages/core/src/i18n/index.ts',
    'package.json',
    'bun.lock',
    'index.html',
    'vite.config.ts',
    'tailwind.config.js',
    'e2e/mobile-layout.spec.ts',
    'playwright.config.ts',
    'public/engine/engine.wasm',
    'public/favicon.svg',
    '',
  ])('treats %s as able to change the rendered UI', (path) => {
    expect(isRenderingInertPath(path)).toBe(false);
  });

  it('decides on the whole set of changed files, not on the first one', () => {
    expect(affectsRenderedUi(['docs/a.md', 'src/tests/a.test.ts'])).toBe(false);
    expect(affectsRenderedUi(['docs/a.md', 'src/index.css'])).toBe(true);
    // One unknown path is enough to keep the suite: the default must be "run".
    expect(affectsRenderedUi(['src/tests/a.test.ts', 'unknown-file.bin'])).toBe(true);
  });

  it('treats an empty diff as inert but never decides without paths', () => {
    expect(affectsRenderedUi([])).toBe(false);
    expect(isRenderingInertPath('')).toBe(false);
  });
});

describe('PR changed paths', () => {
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
    repo = mkdtempSync(join(tmpdir(), 'xiangqi-ui-scope-'));
    git('init', '--quiet');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'commit.gpgsign', 'false');
    writeFileSync(join(repo, 'index.md'), '# Base\n');
    base = commit('Base');
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('lists the cumulative paths of several commits, including deletions and spaces', () => {
    writeFileSync(join(repo, 'notes with space.md'), 'one\n');
    commit('Add a doc');
    writeFileSync(join(repo, 'notes with space.md'), 'one\ntwo\n');
    commit('Modify the doc');
    execFileSync('git', ['rm', '--quiet', 'index.md'], { cwd: repo });
    const head = commit('Delete the readme');

    expect(changedPaths(repo, base)).toEqual(['index.md', 'notes with space.md']);
    expect(changedPaths(repo, head)).toEqual([]);
    expect(affectsRenderedUi(changedPaths(repo, base))).toBe(false);
  });

  it('flags a stylesheet edit hidden among inert files', () => {
    writeFileSync(join(repo, 'index.md'), '# Updated\n');
    commit('Edit the readme');
    writeFileSync(join(repo, 'app.css'), 'body { margin: 0; }\n');
    commit('Add a stylesheet');

    expect(affectsRenderedUi(changedPaths(repo, base))).toBe(true);
  });

  it('throws on an unknown base so the caller can fall back to running the suite', () => {
    expect(() => changedPaths(repo, 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef')).toThrow();
  });
});
