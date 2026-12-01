#!/usr/bin/env node
// Measures the Drupal-rendered fixture page in Chromium's accessibility tree (CDP) so that the
// Drupal output can be compared with the standalone fixture. Also records, for every table on a
// page, the tag and scope of every header/data cell.
//
// Usage:
//   node reports/issues/3566687/fixtures/measure-drupal.mjs --url=<fixture page> --edition=baseline
//   node reports/issues/3566687/fixtures/measure-drupal.mjs --url=<fixture page> --edition=after
//   node reports/issues/3566687/fixtures/measure-drupal.mjs --url=<admin page> --edition=baseline --name=admin-people
//
// Writes reports/issues/3566687/browser/raw/drupal-<name>.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const issueDir = path.resolve(here, '..');
const raw = path.join(issueDir, 'browser', 'raw');
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const url = arg('url');
const edition = arg('edition', 'baseline');
const name = arg('name', edition === 'after' ? 'after' : edition);
if (!url) { console.error('usage: measure-drupal.mjs --url=<page> [--edition=baseline|after] [--name=<label>]'); process.exit(2); }

const { chromium } = await import('/Users/mgifford/drupal-core-lab/tools/playwright/node_modules/playwright-core/index.mjs');
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
const page = await context.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
const cdp = await context.newCDPSession(page);
await cdp.send('DOM.enable');
await cdp.send('Accessibility.enable');

const meta = await page.evaluate(() => {
  const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  const tables = [...document.querySelectorAll('table')].map((t) => t.id || null).filter(Boolean);
  const cells = [];
  for (const t of document.querySelectorAll('table')) {
    const tableId = (t.id || '').replace(/^t-/, '') || `table-${[...document.querySelectorAll('table')].indexOf(t)}`;
    [...t.querySelectorAll('tr')].forEach((tr, r) => {
      [...tr.querySelectorAll(':scope > th, :scope > td')].forEach((el, c) => {
        cells.push({
          key: `${tableId}:r${r}c${c}`,
          table: tableId,
          tag: el.tagName.toLowerCase(),
          text: clean(el.textContent).slice(0, 80),
          scope: el.getAttribute('scope'),
          headers: el.getAttribute('headers'),
          id: el.id || null,
          colspan: el.getAttribute('colspan'),
          rowspan: el.getAttribute('rowspan'),
        });
      });
    });
  }
  return { title: document.title, tables, cells };
});

const { nodes } = await cdp.send('Accessibility.getFullAXTree', { depth: -1 });
const byBackend = new Map(nodes.filter((n) => n.backendDOMNodeId).map((n) => [n.backendDOMNodeId, n]));
const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
// Match cells by DOM order: query the same selector list once and pair it with the metadata order.
const sel = 'table th, table td';
const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: sel });
const ax = [];
for (const nodeId of nodeIds) {
  const { node } = await cdp.send('DOM.describeNode', { nodeId });
  ax.push(byBackend.get(node.backendNodeId) || null);
}
// The metadata order and the selector order are both table-order, row-order, cell-order.
meta.cells.forEach((c, i) => {
  const n = ax[i];
  c.ax = n ? { role: n.role?.value ?? null, name: n.name?.value ?? null, ignored: n.ignored === true } : null;
});

fs.mkdirSync(raw, { recursive: true });
const file = path.join(raw, `drupal-${name}.json`);
fs.writeFileSync(file, JSON.stringify({ url, edition, name, browser: `Chromium ${browser.version()}`, measuredAt: new Date().toISOString(), ...meta }, null, 2) + '\n');
const scoped = meta.cells.filter((c) => c.scope);
console.log(`${name}: ${meta.cells.length} cells across ${meta.tables.length} tables; ${scoped.length} scoped (${[...new Set(scoped.map((c) => c.scope))].join(', ') || 'none'})`);
console.log(`wrote ${path.relative(process.cwd(), file)}`);
await browser.close();
