// Replay #2951317 with trusted input. Run against a built registered pair.
//
// Three modes, chosen from the variant slug:
//   *-regression : extended fixture (sections A-I) at /regression, default novalidate.
//   *-native*    : minimal native-validation form at /native, enable_html5_validation on.
//   anything else: the original October scenario at the original route.
//
// The regression fixture is test-only test support: it is applied to both sides by
// reports/issues/2951317/branches/2951317-shared-fixture-v2.patch.
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { envDir } from '../compare/lib.mjs';
import { runArgs, launch, openSide, axeScan, baseResults, writeRun, contextMarkdown, speechMarkdown, pageContext } from './lib/lab-run.mjs';

const run = runArgs({ slug: '2951317-pinned' });
const MODE = run.slug.includes('native') ? 'native' : (run.slug.includes('regression') || run.slug.includes('corrected')) ? 'regression' : 'legacy';
const ROUTES = {
  legacy: '/admin/config/development/lab-radios-2951317',
  regression: '/admin/config/development/lab-radios-2951317/regression',
  native: '/admin/config/development/lab-radios-2951317/native',
};
const route = ROUTES[MODE];
// --direct: the shared DDEV router/hosts can be unavailable in a sandboxed session; each project's
// own HTTPS port serves the same Drupal site. The default remains the lab's https://<hostname> path.
if (run.direct) {
  const direct = (env) => {
    try {
      const j = JSON.parse(execFileSync('ddev', ['describe', '-j'], { cwd: envDir(env), encoding: 'utf8' }));
      return (j.raw.urls || []).find((u) => u.startsWith('https://127.0.0.1:')) || null;
    } catch { return null; }
  };
  const before = direct(run.v.before.env), after = direct(run.v.after.env);
  if (!before || !after) throw new Error('--direct: could not read a direct HTTPS URL for both sides');
  run.baseUrls = { before, after };
  console.log(`direct bases: before ${before} after ${after}`);
}
const FORM = 'form[id^="lab-radios-2951317"]';

// One DOM probe shared by every new-mode stage. It records what the reporter needs
// (required state, ownership, validity, markers, visibility, focus) and nothing it
// would have to infer. It never changes the page.
const probe = (page) => page.evaluate(() => {
  const isVisible = (el) => {
    if (!el) return null;
    try { return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); }
    catch { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
  };
  const css = (el) => {
    if (!el) return null;
    try { return el.className && typeof el.className === 'string' ? el.className : (el.getAttribute('class') || ''); }
    catch { return null; }
  };
  const xpath = (el) => {
    if (!el) return null;
    const parts = [];
    while (el && el.nodeType === 1 && el !== document.documentElement) {
      let i = 1;
      for (let s = el.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === el.tagName) i++;
      parts.unshift(`${el.tagName.toLowerCase()}[${i}]`);
      el = el.parentElement;
    }
    return `/html/${parts.join('/')}`;
  };
  const marker = (el) => {
    const after = getComputedStyle(el, '::after');
    return {
      tag: el.tagName, text: (el.textContent || '').trim().slice(0, 100), classes: css(el),
      visible: isVisible(el), afterContent: after.content, afterColor: after.color,
      selector: el.id ? `#${el.id}` : null, xpath: xpath(el),
    };
  };
  const labelFor = (input) => {
    const label = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
    return label ? { text: (label.textContent || '').trim(), classes: css(label), marker: label.classList.contains('js-form-required') } : null;
  };
  const names = [...new Set([...document.querySelectorAll('input[type="radio"]')].map((r) => r.name))].sort();
  const groups = {};
  for (const name of names) {
    const inputs = [...document.querySelectorAll(`input[type="radio"][name="${CSS.escape(name)}"]`)];
    if (!inputs.length) continue;
    const first = inputs[0];
    const fieldset = first.closest('fieldset');
    const owners = [];
    for (let a = first; a && a !== document.body; a = a.parentElement) {
      if (a.nodeType === 1 && (a.hasAttribute('data-drupal-states') || a.tagName === 'FIELDSET' || a.tagName === 'DETAILS')) {
        owners.push({
          tag: a.tagName, id: a.id || null, role: a.getAttribute('role'),
          requiredAttr: a.hasAttribute('required'), states: a.getAttribute('data-drupal-states'),
          classes: css(a),
        });
      }
    }
    const legend = fieldset ? fieldset.querySelector('legend') : null;
    groups[name] = {
      name,
      count: inputs.length,
      ids: inputs.map((i) => i.id),
      requiredCount: inputs.filter((i) => i.required).length,
      requiredValues: inputs.filter((i) => i.required).map((i) => i.value),
      checked: inputs.filter((i) => i.checked).map((i) => i.value),
      disabledValues: inputs.filter((i) => i.disabled).map((i) => i.value),
      groupValid: !inputs.some((i) => i.willValidate && !i.validity.valid),
      rawAllValid: inputs.every((i) => i.validity.valid),
      options: inputs.map((i) => ({
        value: i.value, id: i.id, required: i.required, disabled: i.disabled, checked: i.checked,
        visible: isVisible(i), willValidate: i.willValidate,
        valid: i.validity.valid, valueMissing: i.validity.valueMissing, customError: i.validity.customError,
        message: i.validationMessage, label: labelFor(i),
        xpath: xpath(i), selector: `input[type="radio"][name="${i.name}"][value="${i.value}"]`,
      })),
      fieldset: fieldset ? {
        id: fieldset.id || null, role: fieldset.getAttribute('role'), requiredAttr: fieldset.hasAttribute('required'),
        legendText: legend ? (legend.textContent || '').trim() : null,
        legendMarkers: [...fieldset.querySelectorAll('legend .js-form-required, legend .form-required')].map(marker),
        optionMarkers: [...fieldset.querySelectorAll('label.js-form-required, label.form-required')].map(marker),
        dataStates: fieldset.getAttribute('data-drupal-states'),
        xpath: xpath(fieldset), selector: fieldset.id ? `#${CSS.escape(fieldset.id)}` : null,
      } : null,
      owners,
      xpath: xpath(first),
    };
  }
  const triggers = {};
  for (const el of document.querySelectorAll('input[type="checkbox"][name]')) {
    triggers[el.name] = { checked: el.checked, disabled: el.disabled, id: el.id, visible: isVisible(el), label: labelFor(el)?.text || null };
  }
  const controls = [...document.querySelectorAll('input:not([type="radio"]):not([type="hidden"]), select, textarea')]
    .filter((el) => el.name)
    .map((el) => ({
      name: el.name, type: el.type || el.tagName.toLowerCase(), required: el.required, disabled: el.disabled,
      visible: isVisible(el), willValidate: el.willValidate, value: el.value,
      valid: el.validity.valid, valueMissing: el.validity.valueMissing, message: el.validationMessage,
      label: labelFor(el),
    }));
  const allMarkers = [...document.querySelectorAll('.js-form-required')].map(marker);
  const form = document.querySelector('form[id^="lab-radios-2951317"]');
  const focused = document.activeElement && document.activeElement !== document.body ? {
    tag: document.activeElement.tagName, id: document.activeElement.id || null,
    name: document.activeElement.name || null, type: document.activeElement.type || null,
    text: (document.activeElement.textContent || '').trim().slice(0, 60),
    xpath: xpath(document.activeElement),
  } : null;
  return {
    url: location.pathname,
    groups, triggers, controls, allMarkers, markerCount: allMarkers.length, focused,
    form: form ? {
      id: form.id, noValidate: form.noValidate, action: form.getAttribute('action'), method: form.method,
      submitterNoValidate: [...form.querySelectorAll('[type="submit"]')].map((b) => ({ id: b.id, value: b.value, formNoValidate: b.formNoValidate })),
    } : null,
    events: (window.__labStateEvents || []).splice(0),
  };
});

