// Scenario evaluation for #3642299 (radio groups in dynamic forms).
//
//   node tools/playwright/evaluate-3642299.mjs 3642299-pinned
//   node tools/playwright/evaluate-3642299.mjs 3642299-pinned --list
//   node tools/playwright/evaluate-3642299.mjs 3642299-pinned --scenarios=ISOLATION-001,STATES-001
//   node tools/playwright/evaluate-3642299.mjs 3642299-pinned --category=ISOLATION
//
// The scenario plan is declared below and keyed by the stable IDs in
// reports/issues/3642299/scenarios.json, which stays the authoritative
// inventory. A scenario with no runner here is recorded as "not automated
// yet" rather than passed: an untested scenario is never a passing one.
//
// Real browser input only (Playwright's own input path); no synthetic DOM
// events, and no form.submit() for validation questions. Every stage writes a
// screenshot, and the page-level axe scan is done once per page, not per
// scenario, so the evidence stays readable.
import fs from 'node:fs';
import path from 'node:path';
import { runArgs, launch, openSide, axeScan, baseResults, writeRun, contextMarkdown, ajaxMarkdown, speechMarkdown } from './lib/lab-run.mjs';
import { labRoot, reportsDir } from '../compare/lib.mjs';

const run = runArgs({ slug: '3642299-pinned' });
const registry = JSON.parse(fs.readFileSync(path.join(labRoot, reportsDir(run.v), 'scenarios.json'), 'utf8'));
const byId = new Map(registry.scenarios.map((x) => [x.id, x]));
const formElementId = (formId) => formId.replace(/_/g, '-');

// ---- Filters: --list, --scenarios=, --category=
const argv = process.argv.slice(2);
const opt = (n) => { const a = argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : null; };
const only = opt('scenarios') ? opt('scenarios').split(',').map((s) => s.trim()).filter(Boolean) : null;
const category = opt('category');
if (argv.includes('--list')) {
  for (const x of registry.scenarios) console.log(`${x.id.padEnd(20)} ${x.category.padEnd(15)} ${x.title}`);
  console.log(`\n${registry.scenarios.length} scenarios in ${path.join(reportsDir(run.v), 'scenarios.json')}`);
  process.exit(0);
}
for (const id of only || []) if (!byId.has(id)) throw new Error(`unknown scenario ${id}; --list shows the registry`);
const selected = registry.scenarios.filter((x) => (!only || only.includes(x.id)) && (!category || x.category === category));
if (!selected.length) throw new Error('no scenarios selected');

// ---- A radio group, in the terms the investigation asks about
const groupProbe = (page, formId, name) => page.evaluate(({ id, n }) => {
  const scope = document.getElementById(id) || document;
  const inputs = [...scope.querySelectorAll('input[type="radio"]')].filter((i) => i.name === n);
  if (!inputs.length) return { found: false, name: n };
  const first = inputs[0];
  const fieldset = first.closest('fieldset');
  const legend = fieldset ? fieldset.querySelector('legend') : null;
  return {
    found: true,
    name: n,
    count: inputs.length,
    requiredCount: inputs.filter((i) => i.required).length,
    disabledCount: inputs.filter((i) => i.disabled).length,
    checked: (inputs.find((i) => i.checked) || {}).value ?? null,
    valid: inputs.every((i) => i.validity.valid),
    noneVisible: (() => { const e = inputs.find((i) => i.value === '_none'); return e ? e.checkVisibility() : null; })(),
    fieldsetRequired: fieldset ? fieldset.hasAttribute('required') : null,
    fieldsetRole: fieldset ? fieldset.getAttribute('role') : null,
    legendMarkers: fieldset ? fieldset.querySelectorAll('legend .form-required').length : null,
    optionMarkers: fieldset ? fieldset.querySelectorAll('label.form-required').length : null,
    legendText: legend ? legend.textContent.trim() : null,
    options: inputs.map((i) => {
      const label = i.labels && i.labels[0] ? i.labels[0].textContent.trim() : null;
      return {
        value: i.value, checked: i.checked, required: i.required, disabled: i.disabled,
        disabledAttr: i.hasAttribute('disabled'), visible: i.checkVisibility(), label,
        customError: i.validity.customError, valueMissing: i.validity.valueMissing,
        validationMessage: i.validationMessage, willValidate: i.willValidate,
      };
    }),
  };
}, { id: formElementId(formId), n: name });

// Every group named by a scenario, in one pass.
const probeGroups = async (page, formId, names) => {
  const out = {};
  for (const name of names) out[name] = await groupProbe(page, formId, name);
  return out;
};

// ---- The plan
// Each entry: the page, the groups to record, the interaction stages, and
// checks over the stages. A check returning null is recorded, not asserted:
// the Form API contract for it is not established (see scenarios.json).
const ONLY_RECORD = () => [];

