# Regression investigation: #2951317 / MR !15536

**DRAFT — automated evidence, not reviewed by a person.** Started 2026-11-27; the October 2026 evaluation is preserved
unchanged in this folder and is not superseded by this document.

- Issue: <https://www.drupal.org/project/drupal/issues/2951317>
- Merge request: <https://git.drupalcode.org/project/drupal/-/merge_requests/15536>
- Machine-readable findings: [regression-findings.json](regression-findings.json)
- Stage data: `playwright/<stamp>-chromium-light-1280x900/` (see [EVIDENCE.md](EVIDENCE.md))
- Research: [contract](research/SYNTHESIS.md), [Core usage](research/CORE-USAGE.md),
  [native validation and the states chain](research/NATIVE-AND-STATES.md), [documentation](research/DOCS.md),
  [contributed usage](research/CONTRIB.md)

## 1. The question

MR !15536 fixes #2951317 by moving the `required` attribute from the radios `<fieldset>` to the radio inputs and by
teaching `state:required` to update a radio group. The new branch starts with:

```javascript
const $radios = $(e.target).find('input[type="radio"]');
```

That selector matches **any** event target containing descendant radios, not only a radios element. The task asked
whether that breadth, and the extended marker removal

```javascript
.find('label.js-form-required, legend .js-form-required')
```

introduce regressions in complex Form API configurations. This document tests that question; it does not start from
the assumption that the concerns are real.

## 2. Verified revisions

| Identity | Value | How verified |
|---|---|---|
| Issue | #2951317 "Radios element missing required attribute" | `intake/BRIEF.md`, `status.json` |
| MR | !15536, branch `2951317-radios-element-missing-required-attr` | `git ls-remote` on the issue fork |
| MR tip, upstream | `c76e92449272afc950f8973ed14ccf02ff4a10be` | equals `refs/review/2951317-latest` and `git ls-remote` |
| Comparison base (merge base) | `29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8` (2026-11-17) | merge commit's second parent; MR patch pre-image |
| MR patch | 10 files, diff `29b0a0b22..c76e9244` | `branches/2951317-mr-c76e9244.patch` |
| October pinned run (preserved) | core `ad11ba71c0f0`, MR `ab7ab046` | `EVIDENCE.md`, `playwright/2026-10-17*`, `2026-11-06*` |

The branch also merged upstream `main` between the October tip (`ab7ab046`) and `c76e9244` (2,106 changed files).
Those are **not** the MR and are excluded: the patch under test is the diff from the merge base, and the After
environment applies only that patch to the base. The local clone is shallow, so `git merge-base c76e9244 <current main>`
cannot be computed locally; the base was established from the merge commit's second parent and confirmed by the MR
patch's pre-image blob for `core/misc/states.js` matching `29b0a0b22`. Upstream `main` was `c706424d` when checked.

The MR implementation did not change materially between `ab7ab046` and `c76e9244`: the only difference in the three
implementation files is an upstream rename of `form_select_options()` to `FormSelectOptions::process()`, picked up by
the merge. Historical evidence from October therefore still describes the same implementation.

## 3. What the Form API actually supports

This determines which findings can be called regressions. Full evidence in [research/SYNTHESIS.md](research/SYNTHESIS.md).

1. **A `required` state on a field container is documented as unsupported.** The Form API states documentation says:
   "The state `'required'` is a special case. You can't use `'required'` with the field containers, instead you'll have
   to target the actual input field." A `fieldset`, `container` or `details` is not an HTML form control; `required` on
   those elements validates nothing.
2. **No production Core form is reachable by the new branch at the merge base.** All 16 Core `#states['required']`
   uses are on textfields, a textarea, a checkbox or a select. The 11 radios elements with `#states` use only
   `visible`/`invisible`/`disabled`. Four wrapper `#states` uses contain radios; all use `visible`/`invisible`.
   The only radios element with a `required` state at the tip is the MR's own `form_test` fixture.
3. **`_none` is not a global reserved value.** It is the empty-option convention of the Options module's field
   widgets (boolean, list and entity reference), also recognised by `FormSelectOptions`. Other Core code uses the
   literal for unrelated purposes, and Responsive Image uses it as an ordinary radio option value.