// Record the state:required/optional/visible/disabled events and their exact targets.
// Installed after load, so initial attach-time events are read from the DOM owners instead.
const installStateRecorder = (page) => page.evaluate(() => {
  window.__labStateEvents = [];
  if (!window.jQuery || window.__labStateHook) return;
  window.__labStateHook = true;
  const $ = window.jQuery;
  $(document).on('state:required state:optional state:visible state:disabled', (e) => {
    const t = e.target;
    window.__labStateEvents.push({
      type: e.type, value: e.value ?? null, trigger: e.trigger === true,
      target: {
        tag: t.tagName, id: t.id || null, role: t.getAttribute ? t.getAttribute('role') : null,
        name: t.name || null, states: t.getAttribute ? t.getAttribute('data-drupal-states') : null,
        classes: t.className || null,
      },
    });
  });
});

async function replayRegression(side) {
  const { page, base, rec } = await openSide(run, side);
  const states = {};
  const capture = async (label, meta = {}) => {
    const st = await probe(page);
    if (meta.aria) st.aria = await page.locator(FORM).ariaSnapshot();
    if (meta.axe) st.axe = await axeScan(page);
    st.jsErrors = rec.jsErrors.slice();
    if (meta.shot) await page.screenshot({ path: path.join(run.out, `${side}-${label}.png`), fullPage: false });
    states[label] = st;
    return st;
  };
  const tick = () => page.waitForTimeout(80);
  const setCheckbox = async (name, checked = true) => {
    const loc = page.locator(`input[type="checkbox"][name="${name}"]`);
    if (checked) await loc.check(); else await loc.uncheck();
    await tick();
  };
  const pick = async (name, value) => {
    await page.locator(`input[type="radio"][name="${name}"][value="${value}"]`).check();
    await tick();
  };
  try {
    await page.goto(base + route);
    await page.locator(FORM).waitFor();
    rec.pages.push(await pageContext(page));
    await installStateRecorder(page);
    await capture('initial', { aria: true, axe: true, shot: true });

    // A. Independent static groups; an unrelated control must change nothing.
    await setCheckbox('a_unrelated');
    await capture('a-unrelated');

    // B. Two independent dynamic groups in one ordinary fieldset.
    await pick('b_group_two', 'two_a');
    await setCheckbox('b_require_one');
    await capture('b-one-required', { aria: true });
    await setCheckbox('b_require_two');
    await capture('b-both-required');
    await setCheckbox('b_require_one', false);
    await capture('b-two-only');
    await setCheckbox('b_require_two', false);
    await capture('b-optional-selected');

    // C. Conditional required state on an enclosing fieldset (documented as unsupported).
    await setCheckbox('c_require_container');
    await capture('c-required-on', { aria: true, axe: true, shot: true });
    await setCheckbox('c_require_container', false);
    await capture('c-required-off');
    await setCheckbox('c_require_container');
    await capture('c-required-on-2');
    await setCheckbox('c_require_container', false);
    await capture('c-required-off-2', { aria: true, shot: true });

    // D. Other enclosing elements.
    for (const [trigger, prefix] of [
      ['d_require_container', 'd-container'],
      ['d_require_details', 'd-details'],
      ['d_require_nested', 'd-nested'],
    ]) {
      await setCheckbox(trigger);
      await capture(`${prefix}-on`, { aria: true });
      await setCheckbox(trigger, false);
      await capture(`${prefix}-off`);
    }

    // E. Multiple _none options.
    await pick('e_group_one', '_none');
    await capture('e-one-none');
    await setCheckbox('e_require_one');
    await capture('e-one-none-required', { aria: true });
    await pick('e_group_two', '_none');
    await setCheckbox('e_require_two');
    await capture('e-both-none-required', { aria: true, shot: true });
    await pick('e_group_two', 'e2a');
    await capture('e-two-valid-one-none');
    await setCheckbox('e_require_one', false);
    await setCheckbox('e_require_two', false);
    await capture('e-none-optional');
    // Diagnostic: one required state on a wrapper that contains two _none groups.
    await pick('e_shared_one', '_none');
    await pick('e_shared_two', '_none');
    await setCheckbox('e_require_shared');
    await capture('e-shared-required', { aria: true });
    await setCheckbox('e_require_shared', false);
    await pick('e_generic_none', '_none');
    await setCheckbox('e_require_generic');
    await capture('e-generic-none-required', { aria: true });
    await pick('e_generic_none', 'eg1');
    await capture('e-generic-valid');
    await setCheckbox('e_require_generic', false);

    // F. Required-marker isolation on an enclosing wrapper without radios.
    await setCheckbox('f_require_outer');
    await capture('f-outer-required', { aria: true, shot: true });
    await setCheckbox('f_require_outer', false);
    await capture('f-outer-optional', { aria: true, shot: true });
    // F2. Supported marker isolation around a checkboxes required state.
    await setCheckbox('f2_require');
    await capture('f2-required-on', { aria: true });
    await setCheckbox('f2_require', false);
    await capture('f2-required-off', { aria: true });

    // G. Custom validity owned by an independent script (lab_radios_2951317/js/regression.js).
    await pick('g_group', '_none');
    await setCheckbox('g_require');
    await capture('g-none-required', { aria: true, shot: true });
    await pick('g_group', 'g1');
    await capture('g-valid');
    await setCheckbox('g_require', false);
    await capture('g-optional');

    // H. Disabled options.
    await setCheckbox('h_require_first');
    await capture('h-disabled-first-required', { aria: true });
    await setCheckbox('h_require_first', false);
    await pick('h_disabled_first', '_none');
    await setCheckbox('h_require_first');
    await capture('h-disabled-first-none-required', { aria: true, shot: true });
    await setCheckbox('h_require_first', false);
    await setCheckbox('h_require_selected');
    await capture('h-selected-required');
    await pick('h_mixed', '_none');
    await setCheckbox('h_require_mixed');
    await capture('h-mixed-required', { aria: true });
    await pick('h_dynamic', '_none');
    await setCheckbox('h_require_dynamic');
    await capture('h-dynamic-required');
    await setCheckbox('h_disable_dynamic');
    await capture('h-dynamic-disabled', { aria: true });

    // I. AJAX replacement, repeated.
    await page.getByRole('button', { name: 'Replace AJAX group' }).click();
    await page.waitForFunction(() => document.querySelector('#lab-i-wrapper legend')?.textContent.includes('generation 1'), null, { timeout: 10000 }).catch(() => {});
    await capture('i-after-replace-1', { aria: true });
    await setCheckbox('i_require');
    await capture('i-required');
    await pick('i_group', 'i1');
    await capture('i-selected');
    await page.getByRole('button', { name: 'Replace AJAX group' }).click();
    await page.waitForFunction(() => document.querySelector('#lab-i-wrapper legend')?.textContent.includes('generation 2'), null, { timeout: 10000 }).catch(() => {});
    await capture('i-after-replace-2', { aria: true });
    await setCheckbox('i_require', false);
    await setCheckbox('i_require');
    await capture('i-required-again');
    await pick('i_group', 'i2');
    await capture('i-selected-again');

    // One real submission of the default-novalidate form, for noValidate/POST evidence.
    let postCount = 0;
    const record = (request) => { if (request.method() === 'POST' && new URL(request.url()).pathname === route) postCount++; };
    page.on('request', record);
    await page.getByRole('button', { name: 'Save regression form' }).click().catch(async () => {
      await page.locator('input[type="submit"]').click();
    });
    await page.waitForTimeout(1200);
    page.off('request', record);
    const submitState = await probe(page);
    submitState.postCount = postCount;
    submitState.acceptedMessage = (await page.locator('body').innerText()).includes('Regression form accepted. No content was saved.');
    submitState.validationErrors = await page.locator('.form-item--error, [aria-invalid="true"]').count();
    states['submit'] = submitState;

    rec.states = states;
    return rec;
  } finally {
    await rec.close(run.out);
  }
}

