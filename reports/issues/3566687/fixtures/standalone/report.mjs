#!/usr/bin/env node
// Turns the raw browser measurements into BROWSER-MATRIX.md.
// Run after measure-chromium.mjs (twice: default and --chrome), measure-firefox.mjs and scan-axe.mjs.
//
// Usage: node reports/issues/3566687/fixtures/standalone/report.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const issueDir = path.resolve(here, '..', '..');
const raw = path.join(issueDir, 'browser', 'raw');
const read = (f) => JSON.parse(fs.readFileSync(path.join(raw, f), 'utf8'));
const intended = JSON.parse(fs.readFileSync(path.join(here, 'intended.json'), 'utf8'));
const chromium = read('chromium-all.json');
const chrome = read('chrome-all.json');
const firefox = read('firefox-all.json');
const axe = read('axe-all.json');

const EDITIONS = ['baseline', 'mr', 'col-only', 'narrow-row'];
const EDITION_LABEL = {
  baseline: 'A pristine',
  mr: 'B MR !14474',
  'col-only': 'C col only',
  'narrow-row': 'D narrow row',
};
const byKey = (m) => Object.fromEntries(Object.entries(m.editions).map(([e, d]) => [e, Object.fromEntries(d.cells.map((c) => [c.key, c]))]));
const C = byKey(chromium);
const CH = byKey(chrome);
const F = byKey(firefox);

const lines = [];
const p = (s = '') => lines.push(s);

p('# Browser accessibility evidence for #3566687');
p();
p('Draft, generated from the raw measurements. This file records **what the browsers exposed**, not what the');
p('standards require (that is [STANDARDS.md](STANDARDS.md)).');
p();
p('## What was measured');
p();
p('The same 18-case standalone fixture (`fixtures/standalone/*.html`) in four editions:');
p();
for (const e of EDITIONS) p(`- **${EDITION_LABEL[e]}** - ${e}.html`);
p();
p('Each cell in the fixture carries a stable `data-cell` key. The intended role and intended header');
p('associations for every cell are hand-written in [INTENDED.md](fixtures/standalone/INTENDED.md)');
p('(`intended.json` is the machine-readable form). Expected values were not derived from any implementation.');
p();
p('Engines and sources:');
p();
p('| Engine | Version | Source of the role/name | Genuine platform accessibility tree? |');
p('|---|---|---|---|');
p(`| Chromium (Playwright build) | ${chromium.version} | Chrome DevTools Protocol \`Accessibility.getFullAXTree\` | Yes: Chromium's own accessibility tree |`);
p(`| Google Chrome | ${chrome.version} | Chrome DevTools Protocol \`Accessibility.getFullAXTree\` | Yes |`);
p(`| Firefox (real application) | ${firefox.version} | Gecko accessibility API via W3C \`Get Computed Role\` / \`Get Computed Label\` (Marionette) | Yes: the roles AT would receive |`);
p('| WebKit 27.2 (Playwright build) | 27.2 | none available | **No**: Playwright WebKit exposes no platform AX tree |');
p('| Safari 27.2 | - | none available | **No**: see "Safari / WebKit" below |');
p();
p(`Environment: ${chromium.os}. Collected ${chromium.measuredAt}. axe-core ${axe.axe?.version}.`);
p();
p('Not measured by any tool here: the list of *header cells an assistive technology announces* for a data');
p('cell. HTML-AAM exposes roles and the table model; an AT\'s computed header list is internal. A real');
p('VoiceOver/NVDA pass is still outstanding (see [SCREEN-READER.md](SCREEN-READER.md)).');
p();

// Aggregate conformance against intended roles.
function score(engine, edition, keyFn) {
  let ok = 0; let total = 0; const wrong = [];
  for (const [cid, c] of Object.entries(intended)) {
    for (const cell of c.cells) {
      if (cell.role === 'undetermined') continue;
      total++;
      const got = keyFn()[cell.key]?.ax?.role;
      if (got === cell.role) ok++;
      else wrong.push([cell.key, cell.text, cell.role, got ?? 'MISSING']);
    }
  }
  return { ok, total, wrong };
}