4. **`role="radiogroup"` on a fieldset keeps the legend as its accessible name in Chromium** (checked with a
   static Playwright fixture: `radiogroup "Color B"`). Cross-browser behaviour is a separate check.
5. **Native HTML5 validation is off by default in Drupal 12** (`FormPreprocess::preprocessForm()` adds `novalidate`
   unless the site setting `enable_html5_validation` is true; there is no per-form opt-in). A `#states` requirement
   is client-side and is not enforced by Drupal server-side. The native test therefore uses a separately declared
   variant and recipe, not the main comparison.

The supported surface tested here is therefore: a radios element with static `#required`; a radios element with a
dynamic `required`/`optional` state, optionally with its own `_none`; the new `role="radiogroup"` and its legend;
and native validation on that element with the site setting on. Findings in fieldset/container/details/shared-wrapper
configurations are recorded as **diagnostic**, not as regressions the MR must fix.

## 4. Comparison environments

| | Before | After |
|---|---|---|
| Slug | `2951317-regression` | same |
| Environment | `baseline-2951317-regression` | `issue-2951317-regression` |
| Core | `29b0a0b22` | `29b0a0b22` (same checkout) |
| Patch 1 (both sides) | `branches/2951317-shared-fixture-v2.patch` | same patch |
| Patch 2 (After only) | — | `branches/2951317-mr-c76e9244.patch` |
| Recipe | `repro_2951317` | same |
| Route under test | `/admin/config/development/lab-radios-2951317/regression` | same |

Patch checksums (SHA-256):

- `2951317-shared-fixture-v2.patch` — `1110174f7b75bd793df378478b087b78d9944eb39eef77584f3cbaf6b45ad396`
- `2951317-mr-c76e9244.patch` — `fa2a0c70a226d78bc372b611096e57cf5993ef738e2e1a0a81e71328f2b6ecf6`
- Original October fixture (unchanged) — `0b6ee870ae17a6caa52004ca3d60e90b592d43039cb18557b508f8eb7b945b27`
- Original October MR patch (unchanged) — `27550bbdd14990cfe34b3180fe9ccd49472ccb9ab93d4d795b394f0f01d39f28`

The native-validation comparison is declared separately: slug `2951317-native-validation`, recipe
`repro_2951317_native` (same fixture, `enable_html5_validation` on for both sides), route
`/admin/config/development/lab-radios-2951317/native`.

## 5. The extended fixture

The original four groups and the original route are retained byte-for-byte from the October fixture. The v2 patch
adds a second form and route so the historical scenario keeps working. Every scenario has distinct field names and
its own trigger.

| Section | What it adds | Supported? |
|---|---|---|
| A | Independent static required/no-default, required/default, optional radios, required and optional textfields, unrelated checkbox | yes |
| B | Two independent dynamic radio groups with their own triggers inside one ordinary fieldset | yes |
| C | A `required` state on the enclosing fieldset, with one statically required and one optional group plus textfields | no — documented as unsupported |
| D | The same idea on a `container`, a `details` element and a nested fieldset | no — documented as unsupported |
| E | Two groups each with `_none`, a shared-wrapper trigger, and a generic group where `_none` is an ordinary option value | partly — per-group yes; shared wrapper and generic `_none` diagnostic |
| F | Marker isolation: enclosing legend, nested checkboxes legend, nested required fieldset legend, required and optional textfield labels | wrapper part no; labels yes |
| G | Custom validity set by an independent script on the first real option, then required/None/valid/optional transitions | yes (ownership question) |
| H | Disabled first option, disabled selected option, mixed enabled/disabled choices, dynamically disabled group | yes |
| I | AJAX replacement of a required radio group, twice, with toggles and selections in between | yes |

The fixture contains no implementation correction: the same patch is applied to both sides, and only the MR patch
distinguishes them.

## 6. How it was observed

`tools/playwright/evaluate-2951317.mjs` was extended (not replaced by a parallel framework). It keeps the original
October replay for the `2951317-pinned` variant and adds:

- a **regression** mode for sections A–I, using real pointer and keyboard input through Playwright;
- a **native** mode for the minimal native-validation form, using a real button click and a real Enter press (never
  `form.submit()`).

