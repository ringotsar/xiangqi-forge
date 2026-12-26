/**
 * Unit tests for scripts/ci/check-sonar-loc.mjs.
 */
import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  SONAR_FREE_TIER_LOC,
  WARN_AT_LOC,
  HARD_AT_LOC,
  isExcludedFromSonar,
  countNloc,
  collectSonarLoc,
  buildLocSummaryMarkdown,
  runSonarLocCheck,
} from '../../scripts/ci/check-sonar-loc.mjs';

describe('Sonar LOC Guard (scripts/ci/check-sonar-loc.mjs)', () => {
  describe('isExcludedFromSonar', () => {
    it('excludes the directories declared in .sonarcloud.properties', () => {
      for (const path of [
        '.github/workflows/ci.yml',
        'docs/reference/x.md',
        'design-dist/index.html',
        'e2e/app.spec.ts',
        'node_modules/pkg/index.js',
        'dist/index.html',
        'playwright-report/index.html',
        'test-results/x.xml',
      ]) {
        expect(isExcludedFromSonar(path)).toBe(true);
      }
    });

    it('excludes path patterns anchored at the repository root', () => {
      // These are the paths a bare substring test would miss: the pattern's
      // leading slash has nothing to match against at the start of the path.
      expect(isExcludedFromSonar('src/tests/foo.test.ts')).toBe(true);
      expect(isExcludedFromSonar('public/engine/engine.js')).toBe(true);
      expect(isExcludedFromSonar('apps/design-system/src/styles/charter.css')).toBe(true);
      expect(isExcludedFromSonar('packages/core/src/i18n/locales/fr.json')).toBe(true);
    });

    it('excludes test files by suffix', () => {
      expect(isExcludedFromSonar('src/foo.test.ts')).toBe(true);
      expect(isExcludedFromSonar('src/foo.test.tsx')).toBe(true);
      expect(isExcludedFromSonar('src/foo.spec.ts')).toBe(true);
    });

    it('keeps analyzed code in scope', () => {
      for (const path of [
        'src/App.tsx',
        'packages/core/src/engine.ts',
        'apps/design-system/src/App.tsx',
        'scripts/ci/check-sonar-loc.mjs',
        'src/index.css',
        'packages/ui/src/styles.css',
      ]) {
        expect(isExcludedFromSonar(path)).toBe(false);
      }
    });
  });

  describe('countNloc', () => {
    let dir: string;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'sonar-loc-'));
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it('counts only non-blank, non-comment lines', () => {
      const file = join(dir, 'a.ts');
      writeFileSync(
        file,
        [
          'const a = 1;',
          '',
          '// a comment',
          '/* block',
          '   still comment */',
          'const b = 2;',
          '   ',
          '/* one-liner */',
        ].join('\n'),
      );
      expect(countNloc(file)).toBe(2);
    });
  });

  describe('collectSonarLoc', () => {
    let dir: string;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'sonar-loc-'));
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it('counts only analyzed files and skips excluded trees', () => {
      mkdirSync(join(dir, 'src', 'tests'), { recursive: true });
      mkdirSync(join(dir, 'apps', 'design-system', 'src', 'styles'), { recursive: true });
      mkdirSync(join(dir, 'public', 'engine'), { recursive: true });
      mkdirSync(join(dir, 'node_modules', 'pkg'), { recursive: true });
      writeFileSync(join(dir, 'src', 'a.ts'), 'const a = 1;\nconst b = 2;\n');
      writeFileSync(join(dir, 'src', 'a.test.ts'), 'const t = 1;\n');
      writeFileSync(join(dir, 'src', 'tests', 'b.ts'), 'const b = 1;\n');
      writeFileSync(
        join(dir, 'apps', 'design-system', 'src', 'styles', 'c.css'),
        'a{}\nb{}\nc{}\n',
      );
      writeFileSync(join(dir, 'public', 'engine', 'd.js'), 'var d = 1;\n');
      writeFileSync(join(dir, 'node_modules', 'pkg', 'e.js'), 'var e = 1;\n');
      writeFileSync(join(dir, 'README.md'), '# readme\n');

      const files = collectSonarLoc(dir);
      expect(files).toEqual([{ rel: 'src/a.ts', nloc: 2 }]);
    });
  });

  describe('buildLocSummaryMarkdown', () => {
    const opts = { warnAt: WARN_AT_LOC, hardAt: HARD_AT_LOC, ceiling: SONAR_FREE_TIER_LOC };

    it('reports a comfortable margin below the warning threshold', () => {
      const md = buildLocSummaryMarkdown(40_000, opts);
      expect(md).toContain('40000');
      expect(md).toContain('✅');
    });

    it('warns when the margin shrinks below the warning threshold', () => {
      const md = buildLocSummaryMarkdown(WARN_AT_LOC, opts);
      expect(md).toContain('🟡');
    });

    it('flags an imminent breach at the hard threshold', () => {
      const md = buildLocSummaryMarkdown(HARD_AT_LOC, opts);
      expect(md).toContain('🔴');
    });
  });

  describe('runSonarLocCheck', () => {
    it('never throws and returns the measured total', () => {
      const dir = mkdtempSync(join(tmpdir(), 'sonar-loc-'));
      try {
        writeFileSync(join(dir, 'a.ts'), 'const a = 1;\n');
        expect(runSonarLocCheck(dir, undefined)).toBe(1);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('returns 0 instead of throwing for a missing root', () => {
      expect(runSonarLocCheck('/nonexistent-sonar-loc-root', undefined)).toBe(0);
    });
  });
});