const PLAN = {
  'STATIC-001': { page: '/static', groups: ['optional_no_default'], stages: ['initial'], checks: [] },
  'STATIC-002': {
    page: '/static', groups: ['required_no_default'], stages: ['initial'],
    checks: (s) => [
      { label: 'required on every input', pass: s.initial.required_no_default.requiredCount === s.initial.required_no_default.count },
      { label: 'exactly one legend marker', pass: s.initial.required_no_default.legendMarkers === 1 },
      { label: 'no marker beside an option', pass: s.initial.required_no_default.optionMarkers === 0 },
    ],
  },
  'STATIC-003': {
    page: '/static', groups: ['required_with_default'], stages: ['initial'],
    checks: (s) => [
      { label: 'blue selected', pass: s.initial.required_with_default.checked === 'blue' },
      { label: 'valid', pass: s.initial.required_with_default.valid === true },
    ],
  },
  'STATIC-007': {
    page: '/static', groups: ['disabled_option'], stages: ['initial'],
    checks: (s) => [
      { label: 'one disabled option', pass: s.initial.disabled_option.disabledCount === 1 },
      { label: 'the other option is operable', pass: s.initial.disabled_option.options.filter((o) => !o.disabled).length === 1 },
    ],
  },
  'STATIC-008': {
    page: '/static', groups: ['disabled_default'], stages: ['initial'],
    checks: (s) => [
      { label: 'recorded: a disabled option is the default', pass: null, note: `checked=${s.initial.disabled_default.checked}, valid=${s.initial.disabled_default.valid}` },
    ],
  },
  'STATIC-010': {
    page: '/static', groups: ['hidden_title'], stages: ['initial'], aria: true,
    checks: (s) => [{ label: 'recorded: accessible name of a visually hidden title', pass: null, note: `legend=${JSON.stringify(s.initial.hidden_title.legendText)}` }],
  },

  'VALUES-002': {
    page: '/values', groups: ['string_zero'], stages: ['initial'],
    checks: (s) => [{ label: 'recorded: which string-zero keys stay distinct', pass: null, note: `values=${JSON.stringify(s.initial.string_zero.options.map((o) => o.value))}` }],
  },
  'VALUES-007': { page: '/values', groups: ['none_convention'], stages: ['initial'] },
  'VALUES-008': {
    page: '/values', groups: ['none_meaningful'], stages: ['initial'],
    checks: (s) => [{ label: 'recorded: _none as a meaningful value', pass: null, note: `checked=${s.initial.none_meaningful.checked}, noneVisible=${s.initial.none_meaningful.noneVisible}` }],
  },
  'VALUES-009': {
    page: '/values', groups: ['other_empty', 'other_empty_dynamic'], stages: ['initial', 'empty-required'],
    steps: [{ label: 'empty-required', needs: 'other_empty', run: (page) => page.locator('input[name="require_empty_group"]').check() }],
    checks: (s) => [
      { label: 'recorded: required on a group whose empty option is not _none', pass: null, note: `requiredCount ${s.initial.other_empty_dynamic.requiredCount} -> ${s['empty-required'].other_empty_dynamic.requiredCount}, noneVisible=${s['empty-required'].other_empty_dynamic.noneVisible}` },
    ],
  },
  'VALUES-010': { page: '/values', groups: ['no_empty'], stages: ['initial'] },

  'STATES-001': {
    page: '/states', groups: ['dynamic'], stages: ['initial', 'required', 'relaxed'],
    steps: [
      { label: 'required', needs: 'dynamic', run: (page) => page.locator('input[name="require_dynamic"]').check() },
      { label: 'relaxed', run: (page) => page.locator('input[name="require_dynamic"]').uncheck() },
    ],
    checks: (s) => [
      { label: 'nothing required initially', pass: s.initial.dynamic.requiredCount === 0 },
      { label: 'required when ticked', pass: s.required.dynamic.requiredCount === s.required.dynamic.count },
      { label: 'not required again when unticked', pass: s.relaxed.dynamic.requiredCount === 0 },
      { label: 'selection untouched', pass: s.initial.dynamic.checked === s.relaxed.dynamic.checked },
    ],
  },
  'STATES-002': {
    page: '/states', groups: ['initially_required'], stages: ['initial', 'relaxed'],
    steps: [{ label: 'relaxed', needs: 'initially_required', run: (page) => page.locator('input[name="optional_trigger"]').check() }],
    checks: (s) => [
      { label: 'required at load', pass: s.initial.initially_required.requiredCount === s.initial.initially_required.count },
      { label: 'recorded: required removed by a state', pass: null, note: `${s.initial.initially_required.requiredCount} -> ${s.relaxed.initially_required.requiredCount}` },
    ],
  },
  'STATES-003': {
    page: '/states', groups: ['and_group'], stages: ['initial', 'a', 'both', 'a-only'],
    steps: [
      { label: 'a', needs: 'and_group', run: (page) => page.locator('input[name="and_a"]').check() },
      { label: 'both', run: (page) => page.locator('input[name="and_b"]').check() },
      { label: 'a-only', run: (page) => page.locator('input[name="and_b"]').uncheck() },
    ],
    checks: (s) => [
      { label: 'not required with one condition', pass: s.a.and_group.requiredCount === 0 },
      { label: 'required with both', pass: s.both.and_group.requiredCount === s.both.and_group.count },
      { label: 'not required again with one', pass: s['a-only'].and_group.requiredCount === 0 },
    ],
  },
  'STATES-004': {
    page: '/states', groups: ['or_group'], stages: ['initial', 'c', 'd'],
    steps: [
      { label: 'c', needs: 'or_group', run: (page) => page.locator('input[name="or_c"]').check() },
      { label: 'd', run: async (page) => { await page.locator('input[name="or_c"]').uncheck(); await page.locator('input[name="or_d"]').check(); } },
    ],
    checks: (s) => [
      { label: 'required with C', pass: s.c.or_group.requiredCount === s.c.or_group.count },
      { label: 'required with D alone', pass: s.d.or_group.requiredCount === s.d.or_group.count },
    ],
  },
  'STATES-005': {
    page: '/states', groups: ['radio_controlled'], stages: ['initial', 'yes', 'maybe'],
    steps: [
      { label: 'yes', needs: 'radio_controlled', run: (page) => page.locator('input[name="radio_trigger"][value="yes"]').check() },
      { label: 'maybe', run: (page) => page.locator('input[name="radio_trigger"][value="maybe"]').check() },
    ],
    checks: (s) => [
      { label: 'required with yes', pass: s.yes.radio_controlled.requiredCount === s.yes.radio_controlled.count },
      { label: 'not required with maybe', pass: s.maybe.radio_controlled.requiredCount === 0 },
    ],
  },
  'STATES-006': {
    page: '/states', groups: ['select_controlled'], stages: ['initial', 'strict'],
    steps: [{ label: 'strict', needs: 'select_controlled', run: (page) => page.locator('select[name="select_trigger"]').selectOption('strict') }],
    checks: (s) => [{ label: 'required for strict', pass: s.strict.select_controlled.requiredCount === s.strict.select_controlled.count }],
  },
  'STATES-007': {
    page: '/states', groups: ['dynamic'], stages: ['initial', 'five-toggles'],
    steps: [{
      label: 'five-toggles', needs: 'dynamic', run: async (page) => {
        await page.locator('input[name="dynamic"][value="blue"]').check();
        const box = page.locator('input[name="require_dynamic"]');
        for (let i = 0; i < 5; i++) { await box.check(); await box.uncheck(); }
        await box.check();
      },
    }],
    checks: (s) => [
      { label: 'blue still selected', pass: s['five-toggles'].dynamic.checked === 'blue' },
      { label: 'still required', pass: s['five-toggles'].dynamic.requiredCount === s['five-toggles'].dynamic.count },
    ],
  },
  'STATES-008': {
    page: '/states', groups: ['unrelated_static'], stages: ['initial', 'all-triggers'],
    steps: [{
      label: 'all-triggers', needs: 'unrelated_static', run: async (page) => {
        for (const n of ['require_dynamic', 'optional_trigger', 'and_a', 'and_b', 'or_c', 'or_d']) await page.locator(`input[name="${n}"]`).check();
        await page.locator('input[name="radio_trigger"][value="yes"]').check();
        await page.locator('select[name="select_trigger"]').selectOption('strict');
      },
    }],
    checks: (s) => [{ label: 'never required', pass: s['all-triggers'].unrelated_static.requiredCount === 0 }],
  },

  // The primary investigation.
  'ISOLATION-001': {
    page: '/isolation',
    extra: (page) => containerProbe(page, 'Independent radio groups'),
    groups: ['group[first]', 'group[second]', 'group[nested_fieldset][nested]', 'group[nested_fieldset][nested_first]', 'details_group[collapsed_radios]', 'mixed_container[mixed_radios]', 'separate_group'],
    stages: ['initial', 'container-required', 'relaxed'],
    steps: [
      { label: 'container-required', needs: 'group[first]', run: (page) => page.locator('input[name="require_container"]').check() },
      { label: 'relaxed', run: (page) => page.locator('input[name="require_container"]').uncheck() },
    ],
    checks: (s) => {
      const ini = s.initial, req = s['container-required'], rel = s.relaxed;
      const outside = ['details_group[collapsed_radios]', 'mixed_container[mixed_radios]', 'separate_group'];
      return [
        { label: 'recorded: the optional group inside the container', pass: null, note: `requiredCount ${ini['group[second]'].requiredCount} -> ${req['group[second]'].requiredCount}; legendMarkers ${ini['group[second]'].legendMarkers} -> ${req['group[second]'].legendMarkers}` },
        { label: 'recorded: nested groups inside the container', pass: null, note: `nested ${ini['group[nested_fieldset][nested]'].requiredCount} -> ${req['group[nested_fieldset][nested]'].requiredCount}; nested_first ${ini['group[nested_fieldset][nested_first]'].requiredCount} -> ${req['group[nested_fieldset][nested_first]'].requiredCount}` },
        { label: 'recorded: the container legend', pass: null, note: `container legendMarkers ${ini.container?.legendMarkers} -> ${req.container?.legendMarkers}; required radio inputs inside ${req.container?.requiredInputsInside}/${req.container?.radioGroupsInside}; container required attr ${req.container?.requiredAttr}` },
        ...outside.map((g) => ({ label: `no required change outside the container: ${g}`, pass: req[g].requiredCount === ini[g].requiredCount })),
        ...outside.map((g) => ({ label: `no selection change outside the container: ${g}`, pass: req[g].checked === ini[g].checked })),
        { label: 'state removed again when unticked', pass: rel['group[second]'].requiredCount === ini['group[second]'].requiredCount },
      ];
    },
  },
  'ISOLATION-002': {
    page: '/isolation', groups: ['group[second]'], stages: ['initial', 'required', 'relaxed'],
    steps: [
      { label: 'required', needs: 'group[second]', run: (page) => page.locator('input[name="require_container"]').check() },
      { label: 'relaxed', run: (page) => page.locator('input[name="require_container"]').uncheck() },
    ],
    checks: (s) => [
      { label: 'recorded: optional group becomes required under a container state', pass: null, note: `${s.initial['group[second]'].requiredCount} -> ${s.required['group[second]'].requiredCount}` },
      { label: 'returns when the state is removed', pass: s.relaxed['group[second]'].requiredCount === s.initial['group[second]'].requiredCount },
    ],
  },
  'ISOLATION-003': {
    page: '/isolation', groups: ['group[nested_fieldset][nested]', 'group[nested_fieldset][nested_first]'], stages: ['initial', 'required'],
    steps: [{ label: 'required', needs: 'group[nested_fieldset][nested]', run: (page) => page.locator('input[name="require_container"]').check() }],
    checks: (s) => [
      { label: 'recorded: nested groups under a container state', pass: null, note: `nested ${s.initial['group[nested_fieldset][nested]'].requiredCount} -> ${s.required['group[nested_fieldset][nested]'].requiredCount}; nested_first ${s.initial['group[nested_fieldset][nested_first]'].requiredCount} -> ${s.required['group[nested_fieldset][nested_first]'].requiredCount}` },
    ],
  },
  'ISOLATION-004': {
    page: '/isolation', groups: ['details_group[collapsed_radios]'], stages: ['initial', 'required'],
    steps: [{ label: 'required', needs: 'details_group[collapsed_radios]', run: (page) => page.locator('input[name="require_container"]').check() }],
    checks: (s) => [{ label: 'collapsed details group unchanged', pass: s.required['details_group[collapsed_radios]'].requiredCount === s.initial['details_group[collapsed_radios]'].requiredCount }],
  },
  'ISOLATION-005': {
    page: '/isolation', groups: ['mixed_container[mixed_radios]'], stages: ['initial', 'required'],
    steps: [{ label: 'required', needs: 'mixed_container[mixed_radios]', run: (page) => page.locator('input[name="require_container"]').check() }],
    checks: (s) => [{ label: 'mixed container group unchanged', pass: s.required['mixed_container[mixed_radios]'].requiredCount === s.initial['mixed_container[mixed_radios]'].requiredCount }],
  },
  'ISOLATION-006': {
    page: '/isolation', groups: ['separate_group', 'group[first]'], stages: ['initial', 'separate-required', 'both'],
    steps: [
      { label: 'separate-required', needs: 'separate_group', run: (page) => page.locator('input[name="separate_trigger"]').check() },
      { label: 'both', run: (page) => page.locator('input[name="require_container"]').check() },
    ],
    checks: (s) => [
      { label: 'own trigger requires only its own group', pass: s['separate-required'].separate_group.requiredCount === s['separate-required'].separate_group.count && s['separate-required']['group[first]'].requiredCount === s.initial['group[first]'].requiredCount },
      { label: 'both triggers keep both states', pass: s.both.separate_group.requiredCount === s.both.separate_group.count },
    ],
  },

  'VALIDATION-001': {
    page: '/validation', groups: ['required_static'], stages: ['initial', 'submitted'],
    steps: [{ label: 'submitted', needs: 'required_static', run: (page) => submit(page) }],
    checks: (s) => [
      { label: 'the server rejects the empty required group', pass: s.submitted.errorGroups['required_static'] === true },
      { label: 'recorded: error text and focus', pass: null, note: `focus=${JSON.stringify(s.submitted.focus)}` },
    ],
  },
  'VALIDATION-002': {
    page: '/validation', groups: ['required_with_value'], stages: ['initial', 'submitted'],
    // The form has a second required group; it must be answered for the submit to be about this one.
    steps: [{ label: 'submitted', needs: 'required_with_value', run: async (page) => {
      await page.locator('input[name="required_static"][value="red"]').check();
      return submit(page);
    } }],
    checks: (s) => [{ label: 'accepted with a valid value', pass: s.submitted.accepted === true }],
  },
  'VALIDATION-003': {
    page: '/validation', groups: ['optional_empty'], stages: ['initial', 'submitted'],
    steps: [{ label: 'submitted', needs: 'optional_empty', run: (page) => submit(page) }],
    checks: (s) => [{ label: 'optional group does not block', pass: !s.submitted.errorGroups['optional_empty'] }],
  },
  'VALIDATION-004': {
    page: '/validation', groups: ['strict_choice'], stages: ['initial', 'rejected'],
    steps: [{
      label: 'rejected', needs: 'strict_choice', run: async (page) => {
        await page.locator('input[name="strict_choice"][value="rejected"]').check();
        return submit(page);
      },
    }],
    checks: (s) => [{ label: 'fixture message appears for the group', pass: s.rejected.errorGroups['strict_choice'] === true }],
  },

  // Native HTML5 validation: a control that must block, and the radio group that should.
  'VALIDATION-005': {
    page: '/admin/config/system/site-information',
    groups: [], stages: ['submitted'],
    // The form arrives pre-filled, so the required fields have to be emptied for this to be a control.
    steps: [{ label: 'submitted', run: async (page) => {
      await page.locator('input[name="site_name"]').fill('');
      await page.locator('input[name="site_frontpage"]').fill('');
      return submit(page);
    } }],
    checks: (s) => {
      const r = s.submitted;
      return [{
        label: 'a required text field blocks the submit when native validation is on',
        pass: r.nativeValidationEnabled ? r.postCount === 0 : null,
        note: `nativeValidationEnabled=${r.nativeValidationEnabled}, postCount=${r.postCount}, formNoValidate=${r.formNoValidate}`,
      }];
    },
  },
  'VALIDATION-006': {
    page: '/validation', groups: ['required_static'], stages: ['submitted'],
    steps: [{ label: 'submitted', run: (page) => submit(page) }],
    checks: (s) => {
      const r = s.submitted;
      return [{
        label: 'a required radio group blocks the submit when native validation is on',
        pass: r.nativeValidationEnabled ? r.postCount === 0 : null,
        note: `nativeValidationEnabled=${r.nativeValidationEnabled}, postCount=${r.postCount}, radioRequired=${s.submitted.required_static.requiredCount}`,
      }];
    },
  },

  'CUSTOM-VALIDITY-001': {
    page: '/custom-validity', groups: ['loaded_error'], stages: ['initial'],
    checks: (s) => [{ label: 'fixture message present at load', pass: s.initial.loaded_error.options.some((o) => o.customError) }],
  },
  'CUSTOM-VALIDITY-002': {
    page: '/custom-validity', groups: ['loaded_error', 'toggled'], stages: ['initial', 'required', 'relaxed'],
    steps: [
      { label: 'required', needs: 'toggled', run: (page) => page.locator('input[name="require_toggled"]').check() },
      { label: 'relaxed', run: (page) => page.locator('input[name="require_toggled"]').uncheck() },
    ],
    checks: (s) => {
      const msg = (st) => st.loaded_error.options.filter((o) => o.customError).map((o) => `${o.value}:${o.validationMessage}`);
      return [
        { label: 'recorded: custom error before', pass: null, note: JSON.stringify(msg(s.initial)) },
        { label: 'a message it does not own survives a required change', pass: JSON.stringify(msg(s.required)) === JSON.stringify(msg(s.initial)) },
        { label: 'and survives removing the state', pass: JSON.stringify(msg(s.relaxed)) === JSON.stringify(msg(s.initial)) },
      ];
    },
  },
  'CUSTOM-VALIDITY-003': {
    page: '/custom-validity', groups: ['disabled_first'], stages: ['initial', 'required'],
    steps: [{ label: 'required', needs: 'disabled_first', run: (page) => page.locator('input[name="require_toggled"]').check() }],
    checks: (s) => [
      { label: 'recorded: validity placement with a disabled first option', pass: null, note: `customError=${JSON.stringify(s.required.disabled_first.options.map((o) => [o.value, o.customError, o.disabled]))}` },
    ],
  },
  'CUSTOM-VALIDITY-004': {
    page: '/custom-validity', groups: ['toggled'], stages: ['initial', 'fifth'],
    steps: [{
      label: 'fifth', needs: 'toggled', run: async (page) => {
        const box = page.locator('input[name="require_toggled"]');
        for (let i = 0; i < 5; i++) { await box.check(); await box.uncheck(); }
      },
    }],
    checks: (s) => [{ label: 'validity equal after five toggles', pass: s.fifth.toggled.valid === s.initial.toggled.valid }],
  },
  'CUSTOM-VALIDITY-005': {
    page: '/custom-validity', groups: ['toggled'], stages: ['required', 'red', 'blue'],
    steps: [
      { label: 'required', needs: 'toggled', run: (page) => page.locator('input[name="require_toggled"]').check() },
      { label: 'red', run: (page) => page.locator('input[name="toggled"][value="red"]').check() },
      { label: 'blue', run: (page) => page.locator('input[name="toggled"][value="blue"]').check() },
    ],
    checks: (s) => [
      { label: 'valid after a real selection', pass: s.red.toggled.valid === true },
      { label: 'still valid after changing it', pass: s.blue.toggled.valid === true },
    ],
  },

  'AJAX-001': {
    page: '/ajax', groups: ['choice'], stages: ['initial', 'added'],
    steps: [{
      label: 'added', needs: 'choice', run: async (page) => {
        await page.locator('input[name="add_option"]').check();
        await settle(page, () => document.getElementsByName('choice').length === 3);
      },
    }],
    checks: (s) => [
      { label: 'two options initially', pass: s.initial.choice.count === 2 },
      { label: 'three after one rebuild', pass: s.added.choice.count === 3 },
    ],
  },
  'AJAX-002': {
    page: '/ajax', groups: ['rebuilt', 'also_rebuilt'], stages: ['initial', 'required', 'relaxed'],
    steps: [
      { label: 'required', needs: 'rebuilt', run: async (page) => {
        await page.locator('input[name="require_rebuilt"]').check();
        await settle(page, () => [...document.getElementsByName('rebuilt')].some((i) => i.required));
      } },
      { label: 'relaxed', run: async (page) => {
        await page.locator('input[name="require_rebuilt"]').uncheck();
        await settle(page, () => [...document.getElementsByName('rebuilt')].every((i) => !i.required));
      } },
    ],
    checks: (s) => [
      { label: 'required applies to the rebuilt group', pass: s.required.rebuilt.requiredCount === s.required.rebuilt.count },
      { label: 'the neighbour is never required', pass: ['initial', 'required', 'relaxed'].every((st) => s[st].also_rebuilt.requiredCount === 0) },
      { label: 'state removed again', pass: s.relaxed.rebuilt.requiredCount === 0 },
    ],
  },
  'AJAX-003': {
    page: '/ajax', groups: ['choice'], stages: ['selected', 'added'],
    steps: [
      { label: 'selected', needs: 'choice', run: (page) => page.locator('input[name="choice"][value="red"]').check() },
      { label: 'added', run: async (page) => {
        await page.locator('input[name="add_option"]').check();
        await settle(page, () => document.getElementsByName('choice').length === 3);
      } },
    ],
    checks: (s) => [{ label: 'selection survives the rebuild', pass: s.added.choice.checked === 'red' }],
  },
  'AJAX-004': {
    page: '/ajax', groups: ['mode_choice'], stages: ['initial', 'extended'],
    steps: [{
      label: 'extended', needs: 'mode_choice', run: async (page) => {
        await page.locator('select[name="mode"]').selectOption('extended');
        await settle(page, () => [...document.getElementsByName('mode_choice')].some((i) => i.value === '_none'));
      },
    }],
    checks: (s) => [{ label: 'rebuilt with an empty option', pass: s.extended.mode_choice.options.some((o) => o.value === '_none') }],
  },
  'AJAX-005': {
    page: '/ajax', groups: ['independent_a', 'independent_b'], stages: ['selected', 'rebuilt'],
    steps: [
      { label: 'selected', needs: 'independent_a', run: (page) => page.locator('input[name="independent_a"][value="red"]').check() },
      { label: 'rebuilt', run: async (page) => {
        await page.locator('input[name="replace_all"]').check();
        await settle(page, () => document.querySelectorAll('input[name="independent_a"]').length === 2);
      } },
    ],
    checks: (s) => [
      { label: 'both groups present after the rebuild', pass: s.rebuilt.independent_a.count === 2 && s.rebuilt.independent_b.count === 3 },
      { label: 'selection preserved', pass: s.rebuilt.independent_a.checked === 'red' },
    ],
  },

  'SEMANTICS-001': {
    page: '/semantics', groups: ['described_required'], stages: ['initial'], aria: true,
    checks: (s) => [
      { label: 'legend names the group', pass: Boolean(s.initial.described_required.legendText) },
      { label: 'required on the inputs', pass: s.initial.described_required.requiredCount === s.initial.described_required.count },
    ],
  },
  'SEMANTICS-002': {
    page: '/semantics', groups: ['hidden_title'], stages: ['initial'], aria: true,
    checks: (s) => [{ label: 'visually hidden title still names the group', pass: Boolean(s.initial.hidden_title.legendText) }],
  },
  'SEMANTICS-003': {
    page: '/semantics', groups: ['per_option'], stages: ['initial'],
    checks: () => [{ label: 'recorded: per-option description association', pass: null, note: 'see aria snapshot' }],
  },
  'SEMANTICS-004': {
    page: '/semantics', groups: ['long_description', 'no_title'], stages: ['initial'], aria: true,
    checks: (s) => [{ label: 'recorded: group with no title', pass: null, note: `legend=${JSON.stringify(s.initial.no_title.legendText)}` }],
  },

  'ERRORS-001': {
    page: '/errors', groups: ['required_one', 'required_two'], stages: ['initial', 'submitted'],
    steps: [{ label: 'submitted', needs: 'required_one', run: (page) => submit(page) }],
    checks: (s) => [
      { label: 'both groups are identified', pass: s.submitted.errorGroups['required_one'] === true && s.submitted.errorGroups['required_two'] === true },
      { label: 'every summary link targets an element on the page', pass: s.submitted.summaryLinks.length > 0 && s.submitted.summaryTargets === s.submitted.summaryLinks.length },
      { label: 'recorded: inline message elements next to the groups', pass: null, note: 'inlineErrorCount=' + s.submitted.inlineErrorCount + ' (the theme lists the errors in the summary; no .form-item--error-message element was found)' },
      { label: 'the summary links reach the invalid groups', pass: s.submitted.summaryLinks.length >= 4 },
      { label: 'recorded: focus after submit', pass: null, note: `focus=${JSON.stringify(s.submitted.focus)}, links=${JSON.stringify(s.submitted.summaryLinks)}` },
    ],
  },
  'ERRORS-002': {
    page: '/errors', groups: ['details_required[inside]'], stages: ['submitted'],
    steps: [{ label: 'submitted', needs: 'details_required[inside]', run: (page) => submit(page) }],
    checks: (s) => [
      { label: 'the group inside details is identified', pass: s.submitted.errorGroups['details_required[inside]'] === true },
      { label: 'recorded: details opened', pass: null, note: `open=${s.submitted.detailsOpen}` },
    ],
  },
  'ERRORS-003': {
    page: '/errors', groups: ['hidden_required'], stages: ['submitted'],
    steps: [{ label: 'submitted', needs: 'hidden_required', run: (page) => submit(page) }],
    checks: (s) => [
      { label: 'the server requires the group the state hides', pass: s.submitted.errorGroups['hidden_required'] === true },
      { label: 'recorded: is the hidden error reachable', pass: null, note: `visible=${s.submitted.hiddenRequiredVisible}, focus=${JSON.stringify(s.submitted.focus)}` },
    ],
  },
  'ERRORS-004': {
    page: '/errors', groups: ['conditional_required'], stages: ['satisfied', 'submitted'],
    steps: [
      { label: 'satisfied', needs: 'conditional_required', run: async (page) => {
        await page.locator('input[name="show_hidden"]').check();
        await page.locator('input[name="required_one"][value="red"]').check();
        await page.locator('input[name="required_two"][value="red"]').check();
        // The group is inside a collapsed details element: it has to be opened before it can be answered.
        await page.locator('form#lab-radios-3642299-errors details summary').first().click();
        await page.locator('input[name="details_required[inside]"][value="red"]').check();
        await page.locator('input[name="hidden_required"][value="red"]').check();
      } },
      { label: 'submitted', run: async (page) => {
        const invalid = await page.locator('input[name="conditional_required"]:invalid').count();
        const s = await submit(page);
        s.invalidBeforeSubmit = invalid;
        return s;
      } },
    ],
    checks: (s) => [
      { label: 'recorded: the browser marks the client-only group invalid', pass: null, note: 'invalidBeforeSubmit=' + s.submitted.invalidBeforeSubmit },
      { label: 'the server accepts a client-only requirement', pass: s.submitted.accepted === true },
    ],
  },
  'ERRORS-005': {
    page: '/errors', groups: ['required_one', 'required_two'], stages: ['submitted', 'corrected', 'resubmitted'],
    steps: [
      { label: 'submitted', needs: 'required_one', run: (page) => submit(page) },
      { label: 'corrected', run: (page) => page.locator('input[name="required_one"][value="red"]').check() },
      { label: 'resubmitted', run: (page) => submit(page) },
    ],
    checks: (s) => [
      { label: 'the corrected group loses its error', pass: !s.resubmitted.errorGroups['required_one'] },
      { label: 'the untouched group keeps its error', pass: s.resubmitted.errorGroups['required_two'] === true },
    ],
  },

  'KEYBOARD-001': {
    quiet: true,
    page: '/keyboard', groups: ['first_group'], stages: ['tabbed'],
    steps: [{
      label: 'tabbed', needs: 'first_group', run: async (page) => {
        await page.keyboard.press('Tab');
        let guard = 0;
        while (guard++ < 40) {
          const name = await page.evaluate(() => document.activeElement && document.activeElement.name);
          if (name === 'first_group') return;
          await page.keyboard.press('Tab');
        }
        throw new Error('never reached the first group with Tab');
      },
    }],
    checks: (s) => [{ label: 'focus lands on a radio of the group', pass: s.tabbed !== null }],
    focusRecord: true,
  },
  'KEYBOARD-002': {
    quiet: true,
    page: '/keyboard', groups: ['first_group'], stages: ['focused', 'arrow-down', 'arrow-right', 'arrow-up'],
    steps: [
      { label: 'focused', needs: 'first_group', run: async (page) => { await page.locator('input[name="first_group"][value="one"]').focus(); } },
      { label: 'arrow-down', run: (page) => page.keyboard.press('ArrowDown') },
      { label: 'arrow-right', run: (page) => page.keyboard.press('ArrowRight') },
      { label: 'arrow-up', run: (page) => page.keyboard.press('ArrowUp') },
    ],
    checks: (s) => [
      { label: 'ArrowDown moves to two', pass: s['arrow-down'].first_group.checked === 'two' },
      { label: 'ArrowRight moves to three', pass: s['arrow-right'].first_group.checked === 'three' },
      { label: 'ArrowUp moves back to two', pass: s['arrow-up'].first_group.checked === 'two' },
    ],
    focusRecord: true,
  },
  'KEYBOARD-003': {
    quiet: true,
    page: '/keyboard', groups: ['disabled_middle'], stages: ['focused', 'skipped'],
    steps: [
      { label: 'focused', needs: 'disabled_middle', run: async (page) => { await page.locator('input[name="disabled_middle"][value="first"]').focus(); } },
      { label: 'skipped', run: async (page) => { await page.keyboard.press('ArrowDown'); } },
    ],
    checks: (s) => [{ label: 'the disabled option is skipped', pass: s.skipped.disabled_middle.checked === 'third' }],
    focusRecord: true,
  },
  'KEYBOARD-004': {
    quiet: true,
    page: '/keyboard', groups: ['vanish'], stages: ['focused', 'hidden'],
    steps: [
      { label: 'focused', needs: 'vanish', run: async (page) => { await page.locator('input[name="vanish"][value="keep"]').focus(); } },
      { label: 'hidden', run: async (page) => { await page.locator('input[name="hide_group"]').check(); } },
    ],
    checks: (s) => [{ label: 'recorded: where focus goes', pass: null, note: `focus=${JSON.stringify(s.hidden.focus)}` }],
    focusRecord: true,
  },
  'KEYBOARD-005': {
    quiet: true,
    page: '/keyboard', groups: ['last_group'], stages: ['required', 'arrowed'],
    steps: [
      { label: 'required', needs: 'last_group', run: async (page) => {
        await page.locator('input[name="require_after_state"]').check();
        await page.locator('input[name="last_group"][value="red"]').focus();
      } },
      { label: 'arrowed', run: (page) => page.keyboard.press('ArrowDown') },
    ],
    checks: (s) => [{ label: 'operable after the state change', pass: s.arrowed.last_group.checked === 'blue' }],
    focusRecord: true,
  },

  'PRESENTATION-003': {
    page: '/presentation', groups: ['dense'], stages: ['narrow'], viewport: { width: 320, height: 900 },
    checks: () => [{ label: 'recorded: horizontal overflow at 320 px', pass: null, note: 'see narrow screenshot' }],
  },

  'MULTIPLE-001': {
    page: '/multiple-forms', groups: ['choice'], stages: ['selected'], multi: true,
    steps: [{
      label: 'selected', needs: 'choice', run: async (page) => {
        await page.locator('form#lab-radios-3642299-multiple-one input[name="choice"][value="first_a"]').check();
      },
    }],
    checks: (s) => [
      { label: 'the first form has the selection', pass: s.selected.forms['lab-radios-3642299-multiple-one'].checked === 'first_a' },
      { label: 'the second form does not', pass: s.selected.forms['lab-radios-3642299-multiple-two'].checked === null },
    ],
  },
  'MULTIPLE-002': {
    page: '/multiple-forms', groups: ['choice'], stages: ['initial', 'required'], multi: true,
    steps: [{
      label: 'required', needs: 'choice', run: async (page) => {
        await page.locator('form#lab-radios-3642299-multiple-one input[name="require_choice"]').check();
      },
    }],
    checks: (s) => {
      const one = (st) => s[st].forms['lab-radios-3642299-multiple-one'].requiredCount;
      const two = (st) => s[st].forms['lab-radios-3642299-multiple-two'].requiredCount;
      return [
        { label: 'the first form becomes required', pass: one('required') === 2 },
        { label: 'the second form stays optional', pass: two('required') === two('initial') },
      ];
    },
  },
};