async function replayNative(side) {
  const { page, base, rec } = await openSide(run, side);
  const states = {};
  const capture = async (label, meta = {}) => {
    const st = await probe(page);
    if (meta.aria) st.aria = await page.locator(FORM).ariaSnapshot();
    if (meta.axe) st.axe = await axeScan(page);
    st.jsErrors = rec.jsErrors.slice();
    if (meta.shot) await page.screenshot({ path: path.join(run.out, `${side}-${label}.png`), fullPage: false });
    states[label] = st;
    return st;
  };
  const postCount = () => {
    const state = { n: 0 };
    const handler = (request) => { if (request.method() === 'POST' && new URL(request.url()).pathname === route) state.n++; };
    page.on('request', handler);
    state.stop = () => page.off('request', handler);
    return state;
  };
  const submit = async (label) => {
    const posts = postCount();
    // A blocked native submit performs no navigation: wait out the navigation
    // window, then read the page. A real POST is awaited before probing.
    const navigation = page.waitForNavigation({ waitUntil: 'load', timeout: 6000 }).catch(() => null);
    await page.getByRole('button', { name: 'Save native form' }).click({ noWaitAfter: true });
    await navigation;
    await page.waitForLoadState('load').catch(() => {});
    await page.waitForTimeout(300);
    const st = await probe(page);
    st.postCount = posts.n;
    st.acceptedMessage = (await page.locator('body').innerText()).includes('Native form accepted. No content was saved.');
    st.validationErrors = await page.locator('.form-item--error, [aria-invalid="true"]').count();
    posts.stop();
    states[label] = st;
    return st;
  };
  try {
    await page.goto(base + route);
    await page.locator(FORM).waitFor();
    rec.pages.push(await pageContext(page));
    await installStateRecorder(page);
    await capture('initial', { aria: true, axe: true, shot: true });
    await submit('submit-empty');
    await page.locator('input[type="radio"][name="n_required"][value="na"]').check();
    await page.waitForTimeout(80);
    await capture('selected', { aria: true });
    await submit('submit-valid');
    // Keyboard activation: ensure a valid selection survived the rebuild, focus the
    // button and press Enter, without a pointer click.
    await page.locator('input[type="radio"][name="n_required"][value="na"]').check().catch(() => {});
    await page.waitForTimeout(80);
    const posts = postCount();
    const keyboardNav = page.waitForNavigation({ waitUntil: 'load', timeout: 6000 }).catch(() => null);
    await page.getByRole('button', { name: 'Save native form' }).focus();
    await page.keyboard.press('Enter');
    await keyboardNav;
    await page.waitForLoadState('load').catch(() => {});
    await page.waitForTimeout(300);
    const kb = await probe(page);
    kb.postCount = posts.n;
    kb.acceptedMessage = (await page.locator('body').innerText()).includes('Native form accepted. No content was saved.');
    posts.stop();
    states['submit-keyboard'] = kb;
    rec.states = states;
    return rec;
  } finally {
    await rec.close(run.out);
  }
}

