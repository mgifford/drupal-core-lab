# What the Form API contract says: #2951317 / MR !15536

DRAFT research synthesis, 2026-11-27. Three read-only investigations:
[core usage](CORE-USAGE.md) · [native validation and the states chain](NATIVE-AND-STATES.md) · [documentation](DOCS.md).

Core under test: `29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8` (the MR merge base).

## 1. Is `required` a supported `#states` state on a field container?

No. The Form API states documentation says, verbatim:

> "The state `'required'` is a special case. You can't use `'required'` with the field containers, instead you'll have to target the actual input field."

Source: <https://www.drupal.org/docs/drupal-apis/form-api/conditional-form-fields> (the URL named in the task brief,
`…/drupal-form-api-states`, redirects and 404s). The page does not define "field containers", but the statement and the
code agree: `#required` on a `fieldset` only renders a legend marker, on a `container` is a markup no-op, and on a
`details` only adds summary marker classes. HTML's `required` attribute does not apply to those elements at all.

Consequence for this investigation: applying a `required` state to an enclosing `fieldset`, `container` or `details`
is **diagnostic**, not a supported behaviour that the MR can be expected to preserve. The same applies to a shared
wrapper around several radio groups.

## 2. What does the MR actually change?

The MR diff from the verified merge base (`29b0a0b22` → `c76e9244`) touches 10 files:

- `core/misc/states.js`: a radio branch at the top of `state:required` (`$(e.target).find('input[type="radio"]')`),
  `_none` hiding, custom validity on the first real option, and the extended removal selector
  `label.js-form-required, legend .js-form-required`.
- `core/lib/Drupal/Core/Render/Element/Radios.php`: `required` attributes on the radio inputs, `role="radiogroup"`,
  `#required = FALSE` + `#has_required_children = TRUE`, and a `setAttributes()` override.
- `core/lib/Drupal/Core/Form/FormPreprocess.php`: the fieldset's `required` variable also considers
  `#has_required_children`.
- tests and starterkit CSS.

The `Radios::setAttributes()` override is **not reached** from the source at the MR tip: `preprocessFieldset()` calls
`RenderElementBase::setAttributes($element)` explicitly, and no Core code calls `Radios::setAttributes()`. It is
therefore dead code in this revision (a review observation, not a behavioural finding).

The branch also merged upstream `main` between the October tip (`ab7ab046`) and `c76e9244` (2,106 files). The patch
used in this comparison is the diff from the merge base, so those upstream changes are not attributed to the MR.
The clone is shallow; the merge base was established from the merge commit's second parent (`29b0a0b22`) and the
MR patch's pre-image blob matching that commit, not from `git merge-base`.

## 3. Which real Core forms can the broad selector reach?

None at the merge base:

- 16 Core `#states['required']` uses: 12 textfields, one textarea, one checkboxes, one checkbox, one select.
  **Zero radios, zero fieldset/container/details wrappers.**
- 11 `#type => 'radios'` elements with `#states`: all `visible`/`invisible`/`disabled`, **never `required`/`optional`**.
- Of the 36 wrapper `#states` uses, four definitely contain radios and one may depending on the field widget;
  **all use `visible`/`invisible`/`expanded`**, never `required`.
- The only radios element with a `required` state at the tip is the MR's own `form_test` fixture.

So the broad selector has no production Core caller to damage at this commit. A regression would have to come from
contributed or custom code, or from a supported Core element shape not found by the search.

## 4. `_none` ownership

`_none` is **not** an entity-reference-only value. `OptionsWidgetBase::getOptions()` adds `_none` as the empty option
for the Options module's field widgets (boolean, list and entity-reference fields), and
`OptionsWidgetBase::validateElement()` strips it on submit. `FormSelectOptions::process()` also recognises it for
selects. Entity-reference *selection plugins*, Media, Comment and Responsive Image reuse the literal for unrelated
purposes; Responsive Image even uses `_none` as an ordinary radio option value
(`core/modules/responsive_image/src/ResponsiveImageStyleForm.php:137,139,185`).

The MR's `[value="_none"]` heuristic therefore assumes an Options-widget convention that is not universal, and its own
`@todo` says so. A generic radio group that uses `_none` as an ordinary value is a real shape, but no documented
contract reserves the value globally.

## 5. Where states attach, and what the event target is

`FormHelper::processStates()` writes `data-drupal-states`:
- on `#attributes` for a radios element (its `#markup` is unset), which ends up on the composite
  `<fieldset id="…--wrapper">`;
- on `#attributes` for a fieldset, container or details (on the element itself);
- on `#wrapper_attributes` only for input elements whose `#markup === ''`.

An **untitled and undescribed** radios element has no composite fieldset wrapper and the attribute is dropped
entirely — a pre-existing limitation, unchanged by the MR.

`states.js` binds a `Dependent` to the element carrying the attribute and fires `state:<name>` on that element, so
`e.target` is the radios fieldset for a radios `#states`, and the wrapper element for a wrapper `#states`.

## 6. Native HTML5 validation

`novalidate` has one source: `FormPreprocess::preprocessForm()` adds it unless
`Settings::get('enable_html5_validation')` is true. There is **no per-form opt-in**; `#attributes` and
`#pre_render` can only opt out, and the setting is site-wide.

In Drupal 12 the setting defaults to off and is scheduled for removal in Drupal 13 (change record
<https://www.drupal.org/node/3537128>). A dynamic `#states` requirement is client-side and presentational: with the
setting off, the browser does not enforce it, and Drupal does not receive the #states evaluation server-side.
The native-validation comparison therefore uses a **separate declared variant and recipe**
(`2951317-native-validation` / `repro_2951317_native`) rather than flipping the main comparison's behaviour.

## 7. What this means for the hypotheses

The concerns in the task are reproducible in the artificial wrapper fixture, but they are not supported Form API
usage. The supported surface to test is:
1. a radios element with static `#required`;
2. a radios element with a dynamic `required`/`optional` state and (optionally) its own `_none` option;
3. a radios element with the new `role="radiogroup"` and its legend name;
4. native validation on that radios element with the site setting on.

The comparison must show whether any of those break, and must classify wrapper findings as diagnostic rather than as
regressions the MR has to fix.
