#!/usr/bin/env bun
/**
 * Non-blocking guard that estimates the SonarCloud LOC count for the analyzed
 * perimeter and warns when it approaches the 50 000-line free-tier ceiling.
 *
 * Why this exists: the project once blew past the free-tier LOC limit because the
 * SonarCloud UI counted the design-system charter CSS while the documented
 * exclusions ignored it. SonarCloud then *refused* the analysis
 * ("reach the maximum allowed lines limit"). This script catches the breach
 * early, in review, before Sonar ever runs.
 *
 * How it stays honest: it mirrors the exclusions declared in
 * `.sonarcloud.properties` (`sonar.exclusions`) and reports a NLOC figure that
 * approximates Sonar's own count within a few hundred lines. It never fails the
 * CI run — the workflow step uses `continue-on-error` — it only warns.
 *
 * @remarks
 * The estimate deliberately excludes blank lines and comments (as Sonar's LOC
 * metric does) and counts every supported language Automatic Analysis would
 * scan across the whole repository.
 */
import { readdirSync, readFileSync, statSync, appendFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Free-tier hard ceiling for private projects on SonarQube Cloud. */
export const SONAR_FREE_TIER_LOC = 50_000;

/** Start a yellow warning once the margin under the ceiling drops below this. */
export const WARN_AT_LOC = 47_000;

/** Red, imminent-breach alert: the next real lines will likely be refused. */
export const HARD_AT_LOC = 49_500;

/**
 * Mirrors `.sonarcloud.properties` → `sonar.exclusions`.
 * Directory segments excluded wholesale (they cannot hold analyzed code).
 */
const EXCLUDED_DIR_SEGMENTS = new Set([
  'node_modules',
  'dist',
  '.github',
  'docs',
  'design-dist',
  'e2e',
  'playwright-report',
  'test-results',
]);

/** Path substrings excluded by Sonar glob patterns. */
const EXCLUDED_PATH_SUBSTRINGS = [
  '/i18n/locales/',
  '/src/tests/',
  '/public/engine/',
  '/apps/design-system/src/styles/',
];

/** Filename suffixes excluded as test code. */
const EXCLUDED_FILE_SUFFIXES = ['.test.ts', '.test.tsx', '.spec.ts'];

/** Languages Automatic Analysis counts toward LOC, by file extension. */
const COUNTED_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.jsx',
  '.css',
  '.scss',
  '.less',
  '.html',
  '.htm',
  '.py',
  '.sh',
  '.bash',
]);

/** Whether a repository-relative path falls outside the Sonar analysis scope. */
export function isExcludedFromSonar(relPath) {
  if (relPath.split('/').some((segment) => EXCLUDED_DIR_SEGMENTS.has(segment))) {
    return true;
  }
  // Pad with a leading slash so patterns like `/src/tests/` also match a path
  // that *starts* with `src/tests/` (Sonar's `**/`-style globs are anchored the
  // same way; a bare substring test would miss the first segment).
  const padded = `/${relPath}`;
  if (EXCLUDED_PATH_SUBSTRINGS.some((needle) => padded.includes(needle))) {
    return true;
  }
  if (EXCLUDED_FILE_SUFFIXES.some((suffix) => relPath.endsWith(suffix))) {
    return true;
  }
  return false;
}

/** Counts non-blank, non-comment lines (NLOC) in a source file. */
export function countNloc(filePath) {
  let nloc = 0;
  let inBlockComment = false;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split('\n')) {
    const trimmed = rawLine.trim();
    if (trimmed.length === 0) continue;
    if (inBlockComment) {
      if (trimmed.includes('*/')) inBlockComment = false;
      continue;
    }
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlockComment = true;
      continue;
    }
    if (trimmed.startsWith('//')) continue;
    nloc += 1;
  }
  return nloc;
}