At every state it records: trigger identity and value; `state:required`/`optional`/`visible`/`disabled` event targets
(tag, id, role, name, `data-drupal-states`); every radio name/id; group ownership (closest fieldset and all ancestor
states owners); required attributes on inputs and enclosing elements; checked/disabled/visibility; `willValidate`;
`validity.valid`/`valueMissing`/`customError`/`validationMessage`; required-marker counts with text, visibility and
computed `::after` content; the focused element; JavaScript errors; `form.noValidate`; submitter `formNoValidate`;
POST requests and the submission outcome; and an accessibility snapshot for the key states. Selectors and XPaths are
recorded for the groups and inputs, so each finding can name its element.

The scripted evaluator is independently reproducible without an MCP server. Playwright MCP was available; the focused
static check of the radiogroup accessible name in §3 used the installed Playwright package directly, not the MCP
server. The scripted evaluator does not need either.

## 7. Findings

### Summary

| ID | Finding | Classification | Supported |
|---|---|---|---|
| R01 | Static required radios: required moves to the inputs; `role=radiogroup`; one legend marker, no option markers | improvement | yes |
| R02 | A radios element with its own dynamic required state is handled in isolation, including its own `_none`, selection preservation and validity | improvement | yes |
| R03 | A `required` state on an enclosing fieldset/container/details/shared wrapper overrides both child groups at initialization and on every transition | unsupported-or-uncertain (diagnostic) | no |
| R04 | The new legend-marker removal strips unrelated descendant legend markers at initialization and deactivation | unsupported-or-uncertain (diagnostic) | no |
| R05 | The radio handler overwrites and later clears a custom validity message owned by another script | **introduced regression** | yes |
| R06 | A generic `_none` option is treated as an empty sentinel and disappears while required | unsupported-or-uncertain | no |
| R07 | A disabled first real option defeats the hidden-`_none` custom-validity workaround | existing defect | yes |
| R08 | AJAX replacement reattaches working required behaviour after two rebuilds | improvement | yes |
| R09 | Native HTML5 validation (separate variant) | see §7.9 | yes |

The machine-readable version, with selectors and XPaths, is [regression-findings.json](regression-findings.json). The final
regression run is `playwright/2026-11-29T07-05-25-501Z-chromium-light-1280x900/` (56 checks; one introduced regression,
16 diagnostic checks not passing on After, zero JavaScript errors on either side).

### 7.1 Static required radios (R01)

Before: `a_required` had 0 required inputs, `required="required"` on the fieldset, no `role`, one legend marker and no
option markers. After: 2 required inputs, no `required` on the fieldset, `role="radiogroup"`, the same one legend marker
(`::after` is a red `*` in Default Admin) and no option markers. The accessibility snapshot after shows
`radiogroup "A required group *"`; Chromium keeps the legend as the group's name. The default selection in `a_default`
stays checked. This is the MR's intended fix and it works.

### 7.2 A single radios element with a dynamic required state (R02)

`b_group_one` and `b_group_two` sit in one ordinary fieldset with separate triggers. Toggling one adds required inputs and a
legend marker only to that group; the sibling keeps its state, marker and selection (`B1`-`B7`). The clean `_none` groups
`e_group_one`/`e_group_two` (no ancestor with a required state) each hide only their own `_none` while required and each
carry their own custom validity; a valid choice in one does not affect the other (`E1`-`E4`). Selection is preserved across
toggles (`E7`, `B6`). An earlier fixture revision put these groups under a wrapper that also had a (false) required state;
that attached a cross-group listener and made `E4` fail. v3 separates them, and `E4` passes. This is the supported surface.

### 7.3 Enclosing container required state (R03, diagnostic)

