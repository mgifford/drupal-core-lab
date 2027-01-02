// Tests for tools/playwright/lib/step-log.mjs: Steps to Reproduce logged on both sides (focus, announcements, virtual screen-reader
// reading), compared, and written as two logs, a unified diff and STEPS.md. The pure parts need nothing installed; the browser test
// needs tools/playwright's packages and a Chromium, and is skipped without them. Run: node --test tests/lab/step-log.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { labRoot } from '../../tools/compare/lib.mjs';
import { mask, compareStep, pairSteps, stepLog, unifiedDiff, stepsMarkdown, stepsOverview, writeSteps, stepper } from '../../tools/playwright/lib/step-log.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'step-log-test-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const st = (id, phrases, extra = {}) => ({ id, text: `Step text ${id}`, path: '/node/add', focus: null, announced: [], region: 'main', found: true, complete: true, phrases, reader: '@guidepup/virtual-screen-reader 0.0.0', ...extra });
const results = (b, a) => ({ issue: '1', variant: 'x-pinned', when: '2026-10-16T00:00:00Z', patches: ['p/fix.patch'], commits: { before: 'abc', after: 'abc' },
  environment: { browser: 'chromium', browserVersion: '1', colorScheme: 'light', viewport: { width: 1280, height: 900 }, os: 'linux' },
  sides: { before: { env: 'baseline-1', commit: 'abc 2026-10-01', steps: b }, after: { env: 'issue-1', commit: 'abc 2026-10-01', steps: a } } });

test('mask hides dates and times, so two runs minutes apart compare equal', () => {
  assert.equal(mask('Authored on 2026-10-16 11:42:07 or 10/16/2026 at 3:05 PM'), 'Authored on <date> <time> or <date> at <time>');
  assert.equal(mask('version 4.11.3 and 16 items'), 'version 4.11.3 and 16 items');
  assert.equal(compareStep(st('1', ['textbox, Date, 2026-10-16', 'Time 11:42:07']), st('1', ['textbox, Date, 2026-10-16', 'Time 11:47:31'])).same, true);
});

test('compareStep tells reading, focus and announcement differences apart, and a step missing on one side', () => {
  let c = compareStep(st('4', ['form', 'textbox, Alt, x']), st('4', ['form', 'textbox, Alt', 'x']));
  assert.deepEqual([c.reading, c.focus, c.announced, c.same], [false, true, true, false]);
  c = compareStep(st('4', ['a'], { focus: 'button, Save' }), st('4', ['a'], { focus: 'textbox, Alt' }));
  assert.deepEqual([c.reading, c.focus, c.same], [true, false, false]);
  c = compareStep(st('4', ['a'], { announced: [{ source: 'Drupal.announce', politeness: 'polite', text: 'Saved' }] }), st('4', ['a']));
  assert.deepEqual([c.announced, c.same], [false, false]);
  assert.equal(compareStep(st('4', ['a'], { error: 'Timeout' }), st('4', ['a'])).same, false, 'a step that did not complete is never the same');
  const p = pairSteps([st('1', ['a']), st('2', ['b'])], [st('1', ['a'])]);
  assert.deepEqual(p.map((x) => [x.id, !!x.b, !!x.a, x.cmp.same]), [['1', true, true, true], ['2', true, false, false]]);
});