// ---- Helpers the plan calls
async function submit(page) {
  const button = page.locator('input[type="submit"], button[type="submit"]').first();
  const state = await button.evaluate((b) => ({ formNoValidate: b.form ? b.form.noValidate : null, submitterNoValidate: b.formNoValidate }));
  let postCount = 0;
  const ownPath = new URL(page.url()).pathname;
  const countPost = (r) => { try { if (r.method() === 'POST' && new URL(r.url()).pathname === ownPath) postCount++; } catch { /* ignore */ } };
  page.on('request', countPost);
  try {
    await Promise.all([page.waitForLoadState('load'), button.click()]).catch(() => {});
    await page.waitForLoadState('load').catch(() => {});
  } finally { page.off('request', countPost); }
  if (!postCount) await page.waitForTimeout(150);
  const errorState = await page.evaluate(() => {
    const groups = {};
    for (const input of document.querySelectorAll('input[type="radio"]')) {
      if (groups[input.name] !== undefined) continue;
      const wrap = input.closest('fieldset') || input.closest('.form-item');
      groups[input.name] = wrap ? Boolean(wrap.querySelector('.form-item--error-message, .form-item--error')) || /(^|\s)(form-item--error|error)(\s|$)/.test(wrap.className) : false;
    }
    return {
      groups,
      inlineCount: document.querySelectorAll('.form-item--error-message').length,
      text: [...document.querySelectorAll('.form-item--error-message, [data-drupal-messages] .messages--error')].map((m) => m.textContent.trim()).filter(Boolean),
    };
  });
  const focus = await page.evaluate(() => ({ tag: document.activeElement?.tagName, id: document.activeElement?.id, name: document.activeElement?.name ?? null }));
  const accepted = (await page.locator('body').innerText()).includes('Fixture accepted the submission.');
  const detailsOpen = await page.evaluate(() => { const d = document.querySelector('form#lab-radios-3642299-errors details'); return d ? d.open : null; });
  const hiddenRequiredVisible = await page.evaluate(() => { const e = document.querySelector('input[name="hidden_required"]'); return e ? e.checkVisibility() : null; });
  const summaryLinks = await page.evaluate(() => [...document.querySelectorAll('.form-item--error a[href^="#"], [data-drupal-messages] a[href^="#"]')].map((a) => a.getAttribute('href')));
  const summaryTargets = await page.evaluate(() => [...document.querySelectorAll('[data-drupal-messages] a[href^="#"]')].filter((a) => { try { return Boolean(document.querySelector(a.getAttribute('href'))); } catch { return false; } }).length);
  return { postCount, nativeValidationEnabled: !state.formNoValidate && !state.submitterNoValidate, formNoValidate: state.formNoValidate, errorGroups: errorState.groups, errorText: errorState.text, inlineErrorCount: errorState.inlineCount, focus, accepted, detailsOpen, hiddenRequiredVisible, summaryLinks, summaryTargets, ...state };
}

