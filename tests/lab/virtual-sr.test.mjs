// Tests for tools/playwright/lib/virtual-sr.mjs (the Guidepup virtual screen reader in lab runs) and its section in scripts/coverage.mjs.
// The pure helpers and coverage need nothing installed. The browser test needs tools/playwright's packages and a Chromium; without
// them it is skipped and says so. Run: node --test tests/lab/virtual-sr.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { labRoot } from '../../tools/compare/lib.mjs';
import { srDiff, srMarkdown, srSnapshot } from '../../tools/playwright/lib/virtual-sr.mjs';
import { srSummary } from '../../tools/playwright/lib/step-log.mjs';
import { runProblems } from '../../tools/playwright/lib/run-schema.mjs';

const nid = '99000021';
const issueDir = path.join(labRoot, 'reports/issues', nid);
after(() => fs.rmSync(issueDir, { recursive: true, force: true }));
const snap = (label, phrases, extra = {}) => ({ label, selector: '.part', reader: '@guidepup/virtual-screen-reader 0.0.0', found: true, complete: true, phrases, ...extra });

test('srDiff aligns Before and After on what they share and marks the rest', () => {
  assert.deepEqual(srDiff(['a', 'b', 'c'], ['a', 'x', 'b', 'c', 'd']).map((r) => r.op), ['same', 'after', 'same', 'same', 'after']);
  assert.deepEqual(srDiff(['a', 'b'], ['a']).map((r) => r.op), ['same', 'before']);
  assert.deepEqual(srDiff([], []), []);
});

