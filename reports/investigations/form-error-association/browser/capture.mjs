// Browser evidence for the form-error-association investigation.
//
// For each fixture route: submit the form with real input, read the Inline Form Errors
// summary links, resolve each fragment against the live DOM, then click the link and record
// where focus actually went. This is the part the Functional tests cannot answer.
//
//   node reports/investigations/form-error-association/browser/capture.mjs <base-url> <label> [--login-url=...]
//
// Writes evidence/browser-<label>.json and prints a table. Nothing is submitted to drupal.org.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const base = (args[0] || 'https://form-error-base.ddev.site').replace(/\/$/, '');
const label = args[1] || 'pristine';
const loginUrl = (args.find((a) => a.startsWith('--login-url=')) || '').slice('--login-url='.length);

const SCENARIOS = [
  { id: 'ERR-003', route: '/form-test/error-link/attr-id/leaf', what: '#attributes[id] differs from #id' },
  { id: 'ERR-004', route: '/form-test/error-link/upload/leaf', what: 'managed_file element' },
  { id: 'ERR-007', route: '/form-test/error-link/paths/nested', what: 'setErrorByName on a nested container' },
  { id: 'ERR-008', route: '/form-test/error-link/paths/parent', what: 'setErrorByName on a parent container' },
  { id: 'ERR-009', route: '/form-test/error-link/paths/leaf', what: 'setErrorByName on a leaf' },
  { id: 'ERR-010', route: '/form-test/error-link/group/leaf', what: 'vertical tabs with #group' },
  { id: 'ERR-011', route: '/form-test/error-association/no-ife', what: 'Inline Form Errors disabled per form' },
];

// The repo's Playwright build and the cached browser revision can differ; use the cached
// headless shell explicitly when the default path is missing.
const cached = `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
const browser = await chromium.launch(fs.existsSync(cached) ? { executablePath: cached } : {});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
const page = await context.newPage();
const run = {
  label,
  base,
  started: new Date().toISOString(),
  browser: `chromium ${browser.version()}`,
  viewport: '1280x900',
  logged_in: false,
  scenarios: [],
};

// Log in: one-time link if given, otherwise admin/admin.
try {
  if (loginUrl) {
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
  }
  else {
    await page.goto(`${base}/user/login`, { waitUntil: 'domcontentloaded' });
    await page.fill('#edit-name', 'admin');
    await page.fill('#edit-pass', 'admin');
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.click('#edit-submit')]);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);
  }
  run.logged_in = !/\/user\/login/.test(page.url());
}
catch (e) {
  run.login_error = String(e).slice(0, 300);
}

try {
  run.theme = await page.evaluate(() => (window.drupalSettings && window.drupalSettings.ajaxPageState && window.drupalSettings.ajaxPageState.theme) || null);
}
catch {
  run.theme = null;
}

for (const s of SCENARIOS) {
  const rec = { ...s };
  try {
    await page.goto(`${base}${s.route}`, { waitUntil: 'domcontentloaded' });
    // Target the form-actions submit specifically: a managed_file form also has an
    // "Upload" submit button, which is not the form submit.
    const submit = page.locator('#edit-submit').first();
    if (await submit.count()) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => null),
        submit.click(),
      ]);
      await page.waitForTimeout(400);
    }
    else {
      rec.note = 'no #edit-submit button found';
    }

    const dom = await page.evaluate(() => {
      const links = [...document.querySelectorAll('[data-drupal-messages] a[href^="#"]')].map((a) => {
        const href = a.getAttribute('href');
        const fragment = decodeURIComponent(href.slice(1));
        const el = document.getElementById(fragment);
        const matches = [...document.querySelectorAll('[id]')].filter((e) => e.id === fragment).length;
        return {
          text: (a.textContent || '').trim(),
          href,
          fragment,
          matches,
          target_tag: el ? el.tagName.toLowerCase() : null,
          target_is_focusable: !!el && el.matches('input, textarea, select, button, a[href], [tabindex]'),
          target_contains_control: !!el && !!el.querySelector('input, textarea, select'),
        };
      });
      const controls = [...document.querySelectorAll('input, textarea, select')].map((c) => ({
        id: c.id || null,
        name: c.getAttribute('name'),
        describedby: c.getAttribute('aria-describedby'),
        errormessage: c.getAttribute('aria-errormessage'),
        invalid: c.getAttribute('aria-invalid'),
      }));
      return { links, controls, title: document.title };
    });
    rec.title = dom.title;
    rec.theme = await page.evaluate(() => (window.drupalSettings && window.drupalSettings.ajaxPageState && window.drupalSettings.ajaxPageState.theme) || null).catch(() => null);
    rec.summary_links = dom.links;
    rec.controls_with_invalid = dom.controls.filter((c) => c.invalid === 'true').length;
    rec.controls_with_association = dom.controls.filter((c) => c.describedby || c.errormessage).length;

    // Click the first summary link and record real focus.
    const first = page.locator('[data-drupal-messages] a[href^="#"]').first();
    if (await first.count()) {
      const href = await first.getAttribute('href');
      await page.evaluate(() => window.scrollTo(0, 0));
      const before = await page.evaluate(() => ({
        active: document.activeElement ? document.activeElement.tagName.toLowerCase() + (document.activeElement.id ? `#${document.activeElement.id}` : '') : null,
        scroll_y: Math.round(window.scrollY),
        hash: location.hash,
      }));
      await first.click();
      await page.waitForTimeout(350);
      const after = await page.evaluate(() => ({
        active: document.activeElement ? document.activeElement.tagName.toLowerCase() + (document.activeElement.id ? `#${document.activeElement.id}` : '') : null,
        scroll_y: Math.round(window.scrollY),
        hash: location.hash,
      }));
      rec.activation = { href, before, after, focus_moved: before.active !== after.active };
    }
    else {
      rec.activation = null;
    }
  }
  catch (e) {
    rec.error = String(e).slice(0, 400);
    rec.stack = (e && e.stack ? String(e.stack) : '').slice(0, 900);
  }
  run.scenarios.push(rec);
  console.error(`done ${s.id}`);
}

run.finished = new Date().toISOString();
const outDir = path.join(here, '..', 'evidence');
fs.writeFileSync(path.join(outDir, `browser-${label}.json`), JSON.stringify(run, null, 2));

// Human-readable table.
console.log(`\n${label}: logged_in=${run.logged_in} theme=${run.theme} ${run.browser}\n`);
console.log('| Scenario | Summary link | Fragment matches | Target | Focus after click |');
console.log('|---|---|---|---|---|');
for (const s of run.scenarios) {
  const l = (s.summary_links || [])[0];
  const act = s.activation;
  console.log(`| ${s.id} | ${l ? l.href : (s.error ? 'ERROR' : 'none')} | ${l ? l.matches : '-'} | ${l ? (l.target_tag || 'missing') : '-'} | ${act ? act.after.active : '-'} |`);
}
console.log(`\nwrote evidence/browser-${label}.json`);

await browser.close();