The fixture's `c_group` fieldset has `#states required` from `c_require_container`; it contains `c_first` (`#required =>
TRUE`) and `c_second` (optional). At **page load**, while the enclosing state is false, the MR's handler runs on the
fieldset and strips the required attributes from `c_first`: 2 → 0. It does the same for the statically required groups in
the container, details and nested-fieldset variants.

When the enclosing state turns true, the handler puts required on **both** groups (2 + 2), so the optional `c_second`
becomes required; the enclosing legend gets a marker while `c_second`'s legend gets none. When it turns false again,
`c_first` drops to 0 required inputs. Repeated on/off transitions repeat this. The shared wrapper E5 shows the same
collective handling: with both groups' `_none` selected and the wrapper required, only the first group's first real option
receives custom validity, so `e_shared_two` reports `groupValid: true` while its `_none` is hidden and checked.

This is exactly the concern the task asked about: the first group loses required state when the enclosing fieldset is
optional, and the optional group gains it when the enclosing fieldset is required. **It is not a supported Form API
configuration**: the states documentation says `required` cannot be used with field containers, and no production Core
form at the merge base does it. It is recorded as diagnostic, not as a regression the MR must fix.

### 7.4 The new legend-marker removal (R04, diagnostic)

The diagnostic `f_outer` fieldset has a required state from `f_require_outer`. It contains a required checkboxes group
(legend marker from static `#required`), a required nested fieldset (legend marker from `#required`) and a required
textfield (label marker). At **page load**, while the enclosing state is false, the MR's handler runs with
`e.value === false` and its removal selector `label.js-form-required, legend .js-form-required` removes both descendant
legend markers. Before, the selector only removed labels, so both legend markers survived. After activation and
deactivation they stay gone.

The label marker removal for the descendant textfield exists on **both** sides (the old selector removed
`label.js-form-required`), so that part is an existing defect. The **legend** removal is new.

Supported siblings are unaffected: `F2` toggles a checkboxes required state next to an independent required radios group
and an independent required textfield, and both sibling markers remain on activation and deactivation (`F7`-`F10`). The
new selector therefore only harms the documented-unsupported container configuration; it does not remove markers from
unrelated elements in supported usage.

One more supported effect deserves a note: for a **checkboxes** element with a dynamic required state, the new selector
removes that element's own legend marker when the state turns off. On Before the marker could remain stale. This is an
improvement, not a regression, but the fixture does not assert a dynamic marker on a checkboxes group because the generic
branch does not add one (it looks for a `label[for=fieldset-id]`, which does not exist).

### 7.5 Foreign custom validity (R05, introduced regression)

The fixture's independent script sets `g1.setCustomValidity('Custom constraint from another script.')` on the first real
option of `g_group`. The group has its own required trigger and its own `_none`.

- Before: the message is `'Custom constraint from another script.'` at initial, with `_none` selected and required, after
  selecting `g1`, and after turning required off. The group is invalid while the foreign constraint exists.
- After: with `_none` selected and required, the message becomes `'Select an option.'`. Selecting `g1` clears it and the
  group becomes valid; the independent script's constraint is gone.

The MR's clear path already avoids clearing a message it does not own (`option.validationMessage === message`), so the
set path is inconsistent. The regression is in a supported radios element and uses the standard HTML constraint API, but
the **ownership contract is not documented** and no Core code other than this MR uses `setCustomValidity` on a radio. It
is classified as an introduced regression with medium confidence; the practical impact is that another module's message
and constraint can be silently lost. `g_group` itself still blocks while required with `_none` selected, so the MR's
primary behaviour is intact.

### 7.6 A generic `_none` value (R06, uncertain)

`e_generic_none` uses `_none` as an ordinary option label, not as an Options-widget empty value. After enabling its
required state, the MR hides `_none`, puts `'Select an option.'` on the first real option and makes the group invalid
while `_none` is checked; selecting a real option clears it. Before, `_none` stays visible and valid. The literal is an
Options-module convention for boolean/list/entity-reference widgets, not a globally reserved value; Core's Responsive
Image `image_mapping_type` radios uses `_none` as an ordinary value but has no required state. This is a real assumption
in the MR (its own `@todo` acknowledges it), but the Form API does not document the value as reserved, so it is classified
as uncertain rather than a supported regression.

### 7.7 Disabled options (R07, existing defect)

With `_none` selected and required, the MR assigns its custom message to `$firstOption`. If that option is disabled
(`h_disabled_first`), the message lands on a control with `willValidate: false`; the enabled sibling is required and
unchecked, but the checked hidden `_none` makes the group's `valueMissing` false, so the group is **valid**. Before, the
group is also valid (no required inputs). The user can submit an apparently required group; the message cannot be
focused or surfaced. This is an existing defect the MR does not close, not a regression. A follow-up could choose the
first **enabled** real option, and not rely on custom validity alone when every real option is disabled.

