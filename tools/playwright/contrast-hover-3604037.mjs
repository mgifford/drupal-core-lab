// Attribute the hover text contrast findings of the November 17 #3604037 evaluation.
//   node tools/playwright/contrast-hover-3604037.mjs [slug]
// The November 17 run reported about 4.17:1 for hovered text on marked groups and left the cause open. This measures, on the
// same page of the same site, a summary that contains an error and a summary that does not. The unmarked summary has the
// same markup and CSS as unmodified core, so if both ratios agree, the hover colours are pre-existing styling rather than
// something this change introduces. Nothing is changed in either checkout; no CSS is rewritten in the browser.
// Output: reports/issues/<nid>/playwright/<stamp>-hover-contrast/{SUMMARY.md,results.json}
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { labRoot, variants, envInfo, loginPath } from '../compare/lib.mjs';

const slug = process.argv.slice(2).find((a) => !a.startsWith('--')) || '3604037-review-fixes';
const v = variants().find((x) => x.slug === slug);
if (!v) { console.error(`variant ${slug} not found`); process.exit(2); }
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const out = path.join(labRoot, 'reports/issues', v.issue, 'hover-contrast', stamp);
fs.mkdirSync(out, { recursive: true });
const host = (env) => envInfo(env).hosts.slice().sort((a, b) => a.length - b.length)[0];

// Same colour maths as evaluate-3604037.mjs: composite semi-transparent backgrounds over the first opaque one.
const measure = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const bgBehind = (el) => { const layers = []; let base = [255, 255, 255, 1];
    for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0.95) { base = c; break; } if (c[3] > 0) layers.push(c); }
    return layers.reduceRight((under, c) => [0, 1, 2].map((i) => Math.round(c[i] * c[3] + under[i] * (1 - c[3]))).concat(1), base); };
  const hex = (c) => '#' + c.slice(0, 3).map((x) => x.toString(16).padStart(2, '0')).join('');
  const read = (sel) => {
    const s = document.querySelector(sel);
    if (!s) return null;
    const cs = getComputedStyle(s);
    const bg = bgBehind(s);
    const fg = rgba(cs.color);
    return { label: s.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), color: hex(fg), background: hex(bg), ratio: Math.round(ratio(fg, bg) * 100) / 100, hovered: s.matches(':hover'), dark: document.documentElement.classList.contains('dark-mode') };
  };
  return { errorSummary: read('details.details.error > .details__summary'), plainSummary: read('details.details:not(.error) > .details__summary') };
};

async function run(side, env, scheme) {
  const base = `https://${host(env)}`;
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP *.ddev.site 127.0.0.1'] });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 }, colorScheme: scheme, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const result = { side, env, scheme, when: new Date().toISOString() };
  try {
    await page.goto(base + loginPath(env));
    // The sidebar sections on the Article form are accordion-style details, the same case as November 17.
    await page.goto(`${base}/node/add/article`);
    await page.waitForFunction(() => document.querySelectorAll('details.details').length > 1);
    const alias = page.locator('details.details:has([name="path[0][alias]"]) > summary').first();
    await alias.click();
    await page.locator('[name="path[0][alias]"]').fill('no-slash');
    await alias.click();
    await page.locator('#edit-submit, [data-drupal-selector="edit-submit"]').first().click();
    await page.waitForFunction(() => !!document.querySelector('details.details[data-child-error-count]'), undefined, { timeout: 60000 });
    if (scheme === 'dark') await page.evaluate(() => document.documentElement.classList.add('dark-mode'));
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());

    // A summary that contains an error, hovered.
    await page.locator('details.details.error > .details__summary').first().hover();
    await page.waitForTimeout(400);   // the theme transitions the colour; measure the settled state
    result.hoverErrorSummary = await page.evaluate(measure);
    await page.screenshot({ path: path.join(out, `hover-error-summary-${side}-${scheme}.png`) });

    // A summary without an error, hovered: identical to what unmodified core renders.
    const plain = page.locator('details.details:not(.error) > .details__summary').first();
    // Open the plain section too, so both summaries are in the same open state. The error section opens itself on validation.
    const plainDetails = page.locator('details.details:not(.error)').first();
    if (!(await plainDetails.evaluate((d) => d.hasAttribute('open')))) await plain.click();
    await page.waitForTimeout(400);
    await plain.hover();
    await page.waitForTimeout(400);
    result.hoverPlainSummary = await page.evaluate(measure);
    await page.screenshot({ path: path.join(out, `hover-plain-summary-${side}-${scheme}.png`) });
  } catch (e) {
    result.error = String(e.message).split('\n')[0];
  }
  await browser.close();
  return result;
}

const results = { variant: slug, issue: v.issue, core: v.core || null, before: v.before.env, after: v.after.env, when: new Date().toISOString(), runs: [] };
for (const scheme of ['light', 'dark']) {
  for (const side of ['before', 'after']) results.runs.push(await run(side, v[side].env, scheme));
}
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));

const cell = (r) => (r ? `${r.ratio}:1 (${r.color} on ${r.background})` : 'not found');
let md = `# #3604037 hover contrast attribution (${slug})\n\nRun ${results.when}. Before \`${v.before.env}\`, After \`${v.after.env}\`.\n\n`;
md += `Each row hovers a summary on the Article form. The plain summary has no error, so its markup and CSS are what unmodified core renders; the error summary is the case the November 17 run measured.\n\n`;
md += `| Side | Colour mode | Error summary (hover) | Plain summary (hover) | Same? |\n|---|---|---|---|---|\n`;
for (const r of results.runs) {
  if (r.error) { md += `| ${r.side} | ${r.scheme} | could not measure: ${r.error} | | |\n`; continue; }
  const e = r.hoverErrorSummary?.errorSummary, p = r.hoverPlainSummary?.plainSummary;
  md += `| ${r.side} | ${r.scheme} | ${cell(e)} | ${cell(p)} | ${e && p && e.ratio === p.ratio ? 'yes' : 'no'} |\n`;
}
md += `\nA matching ratio means the hover text colour and background come from the same pre-existing declarations in both cases, so the finding is not introduced by the change under test.\n\n`;
md += `Screenshots: \`hover-error-summary-<side>-<scheme>.png\`, \`hover-plain-summary-<side>-<scheme>.png\`.\n\nGenerated with the help of an LLM.\n`;
fs.writeFileSync(path.join(out, 'SUMMARY.md'), md);
console.log(path.relative(labRoot, out) + '/SUMMARY.md');