test('srMarkdown pairs a replaced item as changed, lists additions, escapes pipes, and says when a side found nothing', () => {
  const md = srMarkdown([snap('Form', ['form', 'textbox, Alt, value', 'button | Save']), snap('Gone', [], { found: false })],
    [snap('Form', ['form', 'textbox, Alt', 'value', 'button | Save']), snap('Gone', ['x'])]);
  assert.match(md, /^## What the virtual screen reader reads$/m);
  assert.match(md, /\| Form \| `\.part` \| 3 items \| 4 items \| \*\*Differs\*\* \|/);
  assert.match(md, /\| textbox, Alt, value \| textbox, Alt \| \*\*changed\*\* \|/);
  assert.match(md, /\| {2}\| value \| \*\*After only\*\* \|/);
  assert.match(md, /\| button \\\| Save \| button \\\| Save \| same \|/);
  assert.match(md, /Not compared: Before selector matched nothing, After 1 item\./);
  assert.match(md, /not\*\* VoiceOver or NVDA/);
  assert.match(srMarkdown([], []), /No snapshot was taken in this run\./);
});

test('measurements an evaluator keeps in sides.<side>.steps as an object are not a step log', () => {
  const sides = { before: { steps: { initial: {} } }, after: { steps: { initial: {} } } };
  assert.equal(srSummary({ sides }), null);
});

test('srSummary counts the parts and steps that differ, and is null when a run took no reading', () => {
  assert.equal(srSummary({ sides: { before: { screenReader: [] }, after: { screenReader: [] } } }), null);
  assert.equal(srSummary({ sides: { before: {}, after: {} } }), null);
  const s = srSummary({ sides: { before: { screenReader: [snap('A', ['1']), snap('B', ['2'])] }, after: { screenReader: [snap('A', ['1']), snap('B', ['3'])] } } });
  assert.deepEqual(s, { parts: ['A', 'B'], differ: 1, steps: 0, stepsDiffer: 0 });
  const st = (id, phrases) => ({ id, text: `do ${id}`, phrases, announced: [], focus: null, found: true, complete: true });
  assert.deepEqual(srSummary({ sides: { before: { steps: [st('1', ['a']), st('2', ['b'])] }, after: { steps: [st('1', ['a']), st('2', ['c'])] } } }), { parts: [], differ: 0, steps: 2, stepsDiffer: 1 });
});

test('run schema accepts runs without readings and refuses a malformed screenReader list', () => {
  const side = (x = {}) => ({ site: { php: '8.5' }, pages: [{ theme: 't' }], ajax: [], speech: {}, ...x });
  const r = (b, a) => ({ variant: 'v', issue: '1', when: 'w', environment: {}, commits: {}, verdict: 'mixed', unexpected: 0, sides: { before: b, after: a } });
  assert.deepEqual(runProblems(r(side(), side({ screenReader: [snap('A', ['1'])] }))), []);
  assert.deepEqual(runProblems(r(side({ screenReader: [{ label: 'A' }] }), side())), ['sides.before.screenReader must be a list of { label, phrases }']);
});

test('coverage shows NOT TESTED and a gap without a reading, then lists evaluate-run, screenreader.mjs and older readings', () => {
  const w = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o)); };
  const env = { browser: 'chromium', colorScheme: 'light', forcedColors: false, viewport: { width: 480, height: 900 }, browserVersion: '1' };
  const side = (sr) => ({ pages: [{ theme: 'claro' }], ...(sr ? { screenReader: sr } : {}) });
  w(path.join(issueDir, 'playwright/run1/results.json'), { variant: 'zz-pinned', when: '2026-10-10T10:00:00Z', environment: env, verdict: 'reproduced-and-fixed', unexpected: 0, commits: { after: 'abc 2026-10-01' }, sides: { before: side([]), after: side([]) } });
  const cov = () => { const r = spawnSync('node', ['scripts/coverage.mjs', nid], { cwd: labRoot, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return { out: r.stdout, md: fs.readFileSync(path.join(issueDir, 'COVERAGE.md'), 'utf8') }; };

  let c = cov();
  assert.match(c.md, /^## Gaps: \d+ automated environments? NOT TESTED, and no virtual screen-reader reading$/m);
  assert.match(c.md, /^- Virtual screen reader \(Guidepup\): NOT TESTED \(see below\)$/m);
  assert.match(c.md, /^## Virtual screen reader \(Guidepup\)\n[\s\S]*?\*\*NOT TESTED\.\*\* No virtual screen-reader reading/m);
  assert.match(c.out, /virtual screen reader: NOT TESTED/);

  w(path.join(issueDir, 'playwright/run2/results.json'), { variant: 'zz-pinned', when: '2026-10-11T10:00:00Z', environment: env, verdict: 'reproduced-and-fixed', unexpected: 0, commits: { after: 'abc 2026-10-01' }, sides: { before: side([snap('Form', ['a'])]), after: side([snap('Form', ['b'])]) } });
  w(path.join(issueDir, 'screenreader/2026-10-12T10-00-00-000Z-chromium-light-480x900/results.json'), { kind: 'screen-reader', variant: 'zz-pinned', when: '2026-10-12T10:00:00Z', environment: env, sides: { before: side([snap('Button', ['x'])]), after: side([snap('Button', ['x'])]) } });
  w(path.join(issueDir, 'screenreader/2026-10-01T10-03-37-656Z/results.json'), { before: { atField: 'x', log: [] }, after: { atField: 'x', log: [] } });
  c = cov();
  assert.doesNotMatch(c.md, /no virtual screen-reader reading|Virtual screen reader \(Guidepup\): NOT TESTED/);
  assert.match(c.md, /No reading has a step-by-step log of the Steps to Reproduce yet: wrap the evaluator's steps in `rec\.step\(\)`/);
  assert.match(c.md, /\| 2026-10-12 \| zz-pinned \| chromium · light · 480px wide \| Button \| same on both sides \(1 part\) \| \[summary\]\(screenreader\/2026-10-12T10-00-00-000Z-chromium-light-480x900\/SUMMARY\.md\)/);
  assert.match(c.md, /\| 2026-10-11 \| zz-pinned \| chromium · light · 480px wide \| Form \| \*\*1 of 1 part differs\*\* \| \[summary\]\(playwright\/run2\/SUMMARY\.md\)/);
  assert.match(c.md, /\| 2026-10-01 \| not recorded \| not recorded \| {2}\| older format: read its summary \| \[summary\]\(screenreader\/2026-10-01T10-03-37-656Z\/SUMMARY\.md\) \(record: none\) \|/);
  assert.match(c.out, /virtual screen reader: 3 readings/);

  const st = (id, phrases) => ({ id, text: `do ${id}`, phrases, announced: [], focus: null, found: true, complete: true });
  w(path.join(issueDir, 'playwright/run3/results.json'), { variant: 'zz-pinned', when: '2026-10-13T10:00:00Z', environment: env, verdict: 'reproduced-and-fixed', unexpected: 0, commits: { after: 'abc 2026-10-01' }, sides: { before: { ...side(), steps: [st('1', ['a']), st('2', ['b'])] }, after: { ...side(), steps: [st('1', ['a']), st('2', ['c'])] } } });
  c = cov();
  assert.match(c.md, /\| 2026-10-13 \| zz-pinned \| chromium · light · 480px wide \| Steps to Reproduce \(2 steps\) \| \*\*1 of 2 steps differs\*\* \| \[step log\]\(playwright\/run3\/STEPS\.md\)/);
  assert.doesNotMatch(c.md, /No reading has a step-by-step log/);
});

// ---- in a real browser (skipped without tools/playwright's packages or a Chromium)
async function chromiumOrReason() {
  let mod;
  try { mod = await import(pathToFileURL(createRequire(path.join(labRoot, 'tools/playwright/package.json')).resolve('@playwright/test'))); } catch { return { reason: 'tools/playwright packages not installed (cd tools/playwright && npm install)' }; }
  const chromium = mod.chromium || mod.default?.chromium;
  for (const opts of [{}, process.env.LAB_CHROMIUM ? { executablePath: process.env.LAB_CHROMIUM } : null, fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : null].filter(Boolean)) {
    try { return { browser: await chromium.launch(opts) }; } catch { /* next */ }
  }
  return { reason: 'no Chromium could be launched (npx playwright install chromium, or set LAB_CHROMIUM)' };
}

test('srSnapshot in Chromium: CSS-hidden content is skipped, names from outside the part resolve, typed values are read, passwords are not copied', async (t) => {
  const { browser, reason } = await chromiumOrReason();
  if (!browser) { t.skip(reason); return; }
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html lang="en"><head><style>.gone{display:none}.vh{position:absolute;clip:rect(0 0 0 0)}</style></head><body>
      <label for="alt">Text alternative</label><p id="help">Describe the image</p>
      <form class="part" aria-label="Alt form"><textarea id="alt" aria-describedby="help"></textarea><span class="gone">Hidden by CSS</span>
      <span class="vh">Read but not seen</span><input type="password" id="pw" aria-label="Secret"><button type="button" style="visibility:hidden">Ghost</button>
      <input type="checkbox" id="deco" aria-label="Decorative"><button type="button">Save</button></form></body></html>`);
    await page.fill('#alt', 'Typed alternative text');
    await page.check('#deco');
    await page.fill('#pw', 'not-for-the-report');
    const s = await srSnapshot(page, '.part', { label: 'Alt form' });
    assert.equal(s.found, true); assert.equal(s.complete, true); assert.match(s.reader, /^@guidepup\/virtual-screen-reader \d/);
    const text = s.phrases.join('\n');
    assert.match(text, /textbox, Text alternative, Describe the image/);
    assert.match(text, /Typed alternative text/);
    assert.match(text, /Read but not seen/);
    assert.match(text, /button, Save/);
    assert.doesNotMatch(text, /Hidden by CSS|Ghost|not-for-the-report/);
    assert.equal(s.phrases[0], 'form, Alt form');
    assert.equal(s.focus, 'Secret', 'the focus is the last field filled; a password field has no ARIA role');
    assert.match(text, /^checkbox, Decorative, checked$/m, 'native inputs get their own role, not "textbox"');
    assert.equal(s.region, '.part');
    assert.equal(s.phrases.filter((p) => p === s.phrases[0]).length, 1, 'reading stops when it comes back to the start');
    const none = await srSnapshot(page, '.missing', { label: 'Nothing' });
    assert.deepEqual([none.found, none.phrases], [false, []]);
    assert.equal(await page.inputValue('#alt'), 'Typed alternative text', 'the live page is not changed');
  } finally { await browser.close(); }
});