### 7.8 AJAX replacement (R08)

The AJAX button rebuilds `i_wrapper` twice. After each replacement the new inputs receive the required state when
`i_require` is checked (3 required inputs), selections (`i1`, then `i2`) are valid, the generation in the legend advances
from 1 to 2, and a later toggle still works. No stale reference or duplicate-listener behaviour was observed; the
accessibility and DOM snapshots show the current inputs with the `data-once` marker. This is an improvement over Before,
where the replacement inputs never received required.

### 7.9 Native HTML5 validation (R09)

The native-validation comparison is declared separately: slug `2951317-native-validation`, recipe
`repro_2951317_native` (`enable_html5_validation` on for both sides), route
`/admin/config/development/lab-radios-2951317/native`. The main regression comparison is untouched.

Both sides rendered the form with `form.noValidate = false` and a submitter with `formNoValidate = false`. Chromium
159.0.8154.6, Drupal 12.0-dev, PHP 8.5.7, `default_admin`.

| Stage | Before | After |
|---|---|---|
| Initial | 0 required inputs; group natively valid; `validationMessage` empty | 2 required inputs; group invalid; both inputs report `valueMissing`; message "Please select one of these options." |
| Empty Save (real pointer activation) | POST 1; Drupal returns 3 server-side errors; no element focused | **POST 0**; no server request; focus is `input[name="n_required"][value="na"]` |
| Select `na` | group valid | group valid |
| Save with a valid choice | POST 1; accepted message | POST 1; accepted message |
| Focus the button and press Enter | POST 1; accepted | POST 1; accepted |

This is the intended fix and it works with the supported site setting. It also shows the boundary: with the setting off
(the main comparison), both sides POST and Drupal returns server-side errors (25 on the regression fixture). Dynamic
`#states` does not provide server-side enforcement; the native comparison is evidence about the browser, not about
Drupal's server-side `#required` validation.

Verdict for the native variant: `reproduced-and-fixed`. No introduced regressions and no diagnostic failures in that run.



## 8. Accessibility impact

Supported fixes and the one regression have different practical consequences. The diagnostic container findings are
not counted as WCAG failures because the configuration is not supported; they are recorded so a person can decide
whether a contributed module relies on it.

- **R01/R02 (improvement).** Required radio inputs make the requirement available to the browser and to assistive
  technology per control, and `role="radiogroup"` with the legend gives the group a role and a name. Chromium's
  accessibility tree shows `radiogroup "A required group *"`; the asterisk is part of the name in both Before and After.
  Issue comment #42 warns that some screen readers announce every radio in a required group as required, which can be
  confusing; that concern is about the chosen pattern, not a newly introduced regression, and a real screen-reader pass
  is still needed.
- **R05 (regression).** A person sees a generic "Select an option." instead of the message the owning script wrote; if
  that message described a specific constraint, the information is lost. More importantly, the constraint can be
  bypassed after the user chooses a real option. This is potential **SC 3.3.1 Error identification** harm (the error
  message no longer identifies the actual error) and a correctness harm in the owning module; it is not asserted as a
  WCAG failure because the ownership contract is undocumented and the scenario requires another script.
- **R03/R04 (diagnostic).** If a site applies `required` to a field container despite the documentation, the MR can make
  a required group look optional (its required attributes are stripped at initialization), make an optional group
  required, and remove required markers from unrelated descendant legends while leaving the visual asterisk on the
  enclosing legend. In a supported form this would be a **SC 1.3.1 / 3.3.2** concern (the visual and programmatic
  required state disagree). Because the configuration is unsupported and no Core form uses it, this is recorded as a
  consequence, not a WCAG failure of the MR.
- **R07 (existing).** A disabled first option can leave a required group with a hidden checked `_none` and no blocking
  control; the user gets no usable error and can submit. This is an existing defect and a **SC 3.3.1/3.3.2** risk in the
  affected configuration.