// ---- Original October replay (kept so the historical comparison stays reproducible).
async function replayLegacy(side) {
  const { page, base, rec } = await openSide(run, side);
  const states = {};
  const probeLegacy = (pg) => pg.evaluate(() => {
    const groups = {};
    for (const name of ['static_required', 'static_default', 'optional', 'dynamic']) {
      const inputs = [...document.querySelectorAll(`input[type=radio][name="${name}"]`)];
      if (!inputs.length) throw new Error(`Shared fixture missing group: ${name}`);
      const fieldset = inputs[0].closest('fieldset');
      groups[name] = {
        fieldsetRequired: fieldset.hasAttribute('required'),
        role: fieldset.getAttribute('role'),
        required: inputs.filter((e) => e.required).length,
        count: inputs.length,
        selected: inputs.find((e) => e.checked)?.value ?? null,
        valid: inputs.every((e) => e.validity.valid),
        noneVisible: inputs.find((e) => e.value === '_none')?.checkVisibility() ?? null,
        legendMarkers: fieldset.querySelectorAll('legend .form-required').length,
        optionMarkers: fieldset.querySelectorAll('label.form-required').length,
        markup: fieldset.outerHTML,
      };
    }
    return groups;
  });
  const capture = async (name) => {
    states[name] = await probeLegacy(page);
    states[name].aria = await page.locator('form#lab-radios-2951317').ariaSnapshot();
    states[name].axe = await axeScan(page);
    await page.screenshot({ path: path.join(run.out, `${side}-${name}.png`), fullPage: true });
  };
  try {
    await page.goto(base + route);
    await page.locator('input[name=dynamic]').first().waitFor();
    await capture('initial');
    await page.locator('input[name=require_dynamic]').check();
    await capture('empty-required');
    await page.locator('input[name=require_dynamic]').uncheck();
    await page.locator('input[name=dynamic][value="_none"]').check();
    await page.locator('input[name=require_dynamic]').check();
    await capture('none-required');
    await page.locator('input[name=static_required][value=red]').check();
    const submitter = page.locator('input[type=submit]');
    const validation = await submitter.evaluate((button) => ({
      formNoValidate: button.form.noValidate,
      submitterNoValidate: button.formNoValidate,
    }));
    const nativeValidationEnabled = !validation.formNoValidate && !validation.submitterNoValidate;
    const beforeSubmit = await probeLegacy(page);
    const invalidBefore = beforeSubmit.dynamic.valid === false;
    let postCount = 0;
    const recordPost = (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === route) postCount++;
    };
    page.on('request', recordPost);
    const submission = (!nativeValidationEnabled || !invalidBefore)
      ? page.waitForEvent('load', { timeout: 15000 }) : null;
    await submitter.focus();
    await page.keyboard.press('Enter');
    if (submission) await submission;
    else await page.waitForTimeout(300);
    page.off('request', recordPost);
    states.submit = {
      ...validation,
      nativeValidationEnabled,
      invalidBefore,
      postCount,
      acceptedMessage: (await page.locator('body').innerText()).includes('Test form accepted. No content was saved.'),
      stayedOnForm: new URL(page.url()).pathname === route,
      invalidDynamic: await page.locator('input[name=dynamic]:invalid').count(),
      focusedName: await page.evaluate(() => document.activeElement?.name ?? null),
      activeElement: await page.evaluate(() => ({ tag: document.activeElement?.tagName, id: document.activeElement?.id })),
    };
    await page.locator('input[name=require_dynamic]').uncheck();
    await capture('none-optional');
    await page.locator('input[name=dynamic][value=red]').check();
    await page.locator('input[name=require_dynamic]').check();
    await page.locator('input[name=dynamic][value=red]').focus();
    await page.keyboard.press('ArrowDown');
    await capture('real-required');
    await page.locator('input[name=require_dynamic]').uncheck();
    await page.locator('input[name=require_dynamic]').check();
    await capture('real-retoggled');
    rec.states = states;
    return rec;
  } finally {
    await rec.close(run.out);
  }
}