p('## Aggregate: intended role vs observed role');
p();
p('Cells whose intended role is `undetermined` (negative/ambiguous controls) are excluded from the score.');
p();
p('| Engine | Edition | Roles matching intent | Mismatches |');
p('|---|---|---|---|');
for (const [name, map] of [['Chromium', () => C], ['Chrome', () => CH], ['Firefox', () => F]]) {
  for (const e of EDITIONS) {
    const s = score(name, e, () => map()[e]);
    p(`| ${name} | ${EDITION_LABEL[e]} | ${s.ok}/${s.total} | ${s.wrong.length ? s.wrong.map((w) => w[0]).join(', ') : 'none'} |`);
  }
}
p();
p('Firefox and Chromium both classify every normal-case header correctly in the pristine edition. The only');
p('non-negative mismatch is one deliberately ambiguous row with two `th` cells ("mixed-header-data"), where');
p('Firefox calls both cells column headers and Chromium calls both row headers. That is the ambiguity itself.');
p();

// Changes introduced by the automatic rules.
function changes(keyFn) {
  const out = [];
  for (const cid of Object.keys(intended)) {
    for (const cell of intended[cid].cells) {
      const a = keyFn().baseline[cell.key]?.ax?.role;
      for (const e of ['mr', 'col-only', 'narrow-row']) {
        const b = keyFn()[e][cell.key]?.ax?.role;
        if (a !== b) out.push({ key: cell.key, text: cell.text, from: a, to: b, edition: e });
      }
    }
  }
  return out;
}
p('## Role changes introduced by each edition');
p();
p('Baseline = pristine core. Only cells whose observed role differs are listed.');
p();
for (const [name, keyFn] of [['Chromium', () => C], ['Firefox', () => F]]) {
  p(`### ${name}`);
  p();
  const ch = changes(keyFn);
  if (!ch.length) { p('None.'); p(); continue; }
  // group by cell
  const keys = [...new Set(ch.map((c) => c.key))];
  p('| Cell | Text | Baseline | MR !14474 | C (col only) | D (narrow row) |');
  p('|---|---|---|---|---|---|');
  for (const k of keys) {
    const cell = intended[k.split(':')[0]].cells.find((x) => x.key === k);
    p(`| \`${k}\` | ${cell.text} | ${keyFn().baseline[k]?.ax?.role} | ${keyFn().mr[k]?.ax?.role} | ${keyFn()['col-only'][k]?.ax?.role} | ${keyFn()['narrow-row'][k]?.ax?.role} |`);
  }
  p();
}
p('Reading: the **column**-only edition changes no role in either engine. The **row** rules change exactly the');
p('cells that are not row headers in the design: the all-header sub-heading row, the full-width section');
p('heading, and the ambiguous two-header row. Edition D leaves the first two alone because those rows have no');
p('data cells; it also leaves the tableselect offset row header alone because that header is not the first');
p('cell of its row.');
p();

// Scope attribute counts.
p('## Rendered `scope` attributes');
p();
p('| Edition | `th` cells | with `scope` | `scope` values |');
p('|---|---|---|---|');
for (const e of EDITIONS) {
  const cells = Object.values(C[e]);
  const ths = cells.filter((c) => c.tag === 'th');
  const scoped = ths.filter((c) => c.scope);
  const vals = {};
  for (const c of scoped) vals[c.scope] = (vals[c.scope] || 0) + 1;
  p(`| ${EDITION_LABEL[e]} | ${ths.length} | ${scoped.length} | ${Object.entries(vals).map(([k, v]) => `${k}: ${v}`).join(', ') || 'none'} |`);
}
p();
p('The three neutral-looking counts hide the important difference: the MR scopes 14 body/footer header');
p('cells that had no scope, including six cells in negative controls. See the per-cell table below.');
p();

// Negative controls, full detail.
p('## Negative controls and ambiguous cases in detail');
p();
p('| Cell | Text | Intended | Chromium A | Chromium B | Chromium D | Firefox A | Firefox B | Firefox D |');
p('|---|---|---|---|---|---|---|---|---|');
const negCases = Object.keys(intended).filter((cid) => intended[cid].case.negative);
for (const cid of negCases) {
  for (const cell of intended[cid].cells) {
    if (cell.stage === 'thead') continue;
    p(`| \`${cell.key}\` | ${cell.text} | ${cell.role} | ${C.baseline[cell.key]?.ax?.role} | ${C.mr[cell.key]?.ax?.role} | ${C['narrow-row'][cell.key]?.ax?.role} | ${F.baseline[cell.key]?.ax?.role} | ${F.mr[cell.key]?.ax?.role} | ${F['narrow-row'][cell.key]?.ax?.role} |`);
  }
}
p();

