// #3604037: measure and photograph the "group contains an error" indicators, Before and After, in several modes.
//   node tools/playwright/evaluate-3604037.mjs [slug] [--modes=light,dark,rtl,nojs,tabstates,...] [--browser=chromium|firefox|webkit] [--viewport=WxH]
// For each mode it reaches the error state on two pages (a details section; a vertical tab), then records:
//   - screenshots of the marked element (Before, After, and a side-by-side image),
//   - computed colours of the summary text, the error border, the error icon and the background behind them, as WCAG contrast ratios,
//   - whether the error indicators are present at all (a mask icon, a border, a data-child-error-count attribute).
// "farsi" = the real Farsi language at /fa (right to left; needs `scripts/lab-site.sh language <env> fa` on both sites).
// "forced" = Windows-style forced colours (light palette); "forced-dark" = the dark (black) high-contrast palette.
// "*-currentcolor", "*-preserve", "*-linktext" re-run on After with the icon's `canvasText` replaced by a proposal (see PROPOSALS below).
// Plain `background: currentColor` is NOT enough: forced colours overrides it, so the icon would vanish.
// "tabstates" = the four vertical tab combinations (active x contains errors), in light, dark, forced colours and forced colours dark,
//   located by tab title and pane field rather than "the first error tab"; it also records hover, keyboard focus and pointer-down on the
//   active tab that contains an error. It is not in the default mode list: run it on its own with --modes=tabstates.
// --browser and --viewport use the Lab's flags. Forced-colours emulation is recorded for Chromium only; other browsers skip those modes.
// results.json carries the variant, its core commit, both patch stacks with their hashes, and the browser and viewport identity.
// Output: reports/issues/3604037/playwright/<timestamp>-evaluate/ (SUMMARY.md, results.json, *.png)
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from '@playwright/test';
import { labRoot, variants, envInfo, loginPath, envDir } from '../compare/lib.mjs';
import { sidePatchStates, gitInfo } from './lib/lab-run.mjs';
import { identity, identityRecord } from '../compare/env-state.mjs';

const BROWSERS = { chromium, firefox, webkit };
const argv = process.argv.slice(2);
const opt = (name, fallback) => { const a = argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : fallback; };
const slug = argv.find((a) => !a.startsWith('--')) || '3604037-review-fixes';
const browserName = opt('browser', 'chromium');
if (!BROWSERS[browserName]) { console.error('--browser must be chromium, firefox or webkit'); process.exit(2); }
const [vw, vh] = opt('viewport', '1000x900').split('x').map(Number);
if (!Number.isFinite(vw) || !Number.isFinite(vh) || vw < 320 || vh < 320) { console.error('--viewport must be WxH, for example 1000x900'); process.exit(2); }
const VIEWPORT = { width: vw, height: vh };
const MODES = (opt('modes', 'light,dark,light-zindex,dark-zindex,forced,forced-dark,forced-currentcolor,forced-preserve,forced-linktext,forced-dark-currentcolor,forced-dark-preserve,forced-dark-linktext,rtl,nojs')).split(',');
const v = variants().find((x) => x.slug === slug);
if (!v) { console.error(`variant ${slug} not found`); process.exit(2); }
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const out = path.join(labRoot, 'reports/issues', v.issue, 'playwright', `${stamp}-evaluate`);
fs.mkdirSync(out, { recursive: true });
const host = (env) => envInfo(env).hosts.slice().sort((a, b) => a.length - b.length)[0];
const SIDES = { before: v.before.env, after: v.after.env };

// ---- in-page helpers (serialised into the browser) ----
const pageFns = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const bgBehind = (el) => { const layers = []; let base = [255, 255, 255, 1];   // composite semi-transparent backgrounds over the first opaque one
    for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0.95) { base = c; break; } if (c[3] > 0) layers.push(c); }
    return layers.reduceRight((under, c) => [0, 1, 2].map((i) => Math.round(c[i] * c[3] + under[i] * (1 - c[3]))).concat(1), base); };
  const hex = (c) => '#' + c.slice(0, 3).map((x) => x.toString(16).padStart(2, '0')).join('');
  window.__m = { rgba, ratio, bgBehind, hex };
};