const { browser, environment } = await launch(run);
run.browser = browser;
const results = baseResults(run, environment);
try {
  for (const side of ['before', 'after']) {
    results.sides[side] = MODE === 'regression' ? await replayRegression(side)
      : MODE === 'native' ? await replayNative(side) : await replayLegacy(side);
  }
} finally { await browser.close(); }

const B = results.sides.before.states;
const A = results.sides.after.states;
const G = (side, state, name) => (side === 'before' ? B : A)[state]?.groups?.[name];

// ---- Checks. Each records both sides, whether the scenario is supported usage,
// and a classification derived from behaviour, never from attribute counts alone.
const checks = [];
function addCheck({ id, scenario, label, supported = true, test, note = '' }) {
  const okBefore = test(G('before', scenario.state, scenario.group), B);
  const okAfter = test(G('after', scenario.state, scenario.group), A);
  let classification;
  if (supported === false) classification = 'unsupported-or-uncertain';
  else if (okBefore && okAfter) classification = 'unchanged';
  else if (!okBefore && okAfter) classification = 'improvement';
  else if (okBefore && !okAfter) classification = 'introduced-regression';
  else classification = 'existing-defect';
  checks.push({ id, label, state: scenario.state, group: scenario.group, supported, okBefore, okAfter, classification, note });
}
const requiredIs = (g, n) => !!g && g.requiredCount === n;
const checkedIs = (g, value) => !!g && g.checked.includes(value);
const valid = (g) => !!g && g.groupValid;
const legendMarkers = (g) => (g?.fieldset?.legendMarkers || []).length;
const optionHasCustom = (g, value) => !!g?.options?.find((o) => o.value === value)?.customError;

