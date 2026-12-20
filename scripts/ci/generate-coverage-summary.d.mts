/**
 * Type declarations for scripts/ci/generate-coverage-summary.mjs.
 */

export interface CoverageMetricTotal {
  total: number;
  covered: number;
  pct: number;
}

export interface CoverageTotal {
  lines: CoverageMetricTotal;
  functions: CoverageMetricTotal;
}

export interface CoverageThresholds {
  lines: number;
  functions: number;
}

export const COVERAGE_THRESHOLDS: CoverageThresholds;

export function formatPercentageBadge(pct: number): string;

export function parseLcovTotals(lcovContent: string): CoverageTotal | null;

export function checkCoverageThresholds(
  total: CoverageTotal,
  thresholds?: CoverageThresholds,
): string[];

export function buildCoverageSummaryMarkdown(total: CoverageTotal, failures?: string[]): string;

export function runCoverageSummary(
  lcovFilePath: string,
  outputStepSummaryPath?: string | undefined,
  thresholds?: CoverageThresholds,
): boolean;