// The logical group is identified by a stable hook, not by "the first error element":
// the details page uses the fixture's data-drupal-selector, the sidebar uses the alias field's owner, and a tab is reported
// together with its visible title and position so that Before and After can be matched.
const measure = (kind0) => {
  const kind = kind0 === 'accordion' || kind0 === 'tabsnarrow' ? 'details' : kind0;
  const { rgba, ratio, bgBehind, hex } = window.__m;
  const row = (what, fg, bg, need) => ({ what, fg: hex(fg), bg: hex(bg), ratio: Math.round(ratio(fg, bg) * 100) / 100, need, pass: ratio(fg, bg) >= need });
  const rows = []; let found = false; const info = {};
  if (kind === 'details') {
    // The fixture's first details element is the stable target on both sides.
    const d = document.querySelector('details[data-drupal-selector="edit-meta"]')
      || document.querySelector('details.details:has([name="path[0][alias]"])')
      || document.querySelector('details.details.error');
    if (d) {
      found = true; const s = d.querySelector(':scope > .details__summary'); const lab = s.querySelector(':scope > span:first-child') || s;
      const bg = bgBehind(s); const cs = getComputedStyle(s);
      info.target = d.getAttribute('data-drupal-selector') || (d.querySelector('[name="path[0][alias]"]') ? 'path-alias' : 'first-error-details');
      info.dataChildErrorCount = d.getAttribute('data-child-error-count'); info.open = d.open;
      info.summaryBackground = cs.backgroundColor; info.summaryColor = cs.color;
      rows.push(row('summary text (error colour) on its background', rgba(cs.color), bg, 4.5));
      const bb = getComputedStyle(d, '::before'); rows.push(row('left error bar vs background', rgba(bb.borderInlineStartColor), bgBehind(d), 3));
      const ic = getComputedStyle(lab, '::before'); rows.push(row('error icon vs background', rgba(ic.backgroundColor), bg, 3));
      info.iconMask = ic.maskImage !== 'none' && ic.maskImage !== '' ? 'present' : 'none'; info.barWidth = bb.borderInlineStartWidth;
      info.afterBorderLeft = getComputedStyle(s, '::after').borderLeftStyle;
      if (document.activeElement === s) { const o = getComputedStyle(s); info.focusOutline = `${o.outlineStyle} ${o.outlineWidth} ${o.outlineColor}`; if (o.outlineStyle !== 'none') rows.push(row('focus outline vs background', rgba(o.outlineColor), bg, 3)); else rows.push({ what: 'focus outline', fg: '-', bg: '-', ratio: 0, need: 3, pass: false, note: 'no outline on the focused summary' }); }
    }
  } else {
    const items = [...document.querySelectorAll('.vertical-tabs__menu-item')];
    const mi = items.find((i) => i.classList.contains('error')) || items[0];
    if (mi) {
      found = true; const link = mi.querySelector('.vertical-tabs__menu-link'); const title = mi.querySelector('.vertical-tabs__menu-item-title');
      const bg = bgBehind(link); const cs = getComputedStyle(link);
      info.target = 'vertical-tab'; info.matchedTitle = (title ? title.textContent : link.textContent).trim(); info.matchedIndex = items.indexOf(mi);
      info.menuItemColor = cs.color;
      rows.push(row('tab label (error colour) on its background', rgba(cs.color), bg, 4.5));
      const lb = getComputedStyle(link, '::before'); rows.push(row('tab error bar vs background', rgba(lb.borderInlineStartColor), bg, 3));
      const ic = getComputedStyle(title, '::before'); rows.push(row('tab error icon vs background', rgba(ic.backgroundColor), bg, 3));
      info.barWidth = lb.borderInlineStartWidth; info.iconMask = ic.maskImage !== 'none' ? 'present' : 'none';
      info.tabName = link.textContent.replace(/\s+/g, ' ').trim();
      if (document.activeElement === link) { const o = getComputedStyle(link); info.focusOutline = `${o.outlineStyle} ${o.outlineWidth} ${o.outlineColor}`; if (o.outlineStyle !== 'none') rows.push(row('focus outline vs background', rgba(o.outlineColor), bg, 3)); else rows.push({ what: 'focus outline', fg: '-', bg: '-', ratio: 0, need: 3, pass: false, note: 'no outline on the focused tab' }); }
    }
  }
  info.dir = document.documentElement.dir || 'ltr'; info.darkClass = document.documentElement.classList.contains('dark-mode'); info.forced = matchMedia('(forced-colors: active)').matches;
  return { found, rows, info };
};