if (MODE === 'regression') {
// A.
addCheck({ id: 'A1', label: 'Static required group inputs carry required after (intended fix)', scenario: { state: 'a-unrelated', group: 'a_required' }, test: (g) => requiredIs(g, 2) });
addCheck({ id: 'A2', label: 'Static required group fieldset no longer carries required after', scenario: { state: 'a-unrelated', group: 'a_required' }, test: (g) => g?.fieldset?.requiredAttr === false });
addCheck({ id: 'A3', label: 'Default selection is retained', scenario: { state: 'a-unrelated', group: 'a_default' }, test: (g) => checkedIs(g, 'blue') });
addCheck({ id: 'A4', label: 'Optional group stays optional', scenario: { state: 'a-unrelated', group: 'a_optional' }, test: (g) => requiredIs(g, 0) });
addCheck({ id: 'A5', label: 'Required textfield keeps its marker and required attribute', scenario: { state: 'a-unrelated', group: null }, test: (_g, states) => {
  const c = states['a-unrelated'].controls.find((x) => x.name === 'a_text_required');
  return !!c && c.required && !!c.label?.marker;
} });
addCheck({ id: 'A6', label: 'Optional textfield stays optional and unmarked', scenario: { state: 'a-unrelated', group: null }, test: (_g, states) => {
  const c = states['a-unrelated'].controls.find((x) => x.name === 'a_text_optional');
  return !!c && !c.required && !c.label?.marker;
} });
addCheck({ id: 'A7', label: 'No required marker is placed on individual radio option labels', scenario: { state: 'a-unrelated', group: 'a_required' }, test: (g) => (g?.fieldset?.optionMarkers || []).length === 0 && (g?.options || []).every((o) => !String(o.label?.classes || '').includes('form-required')) });

// B.
addCheck({ id: 'B1', label: 'Own trigger required only its own group', scenario: { state: 'b-one-required', group: 'b_group_one' }, test: (g) => requiredIs(g, 2) });
addCheck({ id: 'B2', label: 'One group required leaves the sibling optional', scenario: { state: 'b-one-required', group: 'b_group_two' }, test: (g) => requiredIs(g, 0) });
addCheck({ id: 'B3', label: 'Second trigger required its own group only', scenario: { state: 'b-two-only', group: 'b_group_two' }, test: (g) => requiredIs(g, 2) });
addCheck({ id: 'B4', label: 'Removing one trigger left the sibling required', scenario: { state: 'b-two-only', group: 'b_group_one' }, test: (g) => requiredIs(g, 0) });
addCheck({ id: 'B5', label: 'Both triggers require both groups', scenario: { state: 'b-both-required', group: 'b_group_one' }, test: (g, states) => requiredIs(g, 2) && requiredIs(states['b-both-required'].groups.b_group_two, 2) });
addCheck({ id: 'B6', label: 'Selection survives independent toggles', scenario: { state: 'b-optional-selected', group: 'b_group_two' }, test: (g) => checkedIs(g, 'two_a') });
addCheck({ id: 'B7', label: 'Required marker appears only on the triggered group legend', scenario: { state: 'b-one-required', group: 'b_group_one' }, test: (g, states) => legendMarkers(g) === 1 && legendMarkers(states['b-one-required'].groups.b_group_two) === 0 });

// C. Documented as unsupported usage ("You can't use 'required' with the field containers").
addCheck({ id: 'C1', label: 'Enclosing required fieldset leaves the explicitly required group required', supported: false, scenario: { state: 'c-required-on', group: 'c_first' }, test: (g) => requiredIs(g, 2) });
addCheck({ id: 'C2', label: 'Enclosing required fieldset leaves the optional group optional', supported: false, scenario: { state: 'c-required-on', group: 'c_second' }, test: (g) => requiredIs(g, 0) });
addCheck({ id: 'C3', label: 'Removing the enclosing state leaves the explicitly required group required', supported: false, scenario: { state: 'c-required-off-2', group: 'c_first' }, test: (g) => requiredIs(g, 2) });
addCheck({ id: 'C4', label: 'Enclosing fieldset state does not strip the child legend marker', supported: false, scenario: { state: 'c-required-off-2', group: 'c_first' }, test: (g) => legendMarkers(g) === 1 });
addCheck({ id: 'C0', label: 'Diagnostic: a statically required group keeps its required inputs at initialization despite the enclosing false state', supported: false, scenario: { state: 'initial', group: 'c_first' }, test: (g) => requiredIs(g, 2) });
addCheck({ id: 'C5', label: 'Repeated transitions end in the starting state', supported: false, scenario: { state: 'c-required-off-2', group: 'c_second' }, test: (g) => requiredIs(g, 0) });

// D.
for (const [prefix, required, optional] of [
  ['d-container', 'd_con_first', 'd_con_second'],
  ['d-details', 'd_det_first', 'd_det_second'],
  ['d-nested', 'd_nest_first', 'd_nest_second'],
]) {
  addCheck({ id: `D-${prefix}-1`, label: `${prefix}: required state does not make the optional sibling required`, supported: false, scenario: { state: `${prefix}-on`, group: optional }, test: (g) => requiredIs(g, 0) });
  addCheck({ id: `D-${prefix}-2`, label: `${prefix}: removing the state does not make the required sibling optional`, supported: false, scenario: { state: `${prefix}-off`, group: required }, test: (g) => requiredIs(g, 2) });
}

// E.
addCheck({ id: 'E1', label: 'None hides and the group becomes invalid only when its own trigger is on', scenario: { state: 'e-one-none-required', group: 'e_group_one' }, test: (g) => !!g?.options.find((o) => o.value === '_none' && o.visible === false) && !valid(g) });
addCheck({ id: 'E2', label: 'The sibling group keeps its None option and validity', scenario: { state: 'e-one-none-required', group: 'e_group_two' }, test: (g) => !!g?.options.find((o) => o.value === '_none' && o.visible === true) && valid(g) });
addCheck({ id: 'E3', label: 'Both groups with None selected are independently invalid when both are required', scenario: { state: 'e-both-none-required', group: 'e_group_one' }, test: (g, states) => !valid(g) && !valid(states['e-both-none-required'].groups.e_group_two) });
addCheck({ id: 'E4', label: 'A valid selection in one group clears only that group', scenario: { state: 'e-two-valid-one-none', group: 'e_group_two' }, test: (g, states) => valid(g) && !valid(states['e-two-valid-one-none'].groups.e_group_one) });
addCheck({ id: 'E5', label: 'A shared-wrapper required state leaves each group with its own validity', supported: false, scenario: { state: 'e-shared-required', group: 'e_shared_two' }, test: (g) => !valid(g) });
addCheck({ id: 'E6', label: 'A generic _none option keeps its ordinary behaviour', supported: false, scenario: { state: 'e-generic-none-required', group: 'e_generic_none' }, test: (g) => !!g?.options.find((o) => o.value === '_none' && o.visible === true) && valid(g) });
addCheck({ id: 'E7', label: 'Selecting a real option after a generic _none clears invalidity', scenario: { state: 'e-generic-valid', group: 'e_generic_none' }, test: (g) => valid(g) && checkedIs(g, 'eg1') });

// F.
addCheck({ id: 'F1', label: 'Diagnostic: the false enclosing required state strips the nested checkboxes legend marker', supported: false, scenario: { state: 'f-outer-required', group: null }, test: (_g, states) => {
  const marker = states['f-outer-required'].allMarkers.find((m) => m.text.includes('F required checkboxes'));
  return !!marker && marker.tag === 'SPAN';
} });
addCheck({ id: 'F2', label: 'Diagnostic: the false enclosing required state strips the nested fieldset legend marker', supported: false, scenario: { state: 'f-outer-required', group: null }, test: (_g, states) => {
  return states['f-outer-required'].allMarkers.some((m) => m.text.includes('F nested required fieldset'));
} });
addCheck({ id: 'F3', label: 'Diagnostic: the false enclosing state strips the required textfield label (pre-existing label removal)', supported: false, scenario: { state: 'f-outer-required', group: null }, test: (_g, states) => {
  const c = states['f-outer-required'].controls.find((x) => x.name === 'f_text_required');
  return !!c && !!c.label?.marker;
} });
addCheck({ id: 'F4', label: 'Optional textfield has no required marker', scenario: { state: 'f-outer-required', group: null }, test: (_g, states) => {
  const c = states['f-outer-required'].controls.find((x) => x.name === 'f_text_optional');
  return !!c && !c.label?.marker;
} });
addCheck({ id: 'F5', label: 'Diagnostic: deactivating the wrapper strips the unrelated nested legend marker', supported: false, scenario: { state: 'f-outer-optional', group: null }, test: (_g, states) => {
  return states['f-outer-optional'].allMarkers.some((m) => m.text.includes('F nested required fieldset'));
} });
addCheck({ id: 'F6', label: 'Diagnostic: the false state also strips the unrelated required textfield label (pre-existing)', supported: false, scenario: { state: 'f-outer-optional', group: null }, test: (_g, states) => {
  const c = states['f-outer-optional'].controls.find((x) => x.name === 'f_text_required');
  return !!c && !!c.label?.marker;
} });
addCheck({ id: 'F7', label: 'Supported: a checkboxes required state leaves the sibling radios legend marker', scenario: { state: 'f2-required-on', group: 'f2_required_radios' }, test: (g) => legendMarkers(g) === 1 });
addCheck({ id: 'F8', label: 'Supported: a checkboxes required state leaves the sibling required textfield marker', scenario: { state: 'f2-required-on', group: null }, test: (_g, states) => {
  const c = states['f2-required-on'].controls.find((x) => x.name === 'f2_required_text');
  return !!c && c.required && !!c.label?.marker;
} });
addCheck({ id: 'F9', label: 'Supported: the sibling optional textfield stays unmarked', scenario: { state: 'f2-required-on', group: null }, test: (_g, states) => {
  const c = states['f2-required-on'].controls.find((x) => x.name === 'f2_optional_text');
  return !!c && !c.required && !c.label?.marker;
} });
addCheck({ id: 'F10', label: 'Supported: removing the checkboxes state leaves the sibling markers intact', scenario: { state: 'f2-required-off', group: 'f2_required_radios' }, test: (g, states) => legendMarkers(g) === 1 && !!states['f2-required-off'].controls.find((x) => x.name === 'f2_required_text')?.label?.marker });

// G. Custom validity owned by the independent fixture script.
addCheck({ id: 'G1', label: 'Independent custom validity is present initially', scenario: { state: 'initial', group: 'g_group' }, test: (g) => optionHasCustom(g, 'g1') && !!g.options.find((o) => o.value === 'g1')?.message });
addCheck({ id: 'G2', label: 'Enabling required must not destroy another owner\'s custom message', scenario: { state: 'g-none-required', group: 'g_group' }, test: (g) => !!g.options.find((o) => o.value === 'g1')?.message?.includes('Custom constraint from another script') });

// H. Disabled options.
addCheck({ id: 'H1', label: 'Disabled first option still blocks an empty required group', scenario: { state: 'h-disabled-first-required', group: 'h_disabled_first' }, test: (g) => !valid(g) });
addCheck({ id: 'H2', label: 'A disabled first option still blocks a checked-but-hidden None while required', scenario: { state: 'h-disabled-first-none-required', group: 'h_disabled_first' }, test: (g) => !valid(g) });
addCheck({ id: 'H3', label: 'A disabled checked option does not make the group invalid', scenario: { state: 'h-selected-required', group: 'h_selected' }, test: (g) => valid(g) && checkedIs(g, 'h1s') });
addCheck({ id: 'H4', label: 'Mixed enabled/disabled group is still invalid when None is checked and required', scenario: { state: 'h-mixed-required', group: 'h_mixed' }, test: (g) => !valid(g) });
addCheck({ id: 'H5', label: 'Dynamically disabled group reports no validatable controls', scenario: { state: 'h-dynamic-disabled', group: 'h_dynamic' }, test: (g) => (g?.options || []).every((o) => !o.willValidate) });

// I. AJAX.
addCheck({ id: 'I1', label: 'First replacement rebuilt the group', scenario: { state: 'i-after-replace-1', group: 'i_group' }, test: (g) => !!g?.fieldset?.legendText?.includes('generation 1') });
addCheck({ id: 'I2', label: 'Required state works on the replaced inputs', scenario: { state: 'i-required', group: 'i_group' }, test: (g) => requiredIs(g, 3) });
addCheck({ id: 'I3', label: 'Selection after replacement is valid', scenario: { state: 'i-selected', group: 'i_group' }, test: (g) => checkedIs(g, 'i1') && valid(g) });
addCheck({ id: 'I4', label: 'Second replacement rebuilt the group again', scenario: { state: 'i-after-replace-2', group: 'i_group' }, test: (g) => !!g?.fieldset?.legendText?.includes('generation 2') });
addCheck({ id: 'I5', label: 'Required state still works after the second replacement', scenario: { state: 'i-required-again', group: 'i_group' }, test: (g) => requiredIs(g, 3) });
addCheck({ id: 'I6', label: 'Second selection is valid', scenario: { state: 'i-selected-again', group: 'i_group' }, test: (g) => checkedIs(g, 'i2') && valid(g) });

}

