# Compatibility matrix

**Status: DRAFT — not reviewed by a person.** Generated from [SCENARIOS.json](SCENARIOS.json).
Raw runs are in `evidence/`. A PASS means the shared assertion held; it says nothing about
accessibility beyond that assertion.

## 1. Environment

| | |
|---|---|
| Baseline | `envs/form-error-base`, core `0387fb948f7` (2026-11-25), Drupal 12.0-dev |
| Fixture | fixture v1 (`3083103-fixture.patch`) + fixture v2 (`fixture/fixture-v2.patch`) |
| PHP / PHPUnit | 8.5.7 / 12.5.44 |
| Theme | `default_admin` |
| Driver | Functional (Mink + Goutte). **No browser, no focus, no screen reader.** |

Each variant was applied to the same checkout and then reverse-applied. The baseline was
verified clean (`git status` showed only the two fixture patches) after the last run.

## 2. Summary links: does the fragment resolve to one usable target?

| Scenario | Pristine | !17698 | !16520 | !16017 (port) | August 6 | PoC | !17698+!16520 |
|---|---|---|---|---|---|---|---|
| ERR-001 required textfield widget | FAIL | **PASS** | FAIL | FAIL | NOT TESTED | NOT TESTED | **PASS** |
| ERR-002 required textarea widget | FAIL | **PASS** | FAIL | FAIL | NOT TESTED | NOT TESTED | **PASS** |
| ERR-003 `#attributes['id']` differs | FAIL | FAIL | **PASS** | FAIL | NOT TESTED | NOT TESTED | **PASS** |
| ERR-004 managed_file element | PASS | PASS | PASS | PASS | **PASS** | NOT TESTED | PASS |
| ERR-005 image field widget | FAIL | FAIL | FAIL | FAIL | NOT TESTED | NOT TESTED | **FAIL** |
| ERR-006 file field widget | PASS | PASS | PASS | **FAIL** | NOT TESTED | NOT TESTED | PASS |
| ERR-007 setErrorByName nested container | FAIL | FAIL | **PASS** | FAIL | NOT TESTED | NOT TESTED | **PASS** |
| ERR-008 setErrorByName parent container | FAIL | FAIL | **PASS** | FAIL | NOT TESTED | NOT TESTED | **PASS** |
| ERR-009 setErrorByName leaf | PASS | PASS | PASS | PASS | NOT TESTED | NOT TESTED | PASS |
| ERR-010 vertical tabs + `#group` | PASS | PASS | PASS | PASS | **TIMEOUT** | **PASS** | PASS |
| ERR-012 two form instances | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | **FAIL** | NOT TESTED |
| ERR-016 identifier guard (unit) | FAIL (4) | NOT TESTED | **FAIL (4, different)** | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |

Totals on the 10 functional scenarios:

| Variant | PASS | FAIL | TIMEOUT |
|---|---:|---:|---:|
| Pristine | 4 | 6 | 0 |
| !17698 | 6 | 4 | 0 |
| !16520 | 7 | 3 | 0 |
| !16017 (lab port) | 3 | 7 | 0 |
| August 6 | 1 tested | 0 | 1 |
| PoC | 1 tested | 1 (ERR-012) | 0 |
| !17698 + !16520 | 9 | 1 | 0 |

## 3. What each proposal fixes and breaks

### !17698 (#3635418)

- **Fixes:** ERR-001, ERR-002 — exactly the two shapes in the issue.
- **Does not fix:** ERR-003, ERR-005, ERR-007, ERR-008.
- **Breaks:** nothing measured.
- **Verdict:** sufficient for its own issue; does not solve #3557245 or #3589057.

### !16520 (#3557245)

- **Fixes:** ERR-003, ERR-007, ERR-008 — elements whose only printed id is `#attributes['id']`.
- **Does not fix:** ERR-001, ERR-002, ERR-005. **ERR-005 is the reported reproduction**; dcam's
  comment #28 is confirmed.
- **Breaks:** ERR-016 — an element with `NULL` or `''` identifiers now gets a summary link with
  an empty fragment, because `$has_id = !empty($id) || $id !== 0` is always true.
- **Verdict:** directionally right, insufficient for its own issue, introduces a real regression.

### !16017 (#3589057), lab port

- **Fixes:** nothing measured that was failing, except that it changes the fragment for field
  widgets.
- **Breaks:** ERR-006 (file widget), which passed on pristine, now points at `#edit-field-lab-file`
  — a wrapper that is not printed.
- **Does not fix:** ERR-001, ERR-002, ERR-005, ERR-003, ERR-007, ERR-008.
- **Application:** does **not** apply to `0387fb948f7`; a 3-way merge is needed, and one hunk is a
  **semantic** conflict (current core wraps each error link in `['value' => …]`; the MR predates
  that, so a naive apply renders every summary item empty). The port is
  `patches/3589057-mr16017-ported-0387fb948f7.patch` and is **not** the published MR.
- **Verdict:** not ready; the approach targets the wrong ancestor.

### August 6 proposal (#3083103)

- **Fixes:** completes on an ungrouped form (managed_file scenario PASS, 27 s).
- **Breaks:** **does not terminate** on a form with `#group` (ERR-010). Cause: the added
  `setElementInlineErrors()` iterates every array key, including `#groups`, which core assigns
  by reference (`$element['#groups'] = &$groups`), so the traversal re-enters the same group
  forever. Bounded at 180 s; the ungrouped control run with the same patch took 27 s.
- **Verdict:** not landable.

### Lab proof of concept (#3083103)

- **Fixes:** ERR-010 — completes in 17 s where the August 6 patch times out. So the newer PoC
  does avoid the reported recursion defect.
