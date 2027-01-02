// Steps to Reproduce with the Guidepup virtual screen reader, Before and After, for any variant that needs only page loads and clicks.
//   node tools/playwright/screenreader.mjs <slug> --path=<page> --selector=<css> [--click=<css>]... [--wait=<css>]
//        [--browser=chromium|firefox|webkit] [--scheme=light|dark] [--forced-colors] [--viewport=WxH] [--out=<dir>]
// Each side: log in; step 1 opens --path; one step per --click, in order (real clicks); before the last reading it waits for --wait
// (default: the selector). After every step it records focus, announcements and what the reader reads for --selector.
// Writes reports/issues/<nid>/screenreader/<stamp>-<envTag>/: STEPS.md, steps-before.log, steps-after.log, steps.diff, results.json,
// SUMMARY.md; scripts/coverage.mjs lists it. Options take `=`: a value after a space would be read as the slug.
// For steps that type or upload, use rec.step() in the issue's evaluate-<nid>.mjs instead (evaluate-3419891.mjs does).
// Synthetic: names, roles, states, values and descriptions. Not VoiceOver or NVDA.
import fs from 'node:fs';
import path from 'node:path';
import { runArgs, launch, openSide, baseResults, contextMarkdown, stepsOverview } from './lib/lab-run.mjs';
import { srSummary, writeSteps } from './lib/step-log.mjs';
import { labRoot } from '../compare/lib.mjs';

const argv = process.argv.slice(2);
const opts = (n) => argv.filter((a) => a.startsWith(`--${n}=`)).map((a) => a.slice(n.length + 3));
const [pagePath] = opts('path'), [selector] = opts('selector'), clicks = opts('click');
const waitFor = opts('wait')[0] || selector;
if (!argv.some((a) => !a.startsWith('-')) || !pagePath || !selector) {
  console.error('usage: node tools/playwright/screenreader.mjs <slug> --path=<page> --selector=<css> [--click=<css>]... [--wait=<css>]');
  process.exit(2);
}

const run = runArgs({ dir: 'screenreader' });
const { v, out } = run;

async function readSide(side) {
  const { page, base, rec } = await openSide(run, side);
  const last = clicks.length + 1;
  const settle = async (p, n) => { await p.waitForLoadState('networkidle'); if (n === last) await p.locator(waitFor).first().waitFor({ state: 'attached', timeout: 10000 }).catch(() => {}); };
  await rec.step('1', `Open ${pagePath}`, async (p) => { await p.goto(base + pagePath, { waitUntil: 'networkidle' }); await settle(p, 1); }, { read: selector });
  for (const [i, c] of clicks.entries()) await rec.step(String(i + 2), `Click ${c}`, async (p) => { await p.locator(c).first().click(); await settle(p, i + 2); }, { read: selector });
  return rec.close(out);
}

const { browser, environment } = await launch(run);
run.browser = browser;
const results = { kind: 'screen-reader', ...baseResults(run, environment), path: pagePath, selector, clicks };
try {
  for (const side of ['before', 'after']) { console.log(`reading ${side} (${v[side].env}) ...`); results.sides[side] = await readSide(side); }
} finally { await browser.close(); }

const sum = srSummary(results);
results.differ = sum ? sum.stepsDiffer : 0;
writeSteps(out, results);
let md = `# Virtual screen reader: #${v.issue} (${v.slug})\n\n`;
md += `Run ${results.when}. Core Before \`${results.commits.before}\`, After \`${results.commits.after}\`${results.patches.length ? ` plus \`${results.patches.map((p) => p.split('/').pop()).join('`, `')}\`` : ''}. `;
md += `${environment.browser} ${environment.browserVersion}, ${environment.colorScheme}${environment.forcedColors ? ', forced colours' : ''}, ${run.viewport.width}x${run.viewport.height}, ${environment.os}. `;
md += `Page \`${pagePath}\`${clicks.length ? `, then clicked ${clicks.map((c) => `\`${c}\``).join(', ')}` : ''}; read \`${selector}\` after each step. Tool: tools/playwright/screenreader.mjs.\n\n`;
md += `## Steps, Before and After\n\nDetails in [STEPS.md](STEPS.md); full logs \`steps-before.log\`, \`steps-after.log\`; unified diff \`steps.diff\`.\n\n${stepsOverview(results)}\n`;
md += contextMarkdown(results);
md += `Limits: one part of one page, read from a copy (no shadow DOM, iframes or CSS generated content). A DRAFT until a person has reviewed it.\n`;
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
fs.writeFileSync(path.join(out, 'SUMMARY.md'), md);
const notFound = ['before', 'after'].filter((s) => !results.sides[s].steps.some((x) => x.found));
console.log(`${path.relative(labRoot, out)}/STEPS.md`);
console.log(notFound.length ? `selector matched nothing on: ${notFound.join(', ')}` : results.differ ? `DIFFERENT: ${results.differ} step(s) differ` : 'SAME: every step reads the same on both sides');
process.exit(notFound.length ? 1 : 0);
