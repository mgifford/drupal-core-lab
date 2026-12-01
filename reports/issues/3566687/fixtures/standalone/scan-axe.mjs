#!/usr/bin/env node
// Runs axe-core against each standalone fixture edition in Chromium, Firefox and WebKit.
// axe is a DOM rule engine; a pass here says nothing about whether header relationships are
// correctly exposed to assistive technology. That is measured separately in the platform
// accessibility trees (measure-chromium.mjs, measure-firefox.mjs).
//
// Usage: node reports/issues/3566687/fixtures/standalone/scan-axe.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outRoot = path.join(here, '..', '..', 'browser', 'raw');
const EDITIONS = ['baseline', 'mr', 'col-only', 'narrow-row'];
const pwRoot = '/Users/mgifford/drupal-core-lab/tools/playwright/node_modules/playwright-core/index.mjs';
const axePath = '/Users/mgifford/drupal-core-lab/tools/playwright/node_modules/axe-core/axe.min.js';
const { chromium, firefox, webkit } = await import(pwRoot);

const tableTags = new Set(['cat.table', 'wcag131', 'wcag2a', 'wcag22aa', 'best-practice']);
const all = { measuredAt: new Date().toISOString(), os: `${os.type()} ${os.release()} (${os.arch()})`, axe: null, engines: {} };

for (const [engineName, engine] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
  let browser;
  try {
    browser = await engine.launch(engineName === 'firefox' ? {
      env: { ...process.env, MOZ_DISABLE_CONTENT_SANDBOX: '1', MOZ_DISABLE_GPU_SANDBOX: '1' },
      firefoxUserPrefs: { 'security.sandbox.content.level': 0, 'security.sandbox.gpu.level': 0, 'fission.autostart': false },
    } : {});
  } catch (e) {
    all.engines[engineName] = { error: String(e.message).split('\n')[0] };
    continue;
  }
  const version = browser.version();
  all.engines[engineName] = { version, editions: {} };
  for (const edition of EDITIONS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto('file://' + path.join(here, `${edition}.html`));
    await page.addScriptTag({ path: axePath });
    const results = await page.evaluate(async () => {
      // eslint-disable-next-line no-undef
      const r = await axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice', 'cat.table'] },
        resultTypes: ['violations', 'incomplete', 'passes'],
      });
      const slim = (list) => list.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        tags: v.tags,
        nodes: v.nodes.map((n) => ({ target: n.target, failureSummary: (n.failureSummary || '').split('\n').slice(0, 3).join(' ') })),
      }));
      return {
        violations: slim(r.violations),
        incomplete: slim(r.incomplete.filter((v) => /table|th-|td-|scope|header/i.test(v.id))),
        passes: slim(r.passes.filter((v) => /table|th-|td-|scope|header/i.test(v.id))),
        testEngine: r.testEngine,
      };
    });
    all.axe = results.testEngine;
    all.engines[engineName].editions[edition] = results;
    console.log(`${engineName} ${version} ${edition}: ${results.violations.length} violations, ${results.incomplete.length} table-related incomplete`);
    await page.close();
  }
  await browser.close();
}
fs.mkdirSync(outRoot, { recursive: true });
fs.writeFileSync(path.join(outRoot, 'axe-all.json'), JSON.stringify(all, null, 2) + '\n');
console.log(`\nwrote ${path.relative(process.cwd(), path.join(outRoot, 'axe-all.json'))}`);
