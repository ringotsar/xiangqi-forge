/**
 * Unit tests for `.github/ci/design-scope.ts`, including an AST import-graph guard ensuring every
 * file transitively imported by `apps/design-system/` triggers the design system CI pipeline.
 */
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { afterAll, describe, expect, it } from 'bun:test';
import {
  changesAffectDesignSystem,
  isDesignOnlyPath,
  isDesignSystemPath,
  runDesignScope,
} from '../../.github/ci/design-scope';
import { resolveExecutable } from '../../.github/ci/resolve-executable';
import { ALLOWED_BRAND_ASSETS } from '../../apps/design-system/vite.config';

const REPO_ROOT = process.cwd();

function toPosix(filePath: string): string {
  return relative(REPO_ROOT, filePath).split(sep).join(posix.sep);
}

function resolveFileCandidate(base: string): string | null {
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mts`,
    `${base}.js`,
    `${base}.mjs`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function readPackageExports(packageDir: string): Record<string, string> {
  const raw = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')) as {
    exports?: Record<string, string>;
  };
  return raw.exports ?? {};
}

const WORKSPACE_EXPORTS: Readonly<
  Record<string, { dir: string; exports: Record<string, string> }>
> = {
  '@xiangqi-forge/core': {
    dir: resolve(REPO_ROOT, 'packages/core'),
    exports: readPackageExports(resolve(REPO_ROOT, 'packages/core')),
  },
  '@xiangqi-forge/design': {
    dir: resolve(REPO_ROOT, 'packages/design'),
    exports: readPackageExports(resolve(REPO_ROOT, 'packages/design')),
  },
  '@xiangqi-forge/ui': {
    dir: resolve(REPO_ROOT, 'packages/ui'),
    exports: readPackageExports(resolve(REPO_ROOT, 'packages/ui')),
  },
};

function resolveModuleSpecifier(fromFile: string, specifier: string): string | null {
  if (specifier.startsWith('.')) {
    return resolveFileCandidate(resolve(dirname(fromFile), specifier));
  }
  for (const [pkgName, info] of Object.entries(WORKSPACE_EXPORTS)) {
    if (specifier === pkgName || specifier.startsWith(`${pkgName}/`)) {
      const subpath = specifier === pkgName ? '.' : `.${specifier.slice(pkgName.length)}`;
      const target = info.exports[subpath];
      if (!target) {
        throw new Error(
          `Unresolved workspace export "${specifier}" imported by ${toPosix(fromFile)}`,
        );
      }
      return resolveFileCandidate(resolve(info.dir, target));
    }
  }
  return null;
}

function extractTsSpecifiers(filePath: string, content: string): string[] {
  const sourceFile = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const specifiers: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return specifiers;
}

function extractCssImports(content: string): string[] {
  return [...content.matchAll(/@import\s+['"]([^'"]+)['"]/g)].flatMap((match) =>
    match[1] ? [match[1]] : [],
  );
}

function walkDesignAppDependencyGraph(): string[] {
  const visited = new Set<string>();
  const queue: string[] = [resolve(REPO_ROOT, 'apps/design-system/src/main.tsx')];

  const cssRoot = resolve(REPO_ROOT, 'apps/design-system/src');
  const enqueueCssFiles = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) enqueueCssFiles(full);
      else if (entry.name.endsWith('.css')) queue.push(full);
    }
  };
  enqueueCssFiles(cssRoot);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || visited.has(current)) continue;
    visited.add(current);

    const content = readFileSync(current, 'utf8');
    const specifiers = current.endsWith('.css')
      ? extractCssImports(content)
      : extractTsSpecifiers(current, content);

    for (const specifier of specifiers) {
      const resolved = resolveModuleSpecifier(current, specifier);
      if (resolved && !visited.has(resolved)) {
        queue.push(resolved);
      }
    }
  }

  return [...visited].map(toPosix).sort((a, b) => a.localeCompare(b));
}

describe('design-scope path classification', () => {
  it.each([
    'apps/design-system/src/main.tsx',
    'apps/design-system/vite.config.ts',
    'packages/ui/src/Button.tsx',
    'packages/ui/src/styles.css',
    'packages/design/src/contrast.ts',
    'packages/core/src/xiangqi-core/rules.ts',
    'src/modules/board-ui/PlayerCompartment.tsx',
    'src/modules/board-ui/PieceArtwork.tsx',
    'src/modules/i18n/i18n-context.tsx',
    'packages/core/src/engine/parser.ts',
    'packages/core/src/i18n/locales/fr.ts',
    'packages/core/src/time-control/clock.ts',
    'public/images/logo_circle.svg',
    'public/_headers',
    'public/images/home-backdrop/xiangqi_forge_fond_clair_1920x1080.webp',
    'package.json',
    'bun.lock',
    'tsconfig.json',
    'vite.config.ts',
    'playwright.config.ts',
    'wrangler.design.json',
    'e2e/design-system.spec.ts',
    '.github/workflows/ci.yml',
    '.github/ci/design-scope.ts',
    '.github/ci/ui-scope.ts',
    '.github/ci/resolve-executable.ts',
    '',
  ])('treats %s as affecting the design system', (path) => {
    expect(isDesignSystemPath(path)).toBe(true);
  });

  it.each([
    'src/App.tsx',
    'src/index.css',
    'src/modules/board-ui/XiangqiBoard.tsx',
    'public/engine/stockfish-nnue.wasm',
    'e2e/home.spec.ts',
    'docs/README.md',
    'AGENTS.md',
    'wrangler.json',
    'bunfig.toml',
    'tsconfig.tests.json',
    'packages/ui/src/types.d.ts',
    '.github/ci/code-scope.ts',
  ])('treats %s as unable to affect the design system', (path) => {
    expect(isDesignSystemPath(path)).toBe(false);
  });

  it('distinguishes design-only paths from shared packages', () => {
    expect(isDesignOnlyPath('apps/design-system/src/App.tsx')).toBe(true);
    expect(isDesignOnlyPath('e2e/design-system.spec.ts')).toBe(true);
    expect(isDesignOnlyPath('wrangler.design.json')).toBe(true);
    expect(isDesignOnlyPath('packages/ui/src/Button.tsx')).toBe(false);
    expect(isDesignOnlyPath('packages/design/src/contrast.ts')).toBe(false);
    expect(isDesignOnlyPath('packages/core/src/xiangqi-core/rules.ts')).toBe(false);
    expect(isDesignOnlyPath('public/images/logo_circle.svg')).toBe(false);
    expect(isDesignOnlyPath('public/_headers')).toBe(false);
  });

  it('covers every file transitively imported by apps/design-system/src/main.tsx and CSS', () => {
    const graph = walkDesignAppDependencyGraph();
    expect(graph.length).toBeGreaterThan(20);
    const uncovered = graph.filter((file) => !isDesignSystemPath(file));
    expect(
      uncovered,
      `Files imported by apps/design-system/ are missing from design-scope.ts: ${uncovered.join(', ')}`,
    ).toEqual([]);
  });

  it('covers every allowlisted brand asset copied into design-dist/', () => {
    const uncovered = ALLOWED_BRAND_ASSETS.map((asset) => `public/${asset}`).filter(
      (assetPath) => !isDesignSystemPath(assetPath),
    );
    expect(uncovered).toEqual([]);
  });
});

describe('design-scope git integration and CLI', () => {
  const repos: string[] = [];

  function makeRepo(): { repo: string; base: string; commit: (msg: string) => string } {
    const repo = mkdtempSync(join(tmpdir(), 'xiangqi-design-scope-'));
    repos.push(repo);
    const git = (...args: string[]): string =>
      execFileSync(resolveExecutable('git'), args, { cwd: repo, encoding: 'utf8' }).trim();
    git('init', '--quiet');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'commit.gpgsign', 'false');
    writeFileSync(join(repo, 'README.md'), '# Base\n');
    git('add', '--all');
    git('commit', '--quiet', '-m', 'Base');
    const base = git('rev-parse', 'HEAD');
    return {
      repo,
      base,
      commit: (msg: string) => {
        git('add', '--all');
        git('commit', '--quiet', '-m', msg);
        return git('rev-parse', 'HEAD');
      },
    };
  }

  function makeWritableRecursive(target: string): void {
    if (!existsSync(target)) return;
    const stats = statSync(target);
    if (stats.isDirectory()) {
      chmodSync(target, 0o777);
      for (const entry of readdirSync(target)) {
        makeWritableRecursive(join(target, entry));
      }
    } else {
      chmodSync(target, 0o666);
    }
  }

  afterAll(() => {
    for (const repo of repos) {
      // Git creates read-only pack/object files on Windows, causing `rmSync` to throw `EPERM`.
      makeWritableRecursive(repo);
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('writes design-changed=false for app-only PR changes and true for charter changes', async () => {
    const { repo, base, commit } = makeRepo();
    const outDir = mkdtempSync(join(tmpdir(), 'xiangqi-design-out-'));
    repos.push(outDir);

    writeFileSync(join(repo, 'app-note.md'), 'app doc\n');
    commit('Docs only');
    const docsOut = join(outDir, 'docs.txt');
    await runDesignScope(
      { GITHUB_EVENT_NAME: 'pull_request', PR_BASE_SHA: base, GITHUB_OUTPUT: docsOut },
      repo,
    );
    expect(readFileSync(docsOut, 'utf8')).toBe('design-changed=false\ndesign-catchup=false\n');

    const beforeCharter = execFileSync(resolveExecutable('git'), ['rev-parse', 'HEAD'], {
      cwd: repo,
      encoding: 'utf8',
    }).trim();
    const clone = mkdtempSync(join(tmpdir(), 'xiangqi-design-charter-'));
    repos.push(clone);
    cpSync(repo, clone, { recursive: true });
    writeFileSync(join(clone, 'wrangler.design.json'), '{}\n');
    execFileSync(resolveExecutable('git'), ['add', '--all'], { cwd: clone });
    execFileSync(resolveExecutable('git'), ['commit', '--quiet', '-m', 'Charter config'], {
      cwd: clone,
    });
    const charterOut = join(outDir, 'charter.txt');
    await runDesignScope(
      { GITHUB_EVENT_NAME: 'pull_request', PR_BASE_SHA: beforeCharter, GITHUB_OUTPUT: charterOut },
      clone,
    );
    expect(readFileSync(charterOut, 'utf8')).toBe('design-changed=true\ndesign-catchup=false\n');
  });

  it('supports --check-range <base> <head> for promotion sync checks', () => {
    const { repo, base, commit } = makeRepo();
    writeFileSync(join(repo, 'README.md'), '# Updated\n');
    const docsHead = commit('Docs edit');
    const unchanged = execFileSync(
      resolveExecutable('bun'),
      [resolve(REPO_ROOT, '.github/ci/design-scope.ts'), '--check-range', base, docsHead],
      { cwd: repo, encoding: 'utf8' },
    ).trim();
    expect(unchanged).toBe('design-changed=false');

    writeFileSync(join(repo, 'wrangler.design.json'), '{}\n');
    const charterHead = commit('Charter edit');
    const changed = execFileSync(
      resolveExecutable('bun'),
      [resolve(REPO_ROOT, '.github/ci/design-scope.ts'), '--check-range', docsHead, charterHead],
      { cwd: repo, encoding: 'utf8' },
    ).trim();
    expect(changed).toBe('design-changed=true');
    expect(changesAffectDesignSystem(['wrangler.design.json'])).toBe(true);
  });

  it('skips non-charter main pushes only when latest Design Alpha deployment is verified', async () => {
    const { repo, base, commit } = makeRepo();
    const outDir = mkdtempSync(join(tmpdir(), 'xiangqi-design-alpha-'));
    repos.push(outDir);

    writeFileSync(join(repo, 'docs.md'), 'Docs\n');
    const head = commit('Docs push');
    const makeFetcher = (responses: Response[]): typeof fetch =>
      Object.assign(
        async () => {
          const response = responses.shift();
          if (!response) throw new Error('Unexpected API call');
          return response;
        },
        { preconnect: () => {} },
      );

    const verifiedOut = join(outDir, 'verified.txt');
    await runDesignScope(
      {
        GITHUB_EVENT_NAME: 'push',
        GITHUB_REF: 'refs/heads/main',
        GITHUB_REPOSITORY: 'owner/repo',
        GITHUB_TOKEN: 'token',
        PUSH_BEFORE_SHA: base,
        PR_BASE_SHA: head,
        GITHUB_OUTPUT: verifiedOut,
      },
      repo,
      makeFetcher([
        new Response(JSON.stringify([{ id: 1, sha: base }])),
        new Response(JSON.stringify([{ state: 'success' }])),
        new Response(
          JSON.stringify({
            workflow_runs: [
              {
                id: 42,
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
              { name: 'Deploy Design Alpha', conclusion: 'success' },
              { name: 'Verify Design Alpha deployment', conclusion: 'success' },
            ],
          }),
        ),
      ]),
    );
    expect(readFileSync(verifiedOut, 'utf8')).toBe('design-changed=false\ndesign-catchup=false\n');

    const failedVerifyOut = join(outDir, 'failed.txt');
    await runDesignScope(
      {
        GITHUB_EVENT_NAME: 'push',
        GITHUB_REF: 'refs/heads/main',
        GITHUB_REPOSITORY: 'owner/repo',
        GITHUB_TOKEN: 'token',
        PUSH_BEFORE_SHA: base,
        PR_BASE_SHA: head,
        GITHUB_OUTPUT: failedVerifyOut,
      },
      repo,
      makeFetcher([
        new Response(JSON.stringify([{ id: 1, sha: base }])),
        new Response(JSON.stringify([{ state: 'success' }])),
        new Response(
          JSON.stringify({
            workflow_runs: [
              {
                id: 42,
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
              { name: 'Deploy Design Alpha', conclusion: 'success' },
              { name: 'Verify Design Alpha deployment', conclusion: 'failure' },
            ],
          }),
        ),
      ]),
    );
    expect(readFileSync(failedVerifyOut, 'utf8')).toBe(
      'design-changed=true\ndesign-catchup=true\n',
    );

    const failedRunConclusionOut = join(outDir, 'failed-run-conclusion.txt');
    const failedRunResponses = [
      new Response(JSON.stringify([{ id: 1, sha: base }])),
      new Response(JSON.stringify([{ state: 'success' }])),
      new Response(
        JSON.stringify({
          workflow_runs: [
            {
              id: 42,
              head_sha: base,
              head_branch: 'main',
              event: 'push',
              status: 'completed',
              conclusion: 'failure',
            },
          ],
        }),
      ),
      // Intentionally omit a fourth `/jobs` response: `design-scope.ts` must short-circuit
      // on `conclusion !== 'success'`, and the fetcher throws on any unexpected request.
    ];
    await runDesignScope(
      {
        GITHUB_EVENT_NAME: 'push',
        GITHUB_REF: 'refs/heads/main',
        GITHUB_REPOSITORY: 'owner/repo',
        GITHUB_TOKEN: 'token',
        PUSH_BEFORE_SHA: base,
        PR_BASE_SHA: head,
        GITHUB_OUTPUT: failedRunConclusionOut,
      },
      repo,
      makeFetcher(failedRunResponses),
    );
    expect(readFileSync(failedRunConclusionOut, 'utf8')).toBe(
      'design-changed=true\ndesign-catchup=true\n',
    );
    expect(failedRunResponses).toHaveLength(0);
  });
});

describe('CI workflow design-system wiring', () => {
  const workflow = readFileSync(resolve(REPO_ROOT, '.github/workflows/ci.yml'), 'utf8');

  it('runs build-design in parallel with checks and guards e2e-design on design-changed', () => {
    const buildStart = workflow.indexOf('  build-design:\n');
    const unitStart = workflow.indexOf('\n  unit-tests:\n', buildStart + 1);
    const buildJob = workflow.slice(buildStart, unitStart);
    expect(buildStart).toBeGreaterThan(-1);
    expect(buildJob.split('\n').some((line) => /^\s+needs:/.test(line))).toBe(false);
    expect(buildJob).toContain('bun run design:build');
    expect(buildJob).toContain('name: xiangqi-forge-design-dist');
    expect(buildJob).toContain("retention-days: ${{ github.ref == 'refs/heads/main' && 90 || 1 }}");
    expect(workflow).not.toContain('e2e-ui-scope:');
    expect(buildJob).toContain('wrangler deploy --config wrangler.design.json --dry-run --env=""');
    expect(buildJob).toContain(
      'wrangler deploy --config wrangler.design.json --dry-run --env alpha',
    );

    const e2eStart = workflow.indexOf('  e2e-design:\n');
    const deployStart = workflow.indexOf('\n  deploy-alpha:\n', e2eStart + 1);
    const e2eJob = workflow.slice(e2eStart, deployStart);
    expect(e2eStart).toBeGreaterThan(-1);
    expect(e2eJob).toContain('needs: [checks, build-design]');
    expect(e2eJob).toContain(
      "(needs.checks.outputs.run-heavy == 'true' || needs.checks.outputs.design-catchup == 'true')",
    );
    expect(e2eJob).toContain("needs.checks.outputs.design-changed != 'false'");
    expect(e2eJob).toContain("needs.build-design.outputs.design-changed != 'false'");
    // A design catch-up on `main` (compared against the last verified Design Alpha, not
    // the latest push) must force `e2e-design` even when `tree-guard.ts` reported
    // `run-heavy=false` or `ui-scope.ts` saw no design file in the latest push.
    expect(e2eJob).toContain(
      "(needs.checks.outputs.run-e2e-design != 'false' || needs.checks.outputs.design-catchup == 'true')",
    );
    expect(e2eJob).toContain('bun run test:e2e:design');

    const unitJob = workflow.slice(unitStart, workflow.indexOf('\n  e2e-ui:\n', unitStart + 1));
    expect(unitJob).toContain("needs.checks.outputs.app-catchup == 'true'");
    expect(unitJob).toContain("needs.checks.outputs.design-catchup == 'true'");
  });

  it('deploys and verifies design.alpha.xiangqiforge.com on main without rollback jobs', () => {
    const deployStart = workflow.indexOf('  deploy-design-alpha:\n');
    const verifyStart = workflow.indexOf('\n  verify-design-alpha:\n', deployStart + 1);
    const deployJob = workflow.slice(deployStart, verifyStart);
    const verifyJob = workflow.slice(verifyStart);

    expect(deployStart).toBeGreaterThan(-1);
    expect(deployJob).toContain('name: design-alpha');
    expect(deployJob).toContain('url: https://design.alpha.xiangqiforge.com');
    expect(deployJob).toContain('needs: [checks, build-design, unit-tests, e2e-design]');
    // `deploy-design-alpha` follows `deploy-alpha` and `tree-guard.ts`: a skipped
    // `e2e-design` on an identical merge tree does not block deployment, while any
    // failed job still does.
    expect(deployJob).not.toContain("needs.e2e-design.result == 'success'");
    expect(deployJob).toContain("needs.build-design.result == 'success'");
    expect(deployJob).toContain('!cancelled() && !failure()');
    expect(deployJob).toContain(
      'wrangler deploy --config wrangler.design.json --env alpha --message "$RELEASE_SHA"',
    );
    expect(verifyJob).toContain('--profile design');
    expect(verifyJob).toContain('DESIGN_CF_ACCESS_CLIENT_ID');
    // Keeping `environment:` off `verify-design-alpha` prevents GitHub from recording a
    // second `design-alpha` Deployment per run (and keeps deploy secrets isolated).
    expect(verifyJob).not.toContain('environment:');
    expect(workflow).not.toContain('design-alpha-rollback');
  });

  it('guards app build and deployment jobs on app-changed', () => {
    for (const [startMarker, endMarker] of [
      ['  e2e-ui:\n', '\n  e2e-engine:\n'],
      ['  e2e-engine:\n', '\n  e2e-mobile-chrome:\n'],
      ['  e2e-mobile-chrome:\n', '\n  e2e-mobile-safari:\n'],
      ['  e2e-mobile-safari:\n', '\n  e2e-design:\n'],
      ['  deploy-alpha:\n', '\n  verify-alpha:\n'],
    ] as const) {
      const start = workflow.indexOf(startMarker);
      const end = workflow.indexOf(endMarker, start + 1);
      const job = workflow.slice(start, end);
      expect(job).toContain("needs.checks.outputs.app-changed != 'false'");
      expect(job).toContain("needs.build.outputs.app-changed != 'false'");
      if (startMarker.startsWith('  e2e-')) {
        expect(job).toContain(
          "(needs.checks.outputs.run-heavy == 'true' || needs.checks.outputs.app-catchup == 'true')",
        );
        expect(job).toContain("needs.checks.outputs.app-catchup == 'true'");
      }
      if (startMarker === '  e2e-ui:\n') {
        expect(job).toContain(
          "E2E_UI_SPECS: ${{ needs.checks.outputs.app-catchup == 'true' && '' || needs.checks.outputs.e2e-ui-specs }}",
        );
      }
    }
  });
});