- **Association:** 6 of 7 assertions pass with the historical test. The failure is ERR-012
  (`lab-custom-id--error-message` resolves twice) — the PoC derives the error id from `#id`, so
  a duplicated author `#id` produces a duplicated derived id.
- **Verdict:** viable architectural direction, not ready to submit unchanged.

## 4. Clean application, conflicts and regressions

| Proposal | Applies to `0387fb948f7` | Conflicts | Semantic conflicts | Runtime regressions |
|---|---|---|---|---|
| !17698 | yes | none | none | none measured |
| !16520 | yes | none | none | empty-fragment summary links (ERR-016) |
| !16017 | **no** | `FormErrorHandler.php` | **yes** — `#error_links` item shape | file widget link (ERR-006) |
| August 6 (port) | yes (already ported) | n/a | n/a | **non-termination** with `#group` |
| PoC | yes | none | none | duplicate derived id across instances |

## 5. Combination

`!17698` then `!16520` applies cleanly in that order. The reverse order also applies (the two
patches touch different files/regions). Measured effect: 9 of 10 scenarios pass; only ERR-005
(the image widget) still fails. Neither patch interferes with the other. A patch applying
cleanly does not by itself prove this; the run does.

**Not tested:** combinations with the August 6 patch or the PoC (both change core form error
handling and would overlap with the fragment decision), and any three-way combination.

## 6. Browser focus evidence (new)

Measured with headless Chromium 159.0.8154.6 (Playwright 1.59.1), viewport 1280×900, a real
click on the summary link, then `document.activeElement` 350 ms later. Raw data:
`evidence/browser-pristine.json`, `evidence/browser-mr16520.json`.

| Scenario | Pristine fragment | Pristine focus | !16520 fragment | !16520 focus |
|---|---|---|---|---|
| ERR-003 `#attributes['id']` | `#lab-fapi-id` (0 matches) | stays on the link | `#lab-rendered-id` (1) | **`input#lab-rendered-id`** |
| ERR-004 managed_file | `#edit-upload` (1, `<div>`) | **`body`** | unchanged | **`body`** |
| ERR-007 nested container | `#edit-wrapper-nested` (0) | stays on the link | `#lab-nested` (1, `<div>`) | **`body`** |
| ERR-008 parent container | `#edit-wrapper` (0) | stays on the link | `#lab-wrapper` (1, `<div>`) | **`body`** |
| ERR-009 leaf | `#edit-wrapper-nested-leaf` (1, input) | `input#edit-wrapper-nested-leaf` | unchanged | same |
| ERR-010 vertical tabs | `#edit-inside` (1, input) | `input#edit-inside` | unchanged | same |
| ERR-011 IFE disabled | no summary links | — | no summary links | — |

### What this changes

1. **"The fragment resolves" is not "the user reaches the control".** An element that contains a
   control but is itself a plain `<div>` receives no focus: the browser leaves focus on `<body>`.
   The functional contract accepted "contains a control", so ERR-004 passes there while failing
   the real requirement. The test's docblock now says so explicitly.
2. **!16520 converts three dangles into three non-focusable containers.** That is an improvement
   for scrolling and for screen-reader virtual cursor, but it does not meet the navigation
   requirement on its own. A correct target is the control, or a container given `tabindex="-1"`.
3. **ERR-003 is genuinely fixed by !16520**, and focus moves to the input. This is the shape the
   MR set out to fix, and it works.
4. This measurement is the strongest argument for the "focusable target" rule in
   [DECISIONS.md](DECISIONS.md) D2, and for a FunctionalJavascript focus assertion to accompany
   any functional test.

### Limits

Headless Chromium is not a screen reader and not a person. It measures focus and scrolling only.
No axe scan was run: axe does not detect a link that points at the wrong *valid* element, and
would not have found any of the failures above.

## 7. Field API widgets in a browser (new)

A `lab_page` content type was provisioned on the live site with a required image field and a
required file field, then submitted empty as an authenticated user. Headless Chromium, real
click, `document.activeElement` 300 ms later. Raw data: `evidence/browser-widgets-pristine.json`,
`evidence/browser-widgets-mr16520.json`.

| Shape | Pristine fragment | Matches | Target | Focus | !16520 |
|---|---|---|---|---|---|
| required image field | `#edit-field-lab-image-0` | **0** | missing | stays on the link | **identical** |
| required file field | `#edit-field-lab-file-0` | 1 | `<div>` | **`body`** | **identical** |

This is the reported #3557245 reproduction, in a browser, on current core:
the image link has no target at all, and the file link lands on a non-focusable container.
**!16520 changes neither.** That confirms dcam's comment #28 by measurement rather than by
source reading.

It also corrects the functional matrix: ERR-006 (file widget) passes the functional assertion
because the container *contains* a control, but the browser shows focus never reaches it. The
functional result is a necessary-condition result only.

## 8. System-template theme comparison (new)

The same fixture scenarios were run with the site's default theme set to **stark** (system
templates, no overrides): `evidence/browser-stark.json`. Every fragment, match count and focus
destination was **identical** to `default_admin`.

That is expected — the fragment is computed from Form API `#id` before any theme renders — and it
is useful negative evidence: the summary-link defects are **not** theme-specific, so a theme
override cannot be blamed for them. What *is* theme-specific is whether the rendered error content
carries an id (the #3083103 problem), which this run did not measure.

Theme was verified from the served HTML (stark: no `data-accent`/`data-layout-density`, no
`default_admin` assets), because `drupalSettings.ajaxPageState` was absent on these pages.
