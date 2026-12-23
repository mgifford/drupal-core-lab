// Capture Drupal-rendered table cases for #3566687.
// node tools/playwright/evaluate-3566687.mjs [3566687-col-only|3566687-col-only-latest]
// Writes one paired PNG per table case, browser accessibility snapshots, Guidepup virtual phrases, axe results and exact scope maps.
// Guidepup virtual speech is a jsdom semantics check, not real VoiceOver/NVDA behavior.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { virtual } from '@guidepup/virtual-screen-reader';
import { CASES } from '../../reports/issues/3566687/fixtures/cases.mjs';
import { runArgs, launch, openSide, axeScan, baseResults, writeRun, contextMarkdown } from './lib/lab-run.mjs';

const run = runArgs({ slug: '3566687-col-only' });
if (run.v.issue !== '3566687') throw new Error('This replay only supports issue 3566687.');
const route = '/repro-3566687';

async function virtualPhrases(html, url) {
  const dom = new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`, { pretendToBeVisual: true, url });
  const names = ['window', 'document', 'Node', 'Element', 'HTMLElement', 'getComputedStyle'];
  const previous = Object.fromEntries(names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  const values = {
    window: dom.window,
    document: dom.window.document,
    Node: dom.window.Node,
    Element: dom.window.Element,
    HTMLElement: dom.window.HTMLElement,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  };
  for (const [name, value] of Object.entries(values)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  try {
    const table = dom.window.document.querySelector('table');
    if (!table) throw new Error('table HTML was not present in the captured Drupal markup');
    await virtual.start({ container: table, window: dom.window, displayCursor: false });
    const phrases = [];
    for (let i = 0; i < 100; i++) {
      const phrase = await virtual.lastSpokenPhrase();
      if (phrase) phrases.push(phrase);
      if (/end of (table|container|document)/i.test(phrase)) break;
      await virtual.next();
    }
    return phrases;
  }
  finally {
    try { await virtual.stop(); }
    finally {
      dom.window.close();
      for (const [name, descriptor] of Object.entries(previous)) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else delete globalThis[name];
      }
    }
  }
}

async function captureVirtualPhrases(html, url) {
  try {
    return { phrases: await virtualPhrases(html, url), error: null };
  }
  catch (error) {
    return { phrases: [], error: String(error.message || error).split('\n')[0] };
  }
}

function tableState(table) {
  const read = (selector) => [...table.querySelectorAll(selector)].map((cell, index) => ({
    index,
    tag: cell.tagName.toLowerCase(),
    text: cell.textContent.replace(/\s+/g, ' ').trim(),
    scope: cell.getAttribute('scope'),
    id: cell.id || null,
    headers: cell.getAttribute('headers'),
    colspan: cell.getAttribute('colspan'),
    rowspan: cell.getAttribute('rowspan'),
  }));
  const html = table.outerHTML;
  return {
    caption: table.querySelector('caption')?.textContent.replace(/\s+/g, ' ').trim() || null,
    headerCells: read('thead th, thead td'),
    bodyCells: read('tbody th, tbody td'),
    footerCells: read('tfoot th, tfoot td'),
    sha256: crypto.createHash('sha256').update(html).digest('hex'),
  };
}

const { browser, environment } = await launch(run);
run.browser = browser;
const results = baseResults(run, environment);
const checks = [];
const add = (type, label, pass) => checks.push({ type, label, pass });

try {
  for (const side of ['before', 'after']) {
    const { page, base, rec } = await openSide(run, side);
    rec.tables = [];
    try {
      const response = await page.goto(base + route);
      if (!response || response.status() !== 200) throw new Error(`${side} fixture page did not return HTTP 200`);
      const found = await page.locator('table[data-case]').count();
      if (found !== CASES.length) throw new Error(`${side} fixture has ${found} tables; expected ${CASES.length}`);
      for (const item of CASES) {
        const table = page.locator(`#t-${item.id}`);
        if (await table.count() !== 1) throw new Error(`${side} is missing table case ${item.id}`);
        const screenshot = `${side}-${item.id}.png`;
        await table.screenshot({ path: path.join(run.out, screenshot), animations: 'disabled' });
        const html = await table.evaluate((el) => el.outerHTML);
        rec.tables.push({
          id: item.id,
          summary: item.summary,
          screenshot,
          state: await table.evaluate(tableState),
          ariaSnapshot: await table.ariaSnapshot(),
          guidepupVirtual: await captureVirtualPhrases(html, base + route),
        });
      }
      rec.axe = await axeScan(page);
    }
    finally {
      results.sides[side] = await rec.close(run.out);
    }
  }
}
finally {
  await browser.close();
}