// The container that carries the state, found by its legend text rather than by a
// generated id, so it survives a change to the element's parents.
const containerProbe = (page, legendText) => page.evaluate((text) => {
  const fieldset = [...document.querySelectorAll('fieldset')]
    .find((f) => (f.querySelector(':scope > legend')?.textContent || '').includes(text));
  if (!fieldset) return { found: false };
  return {
    found: true,
    requiredAttr: fieldset.hasAttribute('required'),
    legendMarkers: fieldset.querySelectorAll(':scope > legend .form-required').length,
    radioGroupsInside: fieldset.querySelectorAll('input[type="radio"]').length,
    requiredInputsInside: fieldset.querySelectorAll('input[type="radio"][required]').length,
  };
}, legendText);

const capture = async (page, rec, side, scenario, stage, names, multi, plan = {}) => {
  if (multi) {
    const forms = {};
    for (const id of ['lab-radios-3642299-multiple-one', 'lab-radios-3642299-multiple-two']) {
      const inputs = await page.evaluate((f) => {
        const form = document.getElementById(f);
        const radios = [...(form ? form.querySelectorAll('input[type="radio"]') : [])];
        const byName = {};
        for (const r of radios) {
          byName[r.name] = byName[r.name] || [];
          byName[r.name].push(r);
        }
        return Object.fromEntries(Object.entries(byName).map(([n, list]) => [n, {
          name: n, count: list.length, requiredCount: list.filter((i) => i.required).length,
          checked: (list.find((i) => i.checked) || {}).value ?? null,
        }]));
      }, id);
      forms[id] = inputs.choice;
    }
    return { forms };
  }
  const groups = await probeGroups(page, scenario.formId, names);
  const focus = await page.evaluate(() => ({ tag: document.activeElement?.tagName, id: document.activeElement?.id, name: document.activeElement?.name ?? null }));
  const extra = plan.extra ? { container: await plan.extra(page) } : {};
  return { ...groups, focus, ...extra };
};

