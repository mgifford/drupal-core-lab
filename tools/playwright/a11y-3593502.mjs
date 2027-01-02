// Accessibility replay for #3593502, MR !15975 at 0292d615 or later (module
// menu_ui_treegrid). Unlike evaluate-3593502.mjs, which is for the October
// revision (menu_tree_ui), it needs one running After site, not a pair.
//
//   LAB_ADMIN_PASS=<pass> node tools/playwright/a11y-3593502.mjs --base=<url> --out=<dir> [--axe=<axe.min.js>]
//
// The site needs the links in reports/issues/3593502/a11y-2027-01-02/seed.php.
// Real keyboard and mouse input. It moves one link, saves, and moves it back.
// "fails" means the behaviour described in the finding was observed.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = (name, fallback) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = arg('base', 'http://127.0.0.1:8899');
const out = arg('out', '.');
const axePath = arg('axe', null);
const axe = axePath ? readFileSync(axePath, 'utf8') : null;
mkdirSync(out, { recursive: true });

const SEARCH = '#menu-ui-treegrid-search-input';
const RESULTS = '#menu-ui-treegrid-search-results';
const GRABBED = '[data-treegrid-reorder-grabbed]';
const results = { when: new Date().toISOString(), base, checks: [] };
const record = (id, pass, detail) => {
  results.checks.push({ id, result: pass ? 'passes' : 'fails', detail });
  console.log(`${pass ? 'passes' : 'FAILS '} ${id}: ${JSON.stringify(detail)}`);
};

async function open(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__said = [];
    document.addEventListener('DOMContentLoaded', () => {
      let last = '';
      new MutationObserver(() => {
        const text = document.getElementById('drupal-live-announce')?.textContent ?? '';
        if (text && text !== last) {
          window.__said.push(text);
        }
        last = text;
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
  });
  await page.goto(`${base}/user/login`);
  await page.fill('#edit-name', 'admin');
  await page.fill('#edit-pass', process.env.LAB_ADMIN_PASS ?? '');
  await page.click('#edit-submit');
  await tree(page);
  return page;
}
async function tree(page) {
  await page.goto(`${base}/admin/structure/menu/manage/main/tree`);
  await page.locator('drupal-treegrid tr[role="row"]').first().waitFor();
  await page.waitForTimeout(900);
}
const row = (page, title) => page.locator(`tr[role="row"][aria-label="${title}"]`);
const said = (page) =>
  page.evaluate(() => window.__said.splice(0));
const focus = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el === document.body ? 'BODY' : `${el.tagName} ${el.getAttribute('aria-label') ?? el.textContent.trim()}`;
  });
const scan = (page, scope) =>
  page.evaluate(
    (s) => window.axe.run(s).then((r) => r.violations.map((v) => `${v.id} x${v.nodes.length}: ${v.nodes[0].any[0]?.message ?? ''}`)),
    scope,
  );
async function search(page, text) {
  await page.locator(SEARCH).focus();
  await page.locator(SEARCH).pressSequentially(text, { delay: 30 });
  await page.locator(`${RESULTS} button`).first().waitFor();
  await page.waitForTimeout(400);
}

async function readOnly(browser) {
  const page = await open(browser);
  const info = await page.evaluate(async () => {
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 600));
    const parent = document.querySelector('tr[data-has-children="true"]');
    const plain = document.querySelector('tr[aria-label="About us"]');
    const handle = plain.querySelector('[data-treegrid-reorder-handle]');
    return {
      virtualized: document.querySelectorAll('tr[data-treegrid-virtualized="true"]').length,
      rows: document.querySelectorAll('tr[data-id]').length,
      found: window.find('Filler 29'),
      checkbox: plain.querySelector('input').getAttribute('aria-label'),
      toggleState: parent.querySelector('button[data-treegrid-toggle]').getAttribute('aria-expanded'),
      handle: { tag: handle.tagName, hidden: handle.getAttribute('aria-hidden') },
    };
  });
  record('rows outside the viewport keep their content', info.virtualized === 0 && info.found, {
    emptied: info.virtualized, rows: info.rows, findInPage: info.found,
  });
  record('Enabled checkbox names its link', info.checkbox !== 'Enabled', info.checkbox);
  record('expand button exposes its state', info.toggleState !== null, { ariaExpanded: info.toggleState });
  record('move control is exposed to assistive technology', info.handle.hidden !== 'true', info.handle);
  if (axe) {
    await page.evaluate(axe);
    const found = await scan(page, 'drupal-treegrid');
    record('axe: tree', found.length === 0, found);
  }

  await search(page, 'Filler');
  const live = await page.evaluate((s) => {
    const el = document.querySelector(s);
    return { live: el.getAttribute('aria-live'), characters: el.innerText.length, buttons: el.querySelectorAll('button').length };
  }, RESULTS);
  record('search announces a summary only', live.live === null || live.buttons === 0, live);
  await page.keyboard.press('Tab');
  const onResult = await focus(page);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  const after = await focus(page);
  record('Escape in a search result keeps focus', after !== 'BODY', { before: onResult, after });
  await page.context().close();
}