const before = new Map(results.sides.before.tables.map((table) => [table.id, table]));
const after = new Map(results.sides.after.tables.map((table) => [table.id, table]));
add('precondition', `All ${CASES.length} Drupal-rendered cases exist on both sides`, before.size === CASES.length && after.size === CASES.length);

for (const item of CASES) {
  const b = before.get(item.id), a = after.get(item.id);
  if (!b || !a) continue;
  const expectedHeader = b.state.headerCells.map((cell) => ({ ...cell, scope: cell.tag === 'th' && !cell.scope ? 'col' : cell.scope }));
  add('fix', `${item.id}: After adds column scope only to previously unscoped header th cells`, JSON.stringify(a.state.headerCells) === JSON.stringify(expectedHeader));
  add('regression', `${item.id}: body and footer semantics are preserved`, JSON.stringify(a.state.bodyCells) === JSON.stringify(b.state.bodyCells) && JSON.stringify(a.state.footerCells) === JSON.stringify(b.state.footerCells));
  add('regression', `${item.id}: caption and table cell content are preserved`, a.state.caption === b.state.caption && a.state.headerCells.map((c) => c.text).join('\n') === b.state.headerCells.map((c) => c.text).join('\n') && a.state.bodyCells.map((c) => c.text).join('\n') === b.state.bodyCells.map((c) => c.text).join('\n'));
}

const bSerious = results.sides.before.axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
const newSerious = results.sides.after.axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact) && !bSerious.some((bv) => bv.id === v.id && bv.nodes.some((bn) => v.nodes.some((an) => an.target === bn.target))));
add('regression', 'No new serious or critical axe targets appear After', newSerious.length === 0);

results.checks = checks;
results.unexpected = checks.filter((check) => !check.pass).length;
results.verdict = results.unexpected ? 'mixed' : 'reproduced-and-fixed';

let md = `# DRAFT: #3566687 Drupal table scope replay\n\nRun ${results.when}. Variant: \`${run.slug}\`. The recipe renders ${CASES.length} cases through Drupal's table render element.\n\n`;
md += '| Case | Before screenshot | After screenshot | Before scopes | After scopes | Guidepup phrases changed? |\n|---|---|---|---|---|---|\n';
for (const item of CASES) {
  const b = before.get(item.id), a = after.get(item.id);
  if (!b || !a) continue;
  const scopes = (cells) => cells.filter((cell) => cell.tag === 'th').map((cell) => cell.scope || 'auto').join(', ') || 'none';
  const changed = JSON.stringify(b.guidepupVirtual) !== JSON.stringify(a.guidepupVirtual);
  const speechStatus = b.guidepupVirtual.error || a.guidepupVirtual.error ? 'capture error, inspect JSON' : changed ? 'yes, inspect phrases' : 'no';
  md += `| ${item.id} | [Before](${b.screenshot}) | [After](${a.screenshot}) | ${scopes(b.state.headerCells)} | ${scopes(a.state.headerCells)} | ${speechStatus} |\n`;
}
md += '\n## Checks\n\n| Type | Check | Result |\n|---|---|---|\n';
md += checks.map((check) => `| ${check.type} | ${check.label} | ${check.pass ? 'as expected' : '**UNEXPECTED**'} |`).join('\n') + '\n\n';
md += contextMarkdown(results);
md += '## Evidence limits\n\nScreenshots show the rendered table configurations; the `scope` attributes are not visually apparent. Chromium accessibility snapshots describe the browser-exposed tree. Guidepup virtual phrases come from a jsdom snapshot and are synthetic semantics evidence, not a real VoiceOver or NVDA session. axe does not establish that table header associations are correctly announced. Review `results.json` and perform a person-led keyboard and screen-reader pass before drawing an accessibility conclusion.\n';
md += '\nEach table’s scope map, browser snapshot and Guidepup phrase sequence is in `results.json`; table-specific screenshots are beside this report.\n';
console.log(writeRun(run, results, md));
process.exitCode = results.unexpected ? 2 : 0;
