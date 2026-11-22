/**
 * Type declarations for scripts/ci/generate-coverage-summary.mjs.
 */

export interface CoverageMetricTotal {
  total: number;
  covered: number;
  skipped?: number | undefined;
  pct: number;
}

export interface CoverageTotal {
  lines: CoverageMetricTotal;
  statements: CoverageMetricTotal;
  functions: CoverageMetricTotal;
  branches: CoverageMetricTotal;
}

export function formatPercentageBadge(pct: number): string;

export function buildCoverageSummaryMarkdown(total: CoverageTotal): string;

export function runCoverageSummary(
  summaryFilePath: string,
  outputStepSummaryPath?: string | undefined,
): boolean;