// ---- the four vertical tab states, by title and pane field --------------------------------------------
const tabMetrics = () => {
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const one = (item) => {
    const link = item.querySelector('.vertical-tabs__menu-link');
    const title = item.querySelector('.vertical-tabs__menu-item-title');
    const cs = getComputedStyle(link);
    const bar = getComputedStyle(link, '::before');
    const icon = title ? getComputedStyle(title, '::before') : null;
    const panes = item.closest('.vertical-tabs')?.querySelector('.vertical-tabs__panes');
    const details = panes ? panes.querySelector(`details[id="${link.getAttribute('href').slice(1)}"]`) : null;
    // Default Admin appends the indicator inside the title span, so strip it to get the tab title itself.
    const indicator = item.querySelector('.child-error-indicator') || details?.querySelector('.child-error-indicator');
    const titleText = title ? norm(title.textContent.replace(indicator ? indicator.textContent : '', '')) : null;
    const pane = details ? [...details.querySelectorAll('input, select, textarea')].map((el) => el.name).filter(Boolean) : [];
    return {
      title: titleText,
      tabName: norm(link.textContent),
      paneFields: pane,
      isSelected: item.classList.contains('is-selected'),
      hasErrorClass: item.classList.contains('error'),
      textColor: cs.color,
      backgroundColor: cs.backgroundColor,
      borderBlockStartColor: cs.borderBlockStartColor,
      borderBlockEndColor: cs.borderBlockEndColor,
      borderInlineStartColor: cs.borderInlineStartColor,
      borderBlockStartWidth: cs.borderBlockStartWidth,
      errorBarColor: bar.borderInlineStartColor,
      errorBarWidth: bar.borderInlineStartWidth,
      errorIconMask: icon ? (icon.maskImage && icon.maskImage !== 'none' ? 'present' : 'none') : null,
      errorIconColor: icon ? icon.backgroundColor : null,
      indicatorText: indicator ? JSON.stringify(indicator.textContent) : null,
      indicatorStartsWithSpace: indicator ? indicator.textContent.startsWith(' ') : null,
      dataChildErrorCount: details ? details.getAttribute('data-child-error-count') : null,
      focusOutline: document.activeElement === link ? `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}` : null,
    };
  };
  return {
    dir: document.documentElement.dir || 'ltr',
    dark: document.documentElement.classList.contains('dark-mode'),
    forced: matchMedia('(forced-colors: active)').matches,
    items: [...document.querySelectorAll('.vertical-tabs__menu-item')].map(one),
  };
};

const waitFor = (page, fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout });

async function openVerticalTabs(page, base) {
  await page.goto(`${base}/form-test/group-vertical-tabs`);
  await page.waitForLoadState('load');
  // Drupal.behaviors.verticalTabs turns the details elements into tabs; wait for that, not for a fixed delay.
  await waitFor(page, () => document.querySelectorAll('.vertical-tabs__menu-item').length >= 2);
}

async function selectTab(page, title) {
  await page.locator('.vertical-tabs__menu-item', { hasText: title }).locator('.vertical-tabs__menu-link').first().click();
  await waitFor(page, (t) => {
    const item = [...document.querySelectorAll('.vertical-tabs__menu-item')].find((i) => i.textContent.includes(t));
    return !!item && item.classList.contains('is-selected');
  }, title);
  await page.locator('.vertical-tabs__pane:visible').first().waitFor({ state: 'visible' });
}

// The sites are slow on a laptop: one navigation timeout must not end the whole run. Each attempt gets 60 s.
async function login(page, base, path) {
  let last;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { await page.goto(base + path, { timeout: 60000 }); return; }
    catch (e) { last = e; await page.waitForTimeout(2000); }
  }
  throw last;
}

