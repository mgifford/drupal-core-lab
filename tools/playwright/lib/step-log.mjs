// Steps to Reproduce, logged on both sides. An evaluator wraps each step in `await rec.step(id, text, action, { read })` (lab-run.mjs);
// after the action the lab records, on that side:
//   focus      what the Guidepup virtual screen reader announces for the element that has focus (null: nothing focused)
//   announced  Drupal.announce() calls and live-region text changes made during the step
//   reading    what the virtual screen reader reads for `read` (a CSS selector), or for the dialog, form or landmark around the focus
// writeSteps() turns both sides into four files in the run folder:
//   steps-before.log, steps-after.log   one plain-text log per side, one item per line, no timestamps (diff -u them yourself)
//   steps.diff                          those two logs as a unified diff
//   STEPS.md                            step by step: what differs, with the unchanged items folded away
// Dates and times are masked (<date>, <time>) in the logs and before comparing: the two sides run minutes apart, and a node form's
// "Authored on" field would otherwise show as a change. results.json keeps the readings unmasked.
// Synthetic: names, roles, states, values and descriptions computed from the DOM (./virtual-sr.mjs). Not VoiceOver or NVDA.
// Everything below `stepper` needs no dependency, so unit tests and scripts/coverage.mjs run without npm install.
import fs from 'node:fs';
import path from 'node:path';
import { srSnapshot, srDiff, srParts, READER } from './virtual-sr.mjs';

// ---- recording (in a Playwright page)

// An error in one line: Playwright's first line, plus what it was waiting for (that comes on a later line).
const brief = (e) => {
  const ls = String(e?.message || e).split('\n').map((l) => l.trim()).filter(Boolean);
  const w = ls.find((l) => /waiting for/.test(l));
  return w && w !== ls[0] ? `${ls[0]} (${w.replace(/^-\s*/, '')})` : ls[0] || 'error';
};

// The step function for one side. rec needs speech { announce, live } and collect() (both from lab-run.mjs's openSide).
export function stepper(page, rec) {
  rec.steps = rec.steps || [];
  return async (id, text, action, { read = null, settle = 300 } = {}) => {
    if (rec.collect) await rec.collect();
    const a0 = rec.speech.announce.length, l0 = rec.speech.live.length;
    let error = null;
    try { if (action) await action(page); } catch (e) { error = e; }
    await page.waitForTimeout(settle).catch(() => {});
    if (rec.collect) await rec.collect();
    const announced = [
      ...rec.speech.announce.slice(a0).map((x) => ({ t: x.t, source: 'Drupal.announce', politeness: x.priority, text: x.text })),
      ...rec.speech.live.slice(l0).map((x) => ({ t: x.t, source: `live region${x.role ? ` role=${x.role}` : ''}${x.ariaLive ? ` aria-live=${x.ariaLive}` : ''}`, politeness: x.ariaLive || (x.role === 'alert' ? 'assertive' : 'polite'), text: x.text, loading: !!x.loading })),
    ].sort((x, y) => x.t - y.t).map(({ t, ...x }) => x);
    let reading;
    try { reading = await srSnapshot(page, read, { label: `Step ${id}` }); }
    catch (e) { reading = { found: false, phrases: [], complete: false, focus: null, region: read, readError: brief(e) }; }
    const pagePath = await page.evaluate(() => location.pathname).catch(() => null);
    const step = { id: String(id), text, path: pagePath, error: error ? brief(error) : null, focus: reading.focus ?? null,
      announced, region: reading.region ?? read, found: !!reading.found, complete: !!reading.complete, phrases: reading.phrases || [], reader: reading.reader || null,
      ...(reading.readError ? { readError: reading.readError } : {}) };
    rec.steps.push(step);
    if (error) throw error;   // the script stops as it would without the log; the failed step is still recorded
    return step;
  };
}

// ---- comparing (pure)

const DATE = /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g;
const TIME = /\b\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AaPp]\.?[Mm]\.?)?(?![\d:])/g;
export const mask = (s) => String(s ?? '').replace(DATE, '<date>').replace(TIME, '<time>').replace(/\s+/g, ' ').trim();
const said = (st) => (st?.announced || []).map((x) => `${x.source} (${x.politeness})${x.loading ? ', while loading' : ''}: ${mask(x.text)}`);

