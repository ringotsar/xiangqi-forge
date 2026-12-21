import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'bun:test';
import { isCommentOnlyPrDiff, isCommentOnlyTypeScript } from '../../.github/ci/comment-only';
import { resolveExecutable } from '../../.github/ci/resolve-executable';

describe('TypeScript comment-only edits', () => {
  it.each([
    ['line comment', '// Old\nconst x = 1;', '// New\nconst x = 1;'],
    ['trailing comment', 'const x = 1; // Old', 'const x = 1; // New'],
    ['TSDoc', '/** @returns Old. */\nconst x = 1;', '/** @returns New. */\nconst x = 1;'],
    ['block comment removal', 'const x = /* Old */ 1;', 'const x = 1;'],
    ['comment added between lines', 'const x = 1;\nx;', 'const x = 1;\n// New\nx;'],
    ['comment after a regex', 'const x = /[//]/; // Old', 'const x = /[//]/; // New'],
    [
      'comment inside a template expression',
      'const x = `${/* Old */ 1}`;',
      'const x = `${/* New */ 1}`;',
    ],
  ])('recognizes a change to an ordinary %s', (_description, before, after) => {
    expect(isCommentOnlyTypeScript(before, after)).toBe(true);
  });

  it.each([
    ['a type-only edit', 'type X = number; // Old', 'type X = string; // New'],
    ['a value edit', 'const x = 1; // Old', 'const x = 2; // New'],
    ['a line of code turned into a comment', 'const x = 1;', '// const x = 1;'],
    ['comment markers inside a string', 'const x = "// Old";', 'const x = "// New";'],
    ['comment markers inside a template', 'const x = `/* Old */`;', 'const x = `/* New */`;'],
    ['comment markers inside a regex', 'const x = /[//]old/;', 'const x = /[//]new/;'],
    [
      'a change to semicolon insertion',
      'function f() { return /* Old */ 1; }',
      'function f() { return /*\nNew */ 1; }',
    ],
    ['a syntax error', 'const x = 1; // Old', 'const x = 1; /*'],
    ['whitespace alone', 'const x = 1;', 'const x  = 1;'],
  ])('rejects %s', (_description, before, after) => {
    expect(isCommentOnlyTypeScript(before, after)).toBe(false);
  });

  it.each([
    '// @ts-ignore',
    '// @ts-nocheck',
    '// @vitest-environment happy-dom',
    '/// <reference types="vite/client" />',
    '/* @__PURE__ */',
    '/* #__NO_SIDE_EFFECTS__ */',
    '/* eslint-disable */',
    '/* prettier-ignore */',
    '/* istanbul ignore next */',
    '/* v8 ignore next */',
    '//# sourceMappingURL=source.js.map',
  ])('rejects adding or removing tool directive %s', (directive) => {
    const plain = 'const x = 1;';
    const annotated = `${directive}\n${plain}`;
    expect(isCommentOnlyTypeScript(plain, annotated)).toBe(false);
    expect(isCommentOnlyTypeScript(annotated, plain)).toBe(false);
  });
});