// Rest, hover, keyboard focus and pointer-down on one tab, with a screenshot and the computed styles each time.
async function tabInteractionStates(page, side, label) {
  const entry = {};
  const item = page.locator('.vertical-tabs__menu-item', { hasText: 'First group element' }).first();
  const link = item.locator('.vertical-tabs__menu-link').first();
  const shot = (state) => page.locator('.vertical-tabs').first().screenshot({ path: path.join(out, `tabstates-interaction-${side}-${label}-${state}.png`) });
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  entry.rest = await page.evaluate(tabMetrics);
  await shot('rest');
  await link.hover();
  entry.hover = await page.evaluate(tabMetrics);
  await shot('hover');
  // Focus with the keyboard so :focus-visible applies: click to select the tab, then leave and return with Shift+Tab and Tab.
  await link.click();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  entry.focus = await page.evaluate(tabMetrics);
  await shot('focus');
  const box = await link.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    entry.pointerDown = await page.evaluate(tabMetrics);
    await shot('pointer-down');
    await page.mouse.up();
  }
  return entry;
}

async function runTabStates(browser) {
  const colourModes = [
    { key: 'light', colorScheme: 'light', forcedColors: 'none' },
    { key: 'dark', colorScheme: 'dark', forcedColors: 'none' },
    { key: 'forced-light', colorScheme: 'light', forcedColors: 'active' },
    { key: 'forced-dark', colorScheme: 'dark', forcedColors: 'active' },
  ];
  results.modes.tabstates = {};
  for (const cm of colourModes) {
    console.error(`[eval] tabstates: ${cm.key}`);
    if (cm.forcedColors === 'active' && browserName !== 'chromium') {
      results.modes.tabstates[cm.key] = { skipped: `forced-colours emulation is recorded for Chromium only; ${browserName} was requested` };
      continue;
    }
    results.modes.tabstates[cm.key] = {};
    for (const side of ['before', 'after']) {
      const env = SIDES[side]; const base = `https://${host(env)}`;
      const ctx = await browser.newContext({ viewport: VIEWPORT, colorScheme: cm.colorScheme, forcedColors: cm.forcedColors, ignoreHTTPSErrors: true });
      const page = await ctx.newPage();
      page.setDefaultNavigationTimeout(60000);
      const entry = (results.modes.tabstates[cm.key][side] = {});
      console.error(`[eval] tabstates: ${cm.key} ${side}: logging in`);
      try {
        await login(page, base, loginPath(env));
        await openVerticalTabs(page, base);

        // Active tab without errors, and the inactive tab without errors.
        await selectTab(page, 'Second group element');
        entry.noErrors = await page.evaluate(tabMetrics);
        console.error(`[eval] tabstates: ${cm.key} ${side}: no-error states captured`);
        await page.locator('.vertical-tabs').first().screenshot({ path: path.join(out, `tabstates-${cm.key}-${side}-no-errors.png`) });

        // The fixture accepts the value "bad" in both fields, so each tab can contain an error on its own.
        await selectTab(page, 'First group element');
        await page.locator('[name="element"]').fill('bad');
        await selectTab(page, 'Second group element');
        await page.locator('[name="element_2"]').fill('bad');
        await page.locator('input[type="submit"], [data-drupal-selector="edit-submit"]').first().click();
        await waitFor(page, () => document.querySelectorAll('.vertical-tabs__menu-item.error').length === 2);

        // Active tab that contains an error, and the inactive tab that contains an error.
        await selectTab(page, 'First group element');
        entry.withErrors = await page.evaluate(tabMetrics);
        console.error(`[eval] tabstates: ${cm.key} ${side}: error states captured`);
        await page.locator('.vertical-tabs').first().screenshot({ path: path.join(out, `tabstates-${cm.key}-${side}-errors.png`) });

        if (cm.key === 'light') {
          entry.interaction = await tabInteractionStates(page, side, 'active-error');
        }
      } catch (e) { entry.error = String(e.message).split('\n')[0]; }
      await ctx.close();
    }
  }
}