export function compareStep(b, a) {
  const rows = srDiff((b?.phrases || []).map(mask), (a?.phrases || []).map(mask));
  const both = !!(b && a);
  const reading = both && b.found === a.found && rows.every((r) => r.op === 'same');
  const focus = both && mask(b.focus) === mask(a.focus);
  const announced = both && said(b).join('\n') === said(a).join('\n');
  return { rows, reading, focus, announced, same: both && !b.error && !a.error && reading && focus && announced };
}

// Steps paired by id, in the order they were taken (Before's order first).
export function pairSteps(before = [], after = []) {
  const ids = [...new Set([...before, ...after].map((s) => s.id))];
  return ids.map((id) => { const b = before.find((s) => s.id === id) || null, a = after.find((s) => s.id === id) || null; return { id, text: (b || a).text, b, a, cmp: compareStep(b, a) }; });
}

// Some evaluators keep measurements of their own in sides.<side>.steps (an object by name, e.g. #3419891): only a list is a step log.
const logged = (side) => (Array.isArray(side?.steps) ? side.steps : []);

// For scripts/coverage.mjs: what a run read (steps and separate readings), or null when it read nothing.
export function srSummary(results) {
  const B = results?.sides?.before || {}, A = results?.sides?.after || {};
  const parts = srParts(B.screenReader, A.screenReader), steps = pairSteps(logged(B), logged(A));
  if (!parts.length && !steps.length) return null;
  return { parts: parts.map((p) => p.label), differ: parts.filter((p) => !p.same).length, steps: steps.length, stepsDiffer: steps.filter((s) => !s.cmp.same).length };
}

// ---- logs and diff (pure)

const sideName = (side) => (side === 'before' ? 'Before' : 'After');

// One side's log: plain text, one item per line, nothing that changes from run to run except what the page says.
export function stepLog(results, side) {
  const s = results.sides[side] || {};
  const patches = side === 'after' && results.patches && results.patches.length ? `, plus ${results.patches.map((p) => p.split('/').pop()).join(', ')}` : '';
  const reader = (s.steps || []).map((x) => x.reader).find(Boolean) || '@guidepup/virtual-screen-reader';
  const lines = [`# Steps to Reproduce, ${sideName(side)}: #${results.issue} (${results.variant})`, `# ${sideName(side)} environment ${s.env || '?'}, core ${s.commit || '?'}${patches}`,
    `# ${reader}: synthetic, not VoiceOver or NVDA. Dates and times are masked as <date> and <time>.`, ''];
  for (const st of s.steps || []) {
    lines.push(`Step ${st.id}. ${mask(st.text)}`);
    if (st.error) lines.push(`  Did not complete: ${mask(st.error)}`);
    lines.push(`  Page: ${st.path ?? 'unknown'}`, `  Focus: ${st.focus ? mask(st.focus) : '(nothing focused)'}`);
    const sd = said(st); lines.push(`  Announced: ${sd.length ? '' : '(nothing)'}`.trimEnd(), ...sd.map((x) => `    ${x}`));
    lines.push(`  Read ${st.region || '?'}: ${st.readError ? `not read (${mask(st.readError)})` : !st.found ? 'nothing matched' : `${st.phrases.length} item${st.phrases.length === 1 ? '' : 's'}${st.complete ? '' : ' (stopped early)'}`}`);
    for (const p of st.phrases || []) lines.push(`    ${mask(p)}`);
    lines.push('');
  }
  return lines.join('\n');
}

