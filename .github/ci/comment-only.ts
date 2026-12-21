/**
 * Lets CI skip Playwright only when a PR edits ordinary TypeScript comments and leaves the production bundle unchanged.
 *
 * @packageDocumentation
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { isDesignSystemPath } from './design-scope';
import { resolveExecutable } from './resolve-executable';

const documentationTags = new Set([
  'packageDocumentation',
  'remarks',
  'param',
  'returns',
  'throws',
  'example',
  'defaultValue',
  'see',
  'public',
  'internal',
  'beta',
  'deprecated',
  'link',
]);
const toolMarkers: readonly RegExp[] = [
  /^\/\/\//,
  /^(?:\/\/|\/\*)\s*[#!]/,
  /[#@]\s*__/,
  /\b(?:eslint|prettier|biome|oxlint|istanbul)\b/i,
  /\b(?:[cv]8\s+ignore|webpack\w*|rollup|rolldown|vite-ignore|NOSONAR)\b/i,
];
const lineBreak = /[\r\n\u2028\u2029]/;

interface Token {
  kind: ts.SyntaxKind;
  text: string;
  trivia: string;
}

function tokenize(text: string): Token[] | undefined {
  const file = ts.createSourceFile('source.ts', text, {
    languageVersion: ts.ScriptTarget.Latest,
    jsDocParsingMode: ts.JSDocParsingMode.ParseNone,
  });
  if (
    !('parseDiagnostics' in file) ||
    !Array.isArray(file.parseDiagnostics) ||
    file.parseDiagnostics.length
  ) {
    return undefined;
  }

  // The parser handles regex literals and template substitutions in context.
  // A standalone scanner cannot reliably distinguish those from comments.
  const tokens: Token[] = [];
  let previousEnd = 0;
  function visit(node: ts.Node): void {
    const children = node.getChildren(file);
    if (children.length) {
      children.forEach(visit);
    } else if (node.kind !== ts.SyntaxKind.SyntaxList) {
      const start = node.getStart(file);
      if (start < previousEnd || start > node.end)
        throw new Error('Unexpected TypeScript token range');
      tokens.push({
        kind: node.kind,
        text: text.slice(start, node.end),
        trivia: text.slice(previousEnd, start),
      });
      previousEnd = node.end;
    }
  }
  visit(file);
  return tokens;
}

function ordinaryComments(trivia: string): string[] | undefined {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    trivia,
  );
  const comments: string[] = [];
  for (;;) {
    switch (scanner.scan()) {
      case ts.SyntaxKind.EndOfFileToken:
        return comments;
      case ts.SyntaxKind.WhitespaceTrivia:
      case ts.SyntaxKind.NewLineTrivia:
        break;
      case ts.SyntaxKind.SingleLineCommentTrivia:
      case ts.SyntaxKind.MultiLineCommentTrivia: {
        const comment = scanner.getTokenText();
        const unknownTag = Array.from(comment.matchAll(/@([\w-]+)/g)).some(
          ([, tag]) => !tag || !documentationTags.has(tag),
        );
        if (toolMarkers.some((pattern) => pattern.test(comment)) || unknownTag) return undefined;
        comments.push(comment);
        break;
      }
      default:
        return undefined;
    }
  }
}

/** Tests whether the texts differ only in ordinary comments and harmless whitespace. */
export function isCommentOnlyTypeScript(before: string, after: string): boolean {
  if (before === after) return false;
  const oldTokens = tokenize(before);
  const newTokens = tokenize(after);
  if (oldTokens === undefined || newTokens === undefined) return false;
  if (oldTokens.length !== newTokens.length) return false;

  let changedComment = false;
  for (const [index, oldToken] of oldTokens.entries()) {
    const newToken = newTokens[index];
    if (oldToken.kind !== newToken?.kind || oldToken.text !== newToken.text) return false;
    if (oldToken.trivia === newToken.trivia) continue;

    // A newline inside a block comment can change automatic semicolon insertion.
    const betweenTokens = index > 0 && oldToken.kind !== ts.SyntaxKind.EndOfFileToken;
    if (betweenTokens && lineBreak.test(oldToken.trivia) !== lineBreak.test(newToken.trivia))
      return false;
    const oldComments = ordinaryComments(oldToken.trivia);
    const newComments = ordinaryComments(newToken.trivia);
    if (!oldComments || !newComments) return false;
    changedComment ||= JSON.stringify(oldComments) !== JSON.stringify(newComments);
  }
  return changedComment;
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync(resolveExecutable('git'), args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/** Checks the cumulative diff of the GitHub PR merge checkout against its actual base. */
export function isCommentOnlyPrDiff(cwd: string, baseSha: string): boolean {
  const parents = git(cwd, 'rev-list', '--parents', '-1', 'HEAD').trim().split(' ');
  if (parents.length !== 3 || parents[1] !== baseSha) return false;

  const diff = git(
    cwd,
    'diff',
    '--raw',
    '--no-abbrev',
    '--no-renames',
    '-z',
    baseSha,
    'HEAD',
    '--',
  );
  if (!diff.endsWith('\0')) return false;
  const entries = diff.slice(0, -1).split('\0');
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const readBlob = (sha: string) =>
    decoder.decode(execFileSync(resolveExecutable('git'), ['cat-file', 'blob', sha], { cwd }));

  const isAppTypeScript = (candidate: string | undefined): candidate is string =>
    Boolean(
      candidate &&
      (candidate.startsWith('src/modules/') || candidate.startsWith('packages/core/src/')) &&
      candidate.endsWith('.ts') &&
      !candidate.endsWith('.d.ts'),
    );

  for (let i = 0; i < entries.length; i += 2) {
    const path = entries[i + 1];
    const change = /^:100644 100644 ([\da-f]+) ([\da-f]+) M$/.exec(entries[i] ?? '');
    if (!isAppTypeScript(path)) return false;
    // `productionBundleUnchanged` only compares `dist/`, not `design-dist/`.
    if (isDesignSystemPath(path)) return false;
    if (
      !change?.[1] ||
      !change[2] ||
      !isCommentOnlyTypeScript(readBlob(change[1]), readBlob(change[2]))
    ) {
      return false;
    }
  }
  return true;
}

function productionBundleUnchanged(cwd: string, baseSha: string): boolean {
  const temp = mkdtempSync(join(tmpdir(), 'xiangqi-ci-'));
  const baseline = join(temp, 'base');
  let worktreeAdded = false;
  try {
    git(cwd, 'worktree', 'add', '--detach', baseline, baseSha);
    worktreeAdded = true;
    symlinkSync(join(cwd, 'node_modules'), join(baseline, 'node_modules'), 'junction');
    const before = join(temp, 'before');
    const after = join(temp, 'after');
    for (const [root, outDir] of [
      [baseline, before],
      [cwd, after],
    ] as const) {
      execFileSync(
        resolveExecutable('bun'),
        ['run', 'build:vite', '--outDir', outDir, '--emptyOutDir'],
        {
          cwd: root,
          stdio: 'pipe',
          timeout: 30_000,
        },
      );
    }
    // Tailwind scans source text including comments, so equal TS tokens are not enough.
    const { status } = spawnSync(resolveExecutable('git'), [
      'diff',
      '--no-index',
      '--quiet',
      '--',
      before,
      after,
    ]);
    return status === 0;
  } finally {
    try {
      if (worktreeAdded) git(cwd, 'worktree', 'remove', '--force', baseline);
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  }
}

function main(): void {
  const { PR_BASE_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  if (!PR_BASE_SHA || !GITHUB_OUTPUT) return;

  try {
    const cwd = process.cwd();
    if (!isCommentOnlyPrDiff(cwd, PR_BASE_SHA)) return;
    if (!productionBundleUnchanged(cwd, PR_BASE_SHA)) {
      console.log('Playwright will run: the production bundles could not be confirmed identical.');
      return;
    }
    const summary =
      'Playwright skipped: only ordinary TypeScript comments changed and the production bundle is unchanged.';
    if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${summary}\n`);
    appendFileSync(GITHUB_OUTPUT, 'skip-browser-tests=true\n');
    console.log(summary);
  } catch {
    console.warn('Could not verify a comment-only PR; Playwright will run as usual.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