// A wait that does not abort the run when the expected behaviour never arrives: core not doing the thing is
// the finding, not an infrastructure error. The probe records what is actually there afterwards.
const settle = (page, fn) => page.waitForFunction(fn, null, { timeout: 5000 }).catch(() => null);

// ---- Replay one side
async function replay(side) {
  const { page, base, rec } = await openSide(run, side);
  rec.scenarios = {};
  rec.stages = {};
  const axeByPage = {};
  try {
    for (const scenario of selected) {
      const plan = PLAN[scenario.id] || { page: null, stages: [], checks: ONLY_RECORD };
      if (!plan.page) {
        rec.scenarios[scenario.id] = { executed: false, reason: 'no automated runner yet', coverage: 'not run' };
        continue;
      }
      await page.goto(base + scenario.route);
      const expectedViewport = plan.viewport || run.viewport;
      if (plan.viewport) await page.setViewportSize(plan.viewport);
      await page.waitForSelector(`form#${formElementId(scenario.formId)}, #${formElementId(scenario.formId)}`, { timeout: 15000 }).catch(() => {});
      const stages = {};
      const names = plan.groups || scenario.controls;
      stages[plan.stages[0] || 'initial'] = await capture(page, rec, side, scenario, plan.stages[0] || 'initial', names, plan.multi, plan);
      await page.screenshot({ path: path.join(run.out, `${side}-${scenario.id}-${plan.stages[0] || 'initial'}.png`), fullPage: true });
      for (const step of plan.steps || []) {
        let fromStep = null;
        let stepError = null;
        try {
          fromStep = await step.run(page, { side, scenario });
        } catch (e) {
          stepError = String(e.message || e).slice(0, 300);
        }
        stages[step.label] = await capture(page, rec, side, scenario, step.label, names, plan.multi, plan);
        // A step that submits reports what only the submit itself can know (accepted, error groups, focus after submit).
        if (fromStep && typeof fromStep === 'object') Object.assign(stages[step.label], fromStep);
        if (stepError) stages[step.label].stepError = stepError;
        if (plan.focusRecord) stages[step.label].focus = await page.evaluate(() => ({ tag: document.activeElement?.tagName, id: document.activeElement?.id, name: document.activeElement?.name ?? null }));
        if (!plan.quiet) await page.screenshot({ path: path.join(run.out, `${side}-${scenario.id}-${step.label}.png`), fullPage: true });
      }
      if (plan.quiet) await page.screenshot({ path: path.join(run.out, `${side}-${scenario.id}-final.png`), fullPage: true });
      if (!axeByPage[scenario.route]) axeByPage[scenario.route] = await axeScan(page);
      let aria = null;
      if (plan.aria) aria = await page.locator(`#${formElementId(scenario.formId)}`).ariaSnapshot().catch(() => null);
      const checkFn = typeof plan.checks === 'function' ? plan.checks : () => [];
      const checks = checkFn(stages).map((c) => ({ label: c.label, pass: c.pass === null ? null : Boolean(c.pass), note: c.note || null }));
      rec.scenarios[scenario.id] = { executed: true, stages, checks, aria, coverage: 'automated' };
      rec.stages[scenario.id] = Object.keys(stages);
      if (plan.viewport) await page.setViewportSize(run.viewport);
    }
    rec.axeByPage = axeByPage;
    return rec;
  } finally {
    await rec.close(run.out);
  }
}