const failedSupported = checks.filter((c) => c.supported && !c.okAfter);
const regressions = checks.filter((c) => c.classification === 'introduced-regression');
const unsupported = checks.filter((c) => c.supported === false);
results.checks = checks;
results.regressions = regressions.map((c) => c.id);
results.unexpected = regressions.length;
results.notApplicable = unsupported.filter((c) => !c.okAfter).map((c) => c.id);
results.nativeValidationTested = false;
if (MODE === 'native') {
  const nativeChecks = [
    ['N1', 'Both sides render the form without novalidate', (s) => s.form && s.form.noValidate === false, 'initial'],
    ['N2', 'The submitter does not opt out of native validation', (s) => (s.form?.submitterNoValidate || []).every((x) => x.formNoValidate === false), 'initial'],
    ['N3', 'After puts required on the radio inputs and reports valueMissing', (s) => (s.groups.n_required?.requiredCount === 2) && (s.groups.n_required?.options || []).every((o) => o.valueMissing), 'initial'],
    ['N4', 'Empty submission is blocked before any POST', (s) => s.postCount === 0, 'submit-empty'],
    ['N5', 'The invalid group receives focus', (s) => s.focused?.name === 'n_required', 'submit-empty'],
    ['N6', 'A valid selection is accepted', (s) => s.postCount >= 1 && s.acceptedMessage, 'submit-valid'],
    ['N7', 'Keyboard activation submits the valid form', (s) => s.postCount >= 1, 'submit-keyboard'],
  ];
  for (const [id, label, test, state] of nativeChecks) {
    const okBefore = !!test(B[state]);
    const okAfter = !!test(A[state]);
    const classification = okBefore && okAfter ? 'unchanged' : !okBefore && okAfter ? 'improvement' : okBefore && !okAfter ? 'introduced-regression' : 'existing-defect';
    checks.push({ id, label, state, group: 'n_required', supported: true, okBefore, okAfter, classification });
  }
  results.nativeValidationTested = A.initial.form?.noValidate === false;
}

