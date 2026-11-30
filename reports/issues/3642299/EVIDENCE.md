# Evidence: #3642299, investigation baseline

**DRAFT automated evidence.** Written by the Lab from the runs below; not reviewed by a person and not posted anywhere. Every
claim is reproducible from a run folder and the commands at the end.

## The runs

| | Pinned baseline | Native validation |
|---|---|---|
| Run folder | [`playwright/2026-11-30T01-39-07-939Z-…/`](playwright/2026-11-30T01-39-07-939Z-chromium-light-1280x900/) | [`playwright/2026-11-30T01-32-08-824Z-…/`](playwright/2026-11-30T01-32-08-824Z-chromium-light-1280x900/) |
| Command | `evaluate-3642299.mjs 3642299-pinned` | `evaluate-3642299.mjs 3642299-native-validation` |
| Variant | `3642299-pinned` | `3642299-native-validation` |
| Envs | `baseline-3642299` / `issue-3642299` | `baseline-3642299-native-validation` / `issue-3642299-native-validation` |
| Recipe | `repro_3642299` | `repro_3642299_native` (`enable_html5_validation`) |
| Core, both sides | `c706424d7e` (2026-11-27), Drupal 12.0-dev, PHP 8.5.7, Standard | same |
| Patch, both sides | `branches/3642299-shared-fixture.patch`, `sha256 cc967bb6fa1e3d88f5c21e51c31ce404ccbe93cd26a84b1951d46618766df304` | same |
| Browser | Chromium 159.0.8154.6, darwin arm64, 1280×900, light, no forced colours, no reduced motion | same |
| Theme that rendered every page | `default_admin` (verified, not assumed) | same |
| axe-core | 4.14.0 | same |
| Scenarios | 71 selected, **58 automated** | 71 selected, **58 automated** |
| Verdict | `mixed`: 0 introduced regressions, 0 side differences, 14 existing defects, 25 recorded | `mixed`: 0 introduced regressions, 0 side differences, 15 existing defects, 23 recorded |

"Existing defect" means the intended contract is not met in this core revision **on both sides**. No candidate implementation
exists yet: these runs record the baseline a candidate will be judged against.

## What the runs measured

### 1. A required radio group has no `required` attribute on its inputs

The same shape appears wherever the intended contract was "the group is required": `STATIC-002` (0 of 2 inputs), `STATES-001`
to `STATES-007` (every condition), `AJAX-002` (after a rebuild), `SEMANTICS-001`, `MULTIPLE-002`. The legend keeps its marker;
the inputs never gain one.

This is the defect **#2951317** is about, seen from eight directions. It is not this issue's finding and is not attributed to
any candidate.

### 2. Native HTML5 validation is active on the site and still does not block a required radio group

This is what the second run adds, and it is the decisive form of finding 1.

- **The control passes.** On `/admin/config/system/site-information`, with the required *text* fields emptied, the browser
  blocks the submit: `nativeValidationEnabled=true`, `formNoValidate=false`, **`postCount=0`**. So the setting is effective
  and this browser does block invalid forms on this site.
- **The radio group does not.** On the fixture's `/validation` page, submitting a `#required` radio group with nothing selected
  produces **`postCount=1`** — a real POST — with `nativeValidationEnabled=true` and **`radioRequired=0`**. There is no
  `required` attribute for the browser to enforce, so it cannot block.

On the pinned pair the same two scenarios record `nativeValidationEnabled=false` and `postCount=1`, and their checks are
`null` (not applicable): a site without native validation cannot answer this question. The control is what makes the native
run meaningful rather than an empty result.

### 3. A required state on a container reaches nothing inside it

`ISOLATION-001`, the diagnostic case from the issue text. Ticking the checkbox sets `required` on the `<fieldset>` itself and
nothing else:

| Stage | Container `required` attr | Legend markers | Required radio inputs inside | Radio inputs inside |
|---|---|---|---|---|
| initial | false | 0 | 0 | 8 |
| trigger ticked | **true** | **0** | **0** | 8 |
| trigger unticked | false | 0 | 0 | 8 |

Groups outside the container are untouched (six `no required change outside the container` checks pass, plus `ISOLATION-004/005/006`).
Whether a container-level required state is a supported contract is unsettled; see [`FINDINGS.md`](FINDINGS.md) F2.

### 4. Error identification with Inline Form Errors

`inline_form_errors` is installed on both sides.

- The summary lists four errors and links four times; **every link targets an element that exists**
  (`#edit-required-one`, `#edit-required-two`, `#edit-details-required-inside`, `#edit-hidden-required`).
- Submitting with an error inside a collapsed `<details>` **opens the details** (`ERRORS-002`, `open=true`).
- Focus after submit stays on `BODY` in every error scenario.
- The theme lists errors in the summary and has **no** `.form-item--error-message` next to the groups
  (`inlineErrorCount=0`, recorded, not asserted).
- Correcting one group and resubmitting clears its error and keeps the other (`ERRORS-005`).

