// TEMPORARY: turns the Playwright JSON report of the tabs repro into annotations,
// which can be read through the GitHub API.
import { appendFileSync, readFileSync } from 'node:fs';

const shard = process.env.SHARD ?? '?';
const escape = (text) => text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const annotate = (level, title, text) =>
  console.log(`::${level} title=${title}::${escape(text.slice(0, 6000))}`);

let report;
try {
  report = JSON.parse(readFileSync(process.argv[2], 'utf8'));
} catch (error) {
  annotate('error', `tabs shard ${shard}`, `No readable report: ${error.message}`);
  process.exit(1);
}

const runs = [];
const visit = (suite) => {
  suite.suites?.forEach(visit);
  suite.specs?.forEach((spec) =>
    spec.tests.forEach((test) => test.results.forEach((result) => runs.push(result))),
  );
};
report.suites.forEach(visit);

const diagOf = (result) => {
  const attachment = result.attachments?.find((item) => item.name === 'tabs-diag');
  if (!attachment?.body) return null;
  try {
    return JSON.parse(Buffer.from(attachment.body, 'base64').toString('utf8'));
  } catch {
    return null;
  }
};

const failed = runs.filter((run) => run.status !== 'passed' && run.status !== 'skipped');
const diags = runs.map(diagOf).filter(Boolean);
const summaries = diags.map((diag) => diag.summary).filter(Boolean);
const count = (predicate) => summaries.filter(predicate).length;
const margins = summaries
  .map((summary) => summary.msAfterSlideEnd)
  .filter((value) => typeof value === 'number')
  .sort((a, b) => a - b);

const headline = [
  `runs=${runs.length}`,
  `failed=${failed.length}`,
  `logged=${summaries.length}`,
  `pressedBeforeSlideEnd=${count((s) => s.early === true)}`,
  `pressAndReleaseOnDifferentTargets=${count((s) => s.down && s.up && s.down.target !== s.up.target)}`,
  `clickNotOnChineseOption=${count((s) => s.click !== 'language-option-zh-CN')}`,
  `runsWithScroll=${count((s) => s.scrolls > 0)}`,
  `dictionaryFailures=${diags.filter((d) => d.network?.some((n) => n.includes('FAILED'))).length}`,
  margins.length > 0
    ? `msFromSlideEndToPress(min/median/max)=${margins[0]}/${margins[Math.floor(margins.length / 2)]}/${margins.at(-1)}`
    : 'msFromSlideEndToPress=none',
].join(' ');

// Events from the opening of the language list onwards.
const excerpt = (diag, limit) => {
  const events = diag?.events ?? [];
  const opened = Math.max(
    events.findIndex((line) => line.includes('click language-selector-trigger')),
    0,
  );
  // Stop shortly after the language changes: what follows concerns the sheet tabs.
  const changed = events.findIndex((line, index) => index > opened && line.includes(' html lang='));
  const end = changed === -1 ? opened + limit : Math.min(changed + 1, opened + limit);
  return events
    .slice(opened, end)
    .map((line) => line.slice(0, 140))
    .join('\n');
};
const describeRun = (run, limit) => {
  const diag = diagOf(run);
  const message = (run.error?.message ?? '').replace(/\u001b\[[0-9;]*m/g, '');
  return [
    `status=${run.status} duration=${run.duration}ms`,
    message.split('\n').slice(0, 6).join('\n'),
    `summary=${JSON.stringify(diag?.summary ?? diag)}`,
    `network=${(diag?.network ?? []).join(' | ')}`,
    excerpt(diag, limit),
  ].join('\n');
};

annotate('notice', `tabs shard ${shard} totals`, headline);
failed.slice(0, 8).forEach((run, index) => {
  annotate('error', `tabs shard ${shard} failure ${index + 1}`, describeRun(run, 60));
});
const passed = runs.filter((run) => run.status === 'passed');
if (passed[0]) annotate('notice', `tabs shard ${shard} reference pass`, describeRun(passed[0], 45));
const earlyPass = passed.find((run) => diagOf(run)?.summary?.early === true);
if (earlyPass)
  annotate('notice', `tabs shard ${shard} early press that passed`, describeRun(earlyPass, 45));

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### Shard ${shard}\n\n${headline}\n\n${failed
      .slice(0, 8)
      .map((run) => `\`\`\`\n${describeRun(run, 60)}\n\`\`\`\n`)
      .join('\n')}`,
  );
}