// ---- reaching the error states ----
async function reach(page, base, kind) {
  if (kind === 'details') {
    await page.goto(`${base}/form_test/details-contains-required-fields`);
    await page.locator('#edit-submit, form [type=submit]').first().click();
    await waitFor(page, () => !!document.querySelector('details.details[data-child-error-count]'));
    const s = page.locator('details[data-drupal-selector="edit-meta"] > summary').first();
    if (await page.locator('details.details[open]').first().count()) await s.click();       // close the first section so the indicator is the only signal
    return page.locator('details[data-drupal-selector="edit-meta"]').first();
  }
  if (kind === 'accordion') {
    // The node form's sidebar sections are accordion-style details (the same URL alias section as #3619127).
    await page.goto(`${base}/node/add/article`);
    const sum = page.locator('details.details:has([name="path[0][alias]"]) > summary').first();
    await sum.click();
    await page.locator('[name="path[0][alias]"]').fill('no-slash');
    await sum.click();      // an invalid alias, section closed again
    await page.locator('#edit-submit, [data-drupal-selector="edit-submit"]').first().click();
    await waitFor(page, () => !!document.querySelector('.messages--error, [role=alert]'));
    return page.locator('details.details.error').first();
  }
  if (kind === 'tabsnarrow') {
    await page.goto(`${base}/admin/config/people/accounts`);
    await page.evaluate(() => { const i = document.querySelector('.vertical-tabs__items input[required]'); if (i) i.value = ''; });
    await page.locator('#edit-submit').click();
    await waitFor(page, () => !!document.querySelector('.messages--error, [role=alert]'));
    return page.locator('.vertical-tabs__items').first();
  }
  await page.goto(`${base}/admin/config/people/accounts`);
  const req = page.locator('.vertical-tabs__pane:visible input[required], .vertical-tabs__pane:visible textarea[required]').first();
  await req.fill('');
  await page.locator('#edit-submit').click();
  await waitFor(page, () => !!document.querySelector('.vertical-tabs__menu-item.error'));
  await page.locator('.vertical-tabs__menu-item:not(.error) .vertical-tabs__menu-link').first().click();       // look at a different tab
  return page.locator('.vertical-tabs__menu-item.error, .vertical-tabs__menu').first();
}