### 5. A required group hidden by `#states` still blocks submission

`ERRORS-003`: the hidden region's group is required, the error is reported, the group stays invisible (`visible=false`), and
focus is not moved. The summary link targets `#edit-hidden-required`, which the person cannot see. The most consequential
behaviour recorded here; it belongs near #3083103/#3243173 rather than in this issue (F3).

`ERRORS-004` confirms the documented limit from the other side: with every server-required group answered, the server
**accepts** the form while the only remaining requirement is client-side, and the browser does not mark it invalid either
(`invalidBeforeSubmit=0`).

### 6. Keyboard, focus and AJAX

- One tab stop per group; arrows move selection and skip a disabled option (`KEYBOARD-001/002/003`, all as expected).
- Hiding the group that holds focus leaves focus on the checkbox the person just operated, not on `BODY`. Recorded, not
  asserted.
- AJAX replacement works and preserves selection: 2 → 3 options (`AJAX-001`), selection survives (`AJAX-003`), the controlling
  field rebuilds the option set (`AJAX-004`), both independent groups rebuild with their selection (`AJAX-005`). No JavaScript
  error was recorded.

### 7. Option values

`VALUES-002`: the PHP keys `0`, `'0'`, `'00'` and `'0.0'` render as `0`, `00` and `0.0` — the numeric-string key `'0'` collapses
into the integer key. `VALUES-009`: a conditional required state on a group whose empty option is `''` rather than `_none`
produces the same 0 required inputs, and there is no `_none` option to hide. Nothing is asserted; the point is that code which
recognises `_none` by name behaves differently here.

### 8. Automated accessibility scanning

axe-core 4.14.0 reported **0 violations on all twelve scenario pages** in the pinned run. A clean scan says nothing about radio
group interaction, validation or screen-reader behaviour.

## Corrections made during this work, kept so the numbers can be trusted

1. **Fixture TypeError.** Revision 1 declared `radio(string $title)` while callers passed a `TranslatableMarkup`; every page
   raised a TypeError. Fixed in revision 2.
2. **Flattened element names.** Containers without `#tree => TRUE` flatten child names; the probe found nothing. Revision 3
   sets `#tree` on the structural containers.
3. **Keyboard differences were the harness.** Full-page screenshots between key presses move focus; keyboard scenarios now
   screenshot once at the end, and both sides pass.
4. **Two scenarios had the wrong precondition.** `VALIDATION-002` and `ERRORS-004` submitted forms with other required groups
   unanswered; both now answer them first, and `ERRORS-004` opens the collapsed details it answers.
5. **Inline Form Errors was missing.** The recipe now installs it; the earlier non-IFE observation is kept in this list.
6. **The first native control was wrong.** Submitting the site-information form as it arrives is a *valid* submission (the
   fields are pre-filled), so it POSTed. The control now empties the required fields first, and blocks. Recorded because the
   first version would have "proved" that native validation does not work at all.
7. **The pinned pair was re-run** after the two native scenarios were added, so both variants cover the same 71 scenarios.

## Not verified by these runs

- **No real screen reader** (VoiceOver, NVDA, JAWS, TalkBack) and **no person-led keyboard pass**. Guides:
  [`MANUAL-AT.md`](MANUAL-AT.md), [`MANUAL-KEYBOARD.md`](MANUAL-KEYBOARD.md).
- **Other browsers, themes, forced colours, dark mode, RTL, zoom**: Chromium + Default Admin + light only.
- **`3642299-parent-comparison`** (#2951317's MR as the After side) is registered, not built.
- **Contributed modules** (Webform, Conditional Fields) are out of scope.
- **Field widgets** (`/widgets`) are not registered; 13 scenarios are not automated (see [`COVERAGE.md`](COVERAGE.md)).
- Native validation is verified **only** as the site-wide `enable_html5_validation` setting (deprecated, removed in Drupal 13),
  in Chromium, with the control above.

## Reproduce

```bash
node tools/compare/setup.mjs 3642299-pinned --check-patches
node scripts/lab-env.mjs start 3642299-pinned
node tools/playwright/evaluate-3642299.mjs 3642299-pinned
node tools/playwright/evaluate-3642299.mjs 3642299-pinned --scenarios=ISOLATION-001
node tools/playwright/evaluate-3642299.mjs 3642299-pinned --list
node scripts/lab-env.mjs stop 3642299-pinned

node tools/compare/setup.mjs 3642299-native-validation --check-patches
node scripts/lab-env.mjs start 3642299-native-validation
node tools/playwright/evaluate-3642299.mjs 3642299-native-validation --scenarios=VALIDATION-005,VALIDATION-006
node scripts/lab-env.mjs stop 3642299-native-validation
```

Each run's `results.json` holds every stage's per-group record (required count, legend and option markers, selection, validity,
empty-option visibility, per-option labels and custom errors), the POST count and `novalidate` state for submissions, the
accessibility snapshots, and the axe scans.
