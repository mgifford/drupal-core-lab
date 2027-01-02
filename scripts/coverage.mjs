// What has, and has not, been tested for an issue: browsers, colour modes, viewports, and manual checks.
//   node scripts/coverage.mjs <nid>      writes reports/issues/<nid>/COVERAGE.md
// Reads every reports/issues/<nid>/playwright/*/results.json (each records its browser, colour scheme, viewport and core commit)
// and optional viewer logs saved in reports/issues/<nid>/manual/*.json. Rows with no run are listed as NOT TESTED, so a gap is
// visible instead of forgotten. The standard matrix can be replaced per variant with a `coverage` field in variants.json.
// A run is also compared with the variant, its patch files and its recipe as they are now (tools/compare/run-record.mjs): STALE (something it
// recorded differs: kept, listed with the reason, not counted, so its row shows as a gap), CURRENT (it recorded patch hashes and they match), or
// UNRECORDED (an older run that recorded no hashes: counted as before, marked, and never called current).
// Virtual screen reader (Guidepup): runs whose results hold rec.srSnapshot() readings, and reports/issues/<nid>/screenreader/*/results.json
// (tools/playwright/screenreader.mjs, or an older per-issue script). None is shown as NOT TESTED and listed under Gaps.
import fs from 'node:fs';
import path from 'node:path';
import { labRoot, variants } from '../tools/compare/lib.mjs';
import { runStaleness } from '../tools/compare/run-record.mjs';
import { srSummary } from '../tools/playwright/lib/step-log.mjs';

const nid = process.argv.slice(2).find((a) => /^\d+$/.test(a));
if (!nid) { console.error('usage: node scripts/coverage.mjs <nid>'); process.exit(2); }
const dir = path.join(labRoot, 'reports/issues', nid);
const vs = variants().filter((x) => String(x.issue) === nid);
const pinned = vs.find((x) => /-pinned$/.test(x.slug)) || vs[0];
const pinnedCommit = pinned && pinned.core && pinned.core.commit ? pinned.core.commit : '';

const DEFAULT_MATRIX = [
  { browser: 'chromium', scheme: 'light', forced: false, width: 480 }, { browser: 'chromium', scheme: 'dark', forced: false, width: 480 },
  { browser: 'chromium', scheme: 'light', forced: true, width: 480 },
  { browser: 'firefox', scheme: 'light', forced: false, width: 480 }, { browser: 'firefox', scheme: 'dark', forced: false, width: 480 },
  { browser: 'webkit', scheme: 'light', forced: false, width: 480 }, { browser: 'webkit', scheme: 'dark', forced: false, width: 480 },
];
const matrix = (pinned && pinned.coverage && pinned.coverage.matrix) || DEFAULT_MATRIX;
const blocked = (pinned && pinned.coverage && pinned.coverage.blocked) || {};
const MANUAL = (pinned && pinned.coverage && pinned.coverage.manual) || [
  'Keyboard-only pass by a person (Tab, Shift+Tab, Enter, Escape) in each frame',
  'Real screen reader (VoiceOver, NVDA, JAWS or TalkBack): deferred by decision 2026-10-01',
  'Right-to-left language (for example Hebrew: Locale module plus the language)',
  'Wide viewport (1280 px or more), where the sidebar starts open',
  'Text zoom to 200% and reflow at 400% (320 CSS px)',
  'Touch device, or touch emulation',
  'Increased-contrast / Windows High Contrast on a real OS (emulated forced colours does not replace it)',
];