// The element each state is applied to, and how to put the page in that state (hover with the mouse; focus from the keyboard, so :focus-visible applies).
// The marked section (or its plain equivalent on Before). The accordion case is the node form's URL alias section on both sides.
const sectionSel = (kind) => ({ details: ['details[data-drupal-selector="edit-meta"]', 'details.details'], accordion: ['details.details.error', 'details.details:has([name="path[0][alias]"])'], tabsnarrow: ['.vertical-tabs__items details.details.error', '.vertical-tabs__items details.details'], tabs: ['.vertical-tabs__menu-item.error', '.vertical-tabs__menu-item'] }[kind]);
const pickLoc = async (page, kind, inner = '') => { const [err, plain] = sectionSel(kind); const l = page.locator(err + inner); return (await l.count()) ? l.first() : page.locator(plain + inner).first(); };
const summaryOf = (kind) => (kind === 'tabs' ? ' .vertical-tabs__menu-link' : ' > .details__summary');
async function putInState(page, kind, state) {
  await page.mouse.move(0, 0); await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const t = await pickLoc(page, kind, summaryOf(kind));
  if (state === 'hover') await t.hover(); else if (state === 'focus') { await t.focus(); }
  // The theme transitions background and text colour, and there is no DOM event for that. Without a short settle the
  // measurement catches an intermediate colour, which is not the state a person sees.
  await page.waitForTimeout(400);
}
const STATES = ['rest', 'hover', 'focus'];
// Proposals for the forced-colours icon, applied to After by rewriting the CSS in the browser (no environment is changed).
const forcedRewrite = (v) => (css) => css.replace(/background:\s*canvastext\s*;?/gi, v);
const PROPOSALS = {
  currentcolor: { text: 'background: currentColor; forced-color-adjust: none;', rewrite: forcedRewrite('background: currentColor; forced-color-adjust: none;') },
  preserve: { text: 'background: currentColor; forced-color-adjust: preserve-parent-color;', rewrite: forcedRewrite('background: currentColor; forced-color-adjust: preserve-parent-color;') },
  linktext: { text: 'background: LinkText;', rewrite: forcedRewrite('background: LinkText;') },
  // Keep each summary's normal background; instead lift the error bar above it.
  zindex: { text: "drop 'background: transparent' and set .details.error::before { z-index: 1; pointer-events: none }", rewrite: (css) => css.replace(/\/\*\s*Don't obscure error border\.\s*\*\/\s*background:\s*transparent;?/g, '') + '\n.details.error::before { z-index: 1; pointer-events: none; }\n' },
};
const proposalOf = (m) => Object.keys(PROPOSALS).find((k) => m.endsWith('-' + k));
const KINDS = ['details', 'tabs', 'accordion', 'tabsnarrow'];
const baseMode = (m) => (proposalOf(m) ? m.slice(0, -(proposalOf(m).length + 1)) : m);
const results = { variant: slug, when: new Date().toISOString(), environment: { browser: browserName, viewport: VIEWPORT }, modes: {} };

// Run identity: the core commit, both patch stacks with their hashes, and the common base. Recorded even when it cannot be read.
const meta = { variant: slug, issue: v.issue, core: v.core || null, before: v.before.env, after: v.after.env, browser: browserName, viewport: VIEWPORT, modes: MODES };
try { meta.patchState = sidePatchStates(v); } catch (e) { meta.patchState = { error: String(e.message).split('\n')[0] }; }
try { meta.identity = identityRecord(identity(v, { labRoot, envDir })); } catch (e) { meta.identity = { error: String(e.message).split('\n')[0] }; }
meta.commits = { before: gitInfo(v.before.env), after: gitInfo(v.after.env) };
results.meta = meta;

// DDEV hostnames are not always in /etc/hosts (adding them needs sudo), so Chromium maps them to the router.
const hostResolver = browserName === 'chromium' ? ['--host-resolver-rules=MAP *.ddev.site 127.0.0.1'] : [];
const browser = await BROWSERS[browserName].launch({ args: hostResolver });
results.meta.browserVersion = browser.version();
for (const mode of MODES) {
  if (mode === 'tabstates') continue;
  if (mode.startsWith('forced') && browserName !== 'chromium') { results.modes[mode] = { skipped: `forced-colours emulation is recorded for Chromium only; ${browserName} was requested` }; continue; }
  results.modes[mode] = {};
  const sides = proposalOf(mode) ? ['after'] : ['before', 'after'];
  for (const side of sides) {
    const env = SIDES[side]; const base = `https://${host(env)}`;
    const ctx = await browser.newContext({ viewport: VIEWPORT, ignoreHTTPSErrors: true, javaScriptEnabled: mode !== 'nojs',
      colorScheme: baseMode(mode) === 'dark' || mode.includes('forced-dark') ? 'dark' : 'light', forcedColors: mode.startsWith('forced') ? 'active' : 'none' });
    if (proposalOf(mode)) await ctx.route(/\.css(\?|$)/, async (route) => { const r = await route.fetch(); const body = PROPOSALS[proposalOf(mode)].rewrite(await r.text()); await route.fulfill({ response: r, body }); });
    const page = await ctx.newPage();
      page.setDefaultNavigationTimeout(60000);
    await login(page, base, loginPath(env));
    for (const kind of KINDS) {
      await page.setViewportSize(kind === 'accordion' ? { width: Math.max(1400, VIEWPORT.width), height: VIEWPORT.height } : kind === 'tabsnarrow' ? { width: Math.min(480, VIEWPORT.width), height: VIEWPORT.height } : VIEWPORT);
      const key = `${side}-${kind}`; const entry = (results.modes[mode][key] = {});
      try {
        if (mode === 'nojs') {
          // Without JavaScript: submit the form natively and look at the server-rendered result.
          const url = kind === 'details' ? '/form_test/details-contains-required-fields' : kind === 'accordion' ? '/node/add/article' : '/admin/config/people/accounts';
          await page.goto(base + url); if (kind === 'details') await page.locator('#edit-submit, form [type=submit]').first().click();
          await page.waitForLoadState('load');
          entry.noJsErrorMarkers = await page.evaluate(() => ({ detailsError: document.querySelectorAll('details.error').length, childErrorCount: [...document.querySelectorAll('[data-child-error-count]')].length, errorSummary: !!document.querySelector('[role=alert], .messages--error') }));
          await page.screenshot({ path: path.join(out, `${mode}-${key}.png`), fullPage: false }); continue;
        }
        await reach(page, mode === 'farsi' ? base + '/fa' : base, kind);
        await page.evaluate(pageFns); if (baseMode(mode) === 'dark' && !(await page.evaluate(() => document.documentElement.classList.contains('dark-mode')))) await page.evaluate(() => document.documentElement.classList.add('dark-mode'));
        if (mode === 'rtl') { await page.evaluate(() => { document.documentElement.dir = 'rtl'; }); await page.waitForFunction(() => document.documentElement.dir === 'rtl'); }
        const box = kind === 'tabs' ? page.locator('.vertical-tabs').first() : kind === 'tabsnarrow' ? page.locator('.vertical-tabs__items').first() : await pickLoc(page, kind);
        for (const state of (['light', 'dark', 'forced', 'forced-dark', 'light-zindex', 'dark-zindex'].includes(mode) ? STATES : ['rest'])) {
          await putInState(page, kind, state);
          const e = (state === 'rest' ? entry : (results.modes[mode][`${key}-${state}`] = {}));
          Object.assign(e, await page.evaluate(measure, kind)); e.state = state;
          e.plainSummaryBg = await page.evaluate(() => { const x = document.querySelector('details.details:not(.error) > .details__summary'); return x ? getComputedStyle(x).backgroundColor : null; });
          await box.screenshot({ path: path.join(out, `${mode}-${key}${state === 'rest' ? '' : '-' + state}.png`) });
        }
      } catch (e) { entry.error = String(e.message).split('\n')[0]; }
    }
    await ctx.close();
  }
}
if (MODES.includes('tabstates')) await runTabStates(browser);
await browser.close();

// ---- side-by-side images (Before | After [| After with proposal]) ----
const b2 = await chromium.launch(); const ctxI = await b2.newContext({ viewport: { width: 1600, height: 900 } }); const pgI = await ctxI.newPage();
for (const mode of MODES) for (const kind of KINDS) for (const st of ['', '-hover', '-focus']) {
  const files = ['before', 'after'].map((s) => `${mode}-${s}-${kind}${st}.png`).filter((f) => fs.existsSync(path.join(out, f)));
  if (proposalOf(mode)) { const prev = `${baseMode(mode)}-after-${kind}${st}.png`; if (fs.existsSync(path.join(out, prev))) files.unshift(prev); }
  if (files.length < 1) continue;
  const label = (f) => (proposalOf(mode) && !f.startsWith(mode) ? 'After (as in the MR)' : f.includes('-before-') ? 'Before' : proposalOf(mode) ? `After with proposal: ${PROPOSALS[proposalOf(mode)].text}` : 'After');
  const html = `<body style="margin:0;font:14px system-ui;background:#fff;display:flex;gap:16px;padding:12px">${files.map((f) => `<figure style="margin:0"><figcaption><b>${label(f)}</b> (${mode}, ${kind}${st})</figcaption><img src="data:image/png;base64,${fs.readFileSync(path.join(out, f)).toString('base64')}" style="max-width:760px;border:1px solid #888"></figure>`).join('')}</body>`;
  await pgI.setContent(html); await pgI.screenshot({ path: path.join(out, `compare-${mode}-${kind}${st}.png`), fullPage: true });
}
// The four tab states: Before and After, per colour mode.
for (const [cm, sides] of Object.entries(results.modes.tabstates || {})) {
  for (const state of ['no-errors', 'errors']) {
    const files = ['before', 'after'].map((s) => `tabstates-${cm}-${s}-${state}.png`).filter((f) => fs.existsSync(path.join(out, f)));
    if (!files.length) continue;
    const html = `<body style="margin:0;font:14px system-ui;background:#fff;display:flex;gap:16px;padding:12px">${files.map((f) => `<figure style="margin:0"><figcaption><b>${f.includes('-before-') ? 'Before' : 'After'}</b> (${cm}, ${state})</figcaption><img src="data:image/png;base64,${fs.readFileSync(path.join(out, f)).toString('base64')}" style="max-width:760px;border:1px solid #888"></figure>`).join('')}</body>`;
    await pgI.setContent(html); await pgI.screenshot({ path: path.join(out, `compare-tabstates-${cm}-${state}.png`), fullPage: true });
  }
}
await b2.close();
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));