/** Recursively collects the NLOC of every analyzed file under `root`. */
export function collectSonarLoc(root) {
  const files = [];
  const visit = (dir) => {
    for (const entry of readdirSync(dir)) {
      if (entry === '.git' || entry.startsWith('.')) continue;
      const abs = join(dir, entry);
      const stat = statSync(abs);
      if (stat.isDirectory()) {
        if (EXCLUDED_DIR_SEGMENTS.has(entry)) continue;
        visit(abs);
        continue;
      }
      const dot = entry.lastIndexOf('.');
      if (dot === -1 || !COUNTED_EXTENSIONS.has(entry.slice(dot))) continue;
      const rel = relative(root, abs).split('\\').join('/');
      if (isExcludedFromSonar(rel)) continue;
      files.push({ rel, nloc: countNloc(abs) });
    }
  };
  visit(root);
  return files;
}

/** Builds the GitHub step-summary markdown for the guard. */
export function buildLocSummaryMarkdown(total, { warnAt, hardAt, ceiling }) {
  const remaining = ceiling - total;
  const lines = [
    '## 📏 Périmètre SonarCloud (estimation LOC)',
    '',
    '| Métrique | Valeur |',
    '| :--- | :--- |',
    `| **LOC estimées** | ${total} |`,
    `| **Plafond plan gratuit** | ${ceiling} |`,
    `| **Marge restante** | ${remaining} |`,
    '',
  ];
  if (total >= hardAt) {
    lines.push('### 🔴 Seuil critique — analyse Sonar refusée');
    lines.push(
      `Le périmètre atteint ${total} LOC, au-delà du plafond de ${ceiling}. SonarCloud **refusera** l'analyse (« *reach the maximum allowed lines limit* »). Ajoutez des exclusions dans \`.sonarcloud.properties\` avant la prochaine analyse de la branche principale.`,
    );
  } else if (total >= warnAt) {
    lines.push('### 🟡 Alerte — marge réduite');
    lines.push(
      `Le périmètre approche le plafond (${total} / ${ceiling} LOC, marge ${remaining}). Augmentez les exclusions ou supprimez du code mort pour conserver une marge sûre sous ${ceiling}.`,
    );
  } else {
    lines.push('✅ Marge confortable sous le plafond du plan gratuit.');
  }
  lines.push('', '*Estimation NLOC locale (hors vides/commentaires), miroir de `.sonarcloud.properties`.*', '');
  return lines.join('\n');
}

/**
 * Counts the Sonar perimeter LOC and reports it (console + step summary).
 * Never throws: a measurement failure must not break the pipeline.
 *
 * @param root - Repository root to scan.
 * @param summaryPath - Destination from `process.env.GITHUB_STEP_SUMMARY` (optional).
 * @returns The estimated NLOC.
 */
export function runSonarLocCheck(root = process.cwd(), summaryPath = process.env.GITHUB_STEP_SUMMARY) {
  let total = 0;
  try {
    total = collectSonarLoc(root).reduce((sum, file) => sum + file.nloc, 0);
  } catch (error) {
    console.warn(`[sonar-loc] Impossible de mesurer le périmètre : ${error instanceof Error ? error.message : String(error)}`);
  }

  const level = total >= HARD_AT_LOC ? '🔴' : total >= WARN_AT_LOC ? '🟡' : '🟢';
  const margin = SONAR_FREE_TIER_LOC - total;
  console.log(`${level} Sonar LOC estimate: ${total} / ${SONAR_FREE_TIER_LOC} (free-tier ceiling, margin ${margin})`);

  if (summaryPath) {
    try {
      appendFileSync(
        summaryPath,
        buildLocSummaryMarkdown(total, {
          warnAt: WARN_AT_LOC,
          hardAt: HARD_AT_LOC,
          ceiling: SONAR_FREE_TIER_LOC,
        }),
        'utf8',
      );
    } catch {
      // Step summary is best-effort; the console line above already carried the result.
    }
  }
  return total;
}

if (import.meta.main) {
  runSonarLocCheck();
}