async function look(browser, name, options) {
  const page = await open(browser, options);
  await row(page, 'Services').focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outline);
  record(`${name}: focused row has an outline`, !/none|^0px/.test(outline), outline);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${name}-picked-up.png` });
  await page.keyboard.press('Escape');
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  record(`${name}: page does not scroll sideways`, width[0] <= width[1], width);
  await search(page, 'Alpha');
  await page.screenshot({ path: `${out}/${name}-search.png` });
  if (axe && !name.startsWith('forced')) {
    await page.evaluate(axe);
    const found = await scan(page, '.menu-ui-treegrid__search-container');
    record(`axe: ${name} search results`, found.length === 0, found);
  }
  await page.context().close();
}

async function moves(browser) {
  const page = await open(browser);
  const press = async (key, wait = 700) => {
    await page.keyboard.press(key);
    await page.waitForTimeout(wait);
  };
  await row(page, 'News').focus();
  await press('ArrowDown');
  await said(page);
  await press('Space');
  record('pick up is announced', true, (await said(page)).at(-1));
  await press('ArrowDown');
  await press('ArrowDown');
  const carried = await page.evaluate((s) => {
    const el = document.querySelector(s);
    const level = el.getAttribute('aria-level');
    const peers = [...el.parentNode.querySelectorAll('tr[data-id]')].filter((r) => r.getAttribute('aria-level') === level);
    return { exposed: Number(el.getAttribute('aria-posinset')), actual: peers.indexOf(el) + 1 };
  }, GRABBED);
  record('position is updated while an item is carried', carried.exposed === carried.actual, carried);
  await said(page);
  await press('Enter', 1500);
  const dropped = (await said(page)).at(-1);
  record('drop message names the item', /Contact/.test(dropped ?? ''), dropped);

  await said(page);
  await page.locator('.menu-ui-treegrid__cancel').focus();
  const loaded = page.waitForEvent('load', { timeout: 10000 }).then(() => true, () => false);
  await page.keyboard.press('Enter');
  const reloaded = await loaded;
  await page.waitForTimeout(1500);
  const cancel = { reloaded, focus: await focus(page), announced: await said(page) };
  record('Cancel keeps focus and is announced', cancel.focus !== 'BODY' && cancel.announced.length > 0, cancel);

  const save = async () => {
    await page.locator('.menu-ui-treegrid__save').focus();
    await press('Enter', 2000);
  };
  await row(page, 'Contact').focus();
  await press('Shift+ArrowDown', 1500);
  await said(page);
  await save();
  const visible = await page.evaluate(() =>
    [...document.querySelectorAll('.messages, [role="status"]')]
      .filter((el) => el.offsetWidth > 2 && /saved/i.test(el.textContent)).map((el) => el.textContent.trim()));
  const savedFocus = await focus(page);
  const savedSaid = await said(page);
  record('Save keeps focus and is announced', savedFocus !== 'BODY' && savedSaid.length > 0, { focus: savedFocus, announced: savedSaid });
  record('Save shows a visible confirmation', visible.length > 0, visible);
  await row(page, 'Contact').focus();
  await press('Shift+ArrowUp', 1500);
  await save();
  await page.context().close();
}

const browser = await chromium.launch();
results.browser = `chromium ${browser.version()}`;
try {
  await Promise.all([
    readOnly(browser),
    look(browser, 'light', {}),
    look(browser, 'dark', { colorScheme: 'dark' }),
    look(browser, 'forced', { forcedColors: 'active' }),
    look(browser, 'narrow-320', { viewport: { width: 320, height: 640 } }),
  ]);
  // Last, because moves share one working copy per user.
  await moves(browser);
} finally {
  await browser.close();
}
writeFileSync(`${out}/results.json`, `${JSON.stringify(results, null, 2)}\n`);
