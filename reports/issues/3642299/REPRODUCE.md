# Reproduce #3642299: radio groups in dynamic forms

**DRAFT: setup instructions and a plan. Not evidence that any barrier or correction has been verified.**

Issue: https://www.drupal.org/project/drupal/issues/3642299
Pinned core: `c706424d7efb` (the selected base; not a verification claim).
Prepared: 2026-11-28. Last verified: never. Replace that only with a dated run reference from `EVIDENCE.md`.

## Task and barrier

A person fills in a Drupal form that contains radio groups, some of them with conditional `#states` (a group that becomes
required, or a container whose own state changes). The task is to make a choice in one group and submit, or to change a
controlling field and then make a choice.

The reported question, from the issue and from comment #130 on #2951317, is whether that interaction is reliable: does a state
change on one element alter an unrelated radio group's required attribute, required marker, empty option, selected value,
custom validity or keyboard focus, and does the browser actually block a submission that should be blocked.

This is an investigation, not a claim. Whether a given behaviour is a defect, a pre-existing Form API limitation or intended is
decided per scenario in [`FINDINGS.md`](FINDINGS.md), with the contract status recorded in [`scenarios.json`](scenarios.json).
Nothing here is a WCAG mapping until a finding cites one.

## Preconditions and comparison identity

- Selected variant: `3642299-pinned`; current-core variant: `3642299-latest`.
- Before: `envs/baseline-3642299`. After: `envs/issue-3642299`.
- Core on both sides: `c706424d7efb6a0b1ba8c166dd800c908a849cc2` (2026-11-27). A run records the resolved commit it saw.
- Recipe: `repro_3642299`, which installs the test-only module `lab_radios_3642299`. No `apply.sh`.
  For the native-validation variant the recipe is `repro_3642299_native`, whose `apply.sh` sets `enable_html5_validation`.
- Patches, in order, on both sides: `reports/issues/3642299/branches/3642299-shared-fixture.patch`
  (`sha256 98405d7e6a568eb1…`). After holds no candidate implementation yet; when one exists it is appended after the fixture
  patch and listed in [`BRANCHES.md`](BRANCHES.md).
- Pages: the index at `/admin/config/development/lab-radios-3642299` and its twelve scenario routes. All are admin routes and
  need the `administer site configuration` permission; both sites log in as the one-time link the lab creates, never a typed
  password.
- Default state: Inline Form Errors on (the lab default), native HTML5 validation off (`novalidate` present), Default Admin
  theme, English, no content created.
- Environment per run: browser and version, OS, viewport, colour scheme, forced colours, reduced motion. The evaluator records
  these in `results.json` and in the run's `SUMMARY.md`.

## Start locally

Run from the Lab repository root with Docker and DDEV available. Every block below is safe to paste into zsh as well as bash.

```bash
node scripts/doctor.mjs 3642299-pinned
node tools/compare/setup.mjs 3642299-pinned --check-patches
node tools/compare/setup.mjs 3642299-pinned
node scripts/lab-env.mjs start 3642299-pinned
```

1. `doctor` is read-only and reports what is missing; fix every FAIL before going on.
2. `--check-patches` confirms the fixture patch still applies to the pinned core, without building anything.
3. `setup` builds both sites (10–20 minutes the first time; re-run it if it stops).
4. `start` starts both sites and the viewer at https://drupal-compare.ddev.site (or http://localhost:8100).

```bash
node tools/playwright/evaluate-3642299.mjs 3642299-pinned --list
node tools/playwright/evaluate-3642299.mjs 3642299-pinned --scenarios=ISOLATION-001
node tools/playwright/evaluate-3642299.mjs 3642299-pinned --category=STATES
node tools/playwright/evaluate-3642299.mjs 3642299-pinned
```

The evaluator records per-stage group data (required count, legend markers, option markers, selection, validity, empty-option
visibility, per-option labels and custom errors), a page axe scan, and, for the semantics and keyboard scenarios, an
accessibility snapshot and the focused element. Stage screenshots are written next to `results.json` under
`reports/issues/3642299/playwright/<stamp>-<environment>/`.

```bash
node scripts/lab-env.mjs stop 3642299-pinned
```

## By hand, in the viewer

Start the pair, open the viewer, **Log in both**, and open the index route in both frames. Turn Mirror off for any step about
focus and use real mouse and keyboard input in each frame; keep Mirror on only for steps whose effect is purely visual.

| Step and input | Expected user outcome | Observed Before | Observed After |
|---|---|---|---|
| Open Independent and nested groups | The same twelve groups appear on both sides | Not tested | Not tested |
| Tick **Require container** | Record which groups gain `required`, which legends gain a marker, and which selections or empty options change | Not tested | Not tested |
| Untick it | Every recorded value returns to its starting state | Not tested | Not tested |
| Select a colour in **Optional choice**, then tick and untick the container trigger | The selection is unchanged throughout | Not tested | Not tested |
| Open Conditional required states, tick each trigger in turn | Each trigger changes only its own group; the AND group needs both conditions; the OR group either | Not tested | Not tested |
| Open AJAX rebuilding, tick **Add a third option** | The option appears once, the selection survives, no JavaScript error | Not tested | Not tested |
| Press Save on Errors with nothing selected | Both required groups are identified; summary links reach them | Not tested | Not tested |

Record a manual run by saving the viewer's downloaded log to `reports/issues/3642299/manual/`, then run
`node scripts/coverage.mjs 3642299`. A manual row that is not recorded shows as a gap, which is the honest state.

## Acceptance and verification plan

Per scenario, the outcome is classified as pass, existing defect, introduced regression, fixed, partial improvement, changed
behaviour, unsupported usage, uncertain contract, not tested, blocked or inconclusive (`scenarios.json` and
`docs/ISSUE-LIFECYCLE.md` for the lab's own vocabulary). An automated pass never substitutes for a keyboard or screen-reader
person's pass; the two are recorded separately and the "Not verified" list in [`SUMMARY.md`](SUMMARY.md) is updated when they
differ.

## Try current core

```bash
node tools/compare/setup.mjs 3642299-latest --check-patches
node tools/compare/setup.mjs 3642299-latest
node scripts/lab-env.mjs start 3642299-latest
```

Repeat the same scenarios and record the resolved commit. If the fixture patch stops applying, the fixture needs a port, not a
silent edit: update the patch, record it in [`BRANCHES.md`](BRANCHES.md) and say so. If Before starts passing where it used to
fail, check the scenario and the setup before concluding core changed.

## Reporting guidance

See [Accessibility Bug Reporting Best Practices](https://github.com/mgifford/ACCESSIBILITY.md/blob/main/examples/ACCESSIBILITY_BUG_REPORTING_BEST_PRACTICES.md).
An incomplete intake stays valid when evaluation needs more investigation; an untested scenario is never reported as passing.
