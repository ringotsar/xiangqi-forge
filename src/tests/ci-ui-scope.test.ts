import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'bun:test';
import {
  affectsRenderedUi,
  changedPaths,
  classifyE2eTargets,
  e2eTargetsForPath,
  isRenderingInertPath,
  runUiScope,
} from '../../.github/ci/ui-scope';
import { resolveExecutable } from '../../.github/ci/resolve-executable';

describe('mobile suite scope', () => {
  it.each([
    '.github/workflows/promote.yml',
    '.github/workflows/security-audit.yml',
    '.github/workflows/visual-validation.yml',
    '.github/ci/test_release.py',
    '.github/ci/code-scope.ts',
    '.github/ci/tree-guard.ts',
    '.github/dependabot.yml',
    '.github/ISSUE_TEMPLATE/bug.yml',
    '.github/agents/reviewer.agent.md',
    'scripts/ci/generate-coverage-summary.mjs',
    'docs/reference/ci-cd-architecture.md',
    'AGENTS.md',
    'README.md',
    'assets-src/home-backdrop/xiangqi_forge_fond_clair_1920x1080.png',
    'LICENSE',
    'src/tests/board-commands.test.tsx',
    'bunfig.toml',
    '.prettierrc.json',
    '.prettierignore',
    'osv-scanner.toml',
    'src/modules/board-ui/manifest.d.ts',
    'packages/core/src/xiangqi-core/material.ts',
    'packages/core/src/engine/parser.ts',
    '.agents/agents/reviewer.md',
    '.opencode/agents/reviewer.md',
    '.gitignore',
    '.gitattributes',
    '.editorconfig',
  ])('treats %s as unable to change the rendered UI', (path) => {
    expect(isRenderingInertPath(path)).toBe(true);
  });

  it.each([
    '.github/workflows/ci.yml',
    '.github/actions/apt-archive-cache/action.yml',
    '.github/ci/ui-scope.ts',
    '.github/ci/git-paths.ts',
    '.github/ci/comment-only.ts',
    'src/App.tsx',
    'src/index.css',
    'src/modules/board-ui/GameControls.tsx',
    'packages/core/src/game-mode/app-screen.ts',
    'packages/core/src/i18n/index.ts',
    'docs/reference/design-system.html',
    'docs/reference/design-system-rules.js',
    'package.json',
    'bun.lock',
    'index.html',
    'vite.config.ts',
    'tailwind.config.js',
    'e2e/design-system.spec.ts',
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
      runDesign: false,
    });
    expect(e2eTargetsForPath('e2e/design-system.spec.ts')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
    expect(e2eTargetsForPath('docs/reference/design-system.html')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
    expect(e2eTargetsForPath('docs/reference/design-system-rules.js')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
    expect(e2eTargetsForPath('e2e/engine-analysis.spec.ts')).toEqual({
      runUi: false,
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    });
    expect(e2eTargetsForPath('e2e/mobile-layout.spec.ts')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: true,
      runMobileSafari: true,
      runDesign: false,
    });
    expect(e2eTargetsForPath('e2e/mobile-visual.spec.ts')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    });
    expect(e2eTargetsForPath('e2e/mobile-visual.spec.ts-snapshots/board.png')).toEqual({
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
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
        runDesign: false,
      });
    }
  });

  it('triggers chromium-engine for core engine edits without forcing mobile/ui', () => {
    expect(classifyE2eTargets(['packages/core/src/engine/parser.ts'])).toEqual({
      uiChanged: false,
      runUi: false,
      uiScope: 'none',
      uiSpecs: [],
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    });
  });

  it('fails safe to all five legs for shared code, CI browser harness and unknown files', () => {
    for (const path of [
      '.github/workflows/ci.yml',
      '.github/actions/apt-archive-cache/action.yml',
      '.github/ci/ui-scope.ts',
      '.github/ci/git-paths.ts',
      '.github/ci/comment-only.ts',
      'playwright.config.ts',
      '',
    ]) {
      expect(e2eTargetsForPath(path), path).toEqual({
        runUi: true,
        runEngine: true,
        runMobileChrome: true,
        runMobileSafari: true,
        runDesign: true,
      });
    }
    for (const path of [
      'src/App.tsx',
      'src/modules/board-ui/XiangqiBoard.tsx',
      'e2e/pages/XiangqiPage.ts',
      'e2e/support/engine-traffic.ts',
      'public/engine/stockfish.wasm',
      'public/_headers',
      'unknown-file.bin',
    ]) {
      expect(e2eTargetsForPath(path), path).toEqual({
        runUi: true,
        runEngine: true,
        runMobileChrome: true,
        runMobileSafari: true,
        runDesign: false,
      });
    }
  });

  it('unions targets across all changed files in a PR', () => {
    expect(classifyE2eTargets(['e2e/home.spec.ts', 'e2e/engine-analysis.spec.ts'])).toEqual({
      uiChanged: true,
      runUi: true,
      uiScope: 'app',
      uiSpecs: ['e2e/home.spec.ts'],
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    });
  });

  it('skips browser suites for unit-test-only changes, but not when app code also changes', () => {
    expect(classifyE2eTargets(['src/tests/board-commands.test.tsx'])).toEqual({
      uiChanged: false,
      runUi: false,
      uiScope: 'none',
      uiSpecs: [],
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    });

    expect(classifyE2eTargets(['src/tests/board-commands.test.tsx', 'src/App.tsx'])).toEqual({
      uiChanged: true,
      runUi: true,
      uiScope: 'app',
      uiSpecs: [],
      runEngine: true,
      runMobileChrome: true,
      runMobileSafari: true,
      runDesign: false,
    });
  });

  it('skips browser suites for non-browser CI files, lint/format configs, OSV config and offline assets', () => {
    for (const path of [
      '.prettierrc.json',
      '.prettierignore',
      'osv-scanner.toml',
      'LICENSE',
      'assets-src/logo.svg',
      '.github/workflows/promote.yml',
      '.github/ci/test_release.py',
    ]) {
      expect(classifyE2eTargets([path]), path).toEqual({
        uiChanged: false,
        runUi: false,
        uiScope: 'none',
        uiSpecs: [],
        runEngine: false,
        runMobileChrome: false,
        runMobileSafari: false,
        runDesign: false,
      });
    }
    expect(classifyE2eTargets(['bunfig.toml'])).toEqual({
      uiChanged: false,
      runUi: false,
      uiScope: 'none',
      uiSpecs: [],
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
  });

  it('runs only chromium-design for design-system changes and skips app tests', () => {
    expect(classifyE2eTargets(['docs/reference/design-system.html', 'docs/README.md'])).toEqual({
      uiChanged: true,
      runUi: false,
      uiScope: 'none',
      uiSpecs: [],
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
    expect(classifyE2eTargets(['docs/reference/design-system-rules.js'])).toEqual({
      uiChanged: true,
      runUi: false,
      uiScope: 'none',
      uiSpecs: [],
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
    expect(classifyE2eTargets(['apps/design-system/src/App.tsx'])).toEqual({
      uiChanged: true,
      runUi: false,
      uiScope: 'none',
      uiSpecs: [],
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
    expect(classifyE2eTargets(['e2e/design-system.spec.ts'])).toEqual({
      uiChanged: true,
      runUi: false,
      uiScope: 'none',
      uiSpecs: [],
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });
  });

  it('runs only the app slice for application changes and skips chromium-design', () => {
    for (const path of [
      'src/App.tsx',
      'src/index.css',
      'packages/core/src/game-mode/app-screen.ts',
      'packages/core/src/i18n/locales/fr.ts',
      'public/favicon.svg',
      'e2e/pages/XiangqiPage.ts',
      'index.html',
    ]) {
      const classified = classifyE2eTargets([path]);
      expect(classified.uiScope, path).toBe('app');
      expect(classified.uiSpecs, path).toEqual([]);
      expect(classified.runDesign, path).toBe(false);
    }
  });

  it('runs both app and design suites for shared inputs or mixed changes', () => {
    for (const paths of [
      ['.github/workflows/ci.yml'],
      ['.github/actions/apt-archive-cache/action.yml'],
      ['.github/ci/ui-scope.ts'],
      ['public/logo_circle.svg'],
      ['playwright.config.ts'],
      ['package.json'],
      ['bun.lock'],
      ['packages/ui/src/Button.tsx'],
      ['packages/design/src/contrast.ts'],
      ['src/App.tsx', 'apps/design-system/src/App.tsx'],
    ]) {
      const classified = classifyE2eTargets(paths);
      expect(classified.runUi, paths.join(',')).toBe(true);
      expect(classified.runDesign, paths.join(',')).toBe(true);
      expect(classified.uiSpecs, paths.join(',')).toEqual([]);
    }
  });

  it('emits targeted desktop spec files only when no non-spec UI file changed', () => {
    expect(
      classifyE2eTargets(['e2e/setup.spec.ts', 'e2e/home.spec.ts', 'e2e/mobile-layout.spec.ts']),
    ).toEqual({
      uiChanged: true,
      runUi: true,
      uiScope: 'app',
      uiSpecs: ['e2e/home.spec.ts', 'e2e/setup.spec.ts'],
      runEngine: false,
      runMobileChrome: true,
      runMobileSafari: true,
      runDesign: false,
    });

    expect(classifyE2eTargets(['e2e/home.spec.ts', 'e2e/design-system.spec.ts'])).toEqual({
      uiChanged: true,
      runUi: true,
      uiScope: 'app',
      uiSpecs: ['e2e/home.spec.ts'],
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    });

    expect(classifyE2eTargets(['e2e/home.spec.ts', 'src/App.tsx']).uiSpecs).toEqual([]);
  });
});

describe('PR changed paths', () => {
  let templateRepo: string;
  let templateBase: string;
  let repo: string;
  let base: string;

  function gitIn(cwd: string, ...args: string[]): string {
    return execFileSync(resolveExecutable('git'), args, { cwd, encoding: 'utf8' }).trim();
  }

  function git(...args: string[]): string {
    return gitIn(repo, ...args);
  }

  function commit(message: string): string {
    git('add', '--all');
    git('commit', '--quiet', '-m', message);
    return git('rev-parse', 'HEAD');
  }

  beforeAll(() => {
    templateRepo = mkdtempSync(join(tmpdir(), 'xiangqi-ui-scope-template-'));
    gitIn(templateRepo, 'init', '--quiet');
    gitIn(templateRepo, 'config', 'user.name', 'Test');
    gitIn(templateRepo, 'config', 'user.email', 'test@example.invalid');
    gitIn(templateRepo, 'config', 'commit.gpgsign', 'false');
    writeFileSync(join(templateRepo, 'index.md'), '# Base\n');
    gitIn(templateRepo, 'add', '--all');
    gitIn(templateRepo, 'commit', '--quiet', '-m', 'Base');
    templateBase = gitIn(templateRepo, 'rev-parse', 'HEAD');
  });

  afterAll(() => rmSync(templateRepo, { recursive: true, force: true }));

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'xiangqi-ui-scope-'));
    cpSync(templateRepo, repo, { recursive: true });
    base = templateBase;
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('lists the cumulative paths of several commits, including deletions and spaces', () => {
    writeFileSync(join(repo, 'notes with space.md'), 'one\n');
    commit('Add a doc');
    writeFileSync(join(repo, 'notes with space.md'), 'one\ntwo\n');
    commit('Modify the doc');
    execFileSync(resolveExecutable('git'), ['rm', '--quiet', 'index.md'], { cwd: repo });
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

  it('writes e2e-ui-scope and clears missing deleted spec paths in GITHUB_OUTPUT', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'xiangqi-ui-scope-out-'));
    try {
      mkdirSync(join(repo, 'e2e'), { recursive: true });
      mkdirSync(join(repo, 'docs/reference'), { recursive: true });
      writeFileSync(join(repo, 'e2e/legacy.spec.ts'), 'test("old", () => {});\n');
      const withSpec = commit('Add legacy spec');

      // Case 1: modifying an existing desktop spec emits its path in e2e-ui-specs.
      writeFileSync(join(repo, 'e2e/legacy.spec.ts'), 'test("updated", () => {});\n');
      commit('Update legacy spec');
      const updatedOutput = join(outDir, 'out-updated.txt');
      runUiScope(
        {
          GITHUB_EVENT_NAME: 'pull_request',
          PR_BASE_SHA: withSpec,
          GITHUB_OUTPUT: updatedOutput,
        },
        repo,
      );
      expect(readFileSync(updatedOutput, 'utf8')).toContain(
        'run-e2e-ui=true\ne2e-ui-scope=app\ne2e-ui-specs=e2e/legacy.spec.ts\n',
      );

      // Case 2: deleting that spec clears e2e-ui-specs rather than passing a missing file.
      const beforeDelete = git('rev-parse', 'HEAD');
      execFileSync(resolveExecutable('git'), ['rm', '--quiet', 'e2e/legacy.spec.ts'], {
        cwd: repo,
      });
      commit('Delete legacy spec');
      const deletedOutput = join(outDir, 'out-deleted.txt');
      runUiScope(
        {
          GITHUB_EVENT_NAME: 'pull_request',
          PR_BASE_SHA: beforeDelete,
          GITHUB_OUTPUT: deletedOutput,
        },
        repo,
      );
      expect(readFileSync(deletedOutput, 'utf8')).toContain(
        'run-e2e-ui=true\ne2e-ui-scope=app\ne2e-ui-specs=\n',
      );

      // Case 3: editing only the design charter writes run-e2e-design=true and skips app legs.
      const beforeCharter = git('rev-parse', 'HEAD');
      writeFileSync(join(repo, 'docs/reference/design-system.html'), '<!doctype html>\n');
      commit('Update charter');
      const charterOutput = join(outDir, 'out-charter.txt');
      runUiScope(
        {
          GITHUB_EVENT_NAME: 'pull_request',
          PR_BASE_SHA: beforeCharter,
          GITHUB_OUTPUT: charterOutput,
        },
        repo,
      );
      expect(readFileSync(charterOutput, 'utf8')).toContain(
        'run-e2e-ui=false\ne2e-ui-scope=none\ne2e-ui-specs=\nrun-e2e-engine=false\nrun-e2e-mobile-chrome=false\nrun-e2e-mobile-safari=false\nrun-e2e-design=true\n',
      );
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('classifies push events via PUSH_BEFORE_SHA and keeps PR_BASE_SHA on pull_request.synchronize', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'xiangqi-ui-scope-push-'));
    try {
      mkdirSync(join(repo, '.github/workflows'), { recursive: true });
      mkdirSync(join(repo, 'src'), { recursive: true });

      // Push to main touching only promote.yml skips all four browser legs.
      const beforePromote = git('rev-parse', 'HEAD');
      writeFileSync(join(repo, '.github/workflows/promote.yml'), 'name: Promote\n');
      const afterPromote = commit('Update promote workflow');
      const pushInertOutput = join(outDir, 'push-inert.txt');
      runUiScope(
        {
          GITHUB_EVENT_NAME: 'push',
          PUSH_BEFORE_SHA: beforePromote,
          PR_BASE_SHA: afterPromote,
          GITHUB_OUTPUT: pushInertOutput,
        },
        repo,
      );
      expect(readFileSync(pushInertOutput, 'utf8')).toContain(
        'ui-changed=false\nrun-e2e-ui=false\ne2e-ui-scope=none\ne2e-ui-specs=\nrun-e2e-engine=false\nrun-e2e-mobile-chrome=false\nrun-e2e-mobile-safari=false\nrun-e2e-design=false\n',
      );

      // pull_request.synchronize with a trailing docs commit still sees the earlier UI commit.
      writeFileSync(join(repo, 'src/App.tsx'), 'export default function App() { return null; }\n');
      const previousPrHead = commit('Edit App');
      writeFileSync(join(repo, 'README.md'), '# Trailing doc\n');
      commit('Edit docs');
      const prSyncOutput = join(outDir, 'pr-sync.txt');
      runUiScope(
        {
          GITHUB_EVENT_NAME: 'pull_request',
          PR_BASE_SHA: afterPromote,
          PUSH_BEFORE_SHA: previousPrHead,
          GITHUB_OUTPUT: prSyncOutput,
        },
        repo,
      );
      expect(readFileSync(prSyncOutput, 'utf8')).toContain(
        'ui-changed=true\nrun-e2e-ui=true\ne2e-ui-scope=app\ne2e-ui-specs=\nrun-e2e-engine=true\nrun-e2e-mobile-chrome=true\nrun-e2e-mobile-safari=true\nrun-e2e-design=false\n',
      );

      // Zero SHA on push fails safe to running all five legs.
      const zeroShaOutput = join(outDir, 'push-zero.txt');
      const zeroShaSummary = join(outDir, 'push-zero-summary.md');
      runUiScope(
        {
          GITHUB_EVENT_NAME: 'push',
          PUSH_BEFORE_SHA: '0000000000000000000000000000000000000000',
          GITHUB_OUTPUT: zeroShaOutput,
          GITHUB_STEP_SUMMARY: zeroShaSummary,
        },
        repo,
      );
      expect(readFileSync(zeroShaOutput, 'utf8')).toContain(
        'ui-changed=true\nrun-e2e-ui=true\ne2e-ui-scope=app\ne2e-ui-specs=\nrun-e2e-engine=true\nrun-e2e-mobile-chrome=true\nrun-e2e-mobile-safari=true\nrun-e2e-design=true\n',
      );
      expect(readFileSync(zeroShaSummary, 'utf8')).toContain(
        'No usable base commit, so all E2E suites run as usual.',
      );
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});

describe('CI workflow E2E scope wiring', () => {
  const workflow = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8');

  it('evaluates the tree guard before classify-ui and classifies heavy main pushes', () => {
    const guardIndex = workflow.indexOf('        id: guard\n');
    const classifyUiIndex = workflow.indexOf('        id: classify-ui\n');
    expect(guardIndex).toBeGreaterThan(0);
    expect(classifyUiIndex).toBeGreaterThan(guardIndex);

    const end = workflow.indexOf('\n      - name:', classifyUiIndex);
    const step = workflow.slice(classifyUiIndex, end);
    expect(step).toContain("github.event_name == 'pull_request'");
    expect(step).toContain("github.event_name == 'push'");
    expect(step).toContain("steps.guard.outputs.run-heavy == 'true'");
    expect(step).toContain('PR_BASE_SHA: ${{ github.event.pull_request.base.sha }}');
    expect(step).toContain('PUSH_BEFORE_SHA: ${{ github.event.before }}');
  });

  it('keeps design-system.spec.ts free of e2e/pages or e2e/support imports so appOnlyUiPaths stays isolated', () => {
    const charterSpec = readFileSync(join(process.cwd(), 'e2e/design-system.spec.ts'), 'utf8');
    expect(charterSpec).not.toMatch(/from\s+['"][^'"]*(?:pages|support)\//);
    expect(charterSpec).not.toMatch(/import\s*\(\s*['"][^'"]*(?:pages|support)\//);
  });
});