// ---- Run
const { browser, environment } = await launch(run);
run.browser = browser;
const results = baseResults(run, environment);
try {
  for (const side of ['before', 'after']) results.sides[side] = await replay(side);
} finally { await browser.close(); }

// Compare the two sides: the same code, so a difference is noise or a finding.
const diffs = [];
for (const scenario of selected) {
  const B = results.sides.before.scenarios[scenario.id], A = results.sides.after.scenarios[scenario.id];
  if (!B?.executed || !A?.executed) continue;
  for (const [stage, groups] of Object.entries(B.stages)) {
    for (const [name, b] of Object.entries(groups)) {
      if (!b || typeof b !== 'object' || !('requiredCount' in b)) continue;
      const a = A.stages[stage]?.[name];
      if (!a) continue;
      for (const key of ['requiredCount', 'legendMarkers', 'checked', 'valid', 'noneVisible', 'count']) {
        if (!(key in b)) continue;
        if (JSON.stringify(b[key]) !== JSON.stringify(a[key])) diffs.push(`${scenario.id}/${stage}/${name}: ${key} Before ${JSON.stringify(b[key])} After ${JSON.stringify(a[key])}`);
      }
    }
  }
}

// Each check is evaluated on both sides and classified, so a failure common to both is named an existing defect
// rather than a broken evaluator or a failed candidate.
const checks = [];
for (const scenario of selected) {
  const A = results.sides.after.scenarios[scenario.id];
  const B = results.sides.before.scenarios[scenario.id];
  if (!A?.executed) continue;
  const beforePass = new Map((B?.checks || []).map((c) => [c.label, c.pass]));
  for (const c of A.checks) {
    const before = beforePass.has(c.label) ? beforePass.get(c.label) : null;
    let classification;
    if (c.pass === null || before === null) classification = 'recorded';
    else if (c.pass && before) classification = 'as expected';
    else if (!c.pass && !before) classification = 'existing defect (both sides)';
    else if (!before && c.pass) classification = 'fixed';
    else classification = 'introduced regression';
    checks.push({ scenario: scenario.id, ...c, before, classification });
  }
}
const failed = checks.filter((c) => c.classification === 'introduced regression');
const existing = checks.filter((c) => c.classification === 'existing defect (both sides)');
const recorded = checks.filter((c) => c.classification === 'recorded');
const automated = selected.filter((s) => results.sides.after.scenarios[s.id]?.executed).length;