- **Markers.** The lab records class presence, computed `::after` content and colour, visibility and a screenshot; a
  class count alone is not treated as evidence that the indicator is rendered. Default Admin's marker is a red `*`
  (`::after: "*"`, `rgb(204, 61, 61)`). No person has confirmed the visual result.

No real screen-reader or person-led keyboard pass was run. The native run records focus placement for the native invalid
submission; that is browser focus, not a screen-reader observation.


## 9. Correction

A separate, minimal guard exists for **R05** and is not part of the After environment:

[`branches/2951317-foreign-custom-validity-guard.patch`](branches/2951317-foreign-custom-validity-guard.patch) (SHA-256
`5cb5f49c218a5c74f41e31c69db873c181a7f51c701867673a72a634415c8446`) changes only the set path in `states.js`:

```javascript
if (option.required && $emptyRadio[0].checked) {
  // Do not replace a constraint that another script owns.
  if (!option.validationMessage || option.validationMessage === message) {
    option.setCustomValidity(message);
  }
}
```

It applies cleanly on top of the MR patch (`patch -p1 --dry-run` against `issue-2951317-regression`). Trade-off: if a
foreign message is present the MR does not replace it, so the foreign constraint remains the message and the group stays
invalid; the MR's requirement is still represented by the required inputs and the hidden `_none`, but if the foreign
owner later clears its message while `_none` is checked, nothing re-applies the MR message until the next state/change
event. The MR cannot observe another script's `setCustomValidity` calls, so this is the smallest ownership-preserving
change; the alternative (keep overwriting) silently destroys another owner's constraint.

The corrective comparison was built and run after the shared setup lock cleared:

- Before: `issue-2951317-regression` — the **unmodified MR** at the merge base, fixture v3.
- After: `issue-2951317-corrected` — the same plus the guard.
- Run: `playwright/2026-11-29T11-09-00-543Z-chromium-light-1280x900/`, Chromium 159.0.8154.6, 1280×900.

G2 changes from **fail** on the MR-only side to **pass** on the guarded side: the foreign message is still
`'Custom constraint from another script.'` after the group becomes required and after a real option is selected. Every
other After-side outcome is identical to the main comparison (the 16 diagnostic rows still do not pass on either side,
and the supported checks keep their results). The corrected run's Before column differs from the main run's Before
because its baseline is the MR-only checkout, not unmodified Core; that is by design. Corrected verdict: `mixed`, with
no introduced regressions and only the diagnostic rows outstanding. No new failure was introduced by the guard.



**No broader correction is justified by this evidence.** The task's suggested direction,
`$(e.target).filter('[role="radiogroup"]').find(...)`, would stop the radio branch from running on a field container, but
it would not by itself fix the legend-marker removal in R04: the generic branch would still run for the container and
still remove descendant legends on a false state. It also assumes the MR's `role` is present, which it is only after the
MR's PHP change. With no supported regression from the broad selector, changing it would be a speculative rewrite, not a
regression fix. The foreign-validity guard is the only implementation change this investigation supports.


## 10. Upstream tests

### Existing MR tests

The MR adds `ElementTest::testRadiosRequired()` (static markup counts), a required radios element to `FormTest`, a
`radios_required_when_checkbox_trigger_checked` element with `_none` to `JavascriptStatesForm`, and assertions in
`JavascriptStatesTest::doCheckboxTriggerTests()` for visibility, required attributes, `checkValidity()` and selection
preservation. Those cover the MR's intended path but not:

- two independent radio groups in one fieldset;
- a required state on an enclosing fieldset/container/details (the diagnostic cases);
- custom validity owned by another script;
- disabled options;
- AJAX replacement;
- legend/option marker isolation.

### Proposed test for the confirmed regression

`tests-proposal/JavascriptStatesTest-foreign-validity.patch` (SHA-256
`10b7244d8ebfdf4980b5df66a747536f1826c54eb55fb2958e868bc06edc5bca`) adds a focused method to
`JavascriptStatesTest`:

1. set a foreign `setCustomValidity('Foreign constraint.')` on the first real option;
2. click `_none`, then check the existing trigger;
3. assert the message is still the foreign one (fails on the MR-only tip, which replaces it with "Select an option.");
4. click the real option and assert the foreign message is still there and the group is still invalid (with the guard)
   rather than cleared and valid (MR-only).

