// Lab-only probe for two suspected #2848307 weaknesses. Not part of the merge request.
//   node tools/playwright/probe-2848307-weaknesses.mjs [slug] [--before]
// Visits the fixture routes added by branches/2848307-lab-weakness-fixture.patch, submits each form,
// and records: the table's id/tabindex/aria-describedby targets, inline error messages, aria-invalid
// controls and the summary links. Defaults to the After side of 2848307-mr17981.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { labRoot, variants, envInfo, loginPath, envDir } from '../compare/lib.mjs';

const wanted = process.argv.slice(2).find((a) => !a.startsWith('--')) || '2848307-mr17981';
const v = variants().find((x) => x.slug === wanted);
if (!v) { console.error(`Unknown variant "${wanted}".`); process.exit(2); }
const side = process.argv.includes('--before') ? 'before' : 'after';
const spec = v[side];
if (!spec) { console.error(`Variant "${wanted}" has no "${side}" side.`); process.exit(2); }

const SCENARIOS = [
  { id: 'child-own-error-same', path: '/lab-2848307/child-own-error-same', submit: '#edit-submit', table: 'edit-table' },
  { id: 'child-own-error-different', path: '/lab-2848307/child-own-error-different', submit: '#edit-submit', table: 'edit-table' },
  { id: 'nested-container', path: '/lab-2848307/nested-container', submit: '#edit-submit', table: 'edit-table' },
  { id: 'nested-container-tree', path: '/lab-2848307/nested-container-tree', submit: '#edit-submit', table: 'edit-wrapper-table' },
];

const DOM = (tableId) => {
  const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  const resolve = (value) => norm(value).split(' ').filter(Boolean).map((token) => ({
    token,
    count: document.querySelectorAll(`[id="${token.replace(/"/g, '\\"')}"]`).length,
    text: document.querySelector(`[id="${token.replace(/"/g, '\\"')}"]`)?.textContent?.trim().slice(0, 160) ?? null,
  }));
  const table = document.getElementById(tableId);
  const errors = [...document.querySelectorAll('.form-item--error-message, .form-item__error-message')]
    .map((e) => ({ id: e.id || null, text: norm(e.textContent), inTable: !!e.closest('table') }));
  const invalid = [...document.querySelectorAll('input[aria-invalid], select[aria-invalid], textarea[aria-invalid]')]
    .map((i) => ({ id: i.id, name: i.name, value: i.getAttribute('aria-invalid') }));
  const links = [...document.querySelectorAll('.messages a')].map((a) => ({ text: norm(a.textContent), href: a.getAttribute('href') }));
  return {
    tableFound: !!table,
    table: table ? {
      id: table.id,
      tabindex: table.getAttribute('tabindex'),
      describedby: table.getAttribute('aria-describedby'),
      describedbyResolved: table.hasAttribute('aria-describedby') ? resolve(table.getAttribute('aria-describedby')) : [],
      caption: norm(table.querySelector('caption')?.textContent),
      inWrapper: !!table.closest('.form-item--error, .form-item'),
    } : null,
    inlineErrors: errors,
    invalidControls: invalid,
    summaryLinks: links,
    summaryText: norm(document.querySelector('.messages--error')?.textContent).slice(0, 400),
  };
};

const out = path.join(labRoot, 'reports/issues/2848307/lab', `${new Date().toISOString().replace(/[:.]/g, '-')}-weaknesses`);
fs.mkdirSync(out, { recursive: true });

const info = envInfo(spec.env);
const raw = JSON.parse(execFileSync('ddev', ['describe', '-j'], { cwd: envDir(spec.env), encoding: 'utf8' })).raw;
const base = (raw.httpsURLs || []).find((u) => u.includes('127.0.0.1')) || `https://${info.hosts.slice().sort((a, b) => a.length - b.length)[0]}`;
const login = loginPath(spec.env);

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
await page.goto(base + login, { waitUntil: 'load' });

const results = { variant: v.slug, side, core: v.core.commit, base, generatedAt: new Date().toISOString(), browser: browser.version(), scenarios: {} };
for (const scenario of SCENARIOS) {
  const response = await page.goto(base + scenario.path, { waitUntil: 'load' });
  const status = response ? response.status() : null;
  await page.locator(scenario.submit).click();
  await page.waitForLoadState('load');
  const dom = await page.evaluate(DOM, scenario.table);
  const axeFile = path.join(labRoot, 'node_modules/axe-core/axe.min.js');
  let axe = null;
  if (fs.existsSync(axeFile)) {
    await page.addScriptTag({ path: axeFile });
    axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
    });
  }
  await page.screenshot({ path: path.join(out, `${scenario.id}.png`), fullPage: true });
  results.scenarios[scenario.id] = { path: scenario.path, httpStatus: status, axe, ...dom };
}
await browser.close();
fs.writeFileSync(path.join(out, 'results.json'), `${JSON.stringify(results, null, 2)}\n`);

const md = [`# #2848307 weakness probe — ${side} of \`${v.slug}\``, '', `Generated ${results.generatedAt} with Chromium ${results.browser}.`, ''];
for (const [id, r] of Object.entries(results.scenarios)) {
  md.push(`## ${id}`, '', `- HTTP ${r.httpStatus}; table found: ${r.tableFound}`);
  md.push(`- table: ${r.table ? `id=${r.table.id}, tabindex=${r.table.tabindex ?? 'none'}, aria-describedby=${r.table.describedby ?? 'none'}, in form item: ${r.table.inWrapper}` : 'n/a'}`);
  md.push(`- describedby targets: ${(r.table?.describedbyResolved || []).map((t) => `${t.token}×${t.count}`).join(', ') || 'none'}`);
  md.push(`- inline errors: ${r.inlineErrors.map((e) => `"${e.text}"${e.inTable ? ' (inside table)' : ''}`).join('; ') || 'none'}`);
  md.push(`- aria-invalid controls: ${r.invalidControls.map((i) => i.name || i.id).join(', ') || 'none'}`);
  md.push(`- summary links: ${r.summaryLinks.map((l) => `"${l.text}" → ${l.href}`).join('; ') || 'none'}`);
  md.push('');
}
fs.writeFileSync(path.join(out, 'SUMMARY.md'), `${md.join('\n')}\n`);
console.log(path.relative(labRoot, out));
