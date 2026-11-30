#!/usr/bin/env node
// Measures the rendered accessibility tree of the standalone fixture in Chromium (or real Google Chrome)
// through the Chrome DevTools Protocol. This is Chromium's own accessibility tree (Accessibility.getFullAXTree),
// not a DOM-derived role guess.
//
// Usage:
//   node reports/issues/3566687/fixtures/standalone/measure-chromium.mjs [--chrome] [--out=<dir>]
//   --chrome   use /Applications/Google Chrome.app instead of Playwright's Chromium
//
// Writes <out>/chromium-<edition>.json and prints a roles summary.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outRoot = path.resolve(process.argv.find((a) => a.startsWith('--out='))?.slice(6) || path.join(here, '..', '..', 'browser', 'raw'));
const useChrome = process.argv.includes('--chrome');
const pwRoot = '/Users/mgifford/drupal-core-lab/tools/playwright/node_modules/playwright-core/index.mjs';
const { chromium } = await import(pwRoot);

const EDITIONS = ['baseline', 'mr', 'col-only', 'narrow-row'];
const label = useChrome ? 'Google Chrome' : 'Chromium (Playwright build)';
const prefix = useChrome ? 'chrome' : 'chromium';

const browser = await chromium.launch(useChrome ? {
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
} : {});
const version = browser.version();
fs.mkdirSync(outRoot, { recursive: true });

const all = { browser: label, version, os: `${os.type()} ${os.release()} (${os.arch()})`, measuredAt: new Date().toISOString(), editions: {} };

for (const edition of EDITIONS) {
  const file = path.join(here, `${edition}.html`);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto('file://' + file);
  const cdp = await context.newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('Accessibility.enable');

  const meta = await page.evaluate(() => {
    const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
    return [...document.querySelectorAll('[data-cell]')].map((el) => {
      const table = el.closest('table');
      const scope = el.getAttribute('scope');
      return {
        key: el.getAttribute('data-cell'),
        table: table?.id?.replace(/^t-/, '') || null,
        tag: el.tagName.toLowerCase(),
        text: clean(el.textContent),
        scope: scope ?? null,
        headers: el.getAttribute('headers'),
        id: el.id || null,
        rowspan: el.getAttribute('rowspan'),
        colspan: el.getAttribute('colspan'),
      };
    });
  });

  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const backendById = new Map();
  for (const m of meta) {
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: `[data-cell="${m.key}"]` });
    if (!nodeIds.length) { m.missing = true; continue; }
    // The first match is the element itself; data-cell values are unique in this fixture.
    const { node } = await cdp.send('DOM.describeNode', { nodeId: nodeIds[0] });
    backendById.set(node.backendNodeId, m.key);
  }

  const { nodes } = await cdp.send('Accessibility.getFullAXTree', { depth: -1 });
  const byNodeId = new Map(nodes.map((n) => [n.nodeId, n]));
  const byBackend = new Map(nodes.filter((n) => n.backendDOMNodeId).map((n) => [n.backendDOMNodeId, n]));
  const roleChain = (n) => {
    const out = [];
    let p = n?.parentId ? byNodeId.get(n.parentId) : null;
    let guard = 0;
    while (p && guard++ < 8) {
      out.push(p.role?.value);
      p = p.parentId ? byNodeId.get(p.parentId) : null;
    }
    return out;
  };
  const props = (n) => Object.fromEntries((n?.properties || []).map((p) => [p.name, p.value?.value ?? (p.value?.relatedNodes ? `related:${p.value.relatedNodes.length}` : null)]));

  for (const m of meta) {
    let ax = null;
    for (const [backend, key] of backendById) {
      if (key === m.key) { ax = byBackend.get(backend); break; }
    }
    const n = ax;
    m.ax = n ? {
      role: n.role?.value ?? null,
      name: n.name?.value ?? null,
      ignored: n.ignored === true,
      properties: props(n),
      ancestors: roleChain(n),
    } : null;
  }

  const data = { edition, browser: label, version, file: path.relative(process.cwd(), file), cells: meta };
  fs.writeFileSync(path.join(outRoot, `${prefix}-${edition}.json`), JSON.stringify(data, null, 2) + '\n');
  all.editions[edition] = data;
  console.log(`${edition}: ${meta.length} rendered cells, ${meta.filter((m) => !m.ax).length} with no AX node, ${meta.filter((m) => m.ax?.ignored).length} ignored`);
  await context.close();
}

fs.writeFileSync(path.join(outRoot, `${prefix}-all.json`), JSON.stringify(all, null, 2) + '\n');
console.log(`\n${label} ${version} on ${all.os}`);
await browser.close();