// ---- automated runs
const runs = []; const superseded = []; const stale = []; const allVariants = variants();
const pw = path.join(dir, 'playwright');
if (fs.existsSync(pw)) for (const d of fs.readdirSync(pw)) {
  const f = path.join(pw, d, 'results.json'); if (!fs.existsSync(f)) continue;
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  const env = r.environment || { browser: 'chromium', colorScheme: 'light', forcedColors: false, viewport: r.viewport, assumed: true };
  if (r.superseded) { superseded.push({ dir: d, ...r.superseded }); continue; }
  const rec = runStaleness(r, allVariants.find((x) => x.slug === r.variant), { labRoot });
  if (rec.status === 'stale') { stale.push({ dir: d, env, variant: r.variant || '', reasons: rec.reasons }); continue; }
  const themes = [...new Set(Object.values(r.sides || {}).flatMap((x) => (x.pages || []).map((p) => p.theme)).filter(Boolean))];
  runs.push({ dir: d, sr: srSummary(r), themes, variant: r.variant || '', when: r.when, env, verdict: r.verdict || (env.assumed ? 'recorded' : 'recorded'), unexpected: r.unexpected, commit: (r.commits && r.commits.after || '').split(' ')[0], date: (r.commits && r.commits.after || '').split(' ')[1] || '', browserVersion: env.browserVersion || '', rec });
}
const same = (m, e) => m.browser === e.browser && m.scheme === e.colorScheme && !!m.forced === !!e.forcedColors && m.width === (e.viewport && e.viewport.width);
const label = (m) => `${m.browser} · ${m.scheme}${m.forced ? ' · forced colours' : ''} · ${m.width}px wide`;
const mark = (v, u) => (v === 'reproduced-and-fixed' && u > 0 ? `⚠ reproduced and fixed, but ${u} regression check${u > 1 ? 's' : ''} differ${u > 1 ? '' : 's'} (read the summary)` : ({ 'reproduced-and-fixed': '✓ reproduced and fixed', 'not-reproduced': '⚠ does not reproduce on Before', 'reproduced-not-fixed': '✗ reproduced, NOT fixed', 'mixed': '⚠ mixed result', 'recorded': '✓ run recorded (older format)' }[v] || v));

// what the run recorded about its patches and recipe, against now: stale runs never get here
const recMark = (rec) => (rec.status === 'current' ? ` (record: current${rec.notes.length ? `; ${rec.notes.join(', ')}` : ''})` : ` (record: none, not checked against the current patches${rec.hints.length ? `; ${rec.hints.join('; ')}: it may be stale` : ''})`);
const comparisonMatches = (r, kind) => kind === 'latest' ? /-latest$/.test(r.variant) : r.variant === pinned?.slug;
const staleFor = (m, kind) => stale.filter((r) => same(m, r.env) && comparisonMatches(r, kind));
const rows = []; const gaps = [];
const cell = (m, kind) => {
  const hits = runs.filter((r) => same(m, r.env) && comparisonMatches(r, kind)).sort((a, b) => (a.when < b.when ? 1 : -1));
  if (!hits.length) return null;
  const r = hits[0]; return { text: `${mark(r.verdict, r.unexpected)}${r.env.assumed ? ' (older run: browser and scheme assumed)' : ''}${r.themes.length ? ` (theme ${r.themes.join(', ')})` : ''}${recMark(r.rec)}`, ver: r.env.browserVersion || '', core: `\`${(r.commit || '').slice(0, 12)}\` ${r.date}`, link: `[${r.when.slice(0, 10)}](playwright/${r.dir}/SUMMARY.md)` };
};
for (const m of matrix) {
  const p = cell(m, 'pinned'), l = cell(m, 'latest');
  const sp = staleFor(m, 'pinned'), sl = staleFor(m, 'latest');
  const why = blocked[m.browser] ? `**NOT TESTED** (attempted, blocked: ${blocked[m.browser]})` : sp.length ? `**NOT TESTED against the current patches** (${sp.length} stale run${sp.length === 1 ? '' : 's'}, see below)` : '**NOT TESTED**';
  if (!p) gaps.push(label(m) + (blocked[m.browser] ? ` (blocked: ${blocked[m.browser]})` : sp.length ? ' (only stale runs)' : ''));
  rows.push(`| ${label(m)} | ${p ? p.text : why} | ${l ? l.text : sl.length ? `**NOT TESTED against the current patches** (${sl.length} stale run${sl.length === 1 ? '' : 's'})` : '_not run_'} | ${(p || l || {}).ver || ''} | ${[p && p.link, l && l.link].filter(Boolean).join(' · ')} |`);
}
// Other comparisons must not fill a pinned-core row, even when their environments match.
const extra = runs.filter((r) => !matrix.some((m) => same(m, r.env)) || (!comparisonMatches(r, 'pinned') && !comparisonMatches(r, 'latest')));