// Recompute after both modes: native mode adds its checks above, so the
// regression-only totals must not be taken from the earlier block.
const failedSupportedFinal = checks.filter((c) => c.supported && !c.okAfter);
const regressionsFinal = checks.filter((c) => c.classification === 'introduced-regression');
results.checks = checks;
results.regressions = regressionsFinal.map((c) => c.id);
results.unexpected = regressionsFinal.length;
results.notApplicable = checks.filter((c) => c.supported === false && !c.okAfter).map((c) => c.id);

const anyImprovement = checks.some((c) => c.classification === 'improvement');
results.verdict = regressionsFinal.length || failedSupportedFinal.length || results.notApplicable.length ? 'mixed'
  : anyImprovement ? 'reproduced-and-fixed' : 'not-reproduced';

let md = `# #2951317 extended regression replay: ${run.v.slug}\n\nDRAFT automated evidence. ${results.when}. Mode: ${MODE}. Route: ${route}.\n\n`;
md += `| Check | Supported | Before | After | Classification |\n|---|---|---|---|---|\n`;
for (const c of checks) md += `| ${c.id} ${c.label} | ${c.supported === false ? 'no (diagnostic)' : 'yes'} | ${c.okBefore ? 'pass' : 'fail'} | ${c.okAfter ? 'pass' : 'fail'} | ${c.classification} |\n`;
md += `\nIntroduced regressions: ${results.regressions.length ? results.regressions.join(', ') : 'none'}.\n`;
md += `\nUnsupported/diagnostic checks that did not pass on After: ${results.notApplicable.length ? results.notApplicable.join(', ') : 'none'}.\n`;
if (MODE === 'native') md += `\nNative validation enabled: Before ${B.initial.form?.noValidate === false}, After ${A.initial.form?.noValidate === false}. Empty submit POSTs: Before ${B['submit-empty']?.postCount}, After ${A['submit-empty']?.postCount}. Focus after empty submit: Before ${B['submit-empty']?.focused?.name ?? 'none'}, After ${A['submit-empty']?.focused?.name ?? 'none'}.\n`;
md += `\nEvery stage records required attributes, ownership, validity, markers, visibility, focus, JavaScript errors and state events in results.json; screenshots and accessibility snapshots are kept for the states marked in the captions.\n`;
md += contextMarkdown(results) + speechMarkdown(results);
md += `\nNot verified: person-led keyboard or screen-reader pass; themes other than the configured default unless a separate run says so; server-side enforcement of dynamic #states (client-side only); contributed-module usage beyond the targeted searches in research/.\n`;
console.log(writeRun(run, results, md));
process.exitCode = results.regressions.length ? 2 : 0;