For the lab's `try-tests` runner, the same method is provided as a standalone class in
`tests-proposal/core/tests/Drupal/FunctionalJavascriptTests/Core/Form/JavascriptStatesForeignValidityTest.php`, because
the runner refuses to overwrite an existing Core test file.

The `try-tests` run was executed against the corrective comparison:

- **Before** (`issue-2951317-regression`, MR-only): **FAIL** —
  `JavascriptStatesForeignValidityTest::testRequiredRadiosKeepsForeignCustomValidity` failed because the foreign message
  was replaced.
- **After** (`issue-2951317-corrected`, guard): **pass** — 1 test, 4 assertions.
- PHPCS: clean. PHPStan: clean. Both checkouts were left with their tracked files unchanged and the copied test removed.
- Report: [`tests-proposal/TRY-TESTS.md`](tests-proposal/TRY-TESTS.md). The run is also summarised in the final user
  message; the raw PHPUnit logs are under the temp path printed in that report.

This demonstrates the regression test fails without the guard and passes with it. The method is not in the MR's own test
suite; the standalone class exists only because `try-tests` refuses to overwrite an existing Core test file. The method
patch for `JavascriptStatesTest` is the upstream-shaped form.



Upstream should prefer adding the method to `JavascriptStatesTest` (the patch above) rather than the standalone class.
The Lab fixture, Playwright evaluator and the diagnostic scenarios must not be proposed upstream.


## 11. Limits

- Automated evidence, not a person-led keyboard or screen-reader review. No real VoiceOver/NVDA/TalkBack pass was run.
- Chromium in light mode is the primary configuration; additional browsers and presentation modes are listed in
  [COVERAGE.md](COVERAGE.md) and are only reported if actually run.
- The comparison uses the lab's test-only fixture module, not a production form. No Core production form is
  reachable by the new branch at this commit (see §3).
- The local Core clone is shallow; the merge base was established without unshallowing (see §2).
- Contributed-module usage was read from source only (Conditional Fields, Require on Publish); no contributed module
  was installed or exercised.
- Dynamic `#states` is client-side. The fixture provides no server-side enforcement for it, so a successful POST with
  the native validation setting off does not mean Drupal accepted the value as valid.
- MR review discussions were not readable through the API during the earlier intake (HTTP 401); this document does
  not claim to represent unresolved reviewer positions.

## 12. Recommendation

1. **Does the broad descendant selector introduce a demonstrated regression?**
   Not in supported Form API usage. The selector's harmful cases all require a `required` state on a fieldset,
   container, details or shared wrapper. The Form API states documentation says `required` cannot be used with field
   containers, and no production Core form does it at the merge base. In supported usage the radio branch sees only the
   radios element's own fieldset and behaves correctly.

2. **Can the concern be reproduced using supported Form API behaviour?**
   The container outcomes (required child becomes optional, optional child becomes required, legend markers stripped)
   are reproducible, but only with the unsupported container state. On a supported radios element, the reproducible
   behaviour change is R05: a foreign custom validity message is replaced and then cleared. The ownership contract for
   that message is undocumented, which is why R05 is a smaller, medium-confidence finding rather than a broad
   regression.

3. **Does the new legend-marker removal introduce another regression?**
   It changes behaviour in the same unsupported container configuration: at page load a false required state on a
   fieldset removes required markers from descendant legends, and the removal repeats on deactivation. That is new
   compared with Before (which removed labels only). It does not remove markers from supported siblings (F7-F10 pass).
   No supported regression was found; the descendant textfield label removal is pre-existing.

4. **Is there a minimal correction appropriate for !15536?**
   Yes, for R05 only: the two-line guard that does not replace a custom validity message already owned by another
   script. It applies cleanly on the MR, keeps the MR's own test path, and is the smallest ownership-preserving change.
   The child issue #3642299 says "Regressions introduced by #2951317 should be addressed there", so this regression
   belongs in !15536 rather than being deferred. No change to the broad selector is justified by this evidence. The
   suggested `filter('[role="radiogroup"]')` would not by itself fix the legend removal in the unsupported container
   case, because the generic branch would still strip descendant legends; that work belongs with #3642299.

