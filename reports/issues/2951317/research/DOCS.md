# Documentation research: is `#states['required']` supported on a fieldset / container / details?

DRAFT, read-only research. Issue: [#2951317 Radios element missing "required" attribute](https://www.drupal.org/project/drupal/issues/2951317) · MR [!15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536).
Compiled 2026-11-28 from the sources listed below. Nothing was posted, pushed, commented or opened. No repository file other than this one was modified.

Scope of the question being answered: when a `required` **#states** state (or a plain `#required`) is put on an enclosing `fieldset`, `container` or `details`, is that supported, documented behaviour, and is `required` meaningful on a wrapper that is not a form control?

---

## Sources actually fetched

| What | URL | Result |
|---|---|---|
| Form API states / conditional fields docs | https://www.drupal.org/docs/drupal-apis/form-api/conditional-form-fields (node/3066337, "Last updated 18 July 2025") | 200, content quoted below |
| API doc for `FormHelper::processStates()` | https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Form%21FormHelper.php/function/FormHelper%3A%3AprocessStates/11.x | 200 |
| "Form Render Elements" (generic `#required`, `#states` property list) | https://www.drupal.org/docs/drupal-apis/form-api/form-render-elements (node/2912673) | 200 |
| `class FormElement` | https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21FormElement.php/class/FormElement/11.x | 200 (the `/12` alias in the brief is **not** a valid api.drupal.org version and redirects to the search page) |
| `class Radios` | https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21Radios.php/class/Radios/11.x | 200 |
| `class Fieldset` | https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21Fieldset.php/class/Fieldset/11.x | 200 |
| `class Container` | https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21Container.php/class/Container/11.x | 200 |
| Change record: HTML5 validation disabled in Drupal 12 | https://www.drupal.org/node/3537128 | 200 |
| Issue #2951317 (summary and early comments) | https://www.drupal.org/project/drupal/issues/2951317 | 200, page truncated after comment #12 |
| MR !15536 | https://git.drupalcode.org/project/drupal/-/merge_requests/15536 | 200, title/branch/commit counts only; no notes rendered |
| Issue #3592742 (states `required` without HTML5 validation) | https://www.drupal.org/project/drupal/issues/3592742 | 200 |
| Issue #3267246 (`#states['required']` broken for radios) | https://www.drupal.org/project/drupal/issues/3267246 | 200, closed as outdated |
| Issue #3174459 (`required` not allowed on `<fieldset>`) | https://www.drupal.org/project/drupal/issues/3174459 | 200, postponed |
| MDN `required` attribute | https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/required | 200 |
| Core source at the issue's pinned commit `ad11ba71c0f09b856e45dfdb8db155b5a588712d` | read through `envs/core.git` (`git show <sha>:<path>`), no checkout written | supplementary, labelled as source, not documentation |

The states documentation URL named in the brief, `https://www.drupal.org/docs/drupal-apis/form-api/drupal-form-api-states`, now **cross-origin redirects to `new.drupal.org` and returns 404 there**. The live page is `…/docs/drupal-apis/form-api/conditional-form-fields` (linked from the Form API overview as "Conditional Form Fields (#states)"). The same 404 happens for `new.drupal.org/docs/develop/drupal-apis/form-api/conditional-form-fields`; only the `www.drupal.org/docs/…` path serves the page.

---

## Q1. Does the Form API documentation state which elements `#states` may be applied to?

**Partly.** It says states are applied to "a form field element" / "an element" and lists the state names. It does **not** enumerate element types, and it names no element type as forbidden — except in the one `required` carve-out in Q2.

Form API docs page, section "The Form API #states property" ([conditional-form-fields](https://www.drupal.org/docs/drupal-apis/form-api/conditional-form-fields)):

> "You simply define an ordinary css selector of the target field in the #states property of your form field element."

> "**States that can be applied to a form field element:**
> - enabled
> - disabled
> - required
> - optional
> - visible
> - invisible
> - checked
> - unchecked
> - expanded
> - collapsed"

API reference, `FormHelper::processStates()` ([api.drupal.org](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Form%21FormHelper.php/function/FormHelper%3A%3AprocessStates/11.x)):

> "Adds JavaScript to change the state of an element based on another element."

> "**The following states may be applied to an element:**
> - enabled
> - disabled
> - required
> - optional
> - visible
> - invisible
> - checked
> - unchecked
> - expanded
> - collapsed"

The same page's code makes explicit that the API expects both input and non-input elements to carry `#states` (the difference is only *where* the `data-drupal-states` attribute goes):

```php
// Elements that are actual form input elements, use '#attributes'.
// In cases like 'item' that are not actual form input elements or
// those like 'password_confirm' that have child elements,
// use #wrapper_attributes.
$key = ($elements['#markup'] ?? FALSE) === '' && ($elements['#input'] ?? FALSE) === TRUE ? '#wrapper_attributes' : '#attributes';
$elements[$key]['data-drupal-states'] = Json::encode($elements['#states']);
```

So: `#states` **as a mechanism** is documented for wrappers (the `container` API page's own usage example applies `'invisible'` to a container). The restriction is specific to the `required` state, below.

---

## Q2. Is `required` a valid state for a fieldset / container / details, what is it supposed to do, and is propagation to descendants documented?

**Documented answer: no — the states docs explicitly rule it out for "field containers" and tell you to target the input, and there is no documented guarantee that `required` propagates to descendants. The documentation says the opposite.**

Form API docs page, section "The State 'required'" ([conditional-form-fields](https://www.drupal.org/docs/drupal-apis/form-api/conditional-form-fields)), verbatim:

> "The state `'required'` is a special case. You can't use `'required'` with the field containers, instead you'll have to target the actual input field. Thanks to @tresti88 for his examples in the comments."

The example that follows targets the inner input, not the wrapper:

```php
$form['auto_complete_field_0']['widget']['0']['target_id']['#states'] = [
  'required' => [
    [':input[name="my_select_list"]' => ['value' => 'user']],
  ],
];
```

That is the only element-type restriction anywhere in the states documentation, and it is a restriction on `required`, not on `#states` generally.

What `required` is documented to *do* (client side only) comes from the same page and the API reference:

> "Since states are driven by JavaScript only, it is important to understand that all states are applied on presentation only, none of the states force any server-side logic, and that they will not be applied for site visitors without JavaScript support. All modules implementing states have to make sure that the intended logic also works without JavaScript being enabled." — [conditional-form-fields](https://www.drupal.org/docs/drupal-apis/form-api/conditional-form-fields), quoting `FormHelper::processStates()`; the same wording is on the [API page](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Form%21FormHelper.php/function/FormHelper%3A%3AprocessStates/11.x).

There is therefore no documented server-side effect for any state, `required` included. That is confirmed in practice by [#3592742](https://www.drupal.org/project/drupal/issues/3592742), which records that with HTML5 validation disabled (the Drupal 12 default, Q6) a field made required only through `#states` can be submitted empty:

> "I just realised this change completely breaks any States API based `required` functionality … E.g if you have a field that is required by using `#states` then you will be able to submit a from without a value in that field when the `novalidate` flag is set to TRUE." (quoted in #3592742's summary)

Implementation note (source, not documentation) — the generic handler in `core/misc/states.js` at `ad11ba71` acts only on the target element and its label:

```js
$document.on('state:required', (e) => {
  if (e.trigger) {
    if (e.value) {
      const label = `label${e.target.id ? `[for=${e.target.id}]` : ''}`;
      const $label = $(e.target)
        .attr({ required: 'required' })
        .closest('.js-form-item, .js-form-wrapper')
        .find(label);
```

It sets `required="required"` **on the wrapper element itself** and adds `js-form-required form-required` to a `label[for=…]` in the nearest wrapper. It never marks descendants. For a `fieldset`/`div`/`details` the `required` attribute is then ignored by HTML (see Q3), so the state is effectively presentational and validates nothing. A legend is not a `label`, so this handler does not even add the marker to a fieldset legend — which is the gap tracked in [#3267246](https://www.drupal.org/project/drupal/issues/3267246) and, for radios, in the MR under review.

**Conclusion for Q2:** `required` on a fieldset/container/details is not documented as supported, has no documented descendant semantics, and the states docs explicitly direct you to the input instead. Applying it to a wrapper is outside documented behaviour.

---

## Q3. Is `#required` on a `fieldset` supported/meaningful? On a `container`?

### `fieldset`

The `Fieldset` API page documents **no** `#required` property. The whole description is:

> "Provides a render element for a group of form elements." — [class Fieldset](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21Fieldset.php/class/Fieldset/11.x)

The only description of what `#required` does on a fieldset is on the **template**, not on the element contract. `core/modules/system/templates/fieldset.html.twig` at `ad11ba71` documents:

> "- required: Boolean indicating whether the `<fieldset>` element is required."

and uses it only for marker classes on the legend span:

```twig
set legend_span_classes = [
  'fieldset-legend',
  required ? 'js-form-required',
  required ? 'form-required',
]
```

Source behaviour at `ad11ba71` (not documentation): `FormPreprocess::preprocessFieldset()` calls `RenderElementBase::setAttributes($element)`, which does:

```php
if (!empty($element['#required'])) {
  $element['#attributes']['class'][] = 'required';
  $element['#attributes']['required'] = 'required';
}
```

so a fieldset with `#required => TRUE` today gets `required="required"` **and** a `required` class on the `<fieldset>` plus the legend marker classes — that is the invalid markup in [#3174459](https://www.drupal.org/project/drupal/issues/3174459):

> "Error: Attribute required not allowed on element fieldset at this point."

There is no server-side validation attached to a fieldset: `FormValidator` only validates required elements that carry `#needs_validation`, and `Fieldset::getInfo()` sets `'#value' => NULL` (read at `ad11ba71`), so the fieldset is not itself a required form control.

**So: on a fieldset, `#required` is only a legend/asterisk marker (plus, today, an invalid `required` attribute). It does not require any child and does not validate anything.**

### `container`

The `Container` API page documents only `#optional`, and its usage example applies `#states` `invisible` — never `required`:

> "Provides a render element that wraps child elements in a container. Surrounds child elements with a `<div>` and adds attributes such as classes or an HTML ID.
> Properties:
> - **#optional**: Indicates whether the container should render when it has no visible children. Defaults to FALSE." — [class Container](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21Container.php/class/Container/11.x)

At `ad11ba71`, `ThemePreprocess::preprocessContainer()` uses `#id`, `#attributes` and `#children` (plus `#array_parents` to detect a parent); it never reads `#required`. The `#required` property is therefore a **no-op for markup** on a container. Whether a stray `#required` could still trigger a server-side "field is required" error is not documented and was not tested (see "could not verify").

### `details`

`FormPreprocess::preprocessDetails()` sets `$variables['required']`, and `details.html.twig` uses it only for `<summary>` classes:

```twig
set summary_classes = [
  required ? 'js-form-required',
  required ? 'form-required',
]
```

No `required` attribute, no validation. [#3174459 comment #6](https://www.drupal.org/project/drupal/issues/3174459#comment-13873114) says explicitly:

> "There are other non-allowed elements that the required attribute is incorrectly applied to, such as details."

### Is `required` meaningful on a non-form-control wrapper at all?

No, per HTML. MDN, which cites the WHATWG sections:

> "The **`required`** attribute, if present, indicates that the user must specify a value for the input before the owning form can be submitted.
> The `required` attribute is supported by `text`, `search`, `url`, `tel`, `email`, `password`, `date`, `month`, `week`, `time`, `datetime-local`, `number`, `checkbox`, `radio`, `file`, `<input>` types along with the `<select>` and `<textarea>` form control elements." — [MDN: required](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/required)

`fieldset`, `div` (container) and `details` are not in that list, so a `required` attribute on them is ignored for constraint validation. For radios, MDN adds the rule the issue is about:

> "In the case of a same named group of radio buttons, if a single radio button in the group has the `required` attribute, a radio button in that group must be checked … To improve code maintenance, it is recommended to either include the `required` attribute in every same-named radio button in the group, or else in none."

---

## Q4. What does the documentation say `#required` does for `radios` (server side + markup)?

**There is no `radios`-specific documentation of `#required`.** The `Radios` API page documents exactly one property:

> "Provides a form element for a set of radio buttons.
> Properties:
> - **#options**: An associative array, where the keys are the returned values for each radio button, and the values are the labels next to each radio button." — [class Radios](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21Radios.php/class/Radios/11.x)

`#required` is documented only generically, in the Form API property list:

> "- **#required**: (bool) Whether or not input is required on the element.
> - **#required_error**: (string) Override default error message "@field\_title is required" will be used if this is undefined." — [Form Render Elements](https://www.drupal.org/docs/drupal-apis/form-api/form-render-elements)

Server side, required validation is documented generically by `FormValidator` ("First ensures required fields are completed…") and implemented at `ad11ba71` as:

```php
if (isset($elements['#needs_validation']) && $elements['#required']) {
```

`Radios::getInfo()` declares `'#input' => TRUE`, so a required `radios` element is validated server-side through its own `#value` — that part works today and is not in dispute. What the docs do **not** say is where the `required` attribute is emitted for the generated `<input type="radio">` elements. Today (at `ad11ba71`) `Radios::processRadios()` gives the child radios no `required`; the `required` attribute lands on the wrapping `<fieldset>` because `CompositeFormElementTrait::preRenderCompositeFormElement()` puts the element's `#attributes` on a fieldset wrapper and `preprocessFieldset()` runs `RenderElementBase::setAttributes()` (Q3). The fieldset template then puts the asterisk on the legend. None of that placement is documented; it is only visible in code and in the issue.

The documentation gap is itself described in the issue queue: [#3267246](https://www.drupal.org/project/drupal/issues/3267246) opens with

> "According to the `FormHelper` documentation, `required` is one of the states which may be applied dynamically to a form element. This works for some Drupal form elements, but not for an element whose type is 'radios'."

and was closed as outdated with "this state change is best captured in [#2951317]" ([#3267246 comment #26](https://www.drupal.org/project/drupal/issues/3267246#comment-16562224)).

---

## Q5. Does the issue summary or comments state the intended scope of MR !15536 (which elements must it support)?

### What the issue summary says (fetched; "…" marks an abbreviated list item)

> "The `radios` elements that are provided by core do not apply the `required` attribute to the generated `<input>` elements. Instead the `required` attribute is applied to the wrapping `<fieldset>`.
> There are two issues with this:
> 1. the required state needs to be conveyed on the individual `<input type="radio">` elements …
> 2. the `required` attribute is not valid when applied to a `<fieldset>`, thus causing the page to fail W3C validation.
> Dynamic `#states['required']` also needs to update the radio inputs."

Proposed resolution (five numbered items, all radios):

> "1. Remove the `required` attributes from the `<fieldset>` of Form API radios elements.
> 2. Add `required` attribute to the `<input type=radio>` elements instead.
> 3. Add `role="radiogroup"` to the radios fieldset.
> 4. CSS updates, to ensure no visual regressions.
> 5. For dynamic required states, update the radio inputs and required indicator; hide or show `_none` without changing the selection, and require a real choice when `_none` remains selected."

"User interface changes" repeats the same five, and "API changes"/"Data model changes" say "None."

**Scope statement in the summary: `radios` only.** No element other than `radios` is named as a target; `fieldset` appears only as the thing to stop putting `required` on. There is no statement that fieldset/container/details wrappers must support `required` themselves.

### MR !15536 page (fetched)

Title "feat: #2951317 Radios element missing required attribute", branch `2951317-radios-element-missing-required-attr` into `main`, "Closes #2951317", 8 commits, 10 changed files. The rendered page contained no description or notes, and the GitLab discussions API returned HTTP 401 when the issue snapshot was taken, so **no MR-level scope statement could be read**.

### Comments

Direct fetch of the issue page is truncated after comment #12, so later comments below are quoted from this repository's intake snapshot (fetched from drupal.org on 2026-11-28; see `intake/BRIEF.md`). Treat them as unverified-against-live-page until re-fetched.

- **#116 (jcandan, 2026-04-23)** — narrows the dynamic behaviour only, not element scope: hide `_none` when required becomes active, show it when inactive, "preserve whatever checked state already exists rather than auto-selecting or clearing `_none`".
- **#120 (jcandan, 2026-09-18)** — the clearest scope statement: "!15536 includes dynamic _none visibility handling, dynamic state support, the CSS and FormPreprocess changes, and broader test coverage."
- **#130 (mgifford, 2026-11-28)** — frames the MR as "improves the accessibility semantics and required-state handling of radio groups", and asks for regression tests proving independent radio groups are unaffected by changes to surrounding elements.
- **#42 (2pha, 2019-08-15)**, **#87 (joaopauloc.dev, 2025-05-02)** (`has_required_children` proposal), **#93**, **#109**, **#116**, **#120** all concern radios/legend/twig variables, not wrapper support.

The patch itself (read from `branches/2951317-radios-element-missing-required-attr.patch`, SHA-256 `27550bbd…`) touches only `FormPreprocess::preprocessFieldset()` (legend marker via `#required` **or** `#has_required_children`), `Radios.php` (`setAttributes()`, `preRenderRadiosFormElement()` setting `#required = FALSE` and `#has_required_children = TRUE`, `processRadios()` adding `required` to each child radio), `core/misc/states.js` (radio branch + legend marker), form_test fixtures, `ElementTest`/`FormTest`/`JavascriptStatesTest`, and CSS. **No container or details code, and no propagation to descendants.**

Newer snapshot of the MR in this repo (`branches/2951317-mr-c76e9244.patch`) touches the same files and adds one CSS rule (`form.css`), still radios-only.

---

## Q6. Change record / policy on HTML5 validation being off by default, and opt-in

Yes: **"HTML5 validation will be disabled in Drupal 12"**, https://www.drupal.org/node/3537128 (published 28 April 2026, introduced in 11.4.x / 11.4.0, issue link #1797438).

Verbatim:

> "A new setting for controlling HTML5 validation, `enable_html5_validation`, is added to the `settings.php` file."
> "Using client-side HTML5 validation (e.g., required, pattern) can cause accessibility and user experience issues. On form submit with missing or invalid input, the browser will display generic validation messages and prevent the Drupal's Form API (FAPI) validation from executing."
> "In Drupal 11 this setting defaults to `TRUE` and HTML5 validation is enabled, which retains the existing behavior.
> In Drupal 12 this setting defaults to `FALSE` and HTML5 validation is disabled.
> In Drupal 13 this setting is scheduled to be removed and HTML5 validation will be disabled on all forms."
> "**Note:** This change only affects validation. HTML5 input types such as `email` and `tel` can still be used."

Opt-in, Drupal 12 (`settings.php`):

```php
$settings['enable_html5_validation'] = TRUE;
```

Opt-out, Drupal 11:

```php
$settings['enable_html5_validation'] = FALSE;
```

The record also flags the states consequence explicitly:

> "**Note:** Drupal has a feature for making a form field required using JavaScript. For these fields with HMTL5 validation disabled, it is possible to submit a form even when they are empty. For more information, see [#3592742: States API required fields don't work without HTML5 validation]."

**How forms opt in:** they don't, individually. There is no per-form opt-in in the change record or in Form API documentation — it is a single site-wide `$settings` flag, slated for removal in Drupal 13. Related: [#3592899 \[PP-1\] Remove enable_html5_validation setting](https://www.drupal.org/project/drupal/issues/3592899), which #3592742 lists as referencing it.

---

## Implications for evaluating MR !15536 (documentation lens)

1. The MR is **not** implementing a documented "required on a wrapper" feature, and does not claim to. It moves the `required` attribute from the radios-shaped `<fieldset>` to the radio `<input>`s, which is the documented/HTML-correct target (Q4, MDN).
2. The states docs' sentence "You can't use `'required'` with the field containers" is the only written rule on this topic; it supports the MR's direction and gives **no** basis for expecting a `required` state on a fieldset/container/details to mark or validate descendants.
3. Any review comment that asks the MR to "support `required` #states on fieldset/container/details" would be asking for behaviour that is neither documented nor (for `required`) meaningful in HTML; conversely, a comment that the MR must not *regress* the legend asterisk is consistent with the template contract ("required: Boolean indicating whether the `<fieldset>` element is required").
4. Because Drupal 12 disables HTML5 validation by default and States force no server-side logic, the `required` state's effect (including for radios) is presentational and browser-dependent; the MR cannot make a states-required radios group server-side required, and #3592742 tracks that gap separately.

---

## Could not verify

1. **The requested states-docs URL.** `https://www.drupal.org/docs/drupal-apis/form-api/drupal-form-api-states` redirects to `new.drupal.org` and 404s; the content above is from `…/form-api/conditional-form-fields`. I did not check an archive, so I cannot say whether the old URL ever had different wording.
2. **What "field containers" means** in "You can't use `'required'` with the field containers". The page does not define it or name `fieldset`, `container` or `details`. The reading that it covers all three wrappers is my interpretation, though it is consistent with the code (Q3) and with #3174459/#3267246.
3. **`radios`-specific `#required` documentation.** None found on api.drupal.org (only `#options` is listed) or in the Form API guide. The fieldset/input split is only visible in code and issue discussion.
4. **MR !15536 review threads.** GitLab discussions API HTTP 401 (recorded in `intake/BRIEF.md`), and the MR page rendered no notes. No MR-author scope statement could be read.
5. **Issue comments after #12.** drupal.org serves one long page that the fetch truncates. Comments #116/#120/#130 are quoted from this repo's 2026-11-28 intake snapshot, not re-fetched today; re-fetch before quoting them publicly.
6. **Runtime behaviour of `#required` on a `container`.** No docs and no test. The code path for `#needs_validation` depends on the element's `#value` handling; a `fieldset` sets `#value => NULL` in `getInfo()` and so is skipped, but I did not run a container case, so I cannot say whether it silently does nothing or raises "@name field is required."
7. **WHATWG spec text for `fieldset`/`details` + `required`.** I relied on MDN's support list and on Drupal issue #3174459, not on a fetched WHATWG section.
8. **api.drupal.org `/12` branch pages.** The brief's `/12` URLs are not valid versions on api.drupal.org (they land on the search page); I used `11.x` (same class code) and the pinned commit for source-level claims.
9. **Whether any Core policy statement beyond node/3537128 governs this.** Only that change record and its child issues were found; I did not sweep the full change-record list for `#states`.