test('the logs are one item per line, with no timestamps or numbering that would shift the diff', () => {
  const log = stepLog(results([st('2', ['main', 'Created 2026-10-16'], { focus: 'textbox, Title', announced: [{ source: 'live region role=status', politeness: 'polite', text: 'Saved at 11:02', loading: true }] })], []), 'before');
  assert.match(log, /^# Steps to Reproduce, Before: #1 \(x-pinned\)\n# Before environment baseline-1, core abc 2026-10-01\n/);
  assert.match(log, /\nStep 2\. Step text 2\n {2}Page: \/node\/add\n {2}Focus: textbox, Title\n {2}Announced:\n {4}live region role=status \(polite\), while loading: Saved at <time>\n {2}Read main: 2 items\n {4}main\n {4}Created <date>\n/);
  assert.match(stepLog(results([], []), 'after'), /^# After environment issue-1, core abc 2026-10-01, plus fix\.patch$/m);
});

test('unifiedDiff is what patch accepts: applying it to Before gives After', () => {
  const a = Array.from({ length: 30 }, (_, i) => `line ${i}`), b = [...a];
  b.splice(3, 1, 'line 3 changed'); b.splice(20, 0, 'inserted'); b.pop(); b.unshift('new first');
  const d = unifiedDiff(a, b, { from: 'a.txt', to: 'b.txt' });
  assert.match(d, /^--- a\.txt\n\+\+\+ b\.txt\n@@ -1,7 \+1,8 @@\n\+new first\n line 0\n/);
  assert.equal(unifiedDiff(a, a), '');
  fs.writeFileSync(path.join(tmp, 'a.txt'), a.join('\n') + '\n'); fs.writeFileSync(path.join(tmp, 'd.diff'), d);
  const r = spawnSync('patch', ['-s', '-o', path.join(tmp, 'out.txt'), path.join(tmp, 'a.txt'), path.join(tmp, 'd.diff')], { encoding: 'utf8' });
  if (r.error) return;   // no patch(1) on this machine: the header check above still ran
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.equal(fs.readFileSync(path.join(tmp, 'out.txt'), 'utf8'), b.join('\n') + '\n');
});

test('STEPS.md: an overview, then each step with only the changes and the unchanged items folded', () => {
  const same = Array.from({ length: 10 }, (_, i) => `item ${i}`);
  const r = results([st('2', same), st('4', ['form', ...same, 'textbox, Alt, long text', 'button, Save'])],
    [st('2', same), st('4', ['form', ...same, 'textbox, Alt', 'long text', 'end of textbox, Alt', 'button, Save'])]);
  const md = stepsMarkdown(r);
  assert.match(md, /^# Steps to Reproduce, Before and After: #1 \(x-pinned\)$/m);
  assert.match(md, /\| 2 \| Step text 2 \| same \| same \(none\) \| same, 10 items \| Same \|/);
  assert.match(md, /\| 4 \| Step text 4 \| same \| same \(none\) \| \*\*13 items → 15 items\*\*: 1 changed, 2 After only \| \*\*Differs\*\* \|/);
  assert.match(md, /\*\*1 of 2 steps differ\.\*\*/);
  assert.match(md, /The 10 items read are the same on both sides \(listed in the logs\)\./);
  assert.match(md, /\| _10 items the same_ \| \| \|\n\| same \| item 9 \| item 9 \|\n\| \*\*changed\*\* \| textbox, Alt, long text \| textbox, Alt \|\n| \*\*After only\*\* \| {1,2}\| long text \|\n\| \*\*After only\*\* \| {1,2}\| end of textbox, Alt \|\n\| same \| button, Save \| button, Save \|/);
  assert.match(md, /\[steps\.diff\]\(steps\.diff\)/);
  assert.equal(stepsOverview(results([], [])), '');
  const files = writeSteps(tmp, r);
  assert.deepEqual(files, ['STEPS.md', 'steps-before.log', 'steps-after.log', 'steps.diff']);
  assert.match(fs.readFileSync(path.join(tmp, 'steps.diff'), 'utf8'), /^--- steps-before\.log\n\+\+\+ steps-after\.log\n[\s\S]*\n-# Before environment baseline-1[\s\S]*\n- {4}textbox, Alt, long text\n\+ {4}textbox, Alt\n\+ {4}long text\n/);
  assert.deepEqual(writeSteps(tmp, results([], [])), []);
});

// ---- in a real browser (skipped without tools/playwright's packages or a Chromium)
async function chromiumOrReason() {
  const req = createRequire(path.join(labRoot, 'tools/playwright/package.json'));
  let mod;
  try { mod = await import(pathToFileURL(req.resolve('@playwright/test'))); } catch { return { reason: 'tools/playwright packages not installed (cd tools/playwright && npm install)' }; }
  const chromium = mod.chromium || mod.default?.chromium;
  for (const opts of [{}, process.env.LAB_CHROMIUM ? { executablePath: process.env.LAB_CHROMIUM } : null, fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : null].filter(Boolean)) {
    try { return { browser: await chromium.launch(opts) }; } catch { /* next */ }
  }
  return { reason: 'no Chromium could be launched (npx playwright install chromium, or set LAB_CHROMIUM)' };
}

// A small stand-in for an alt-text dialog: Before has an input, After a textarea. Opening it announces through Drupal.announce
// and a status region, and moves focus to the field.
const PAGE = (field) => `<!doctype html><html lang="en"><head><title>Add page</title><style>.gone{display:none}</style></head><body>
  <main><h1>Add page</h1><button type="button" id="open">Add image</button><div role="status" id="st"></div>
  <form class="alt gone" aria-label="Image alternative text"><label for="alt">Alternative text</label>${field}<button type="button">Save</button></form></main>
  <script>window.Drupal = { announce() {} };
  document.getElementById('open').addEventListener('click', () => { const f = document.querySelector('form.alt'); f.classList.remove('gone');
    document.getElementById('st').textContent = 'Image added'; Drupal.announce('Alternative text form opened'); document.getElementById('alt').focus(); });</script></body></html>`;

test('stepper in Chromium: each step records focus, announcements and the reading; the two sides compare as expected', async (t) => {
  const { browser, reason } = await chromiumOrReason();
  if (!browser) { t.skip(reason); return; }
  const { RECORDER } = await import('../../tools/playwright/lib/recorder.mjs');
  try {
    const side = async (field) => {
      const ctx = await browser.newContext(); await ctx.addInitScript(RECORDER);
      const page = await ctx.newPage();
      const rec = { speech: { announce: [], live: [] } };
      rec.collect = async () => { const s = await page.evaluate(() => { const x = window.__lab; const out = { announce: x.announce.splice(0), live: x.live.splice(0) }; return out; }); rec.speech.announce.push(...s.announce); rec.speech.live.push(...s.live); };
      const step = stepper(page, rec);
      await step('1', 'Open the page', (p) => p.setContent(PAGE(field)));
      await step('2', 'Click Add image', (p) => p.click('#open'), { read: 'form.alt' });
      await step('3', 'Enter a long alternative text', (p) => p.fill('#alt', 'A long alternative text'), { read: 'form.alt' });
      await assert.rejects(step('4', 'Click something missing', (p) => p.click('#nope', { timeout: 300 })));
      await ctx.close();
      return rec.steps;
    };
    const b = await side('<input id="alt" type="text">'), a = await side('<textarea id="alt"></textarea>');
    assert.deepEqual(b.map((s) => s.id), ['1', '2', '3', '4']);
    assert.equal(b[0].focus, null); assert.match(b[0].region, /^main.* \(around the focus\)$/); assert.match(b[0].phrases.join('\n'), /heading, Add page, level 1/);
    assert.equal(b[1].focus, 'textbox, Alternative text');
    assert.deepEqual(b[1].announced.map((x) => `${x.source}|${x.politeness}|${x.text}`).sort(), ['Drupal.announce|polite|Alternative text form opened', 'live region role=status|polite|Image added']);
    assert.match(b[2].phrases.join('\n'), /textbox, Alternative text, A long alternative text/);
    assert.match(a[2].phrases.join('\n'), /^A long alternative text$/m);
    assert.match(b[3].error, /#nope/);
    const r = results(b, a);
    const p = pairSteps(b, a);
    assert.deepEqual(p.map((x) => x.cmp.same), [true, true, false, false]);
    writeSteps(tmp, r);
    const md = fs.readFileSync(path.join(tmp, 'STEPS.md'), 'utf8');
    // the focused input is announced with its value, the focused textarea without it (Guidepup's model)
    assert.equal(b[2].focus, 'textbox, Alternative text, A long alternative text'); assert.equal(a[2].focus, 'textbox, Alternative text');
    assert.match(md, /\| 3 \| Enter a long alternative text \| \*\*differs\*\* \| same \(none\) \| \*\*4 items → 6 items\*\*: 1 changed, 2 After only \| \*\*Differs\*\* \|/);
    assert.match(md, /\| Did not complete \| .*#nope.* \| .*#nope.* \|/);
  } finally { await browser.close(); }
});