// A unified diff of two lists of lines (what `diff -u` prints), or '' when they are the same.
export function unifiedDiff(a, b, { from = 'a', to = 'b', context = 3 } = {}) {
  let ai = 0, bi = 0;
  const rows = srDiff(a, b).map((r) => { const x = { ...r, ai, bi }; if (r.op !== 'after') ai++; if (r.op !== 'before') bi++; return x; });
  const changed = rows.map((r, i) => (r.op === 'same' ? -1 : i)).filter((i) => i >= 0);
  if (!changed.length) return '';
  const hunks = []; let start = Math.max(0, changed[0] - context), end = Math.min(rows.length, changed[0] + context + 1);
  for (const c of changed.slice(1)) {
    if (c - context <= end) end = Math.min(rows.length, c + context + 1);
    else { hunks.push([start, end]); start = Math.max(0, c - context); end = Math.min(rows.length, c + context + 1); }
  }
  hunks.push([start, end]);
  let out = `--- ${from}\n+++ ${to}\n`;
  for (const [s, e] of hunks) {
    const seg = rows.slice(s, e);
    const aLines = seg.filter((r) => r.op !== 'after'), bLines = seg.filter((r) => r.op !== 'before');
    const range = (list, key) => (list.length ? `${list[0][key] + 1},${list.length}` : `${seg[0][key]},0`);
    out += `@@ -${range(aLines, 'ai')} +${range(bLines, 'bi')} @@\n`;
    for (const r of seg) out += `${r.op === 'same' ? ' ' : r.op === 'before' ? '-' : '+'}${r.op === 'after' ? r.after : r.before}\n`;
  }
  return out;
}

// ---- markdown (pure)

const cell = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').slice(0, 300);
const items = (st) => (!st ? 'not reached' : st.readError ? 'not read' : !st.found ? 'nothing matched' : `${st.phrases.length} item${st.phrases.length === 1 ? '' : 's'}`);
const verdict = (p) => (p.cmp.same ? 'Same' : '**Differs**');
// Diff rows for display: a Before-only item paired with the After-only item that took its place is one "changed" row.
function pairRows(rows) {
  const disp = [];
  for (let i = 0; i < rows.length;) {
    if (rows[i].op === 'same') { disp.push({ k: 'same', b: rows[i].before, a: rows[i].after }); i++; continue; }
    const gone = [], added = [];
    while (i < rows.length && rows[i].op !== 'same') (rows[i].op === 'before' ? gone : added).push(rows[i++]);
    for (let k = 0; k < Math.max(gone.length, added.length); k++) disp.push({ k: gone[k] && added[k] ? 'changed' : gone[k] ? 'Before only' : 'After only', b: gone[k]?.before, a: added[k]?.after });
  }
  return disp;
}
const readingCell = (p) => {
  if (p.cmp.reading) return `same, ${items(p.b)}`;
  const disp = pairRows(p.cmp.rows), n = (k) => disp.filter((r) => r.k === k).length;
  const parts = ['changed', 'Before only', 'After only'].filter((k) => n(k)).map((k) => `${n(k)} ${k}`).join(', ');
  return `**${items(p.b)} → ${items(p.a)}**${parts ? `: ${parts}` : ''}`;
};

// The table at the top of STEPS.md, also for a run's SUMMARY.md.
export function stepsOverview(results) {
  const steps = pairSteps(results.sides.before.steps, results.sides.after.steps);
  if (!steps.length) return '';
  let md = `| Step | What was done | Focus | Announced | Read | Result |\n|---|---|---|---|---|---|\n`;
  for (const p of steps) {
    const ann = p.cmp.announced ? `same${said(p.b).length ? ` (${said(p.b).length})` : ' (none)'}` : `**${said(p.b).length} → ${said(p.a).length}**`;
    md += `| ${cell(p.id)} | ${cell(p.text)} | ${p.cmp.focus ? 'same' : '**differs**'} | ${ann} | ${readingCell(p)} | ${verdict(p)}${p.b?.error || p.a?.error ? ' (did not complete)' : ''} |\n`;
  }
  const n = steps.filter((p) => !p.cmp.same).length;
  return `${md}\n${n ? `**${n} of ${steps.length} steps differ.**` : `**All ${steps.length} steps are the same on both sides.**`}\n`;
}

// Runs of unchanged items are folded, keeping `context` items next to each change.
function readingTable(rows, context = 1) {
  const disp = pairRows(rows);
  const keep = disp.map(() => false);
  disp.forEach((r, i) => { if (r.k !== 'same') for (let j = Math.max(0, i - context); j <= Math.min(disp.length - 1, i + context); j++) keep[j] = true; });
  let md = `| Change | Before | After |\n|---|---|---|\n`;
  for (let i = 0; i < disp.length;) {
    if (keep[i]) { const r = disp[i++]; md += r.k === 'same' ? `| same | ${cell(r.b)} | ${cell(r.a)} |\n` : `| **${r.k}** | ${cell(r.b)} | ${cell(r.a)} |\n`; continue; }
    let n = 0; while (i < disp.length && !keep[i]) { n++; i++; }
    md += `| _${n} item${n === 1 ? '' : 's'} the same_ | | |\n`;
  }
  return md;
}

