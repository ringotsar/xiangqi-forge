/**
 * Unit tests for scripts/ci/generate-coverage-summary.mjs.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import {
  formatPercentageBadge,
  buildCoverageSummaryMarkdown,
  runCoverageSummary,
} from '../../scripts/ci/generate-coverage-summary.mjs';

describe('Coverage Summary Generator (scripts/ci/generate-coverage-summary.mjs)', () => {
  describe('formatPercentageBadge', () => {
    it('returns green badge for >= 80%', () => {
      expect(formatPercentageBadge(85)).toBe('🟢 **85%**');
      expect(formatPercentageBadge(80)).toBe('🟢 **80%**');
      expect(formatPercentageBadge(100)).toBe('🟢 **100%**');
    });

    it('returns yellow badge for 50% to 79.9%', () => {
      expect(formatPercentageBadge(79.9)).toBe('🟡 **79.9%**');
      expect(formatPercentageBadge(50)).toBe('🟡 **50%**');
    });

    it('returns red badge for < 50%', () => {
      expect(formatPercentageBadge(49.9)).toBe('🔴 **49.9%**');
      expect(formatPercentageBadge(0)).toBe('🔴 **0%**');
    });
  });

  describe('buildCoverageSummaryMarkdown', () => {
    it('builds a formatted markdown table with metrics', () => {
      const total = {
        lines: { total: 100, covered: 90, pct: 90 },
        statements: { total: 200, covered: 160, pct: 80 },
        functions: { total: 50, covered: 30, pct: 60 },
        branches: { total: 40, covered: 10, pct: 25 },
      };

      const markdown = buildCoverageSummaryMarkdown(total);
      expect(markdown).toContain('## 📊 Couverture des Tests Vitest');
      expect(markdown).toContain('| **Lignes** | 90 / 100 | 🟢 **90%** |');
      expect(markdown).toContain('| **Instructions** | 160 / 200 | 🟢 **80%** |');
      expect(markdown).toContain('| **Fonctions** | 30 / 50 | 🟡 **60%** |');
      expect(markdown).toContain('| **Branches** | 10 / 40 | 🔴 **25%** |');
    });
  });

  describe('runCoverageSummary', () => {
    const tempSummaryPath = resolve(tmpdir(), `test-coverage-${Date.now()}.json`);
    const tempOutputPath = resolve(tmpdir(), `test-step-summary-${Date.now()}.md`);

    beforeEach(() => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      if (existsSync(tempSummaryPath)) unlinkSync(tempSummaryPath);
      if (existsSync(tempOutputPath)) unlinkSync(tempOutputPath);
      vi.restoreAllMocks();
    });

    it('returns false and logs when summary file does not exist', () => {
      const result = runCoverageSummary('/path/that/does/not/exist.json', undefined);
      expect(result).toBe(false);
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Aucun fichier trouvé'));
    });

    it('returns false when json content lacks total key', () => {
      writeFileSync(tempSummaryPath, JSON.stringify({ invalid: true }), 'utf8');
      const result = runCoverageSummary(tempSummaryPath, undefined);
      expect(result).toBe(false);
      expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('invalide'));
    });

    it('appends markdown summary to step summary file when present', () => {
      const validData = {
        total: {
          lines: { total: 100, covered: 85, pct: 85 },
          statements: { total: 100, covered: 85, pct: 85 },
          functions: { total: 10, covered: 8, pct: 80 },
          branches: { total: 20, covered: 18, pct: 90 },
        },
      };
      writeFileSync(tempSummaryPath, JSON.stringify(validData), 'utf8');

      const result = runCoverageSummary(tempSummaryPath, tempOutputPath);
      expect(result).toBe(true);
      expect(existsSync(tempOutputPath)).toBe(true);

      const written = readFileSync(tempOutputPath, 'utf8');
      expect(written).toContain('## 📊 Couverture des Tests Vitest');
      expect(written).toContain('85%');
    });
  });
});