// ---- virtual screen reader (Guidepup)
const sr = []; const srStale = [];
for (const r of runs) if (r.sr) sr.push({ link: `playwright/${r.dir}/${r.sr.steps ? 'STEPS' : 'SUMMARY'}.md`, when: r.when, variant: r.variant, env: r.env, sum: r.sr, rec: r.rec });
const srDir = path.join(dir, 'screenreader');
if (fs.existsSync(srDir)) for (const d of fs.readdirSync(srDir)) {
  const f = path.join(srDir, d, 'results.json'); if (!fs.existsSync(f)) continue;
  let r; try { r = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
  if (r.superseded) continue;
  const link = `screenreader/${d}/SUMMARY.md`, when = r.when || d.replace(/^(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d).*$/, '$1T$2:$3:$4');
  if (r.kind !== 'screen-reader') { sr.push({ link, when, variant: r.variant || '', older: true }); continue; }   // an older per-issue script
  const rec = runStaleness(r, allVariants.find((x) => x.slug === r.variant), { labRoot });
  if (rec.status === 'stale') { srStale.push({ dir: `screenreader/${d}`, reasons: rec.reasons }); continue; }
  const sum = srSummary(r);
  sr.push({ link: sum && sum.steps ? `screenreader/${d}/STEPS.md` : link, when, variant: r.variant || '', env: r.environment, sum, rec });
}
const evaluator = path.join(labRoot, 'tools/playwright', `evaluate-${nid}.mjs`);
const evaluatorSource = fs.existsSync(evaluator) ? fs.readFileSync(evaluator, 'utf8') : '';
const logsSteps = /rec\.step\(/.test(evaluatorSource);
// An evaluator with a Guidepup check of its own (no step log) reports it in the run summary; the newest run is listed.
if (!logsSteps && /guidepup|unpublished-speech/i.test(evaluatorSource) && runs.length) {
  const r = runs.reduce((x, y) => (y.when > x.when ? y : x));
  sr.push({ link: `playwright/${r.dir}/SUMMARY.md`, when: r.when, variant: r.variant, own: true });
}
// tools/playwright/tree-diff.mjs: each page as it loads, with Guidepup's speech as one of its three views
const td = path.join(dir, 'tree-diff');
if (fs.existsSync(td)) for (const d of fs.readdirSync(td)) {
  const f = path.join(td, d, 'SUMMARY.md'); if (!fs.existsSync(f)) continue;
  sr.push({ link: `tree-diff/${d}/SUMMARY.md`, when: (fs.readFileSync(f, 'utf8').match(/\d{4}-\d\d-\d\d/) || ['not recorded'])[0], variant: d, tree: true });
}
sr.sort((a, b) => (a.when < b.when ? 1 : -1));
const srEnv = (e) => (e ? label({ browser: e.browser, scheme: e.colorScheme, forced: e.forcedColors, width: e.viewport && e.viewport.width }) : 'not recorded');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const srResult = (x) => {
  if (x.own) return 'this evaluator has its own Guidepup check: read its summary';
  if (x.tree) return 'read its summary (speech view)';
  if (x.older) return 'older format: read its summary';
  if (!x.sum) return 'no part read';
  const out = [];
  if (x.sum.steps) out.push(x.sum.stepsDiffer ? `**${x.sum.stepsDiffer} of ${plural(x.sum.steps, 'step')} differ${x.sum.stepsDiffer === 1 ? 's' : ''}**` : `all ${plural(x.sum.steps, 'step')} the same`);
  if (x.sum.parts.length) out.push(x.sum.differ ? `**${x.sum.differ} of ${plural(x.sum.parts.length, 'part')} differ${x.sum.differ === 1 ? 's' : ''}**` : `same on both sides (${plural(x.sum.parts.length, 'part')})`);
  return out.join('; ');
};
const srRead = (x) => (x.tree ? 'whole pages, as they load' : x.sum ? [x.sum.steps ? `Steps to Reproduce (${plural(x.sum.steps, 'step')})` : '', ...x.sum.parts].filter(Boolean).join('; ') : '');
const srRows = sr.map((x) => `| ${String(x.when).slice(0, 10)} | ${x.variant || 'not recorded'} | ${x.older || x.tree || x.own ? 'not recorded' : srEnv(x.env)} | ${srRead(x)} | ${srResult(x)} | [${x.sum && x.sum.steps ? 'step log' : 'summary'}](${x.link})${x.rec ? recMark(x.rec) : ' (record: none)'} |`);
const noStepLog = sr.length && !sr.some((x) => x.sum && x.sum.steps);
const srSection = `## Virtual screen reader (Guidepup)
Synthetic: what \`@guidepup/virtual-screen-reader\` reads for a part of the page (names, roles, states, values, descriptions), Before and After.
It is not VoiceOver or NVDA; a real screen reader is under Manual checks.

${srRows.length ? `| Date | Variant | Environment | Parts read | Result | Evidence |\n|---|---|---|---|---|---|\n${srRows.join('\n')}\n` : logsSteps ? `**NOT TESTED.** No virtual screen-reader reading is recorded for this issue yet. \`tools/playwright/evaluate-${nid}.mjs\` logs the Steps to Reproduce with the virtual screen reader on both sides: run \`node tools/playwright/evaluate-${nid}.mjs ${pinned ? pinned.slug : '<slug>'}\`.\n` : `**NOT TESTED.** No virtual screen-reader reading is recorded for this issue. Take one in \`tools/playwright/${fs.existsSync(path.join(labRoot, 'tools/playwright', `evaluate-${nid}.mjs`)) ? `evaluate-${nid}.mjs` : 'evaluate-<nid>.mjs'}\` by wrapping each step of the Steps to Reproduce in \`await rec.step('<n>', '<what is done>', async (page) => { ... }, { read: '<css>' })\`, or run \`node tools/playwright/screenreader.mjs ${pinned ? pinned.slug : '<slug>'} --path=<page> --selector=<css>\`.\n`}${noStepLog ? `\nNo reading has a step-by-step log of the Steps to Reproduce yet: wrap the evaluator's steps in \`rec.step()\` (\`tools/playwright/README.md\`).\n` : ''}${srStale.length ? `\nStale readings (kept, not counted): ${srStale.map((x) => `\`${x.dir}\` (${x.reasons.join('; ')})`).join('; ')}.\n` : ''}`;

