// Browser audit for the published issue demonstrations (docs/ISSUE-DEMOS.md).
//   node tools/playwright/demo-check.mjs <nid>
//   node tools/playwright/demo-check.mjs --all
// Loads reports/issues/<nid>/demo/ from the filesystem (no server, no network) and checks:
//   - every page: one h1, a skip link, one main landmark, no console error, no external request;
//   - #2942404: landmark counts and names, message roles, no nested live regions, lifecycle, focus;
//   - #3155130: the old control inside a label and lost focus; the new control outside labels,
//     aria-expanded/controls, focus retention and context names;
//   - #3545814: unnamed value controls before, named controls after, and the reveal-labels aid;
//   - #3636987: the dark-mode chevron before, none after.
// Exit 0 when every check passes. Structural evidence, not a screen-reader test.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const labRoot = path.resolve(here, '../..');
const root = path.join(labRoot, 'reports/issues');
const args = process.argv.slice(2);
const all = args.includes('--all');
const nid = args.find((a) => /^[0-9]+$/.test(a));
if (!all && !nid) {
  console.error('usage: node tools/playwright/demo-check.mjs <nid> | --all');
  process.exit(2);
}

const hasDemo = (id) => fs.existsSync(path.join(root, id, 'demo', 'index.html'));
const ids = all
  ? fs.readdirSync(root).filter((id) => /^[0-9]+$/.test(id) && hasDemo(id)).sort()
  : [nid];
if (!ids.length || ids.some((id) => !hasDemo(id))) {
  console.error(`No demo: ${ids.filter((id) => !hasDemo(id)).map((id) => `reports/issues/${id}/demo/index.html`).join(', ') || 'none found'}`);
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};
const url = (id, file) => pathToFileURL(path.join(root, id, 'demo', file)).href;
const region = (page) => page.getByRole('region', { name: 'System messages' });
const liveRoles = (page) => page.locator('.messages').evaluateAll((els) => els.map((el) => el.getAttribute('role')));
const bgImage = (page, selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).backgroundImage);

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const external = [];
const pageErrors = [];
page.on('request', (request) => {
  if (!request.url().startsWith('file:')) external.push(request.url());
});
page.on('pageerror', (error) => pageErrors.push(error.message));