5. **Which remaining concerns are existing defects or suitable follow-up work?**
   - R07 (a disabled first real option defeats the hidden-`_none` custom-validity workaround) is an existing defect the
     MR does not close.
   - R06 (`_none` as an ordinary value) is an assumption the Options-widget convention does not make globally; a data
     attribute (as the MR's own `@todo` suggests) is the likely follow-up.
   - F3/F6 (descendant textfield label markers removed by the old selector) are pre-existing.
   - Conditional Fields shares the `state:required` event and has its own handler; a stale legend marker across a
     hide/show cycle is a concrete follow-up test, not established here.
   - The disabled-option/focus edge and the `_none` convention should not block the MR's supported path.
   - The child issue [#3642299](https://www.drupal.org/i/3642299) "Improve the robustness and accessibility of radio
     groups in dynamic forms" (created 2026-11-28, names #2951317 as parent) is the natural home for the broad-selector
     restriction, the marker isolation, the disabled-option edge and the Conditional Fields integration. This
     evaluation is the before/after evidence that issue needs. Keeping those changes out of !15536 preserves the
     original accessibility fix's scope.

6. **What can be contributed to Drupal Core immediately?**
   The R05 guard and the focused `JavascriptStatesTest` method (both in this folder) after a person reviews the
   ownership decision. The MR's existing `ElementTest`/`JavascriptStatesTest` coverage already asserts the main static
   and dynamic behaviour. The selected/marker/disabled-option evidence and the supported-fixture tests belong with
   #3642299, not as a scope increase to !15536.

7. **What remains unverified?**
   Firefox and WebKit (the attempts failed), dark mode, forced colours, the 480 px viewport, a real screen reader, a
   person-led keyboard pass, Conditional Fields/Require on Publish in a running site, the corrective environment in a
   browser, and the proposed PHPUnit test. Dynamic `#states` is not server-side enforcement; the native run is browser
   evidence only. The local Core clone is shallow and the MR discussions were not readable through the API.

**Bottom line for !15536:** the intended change works for supported radios, `_none` and AJAX. The broad selector is not
a demonstrated supported regression; the field-container concerns are real but out of contract and belong with
#3642299. The one supported regression (R05) belongs in this MR under #3642299's own scoping: add the foreign
custom-validity guard and its focused test, and leave the broad selector alone.

## 13. Resource accounting

The Lab has no token or model-usage meter. The numbers below are the compute the Lab can account for, kept separate
from model usage.

| Phase | What was done | Cost / artifact |
|---|---|---|
| Setup | Two DDEV Drupal 12 comparison pairs were built from the existing `envs/core.git`: `2951317-regression` (Before/After) and `2951317-native-validation` (Before/After). Four sites, 671 MB each. The corrective pair was attempted separately. | Shared `envs/core.git` reused; one shallow fetch of `29b0a0b22`; no unshallow; no second Core download; no new DDEV instance beyond the declared comparisons. Wall-clock includes long waits on the Lab's shared setup lock and a session pause, so it is not a compute measure. |
| Code exploration | Three read-only subagents: Core `#states`/radios/`_none` usage, the native-validation and states-attach chain, and the Form API documentation. Targeted reads of Conditional Fields and Require on Publish sources. | Outputs in `research/`; no DDEV, no browser, no repository download into `envs/`. |
| Browser execution | Chromium 159.0.8154.6 light 1280×900: two regression runs (the v2 superseded run and the final v3 run) and one native run. Two Firefox attempts failed (target crash, then a navigation timeout on a loaded host). | Run directories under `playwright/`; no dark/forced/narrow/WebKit run. |
| Test execution | `try-tests` for the proposed foreign-validity test was not run (the corrective environment was queued behind another session's setup). | Proposed tests are in `tests-proposal/`; no PHPUnit result is claimed. |
| AI usage | Not metered by the Lab. The model/tool session is disclosed in the draft comment. | No token count is available; no claim about model cost is made. |
| Disk | Four parity sites plus the shared clone. | About 2.7 GB for `envs/2951317-*`; 14 GB free at close. |

The shared setup lock was held by other Lab work for long periods; the retry loops waited rather than starting a second
setup. That is the dominant wall-clock cost and is not attributable to this evaluation's compute.