// ---- manual logs saved from the viewer
const manual = []; const md = path.join(dir, 'manual');
if (fs.existsSync(md)) for (const f of fs.readdirSync(md).filter((x) => x.endsWith('.json'))) { try { const j = JSON.parse(fs.readFileSync(path.join(md, f), 'utf8')); manual.push({ f, j }); } catch { /* ignore */ } }
const mrows = manual.map(({ f, j }) => { const e = j.environmentTested || {}; const obs = j.manualObservations || []; const answered = obs.filter((o) => o.answered && o.answered.before && o.answered.after).length;
  return `| ${(j.exported || '').slice(0, 10)} | ${e.browser || '?'} ${e.browserVersion || ''} | ${e.os || '?'} | ${(e.colourModes || []).join(', ') || '?'} | ${e.viewport || '?'} | ${(e.input || []).join(', ') || '?'} | ${e.assistiveTechnology || 'none'} | ${answered}/${obs.length} answered | \`manual/${f}\` |`; });

const runner = fs.existsSync(path.join(labRoot, 'tools/playwright', `evaluate-${nid}.mjs`)) ? `evaluate-${nid}.mjs` : 'walkthrough.mjs';
const out = `# Test coverage for #${nid}

Generated by \`node scripts/coverage.mjs ${nid}\`; do not edit by hand. Pinned core: ${pinnedCommit ? '`' + pinnedCommit.slice(0, 12) + '`' : 'not pinned'}.
A row says what the scripted run (\`tools/playwright/${runner}\`) found in that environment. **A missing row is a gap, not a pass.**

${gaps.length ? `## Gaps: ${gaps.length} automated environment${gaps.length === 1 ? '' : 's'} NOT TESTED${sr.length ? '' : ', and no virtual screen-reader reading'}\n${gaps.map((g) => `- ${g}`).join('\n')}${sr.length ? '' : '\n- Virtual screen reader (Guidepup): NOT TESTED (see below)'}\n\nRun one with, for example: \`node tools/playwright/${runner} ${pinned ? pinned.slug : '<slug>'} --browser=firefox --scheme=dark\` (add \`--forced-colors\` for forced colours; \`--viewport=1280x900\` for a wide window). Browsers are installed with \`cd tools/playwright && npx playwright install chromium firefox webkit\`.\n` : `## Gaps\nNone in the standard automated matrix.${sr.length ? '' : '\n- Virtual screen reader (Guidepup): NOT TESTED (see below)'}\n`}
## Automated matrix
| Environment | Pinned core | Latest core | Browser version | Evidence |
|---|---|---|---|---|
${rows.join('\n')}
${extra.length ? `\nOther runs: ${extra.map((r) => `${label({ browser: r.env.browser, scheme: r.env.colorScheme, forced: r.env.forcedColors, width: r.env.viewport && r.env.viewport.width })} (${r.when.slice(0, 10)}${r.themes.length ? `, theme ${r.themes.join(', ')}` : ''}, ${mark(r.verdict, r.unexpected)})${recMark(r.rec)} [comparison: \`${r.variant}\`]`).join('; ')}.\n` : ''}${stale.length ? `\nStale runs (kept, not counted: what they recorded differs from the variant now, so they are evidence about an older state; run them again): ${stale.map((x) => `\`${x.dir}\` (${x.reasons.join('; ')})`).join('; ')}.\n` : ''}${superseded.length ? `\nSuperseded runs (kept, not counted): ${superseded.map((x) => `\`${x.dir}\` (${x.reason}${x.by ? `; see \`${x.by}\`` : ''})`).join('; ')}.\n` : ''}
${srSection}
## Manual checks (a person)
Save the viewer's "Download log" into \`reports/issues/${nid}/manual/\`; it records the environment you tested in.

${mrows.length ? `| Date | Browser | OS | Colour modes | Viewport | Input | Assistive technology | Observations | File |\n|---|---|---|---|---|---|---|---|---|\n${mrows.join('\n')}\n` : '**No manual logs recorded yet.**\n'}
Not yet covered by any recorded run (tick off by adding a manual log or a note here):
${MANUAL.map((m) => `- [ ] ${m}`).join('\n')}

## Limits
Automated runs use emulated colour scheme and forced colours (Playwright), not a real operating system setting. WebKit is Safari's
engine, not Safari itself. Results are a DRAFT until a person has reviewed them.
`;
fs.writeFileSync(path.join(dir, 'COVERAGE.md'), out);
console.log(`reports/issues/${nid}/COVERAGE.md  (${matrix.length - gaps.length} of ${matrix.length} automated environments tested, ${manual.length} manual log${manual.length === 1 ? '' : 's'}, virtual screen reader: ${sr.length ? `${sr.length} reading${sr.length === 1 ? '' : 's'}` : 'NOT TESTED'}; runs: ${runs.filter((r) => r.rec.status === 'current').length} current, ${runs.filter((r) => r.rec.status === 'unrecorded').length} unrecorded, ${stale.length} stale)`);
