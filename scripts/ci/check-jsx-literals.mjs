#!/usr/bin/env node
/**
 * Informative scan: list JSX text nodes that may be French (or other human)
 * copy written straight into the markup instead of going through `t()`.
 *
 * @remarks
 * **Never fails the build** (always exits 0): findings require human review —
 * many are false positives (symbols, numbers, proper nouns, placeholders).
 * Run with `npm run check:jsx-literals`. Part of vague D of Point 4
 * (docs/roadmap/deferred/architecture-improvement-plans.md); not wired into any CI job.
 *
 * @packageDocumentation
 */
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SCAN_DIRS = [join(ROOT, 'src', 'modules'), join(ROOT, 'packages'), join(ROOT, 'apps')].filter(
  existsSync,
);

/** Directories whose .tsx files are scanned. */
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '__tests__']);
const isScannable = (file) =>
  file.endsWith('.tsx') && !file.includes('__tests__') && !file.includes('.test.');

// `apps/design-system` is a French-only internal design reference (exempt from 8-language `t()`).
const EXEMPT_DIRS = new Set([join(ROOT, 'apps', 'design-system')]);

const collect = (dir, out = []) => {
  if (EXEMPT_DIRS.has(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (EXEMPT_DIRS.has(full)) continue;
    if (statSync(full).isDirectory()) collect(full, out);
    else if (isScannable(full)) out.push(full);
  }
  return out;
};

// JSX text: any run of characters sitting between '>' and '<' that contains no
// braces (expression containers) and no tag brackets. Kept trivially linear:
// the copy heuristic runs on the captured text with plain string operations.
const JSX_TEXT = />([^<>{}]+)</g;
// A word of at least two letters (accented included). Used per whitespace-split
// token — no repetition ambiguity, nothing catastrophic for the backtracker.
const WORD = /^[A-Za-zÀ-ÖØ-öø-ÿ]{2,}$/;
const EDGE_PUNCT = new Set(['«', '(', '»', ')', '.', ',', ':', ';', '!', '?', '…']);

/** Strips leading and trailing punctuation from a token (plain string walk, no regex). */
const stripEdges = (token) => {
  let start = 0;
  let end = token.length;
  while (start < end && EDGE_PUNCT.has(token[start])) start += 1;
  while (end > start && EDGE_PUNCT.has(token[end - 1])) end -= 1;
  return token.slice(start, end);
};

/** True when the text contains at least two « words » — i.e. it reads like copy. */
const looksLikeCopy = (text) =>
  text.split(/\s+/).filter((token) => WORD.test(stripEdges(token))).length >= 2;

const findings = [];
for (const scanDir of SCAN_DIRS) {
  for (const file of collect(scanDir)) {
    const source = readFileSync(file, 'utf8');
    const lines = source.split('\n');
    for (let n = 0; n < lines.length; n += 1) {
      const line = lines[n];
      for (const match of line.matchAll(JSX_TEXT)) {
        const text = match[1].trim();
        if (looksLikeCopy(text)) {
          findings.push({ file: relative(ROOT, file), line: n + 1, text });
        }
      }
    }
  }
}

if (findings.length === 0) {
  console.log('check:jsx-literals — no candidate JSX text found.');
} else {
  console.log(`check:jsx-literals — ${findings.length} candidate(s) for human review:`);
  for (const { file, line, text } of findings) {
    console.log(`  ${file}:${line}  ${text.length > 90 ? `${text.slice(0, 90)}…` : text}`);
  }

  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    const preview = findings
      .slice(0, 50)
      .map(
        ({ file, line, text }) =>
          `${file}:${line}  ${text.length > 90 ? `${text.slice(0, 90)}…` : text}`,
      );
    if (findings.length > 50) {
      preview.push(`… and ${findings.length - 50} more (see full step log).`);
    }
    const markdown = [
      `### i18n JSX Text Literals (${findings.length} candidate(s) for review)`,
      '',
      'Informative only — review each hit and localize via `t()` if user-facing:',
      '',
      '```text',
      ...preview,
      '```',
      '',
    ].join('\n');
    appendFileSync(summaryPath, markdown, 'utf8');
  }
}
console.log(
  '\nInformative only — nothing here fails the build; review each hit and localize it via t() or document it.',
);