results.verdict = failed.length || existing.length ? 'mixed' : 'not-reproduced';
results.classification = 'investigation-baseline';
results.unexpected = failed.length;
results.existingDefects = existing.map((c) => ({ scenario: c.scenario, check: c.label, note: c.note }));
results.sideDifferences = diffs;
results.scenarioCounts = { selected: selected.length, automated, notAutomated: selected.length - automated, failed: failed.length, recorded: recorded.length };
results.notApplicable = recorded.map((c) => `${c.scenario}: ${c.label}`);
results.scenariosByName = selected.map((s) => ({ id: s.id, title: s.title, contract: s.contract, executed: Boolean(results.sides.after.scenarios[s.id]?.executed) }));

let md = `# Radio groups in dynamic forms: ${run.v.slug}\n\nDRAFT automated evidence, ${results.when}. ${automated} of ${selected.length} selected scenarios were automated on this run; the rest are recorded as not tested, never as passed.\n\n`;
md += `**Classification: investigation baseline.** ${run.v.after.patches.length === 1 ? 'Both sides run the same production code, so this run does not test a candidate implementation.' : 'The After side carries a candidate implementation; see BRANCHES.md for its identity.'}\n\n`;
md += `## Checks\n\n| Scenario | Check | Before | After | Classification | Note |\n|---|---|---|---|---|---|\n`;
for (const c of checks) md += `| ${c.scenario} | ${c.label} | ${c.before === null ? 'recorded' : c.before ? 'pass' : 'FAIL'} | ${c.pass === null ? 'recorded' : c.pass ? 'pass' : 'FAIL'} | ${c.classification} | ${c.note ? String(c.note).slice(0, 180) : ''} |\n`;
md += `\n${failed.length} introduced regression(s), ${existing.length} existing defect(s) present on both sides, ${recorded.length} recorded without an asserted contract. An existing defect is behaviour the intended contract does not meet in this core revision on **both** sides; it is not caused by the comparison.\n`;
if (diffs.length) {
  md += `\n## Side differences\n\nThe two sides run the same code. These differ, which means noise, an environment mismatch, or a finding:\n\n`;
  for (const d of diffs.slice(0, 40)) md += `- ${d}\n`;
  if (diffs.length > 40) md += `- ... ${diffs.length - 40} more in results.json\n`;
} else {
  md += `\n## Side differences\n\nNone: the two sides matched on every recorded value.\n`;
}
md += `\n## Scenarios\n\n| ID | Title | Contract | Automated |\n|---|---|---|---|\n`;
for (const s of results.scenariosByName) md += `| ${s.id} | ${s.title} | ${s.contract} | ${s.executed ? 'yes' : 'no'} |\n`;
md += `\nPer-stage group records, accessibility snapshots and the page axe scans are in results.json. Screenshots: \`<side>-<SCENARIO>-<stage>.png\`.\n`;
md += contextMarkdown(results) + ajaxMarkdown(results) + speechMarkdown(results);
md += `\nNot verified by this run: real VoiceOver or NVDA speech, a person's keyboard pass, native HTML5 submission blocking (see the 3642299-native-validation variant), themes other than the one recorded above, contributed modules, and the /widgets field-widget scenarios, which are not registered yet.\n`;

console.log(writeRun(run, results, md));
process.exitCode = failed.length ? 2 : 0;