// ---- summary ----
let md = `# #3604037 evaluation (${slug})\n\nRun ${results.when}. Before \`${v.before.env}\`, After \`${v.after.env}\` (the registered After configuration). Browser ${browserName} ${results.meta.browserVersion}, viewport ${VIEWPORT.width}x${VIEWPORT.height}. Automated measurements are a DRAFT: they do not replace a person's look in each mode.\n\n`;
md += `## Run identity\n\n| | Value |\n|---|---|\n| Core | ${JSON.stringify(v.core)} |\n| Before patches | ${(v.before.patches || []).join('<br>') || 'none'} |\n| After patches | ${(v.after.patches || []).join('<br>') || 'none'} |\n| Commits | before \`${meta.commits.before}\`, after \`${meta.commits.after}\` |\n| Patch hashes | ${JSON.stringify((meta.patchState && (meta.patchState.before || meta.patchState.after)) ? { before: (meta.patchState.before || {}).current, after: (meta.patchState.after || {}).current } : meta.patchState)} |\n| Identity | ${JSON.stringify(meta.identity)} |\n\n`;
for (const mode of MODES) {
  if (mode === 'tabstates') {
    md += `## Mode: tabstates (active x contains errors)\n\n`;
    for (const [cm, sides] of Object.entries(results.modes.tabstates || {})) {
      md += `### ${cm}\n\n`;
      if (sides.skipped) { md += `${sides.skipped}\n\n`; continue; }
      for (const [side, e] of Object.entries(sides)) {
        if (e.error) { md += `- **${side}**: could not measure (${e.error})\n`; continue; }
        for (const state of ['noErrors', 'withErrors']) {
          if (!e[state]) continue;
          md += `**${side} — ${state === 'noErrors' ? 'no tab contains an error' : 'both tabs contain an error'}**\n\n`;
          for (const item of e[state].items) {
            md += `- \`${item.title}\` (selected: ${item.isSelected}, error: ${item.hasErrorClass}); border ${item.borderBlockStartColor}; background ${item.backgroundColor}; name "${item.tabName}"; indicator ${item.indicatorText}; fields ${item.paneFields.join(', ')}\n`;
          }
          md += '\n';
        }
        if (e.interaction) {
          md += `Interaction states on the active tab that contains an error (${side}):\n\n`;
          for (const [state, m] of Object.entries(e.interaction)) {
            const it = (m.items || []).find((i) => i.title === 'First group element') || (m.items || [])[0];
            md += `- **${state}**: ${it ? `border ${it.borderBlockStartColor}, background ${it.backgroundColor}, outline ${it.focusOutline || 'none'}` : 'not measured'}\n`;
          }
          md += '\n';
        }
      }
      md += `Images: \`compare-tabstates-${cm}-no-errors.png\`, \`compare-tabstates-${cm}-errors.png\`; per-side \`tabstates-${cm}-*.png\`; interaction \`tabstates-interaction-*.png\`\n\n`;
    }
    continue;
  }
  md += `## Mode: ${mode}\n\n`;
  if (results.modes[mode].skipped) { md += `${results.modes[mode].skipped}\n\n`; continue; }
  for (const [key, e] of Object.entries(results.modes[mode])) {
    if (e.error) { md += `- **${key}**: could not measure (${e.error})\n`; continue; }
    if (e.noJsErrorMarkers) { md += `- **${key}** (JavaScript off): ${JSON.stringify(e.noJsErrorMarkers)}\n`; continue; }
    if (!e.found) { md += `- **${key}**: no "contains an error" marker found${key.startsWith('before') ? ' (expected on Before: the change is not there)' : ' (UNEXPECTED on After)'}\n`; continue; }
    md += `\n**${key}**: ${JSON.stringify(e.info)}\n\n| Check | Foreground | Background | Ratio | Needs | Result |\n|---|---|---|---|---|---|\n` + e.rows.map((r) => `| ${r.what} | ${r.fg} | ${r.bg} | ${r.ratio}:1 | ${r.need}:1 | ${r.pass ? '✓ pass' : '✗ FAIL'}${r.note ? ' (' + r.note + ')' : ''} |`).join('\n') + '\n\n';
  }
  md += `Images: \`compare-${mode}-details*.png\`, \`compare-${mode}-tabs*.png\` (\`-hover\` and \`-focus\` are the hover and keyboard-focus states)\n\n`;
}
fs.writeFileSync(path.join(out, 'SUMMARY.md'), md);
console.log(path.relative(labRoot, out) + '/SUMMARY.md');
