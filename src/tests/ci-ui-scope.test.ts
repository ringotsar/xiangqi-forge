import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  affectsRenderedUi,
  changedPaths,
  classifyE2eTargets,
  e2eTargetsForPath,
  isRenderingInertPath,
} from '../../.github/ci/ui-scope';

describe('mobile suite scope', () => {
  it.each([
    '.github/workflows/ci.yml',
    '.github/ci/ui-scope.ts',
    'scripts/ci/generate-coverage-summary.mjs',
    'docs/reference/ci-cd-architecture.md',
    'AGENTS.md',
    'README.md',
    'src/tests/board-commands.test.tsx',
    'eslint.config.mjs',
    'src/modules/board-ui/manifest.d.ts',
    'packages/core/src/xiangqi-core/material.ts',
    'packages/core/src/engine/parser.ts',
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

describe('per-leg E2E targeting', () => {
  it('isolates single E2E spec files to their own runner(s)', () => {
    expect(e2eTargetsForPath('e2e/home.spec.ts')).toEqual({
      runUi: true,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
    });
    expect(e2eTargetsForPath('e2e/engine-analysis.spec.ts')).toEqual({
      runUi: false,
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
    });
    expect(e2eTargetsForPath('e2e/mobile-layout.spec.ts')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: true,
      runMobileSafari: true,
    });
    expect(e2eTargetsForPath('e2e/mobile-visual.spec.ts')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
    });
    expect(e2eTargetsForPath('e2e/mobile-visual.spec.ts-snapshots/board.png')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
    });
  });

  it('skips chromium-engine for CSS, audio, mobile-only components, locales and icons', () => {
    for (const path of [
      'src/index.css',
      'src/modules/audio/sound.ts',
      'src/modules/board-ui/MobileBoardActionBar.tsx',
      'src/modules/board-ui/MobileBoardSheet.tsx',
      'src/modules/board-ui/MobileMoveStrip.tsx',
      'src/modules/board-ui/CompactEvalStrip.tsx',
      'src/modules/board-ui/ThemeSelector.tsx',
      'packages/core/src/i18n/locales/fr.ts',
      'public/favicon.svg',
    ]) {
      expect(e2eTargetsForPath(path)).toEqual({
        runUi: true,
        runEngine: false,
        runMobileChrome: true,
        runMobileSafari: true,
      });
    }
  });

  it('triggers chromium-engine for core engine edits without forcing mobile/ui', () => {
    expect(classifyE2eTargets(['packages/core/src/engine/parser.ts'])).toEqual({
      uiChanged: false,
      runUi: false,
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
    });
  });

  it('fails safe to all four legs for shared code, helpers and engine assets', () => {
    for (const path of [
      'src/App.tsx',
      'src/modules/board-ui/XiangqiBoard.tsx',
      'e2e/pages/XiangqiPage.ts',
      'e2e/support/engine-traffic.ts',
      'public/engine/stockfish.wasm',
      'public/_headers',
      'playwright.config.ts',
      'unknown-file.bin',
      '',
    ]) {
      expect(e2eTargetsForPath(path)).toEqual({
        runUi: true,
        runEngine: true,
        runMobileChrome: true,
        runMobileSafari: true,
      });
    }
  });

  it('unions targets across all changed files in a PR', () => {
    expect(classifyE2eTargets(['e2e/home.spec.ts', 'e2e/engine-analysis.spec.ts'])).toEqual({
      uiChanged: true,
      runUi: true,
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
    });
  });

  it('skips browser suites for unit-test-only changes, but not when app code also changes', () => {
    expect(classifyE2eTargets(['src/tests/board-commands.test.tsx'])).toEqual({
      uiChanged: false,
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
    });

    expect(classifyE2eTargets(['src/tests/board-commands.test.tsx', 'src/App.tsx'])).toEqual({
      uiChanged: true,
      runUi: true,
      runEngine: true,
      runMobileChrome: true,
      runMobileSafari: true,
    });
  });

  it('skips browser suites for ESLint configuration changes', () => {
    expect(classifyE2eTargets(['eslint.config.mjs'])).toEqual({
      uiChanged: false,
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
    });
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