try {
  for (const id of ids) {
    const dir = path.join(root, id, 'demo');
    const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort();
    for (const file of pages) {
      external.length = 0;
      pageErrors.length = 0;
      await page.goto(url(id, file));
      check(`#${id} ${file}: one h1`, (await page.locator('h1').count()) === 1);
      check(`#${id} ${file}: skip link`, (await page.locator('a.skip-link[href^="#"]').count()) === 1);
      check(`#${id} ${file}: one main landmark`, (await page.locator('main').count()) === 1);
      check(`#${id} ${file}: has a title`, (await page.title()).trim().length > 0);
      check(`#${id} ${file}: no external request`, external.length === 0, external.slice(0, 2).join(', '));
      check(`#${id} ${file}: no page error`, pageErrors.length === 0, pageErrors[0] || '');
      const refs = await page.evaluate(() =>
        [...document.querySelectorAll('a[href], link[href], script[src], img[src]')]
          .map((el) => el.getAttribute('href') || el.getAttribute('src'))
          .filter((ref) => ref && !/^(https?:|mailto:|#)/.test(ref)),
      );
      const missing = refs.filter((ref) => !fs.existsSync(path.resolve(dir, ref.split('#')[0])));
      check(`#${id} ${file}: relative links resolve`, missing.length === 0, missing.join(', '));
      const buttons = await page.locator('button').evaluateAll((els) => els.map((el) => ({ tabIndex: el.tabIndex, disabled: el.disabled, native: el.tagName === 'BUTTON' })));
      check(`#${id} ${file}: buttons are keyboard reachable`, buttons.every((b) => b.native && b.tabIndex >= 0 && !b.disabled), `${buttons.length} button(s)`);
    }

    if (id === '2942404') {
      // Static examples: landmark count and name, roles, no nested live regions.
      await page.goto(url(id, 'before.html'));
      check('#2942404 before: no "System messages" landmark', (await region(page).count()) === 0);
      check('#2942404 before: roles are status, alert, alert', JSON.stringify(await liveRoles(page)) === JSON.stringify(['status', 'alert', 'alert']));
      const beforeStyle = await page.locator('.messages--status').evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.fontSize, s.paddingTop, s.paddingLeft, s.borderLeftWidth, s.backgroundColor, s.color].join('|');
      });

      await page.goto(url(id, 'after.html'));
      check('#2942404 after: one named region', (await region(page).count()) === 1);
      check('#2942404 after: region is not live', await region(page).evaluate((el) => !el.hasAttribute('aria-live') && el.getAttribute('role') === 'region'));
      check('#2942404 after: three messages inside', (await region(page).locator('.messages').count()) === 3);
      check('#2942404 after: roles unchanged', JSON.stringify(await liveRoles(page)) === JSON.stringify(['status', 'alert', 'alert']));
      check('#2942404 after: no nested live regions', await page.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].every((el) => !el.parentElement.closest('[role="status"], [role="alert"], [aria-live]'))));
      const afterStyle = await page.locator('.messages--status').evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.fontSize, s.paddingTop, s.paddingLeft, s.borderLeftWidth, s.backgroundColor, s.color].join('|');
      });

      await page.goto(url(id, 'native.html'));
      check('#2942404 native: a named section', (await region(page).count()) === 1 && await region(page).evaluate((el) => el.tagName === 'SECTION'));
      const nativeStyle = await page.locator('.messages--status').evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.fontSize, s.paddingTop, s.paddingLeft, s.borderLeftWidth, s.backgroundColor, s.color].join('|');
      });
      check('#2942404 visual parity', beforeStyle === afterStyle && afterStyle === nativeStyle);

      const axe = await new AxeBuilder({ page }).analyze();
      const serious = axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
      check('#2942404 native: axe has no critical/serious violations', serious.length === 0, serious.map((v) => v.id).join(', '));

      // Lifecycle: the same container keeps its identity and gains or loses attributes.
      await page.goto(url(id, 'interactive.html'));
      const container = await page.locator('#message-container').elementHandle();
      const attrs = () => page.locator('#message-container').evaluate((el) => ({ role: el.getAttribute('role'), name: el.getAttribute('aria-label') }));
      check('#2942404 interactive: no empty landmark', JSON.stringify(await attrs()) === JSON.stringify({ role: null, name: null }));
      check('#2942404 interactive: one container in the DOM', (await page.locator('[data-drupal-messages]').count()) === 1);

      const press = async (button) => {
        await page.locator(`#${button}`).focus();
        await page.keyboard.press('Enter');
        await page.waitForTimeout(30);
        return page.evaluate(() => document.activeElement && document.activeElement.id);
      };
      check('#2942404 interactive: add keeps focus', (await press('add-status')) === 'add-status');
      check('#2942404 interactive: first message adds the region', JSON.stringify(await attrs()) === JSON.stringify({ role: 'region', name: 'System messages' }));
      check('#2942404 interactive: the container is the same element', await container.evaluate((el) => el === document.querySelector('[data-drupal-messages]') && el === window.__demoContainer));
      await press('add-warning');
      await press('add-error');
      check('#2942404 interactive: one region for three messages', (await region(page).count()) === 1 && (await region(page).locator('.messages').count()) === 3);
      check('#2942404 interactive: roles unchanged', JSON.stringify(await liveRoles(page)) === JSON.stringify(['status', 'alert', 'alert']));
      check('#2942404 interactive: no nested live regions', await page.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].every((el) => !el.parentElement.closest('[role="status"], [role="alert"], [aria-live]'))));
      await press('remove-last');
      check('#2942404 interactive: region remains with messages left', (await region(page).count()) === 1 && (await region(page).locator('.messages').count()) === 2);
      await press('remove-last');
      await press('remove-last');
      check('#2942404 interactive: attributes removed with the last message', JSON.stringify(await attrs()) === JSON.stringify({ role: null, name: null }));
      check('#2942404 interactive: the container survived', await container.evaluate((el) => el === document.querySelector('[data-drupal-messages]')));
      await press('add-error');
      check('#2942404 interactive: attributes restored on the same container', JSON.stringify(await attrs()) === JSON.stringify({ role: 'region', name: 'System messages' }));
      await press('clear-all');
      check('#2942404 interactive: clear removes messages and attributes', (await region(page).count()) === 0 && JSON.stringify(await attrs()) === JSON.stringify({ role: null, name: null }));

      const axeInteractive = await new AxeBuilder({ page }).analyze();
      const seriousInteractive = axeInteractive.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
      check('#2942404 interactive: axe has no critical/serious violations', seriousInteractive.length === 0, seriousInteractive.map((v) => v.id).join(', '));

      // Mixed: server landmark and author name survive, JavaScript messages clear.
      await page.goto(url(id, 'mixed.html'));
      check('#2942404 mixed: server landmark present', (await region(page).count()) === 1);
      const serverMessages = await page.locator('#mixed-container > .messages').count();
      await press('mixed-add-status');
      await press('mixed-add-warning');
      check('#2942404 mixed: two JavaScript messages added', (await page.locator('#mixed-js > .messages').count()) === 2);
      await press('mixed-clear');
      check('#2942404 mixed: JavaScript messages cleared', (await page.locator('#mixed-js > .messages').count()) === 0);
      check('#2942404 mixed: server messages remain', (await page.locator('#mixed-container > .messages').count()) === serverMessages);
      check('#2942404 mixed: server landmark still present', (await region(page).count()) === 1);
      check('#2942404 mixed: author name not overwritten', (await page.locator('#custom-container').getAttribute('aria-label')) === 'Application notices');
      await press('custom-add');
      check('#2942404 mixed: custom name stays after adding', (await page.locator('#custom-container').getAttribute('aria-label')) === 'Application notices');
      await press('custom-clear');
      check('#2942404 mixed: custom name stays after clearing', (await page.locator('#custom-container').getAttribute('aria-label')) === 'Application notices');

      // Experiment: no load announcement, one button-triggered notification.
      await page.goto(url(id, 'announcement-experiment.html'));
      check('#2942404 experiment: messages live in a named region', (await region(page).count()) === 1);
      check('#2942404 experiment: live region empty on load', (await page.locator('#experiment-live').textContent()).trim() === '');
      await page.locator('#experiment-announce').focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.getElementById('experiment-live').textContent.trim() !== '');
      check('#2942404 experiment: one notification after the button', (await page.locator('#experiment-live').textContent()).includes('System messages are available'));

      // Dark mode, forced colours and a 320 px viewport.
      await page.goto(url(id, 'after.html'));
      await page.emulateMedia({ colorScheme: 'dark' });
      check('#2942404 dark mode: dark background', await page.evaluate(() => {
        const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[0-9]+/g).map(Number);
        return (r + g + b) / 3 < 80;
      }));
      await page.emulateMedia({ forcedColors: 'active' });
      check('#2942404 forced colours: message border remains', await page.locator('.messages--status').evaluate((el) => getComputedStyle(el).borderTopStyle === 'solid'));
      await page.emulateMedia({ forcedColors: 'none', colorScheme: 'light' });
      await page.setViewportSize({ width: 320, height: 800 });
      check('#2942404 responsive: no horizontal overflow at 320px', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      await page.setViewportSize({ width: 1280, height: 900 });
    }

    if (id === '3155130') {
      await page.goto(url(id, 'before.html'));
      check('#3155130 before: control inside a label', (await page.locator('label button').count()) === 1);
      check('#3155130 before: no aria-expanded', (await page.locator('.link-edit-summary[aria-expanded]').count()) === 0);
      check('#3155130 before: summary hidden', await page.locator('#summary-before').isHidden());
      await page.locator('.link-edit-summary').focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(30);
      check('#3155130 before: focus leaves the control', await page.evaluate(() => !document.activeElement?.classList.contains('link-edit-summary')));
      check('#3155130 before: a new control exists', (await page.locator('.link-edit-summary').count()) === 1);

      await page.goto(url(id, 'after.html'));
      check('#3155130 after: no button inside a label', (await page.locator('label button').count()) === 0);
      const button = page.locator('.link-edit-summary');
      check('#3155130 after: aria-expanded false', (await button.getAttribute('aria-expanded')) === 'false');
      check('#3155130 after: aria-controls the summary', (await button.getAttribute('aria-controls')) === 'summary-after');
      check('#3155130 after: context in the name', (await button.textContent()).includes('for Body'));
      await button.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(30);
      check('#3155130 after: focus stays on the button', await page.evaluate(() => document.activeElement?.classList.contains('link-edit-summary')));
      check('#3155130 after: expanded and summary visible', (await button.getAttribute('aria-expanded')) === 'true' && await page.locator('#summary-after').isVisible());
    }

    if (id === '3545814') {
      await page.goto(url(id, 'before.html'));
      check('#3545814 before: value has no name', (await page.getByLabel('Value', { exact: true }).count()) === 0);
      check('#3545814 before: content types has no name', (await page.getByLabel('Content types', { exact: true }).count()) === 0);
      check('#3545814 before: tags has no name', (await page.getByLabel('Select terms from vocabulary Tags', { exact: true }).count()) === 0);
      check('#3545814 before: operator is named', (await page.getByLabel('Operator', { exact: true }).count()) === 1);

      await page.goto(url(id, 'after.html'));
      check('#3545814 after: value is named', (await page.getByLabel('Value', { exact: true }).count()) === 1);
      check('#3545814 after: content types is named', (await page.getByLabel('Content types', { exact: true }).count()) === 1);
      check('#3545814 after: tags is named', (await page.getByLabel('Select terms from vocabulary Tags', { exact: true }).count()) === 1);
      check('#3545814 after: operator is named', (await page.getByLabel('Operator', { exact: true }).count()) === 1);
      check('#3545814 after: labels are visually hidden', await page.locator('label.visually-hidden').evaluateAll((els) => els.every((el) => getComputedStyle(el).position === 'absolute')));
      await page.locator('#reveal-labels').check();
      check('#3545814 after: reveal makes the label visible', (await page.locator('label[for="value-after"]').evaluate((el) => getComputedStyle(el).position)) === 'static');
    }

    if (id === '3636987') {
      await page.goto(url(id, 'before.html'));
      check('#3636987 before: dark-mode chevron is set', (await bgImage(page, '#content-type-before')) !== 'none');
      check('#3636987 before: select is named', (await page.getByLabel('Content type', { exact: true }).count()) === 1);
      await page.goto(url(id, 'after.html'));
      check('#3636987 after: no chevron image', (await bgImage(page, '#content-type-after')) === 'none');
      check('#3636987 after: select is named', (await page.getByLabel('Content type', { exact: true }).count()) === 1);
    }
  }
} finally {
  await context.close();
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
