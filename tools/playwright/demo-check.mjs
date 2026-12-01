// Browser check for a published issue demonstration (docs/ISSUE-DEMOS.md).
//   node tools/playwright/demo-check.mjs <nid>
// Loads reports/issues/<nid>/demo/ from the filesystem (no server, no network) and checks:
//   - the landmark count and name on the Before, After and native-section pages;
//   - that the message groups keep their live roles and that no live region is nested;
//   - that the three examples render the same message styling;
//   - the JavaScript lifecycle: no empty landmark, one landmark while messages exist,
//     removal with the last message, no focus movement;
//   - that the experimental announcement page fires nothing on load.
// Exit 0 when every check passes. This is structural evidence, not a screen-reader test.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const labRoot = path.resolve(here, '../..');
const nid = process.argv[2];
if (!nid) {
  console.error('usage: node tools/playwright/demo-check.mjs <nid>');
  process.exit(2);
}
const dir = path.join(labRoot, 'reports/issues', nid, 'demo');
if (!fs.existsSync(path.join(dir, 'index.html'))) {
  console.error(`No demo: ${path.relative(labRoot, dir)}/index.html`);
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const url = (file) => pathToFileURL(path.join(dir, file)).href;
const region = (page) => page.getByRole('region', { name: 'System messages' });
const liveRoles = (page) => page.locator('.messages').evaluateAll((els) => els.map((el) => el.getAttribute('role')));

const browser = await chromium.launch();
const page = await browser.newPage();
const external = [];
page.on('request', (request) => {
  if (!request.url().startsWith('file:')) external.push(request.url());
});

try {
  // ---- Before ----
  await page.goto(url('before.html'));
  check('before: no "System messages" landmark', (await region(page).count()) === 0);
  check(
    'before: message roles are status, alert, alert',
    JSON.stringify(await liveRoles(page)) === JSON.stringify(['status', 'alert', 'alert']),
    JSON.stringify(await liveRoles(page)),
  );
  const beforeStyle = await page.locator('.messages--status').evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.fontSize, s.paddingTop, s.paddingLeft, s.borderLeftWidth, s.backgroundColor, s.color].join('|');
  });

  // ---- After ----
  await page.goto(url('after.html'));
  check('after: exactly one "System messages" landmark', (await region(page).count()) === 1);
  check('after: region is a div with the expected attributes', await region(page).evaluate((el) => el.tagName === 'DIV' && el.getAttribute('aria-label') === 'System messages'));
  check('after: region is not a live region', await region(page).evaluate((el) => !el.hasAttribute('aria-live') && !['status', 'alert', 'log'].includes(el.getAttribute('role'))));
  check('after: three message groups inside the region', (await region(page).locator('.messages').count()) === 3);
  check('after: message roles unchanged', JSON.stringify(await liveRoles(page)) === JSON.stringify(['status', 'alert', 'alert']));
  check('after: no nested live regions', await page.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].every((el) => !el.parentElement.closest('[role="status"], [role="alert"], [aria-live]'))));
  const afterStyle = await page.locator('.messages--status').evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.fontSize, s.paddingTop, s.paddingLeft, s.borderLeftWidth, s.backgroundColor, s.color].join('|');
  });

  // ---- Native section ----
  await page.goto(url('native.html'));
  check('native: exactly one "System messages" landmark', (await region(page).count()) === 1);
  check('native: landmark is a section element', await region(page).evaluate((el) => el.tagName === 'SECTION'));
  check('native: no nested live regions', await page.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].every((el) => !el.parentElement.closest('[role="status"], [role="alert"], [aria-live]'))));
  const nativeStyle = await page.locator('.messages--status').evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.fontSize, s.paddingTop, s.paddingLeft, s.borderLeftWidth, s.backgroundColor, s.color].join('|');
  });
  check('visual parity: same message styling in before, after and native', beforeStyle === afterStyle && afterStyle === nativeStyle, beforeStyle);

  // ---- Index: nothing announced on load ----
  await page.goto(url('index.html'));
  check('index: no "System messages" landmark', (await region(page).count()) === 0);
  check('index: experimental live region is empty on load', (await page.locator('#future-live').textContent()).trim() === '');

  // ---- JavaScript lifecycle ----
  await page.goto(url('interactive.html'));
  check('interactive: no landmark before the first message', (await region(page).count()) === 0);

  const press = async (id) => {
    await page.locator(`#${id}`).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(30);
    return page.evaluate(() => document.activeElement && document.activeElement.id);
  };

  let focused = await press('add-status');
  check('interactive: status button keeps focus', focused === 'add-status', focused);
  check('interactive: one landmark after the first message', (await region(page).count()) === 1);
  check('interactive: first message has role=status', (await region(page).locator('.messages').first().getAttribute('role')) === 'status');

  focused = await press('add-warning');
  check('interactive: warning button keeps focus', focused === 'add-warning', focused);
  focused = await press('add-error');
  check('interactive: error button keeps focus', focused === 'add-error', focused);
  check('interactive: still one landmark with three messages', (await region(page).count()) === 1 && (await region(page).locator('.messages').count()) === 3);
  check('interactive: roles are status, alert, alert', JSON.stringify(await liveRoles(page)) === JSON.stringify(['status', 'alert', 'alert']));
  check('interactive: landmark is not a live region', await region(page).evaluate((el) => !el.hasAttribute('aria-live') && el.getAttribute('role') === 'region'));
  check('interactive: no nested live regions', await page.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].every((el) => !el.parentElement.closest('[role="status"], [role="alert"], [aria-live]'))));

  focused = await press('remove-last');
  check('interactive: remove button keeps focus', focused === 'remove-last', focused);
  check('interactive: landmark remains after one removal', (await region(page).count()) === 1 && (await region(page).locator('.messages').count()) === 2);

  await press('remove-last');
  await press('remove-last');
  check('interactive: landmark removed with the last message', (await region(page).count()) === 0);

  await press('add-error');
  check('interactive: landmark returns for a new message', (await region(page).count()) === 1);
  await press('clear-all');
  check('interactive: clear removes every message and the landmark', (await region(page).count()) === 0 && (await page.locator('.messages').count()) === 0);

  // ---- Experimental announcement is user-triggered only ----
  await page.goto(url('index.html'));
  await page.locator('#future-announce').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('future-live').textContent.trim() !== '');
  check('index: experimental announcement appears only after the button', (await page.locator('#future-live').textContent()).includes('System messages are available'));

  check('no external requests', external.length === 0, external.slice(0, 3).join(', '));
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