// Full per-cell table.
p('## Full per-cell matrix');
p();
p('Every rendered cell. `A/B/C/D` are the four editions. `intended` is the hand-written role.');
p();
p('| Case | Cell | Text | Intended | Chromium A | B | C | D | Firefox A | B | C | D |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [cid, c] of Object.entries(intended)) {
  for (const cell of c.cells) {
    const row = [`${cid}`, `\`${cell.key.split(':')[1]}\``, cell.text.replace(/\|/g, '\\|'), cell.role];
    for (const e of EDITIONS) row.push(C[e][cell.key]?.ax?.role ?? '-');
    for (const e of EDITIONS) row.push(F[e][cell.key]?.ax?.role ?? '-');
    p('| ' + row.join(' | ') + ' |');
  }
}
p();

// Header associations as exposed.
p('## Header cells associated with a data cell, where exposed');
p();
p('None of the measured interfaces returns an AT\'s computed list of associated header cells:');
p();
p('- CDP `Accessibility.getFullAXTree` returns role, name, properties and parent/child structure. It does not');
p('  serialise Chromium\'s internal header-cell relations.');
p('- Marionette\'s W3C computed role/label returns the role and name. Firefox\'s header-cell relations');
p('  (`nsIAccessibleTableCell.columnHeaderCells` / `rowHeaderCells`) are not exposed through the public');
p('  interface without a chrome script that can reach the content document, which the harness sandbox does');
p('  not allow.');
p();
p('So the evidence above is about **role and identity**, which is what HTML-AAM requires user agents to');
p('expose. A screen-reader pass is the only way to observe the announced header context; see');
p('[SCREEN-READER.md](SCREEN-READER.md).');
p();

// axe.
p('## axe-core');
p();
p('The same DOM rules ran in all three Playwright engines and gave the same result in every edition.');
p();
const axeEd = axe.engines.chromium.editions.baseline;
p('| Rule | Result | Nodes / notes |');
p('|---|---|---|');
for (const v of axeEd.violations) p(`| \`${v.id}\` (${v.impact}) | violation | ${v.nodes.length} node(s): ${v.nodes.map((n) => n.target).join(', ')} |`);
for (const v of axeEd.incomplete) p(`| \`${v.id}\` | incomplete (needs review) | ${v.nodes.length} node(s) |`);
for (const v of axeEd.passes) p(`| \`${v.id}\` | pass | - |`);
p();
p('Identical in all four editions and all three engines. The two `empty-table-header` violations are the empty');
p('selection-column header that Drupal\'s tableselect and the offset-row-header case generate in **both**');
p('editions; the `landmark`/`region` violations are properties of the standalone test page, not of the tables.');
p('These are also the only table-related findings: an automated scan passes both an implicit and an explicit');
p('header association and therefore cannot show a benefit from the MR.');
p();

// Safari.
p('## Safari / WebKit');
p();
p('The reported Safari behaviour ("unscoped `th` is exposed as a cell") **could not be tested** in this');
p('environment:');
p();
p('- `safaridriver` starts and answers `/status`, but creating a session fails: "You must enable \'Allow remote');
p('  automation\' in the Developer section of Safari Settings". Enabling it needs the person at the machine');
p('  (or admin rights for `safaridriver --enable`).');
p('- The macOS accessibility API cannot inspect Safari: `AXIsProcessTrusted()` is false for this process and');
p('  the required privacy permission cannot be granted from inside the session.');
p('- Playwright\'s WebKit build (27.2) exposes no platform accessibility tree through Playwright, and its');
p('  `ariaSnapshot()` is computed by Playwright, not by WebKit; using it as browser evidence would be');
p('  misleading, so it is not used here.');
p('- axe-core ran in WebKit, but axe is a DOM rule engine: it says nothing about WebKit\'s AX mapping.');
p();
p('What would close this gap is in [SCREEN-READER.md](SCREEN-READER.md): enable Safari remote automation,');
p('then run the supplied `safari-computed-role.mjs` script, and do the VoiceOver pass.');
p();
p('## Limits');
p();
p('- Headless browsers; no OS-level AT attached. Roles come from the browser engine\'s accessibility layer,');
p('  which is what a platform AT receives, but the AT\'s interpretation is not tested.');
p('- The fixture is synthetic. Drupal-rendered editions of the same tables are captured in');
p('  [EVIDENCE.md](EVIDENCE.md); differences from the standalone HTML are listed there.');
p('- A role comparison cannot show a benefit that is invisible to roles (for example a browser that computes');
p('  the same role but different association). That is why the real-AT gap is recorded as outstanding rather');
p('  than as "no problem".');
p();

fs.writeFileSync(path.join(issueDir, 'BROWSER-MATRIX.md'), lines.join('\n') + '\n');
console.log('wrote BROWSER-MATRIX.md', lines.length, 'lines');