describe('PR comment-only classification', () => {
  let templateRepo: string;
  let templateBase: string;
  let repo: string;
  let base: string;
  const source = 'src/modules/example.ts';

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

  function simulatePrCheckout(head: string): void {
    const merge = git('commit-tree', `${head}^{tree}`, '-p', base, '-p', head, '-m', 'PR merge');
    git('update-ref', 'HEAD', merge);
  }

  beforeAll(() => {
    templateRepo = mkdtempSync(join(tmpdir(), 'xiangqi-ci-template-'));
    gitIn(templateRepo, 'init', '--quiet');
    gitIn(templateRepo, 'config', 'user.name', 'Test');
    gitIn(templateRepo, 'config', 'user.email', 'test@example.invalid');
    gitIn(templateRepo, 'config', 'commit.gpgsign', 'false');
    gitIn(templateRepo, 'config', 'core.filemode', 'true');
    mkdirSync(join(templateRepo, 'src/modules'), { recursive: true });
    writeFileSync(join(templateRepo, source), '// Old\nexport const x = 1;\n');
    gitIn(templateRepo, 'add', '--all');
    gitIn(templateRepo, 'commit', '--quiet', '-m', 'Base');
    templateBase = gitIn(templateRepo, 'rev-parse', 'HEAD');
  });

  afterAll(() => rmSync(templateRepo, { recursive: true, force: true }));

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'xiangqi-ci-test-'));
    cpSync(templateRepo, repo, { recursive: true });
    base = templateBase;
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('accepts a comment edit only on a merge checkout with the expected base', () => {
    writeFileSync(join(repo, source), '// New\nexport const x = 1;\n');
    const head = commit('Edit comment');
    expect(isCommentOnlyPrDiff(repo, base)).toBe(false);
    simulatePrCheckout(head);
    expect(isCommentOnlyPrDiff(repo, head)).toBe(false);
    expect(isCommentOnlyPrDiff(repo, base)).toBe(true);
  });

  it('accepts a comment-only edit inside packages/core/src', () => {
    const coreFile = 'packages/core/src/xiangqi-core/material.ts';
    mkdirSync(join(repo, 'packages/core/src/xiangqi-core'), { recursive: true });
    writeFileSync(join(repo, coreFile), '// Old core comment\nexport const pawn = 100;\n');
    base = commit('Add core module');

    writeFileSync(join(repo, coreFile), '// Updated core comment\nexport const pawn = 100;\n');
    simulatePrCheckout(commit('Clarify core comment'));
    expect(isCommentOnlyPrDiff(repo, base)).toBe(true);
  });

  it('does not forget a code change in an earlier PR commit', () => {
    writeFileSync(join(repo, source), '// Old\nexport const x = 2;\n');
    commit('Change code');
    writeFileSync(join(repo, source), '// New\nexport const x = 2;\n');
    simulatePrCheckout(commit('Edit comment'));
    expect(isCommentOnlyPrDiff(repo, base)).toBe(false);
  });

  it('rejects a PR that also modifies another kind of file', () => {
    writeFileSync(join(repo, source), '// New\nexport const x = 1;\n');
    writeFileSync(join(repo, 'vite.config.ts'), '// New config file\n');
    simulatePrCheckout(commit('Mixed changes'));
    expect(isCommentOnlyPrDiff(repo, base)).toBe(false);
  });

  it('rejects a renamed source file', () => {
    renameSync(join(repo, source), join(repo, 'src/modules/renamed.ts'));
    simulatePrCheckout(commit('Rename source'));
    expect(isCommentOnlyPrDiff(repo, base)).toBe(false);
  });

  it.skipIf(process.platform === 'win32')('rejects a mode change alongside a comment edit', () => {
    writeFileSync(join(repo, source), '// New\nexport const x = 1;\n');
    chmodSync(join(repo, source), 0o755);
    simulatePrCheckout(commit('Edit comment and mode'));
    expect(isCommentOnlyPrDiff(repo, base)).toBe(false);
  });
});

describe('comment-only bundle-proof wiring', () => {
  const classifier = readFileSync(join(process.cwd(), '.github/ci/comment-only.ts'), 'utf8');

  it('does not reject shared design inputs at classification time', () => {
    // Regression guard: classification is token-level only. Rejecting
    // `packages/core/src/xiangqi-core/` here (as a design-system path) used to re-run
    // every browser suite for a pure comment edit.
    expect(classifier).not.toContain('if (isDesignSystemPath(path)) return false');
    // `changesAffectDesignSystem` is used strictly to skip redundant `design:build` runs
    // when no changed file can affect `design-dist/`, never inside `isCommentOnlyPrDiff`.
    expect(classifier).toContain('changesAffectDesignSystem');
    const classifyStart = classifier.indexOf('export function isCommentOnlyPrDiff');
    const classifyEnd = classifier.indexOf('\nfunction buildAppBundle', classifyStart);
    expect(classifier.slice(classifyStart, classifyEnd)).not.toContain('changesAffectDesignSystem');
  });

  it('proves both bundles identical before Playwright can be skipped', () => {
    expect(classifier).toContain('function productionBundlesUnchanged');
    expect(classifier).toContain("'design:build'");
    expect(classifier).toContain('DESIGN_OUT_DIR');
    expect(classifier).toContain('directoriesEqual(before, after)');
    expect(classifier).toContain('directoriesEqual(beforeDesign, afterDesign)');
  });

  it('installs real baseline dependencies instead of symlinking the head tree', () => {
    // A symlinked `node_modules` made chunk hashes diverge between roots (and resolved
    // workspace packages in the head tree), so the bundles could never compare equal
    // and Playwright always ran.
    expect(classifier).toContain(
      "'install', '--frozen-lockfile', '--ignore-scripts', '--prefer-offline'",
    );
    expect(classifier).not.toContain('symlinkSync');
  });
});
