// Browser evidence for the Field API widget shapes (#3635418, #3557245).
//
// Submits /node/add/lab_page with two identical text deltas (so the text widget fails on the
// second delta) and empty required image and file fields, then records every summary link, its
// target and where focus goes after a real click.
//
//   node .../capture-widgets.mjs <base-url> <label> --login-url=...
//
// Prerequisite: browser/provision-fields.php has run on the site (lab_page content type).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const base = (args[0] || 'https://form-error-base.ddev.site').replace(/\/$/, '');
const label = args[1] || 'pristine';
const loginUrl = (args.find((a) => a.startsWith('--login-url=')) || '').slice('--login-url='.length);

const cached = `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
const browser = await chromium.launch(fs.existsSync(cached) ? { executablePath: cached } : {});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
const page = await context.newPage();
const run = { label, base, started: new Date().toISOString(), browser: `chromium ${browser.version()}`, logged_in: false };

await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(400);
run.logged_in = !/\/user\/login/.test(page.url());

await page.goto(`${base}/node/add/lab_page`, { waitUntil: 'domcontentloaded' });
const title = `Lab ${Date.now()}`;
await page.fill('#edit-title-0-value', title);
// The text widget is skipped in the browser: Standard's text format loads CKEditor 5,
// which hides the textarea and edits a contenteditable instead, and delta 1 is not
// user-visible in the default widget state. The text shapes are covered by the
// Functional tests; this run targets the image and file widgets, which are visible.
run.text_widget_skipped = 'CKEditor 5 replaces the textarea; delta 1 is not user-visible';
// Image and file left empty: required-field errors.

await Promise.all([
  page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => null),
  page.click('#edit-submit'),
]);
await page.waitForTimeout(500);

const dom = await page.evaluate(() => {
  const links = [...document.querySelectorAll('[data-drupal-messages] a[href^="#"]')].map((a) => {
    const href = a.getAttribute('href');
    const fragment = decodeURIComponent(href.slice(1));
    const el = document.getElementById(fragment);
    return {
      text: (a.textContent || '').trim(),
      href,
      fragment,
      matches: [...document.querySelectorAll('[id]')].filter((e) => e.id === fragment).length,
      target_tag: el ? el.tagName.toLowerCase() : null,
      target_is_focusable: !!el && el.matches('input, textarea, select, button, a[href], [tabindex]'),
    };
  });
  return {
    links,
    title: document.title,
    messages: (document.querySelector('[data-drupal-messages]')?.innerText || '').replace(/\s+/g, ' ').slice(0, 400),
    ids: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x) => x.startsWith('edit-field')),
  };
});
run.page = dom;

run.focus = [];
for (let i = 0; i < dom.links.length; i++) {
  const link = page.locator('[data-drupal-messages] a[href^="#"]').nth(i);
  await page.evaluate(() => window.scrollTo(0, 0));
  const before = await page.evaluate(() => (document.activeElement ? document.activeElement.tagName.toLowerCase() + (document.activeElement.id ? `#${document.activeElement.id}` : '') : null));
  await link.click();
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({
    active: document.activeElement ? document.activeElement.tagName.toLowerCase() + (document.activeElement.id ? `#${document.activeElement.id}` : '') : null,
    hash: location.hash,
  }));
  run.focus.push({ text: dom.links[i].text, href: dom.links[i].href, before, after });
}

run.finished = new Date().toISOString();
fs.writeFileSync(path.join(here, '..', 'evidence', `browser-widgets-${label}.json`), JSON.stringify(run, null, 2));

console.log(`\n${label}: logged_in=${run.logged_in} ${run.browser} ${run.page.title}\n`);
console.log('messages:', run.page.messages, '\n');
console.log('| Summary link | Fragment | Matches | Target | Focus after click |');
console.log('|---|---|---|---|---|');
for (const l of dom.links) {
  const f = run.focus.find((x) => x.href === l.href);
  console.log(`| ${l.text} | ${l.href} | ${l.matches} | ${l.target_tag || 'missing'} | ${f ? f.after.active : '-'} |`);
}
console.log(`\nwrote evidence/browser-widgets-${label}.json`);
await browser.close();