const runLine = (results) => {
  const e = results.environment || {};
  return `Run ${results.when}. Core Before \`${results.commits?.before}\`, After \`${results.commits?.after}\`${results.patches?.length ? ` plus \`${results.patches.map((p) => p.split('/').pop()).join('`, `')}\`` : ''}. ${e.browser} ${e.browserVersion}, ${e.colorScheme}${e.forcedColors ? ', forced colours' : ''}, ${e.viewport ? `${e.viewport.width}x${e.viewport.height}` : ''}, ${e.os}.`;
};

export function stepsMarkdown(results) {
  const steps = pairSteps(results.sides.before.steps, results.sides.after.steps);
  const reader = [...(results.sides.before.steps || []), ...(results.sides.after.steps || [])].map((s) => s.reader).find(Boolean) || READER();
  let md = `# Steps to Reproduce, Before and After: #${results.issue} (${results.variant})\n\n${runLine(results)}\n\n`;
  md += `Each step was done on both sides with the same input. After it, the lab recorded where focus was (what is announced for the focused element), `;
  md += `what was announced (\`Drupal.announce()\` and live regions), and what the virtual screen reader read for the part named. Reader: ${reader}. `;
  md += `It is synthetic: names, roles, states, values and descriptions computed from the page, **not** VoiceOver or NVDA. Dates and times are masked before comparing.\n\n`;
  md += `Logs: [steps-before.log](steps-before.log) and [steps-after.log](steps-after.log), one item per line; [steps.diff](steps.diff) is the same as \`diff -u\` of the two.\n\n`;
  md += `## Overview\n\n${stepsOverview(results)}\n`;
  for (const p of steps) {
    md += `## Step ${cell(p.id)}. ${cell(p.text)}\n\nResult: ${verdict(p)}.\n\n`;
    md += `| | Before | After |\n|---|---|---|\n`;
    md += `| Page | ${cell(p.b?.path ?? '')} | ${cell(p.a?.path ?? '')} |\n`;
    if (p.b?.error || p.a?.error) md += `| Did not complete | ${cell(p.b?.error || '')} | ${cell(p.a?.error || '')} |\n`;
    md += `| Focus | ${cell(p.b ? mask(p.b.focus) || '(nothing focused)' : 'not reached')} | ${cell(p.a ? mask(p.a.focus) || '(nothing focused)' : 'not reached')} |\n`;
    md += `| Announced | ${cell(said(p.b).join('; ') || 'nothing')} | ${cell(said(p.a).join('; ') || 'nothing')} |\n`;
    md += `| Read | \`${cell(p.b?.region || '')}\`: ${items(p.b)} | \`${cell(p.a?.region || '')}\`: ${items(p.a)} |\n\n`;
    if (p.b && p.a && p.cmp.reading) md += `The ${items(p.b)} read are the same on both sides (listed in the logs).\n\n`;
    else if (p.b?.found && p.a?.found) md += `${readingTable(p.cmp.rows)}\n`;
  }
  return md;
}

// Write the four files when either side logged steps. Returns their names, or [] when there were no steps.
export function writeSteps(out, results) {
  if (!logged(results.sides.before).length && !logged(results.sides.after).length) return [];
  const before = stepLog(results, 'before'), after = stepLog(results, 'after');
  fs.writeFileSync(path.join(out, 'steps-before.log'), before);
  fs.writeFileSync(path.join(out, 'steps-after.log'), after);
  fs.writeFileSync(path.join(out, 'steps.diff'), unifiedDiff(before.split('\n'), after.split('\n'), { from: 'steps-before.log', to: 'steps-after.log' }));
  fs.writeFileSync(path.join(out, 'STEPS.md'), stepsMarkdown(results));
  return ['STEPS.md', 'steps-before.log', 'steps-after.log', 'steps.diff'];
}
