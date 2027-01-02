// Compare the sidebar error indicator after submitting an invalid URL alias.
import path from 'node:path';
import {
  runArgs, launch, openSide, axeScan, baseResults, writeRun,
  contextMarkdown, ajaxMarkdown, speechMarkdown,
} from './lib/lab-run.mjs';

const run = runArgs({ slug: '3619387-latest', viewport: '1000x900' });
const { v, out } = run;
const { browser, environment } = await launch(run);
run.browser = browser;
const results = baseResults(run, environment);

async function state(page) {
  return page.locator('.meta-sidebar__trigger').evaluate((element) => ({
    error: element.classList.contains('has-error'),
    text: element.textContent.trim(),
    expanded: element.getAttribute('aria-expanded'),
    sidebar: document.body.getAttribute('data-meta-sidebar'),
  }));
}

async function evaluateSide(side) {
  const { page, base, rec } = await openSide(run, side);
  const response = await page.goto(`${base}/node/add/article`);
  if (response.status() !== 200) throw new Error(`${side}: Article form returned ${response.status()}`);
  const toggle = page.locator('.meta-sidebar__trigger');
  await toggle.waitFor();
  await page.locator('input[name="title[0][value]"]').fill('Sidebar error test');
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
  await page.locator('#edit-path-0 > summary').click();
  await page.locator('input[name="path[0][alias]"]').fill('no-slash');
  await toggle.click();
  const beforeSubmit = await state(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('The alias path has to start with a slash.', { exact: false }).first().waitFor();
  await page.waitForTimeout(500);
  const errorState = await state(page);
  const aria = await toggle.ariaSnapshot();
  const axe = await axeScan(page);
  await page.screenshot({ path: path.join(out, `${side}-error.png`), fullPage: true });
  const freshResponse = await page.goto(`${base}/node/add/article`);
  if (freshResponse.status() !== 200) throw new Error(`${side}: fresh Article form returned ${freshResponse.status()}`);
  await toggle.waitFor();
  const fresh = await state(page);
  await rec.close(out);
  return Object.assign(rec, { beforeSubmit, errorState, fresh, aria, axe });
}

try {
  for (const side of ['before', 'after']) {
    console.log(`Running ${side} at ${run.viewport.width}x${run.viewport.height} ...`);
    results.sides[side] = await evaluateSide(side);
  }
} finally {
  await browser.close();
}

const b = results.sides.before;
const a = results.sides.after;
const checks = [
  ['Error absent before submit', !b.beforeSubmit.error && !a.beforeSubmit.error, b.beforeSubmit.error, a.beforeSubmit.error],
  ['Sidebar closed before submit', b.beforeSubmit.sidebar === 'closed' && a.beforeSubmit.sidebar === 'closed', b.beforeSubmit.sidebar, a.beforeSubmit.sidebar],
  ['Error badge after invalid alias', !b.errorState.error && a.errorState.error, b.errorState.error, a.errorState.error],
  ['Toggle text identifies sidebar error', !b.errorState.text.includes('sidebar contains error') && a.errorState.text.includes('sidebar contains error'), b.errorState.text, a.errorState.text],
  ['Fresh form has no error badge', !b.fresh.error && !a.fresh.error, b.fresh.error, a.fresh.error],
];
if (run.viewport.width >= 1024) {
  checks.push(['Closed sidebar opens after error on wide screen', b.errorState.sidebar === 'closed' && a.errorState.sidebar === 'open', b.errorState.sidebar, a.errorState.sidebar]);
}
results.unexpected = checks.filter((check) => !check[1]).length;
results.verdict = results.unexpected ? 'mixed' : 'reproduced-and-fixed';
let md = `# Sidebar error indicator: ${v.slug}\n\n`;
md += `DRAFT: ${results.when}; ${environment.browser} ${environment.browserVersion}, ${run.viewport.width}x${run.viewport.height}, ${environment.os}.\n\n`;
md += `Both sides submitted the same invalid URL alias using Playwright input. Core Before: \`${results.commits.before}\`; After: \`${results.commits.after}\` plus the recorded MR patch.\n\n`;
md += '| Check | Before | After | Result |\n|---|---|---|---|\n';
for (const [label, passed, before, after] of checks) {
  md += `| ${label} | ${before} | ${after} | ${passed ? 'as expected' : 'not as expected'} |\n`;
}
md += `\n## Toggle accessibility snapshots after submission\n\nBefore:\n\n\`\`\`yaml\n${b.aria}\n\`\`\`\n\nAfter:\n\n\`\`\`yaml\n${a.aria}\n\`\`\`\n\n`;
md += `axe violation counts: Before ${b.axe.total}, After ${a.axe.total}. Rule details are in results.json. Screenshots: before-error.png and after-error.png.\n\n`;
md += contextMarkdown(results) + ajaxMarkdown(results) + speechMarkdown(results);
md += '\nAutomated evidence does not replace a human keyboard or screen-reader review.\n';
console.log(`Report: ${writeRun(run, results, md)}/SUMMARY.md`);
process.exit(results.unexpected ? 2 : 0);
