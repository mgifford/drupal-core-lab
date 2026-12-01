# Native HTML5 validation and `#states` in Drupal 12-dev: source facts

Read-only research for [#2951317](https://www.drupal.org/project/drupal/issues/2951317) / MR [!15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536).

- **Core under test:** `envs/core.git`, commit `29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8`
  (`task: #3638074 Update to Symfony 8.2.0-BETA2`, Tue 17 Nov 2026 13:36:03 +0000).
- **Method:** `git --git-dir=envs/core.git show <sha>:<path>` and
  `git --git-dir=envs/core.git grep -n <pattern> <sha> -- <paths>`. No checkout, no worktree,
  no DDEV, no browser, no network was used. Everything below is read from the tree at that
  commit unless a line explicitly says "after the MR" (the imported MR file
  `reports/issues/2951317/branches/2951317-mr-c76e9244.patch`, head `c76e92449272`).
- **"Base" means** the commit above, i.e. *before* MR !15536.

Legend for citations: `path:line` is the file at the base commit. `…patch:NNN` is a line in the
imported MR diff file.

---

## 0. Answers at a glance

| Question | Answer |
|---|---|
| How does a form get `novalidate`? | One place: `FormPreprocess::preprocessForm()`, `FormPreprocess.php:37-41`. It is a **theme preprocess**, not a `#pre_render`; it writes into `$variables['attributes']` only. |
| Where is it registered? | `form` theme hook, `'initial preprocess' => FormPreprocess::class . ':preprocessForm'` (`ThemeCommonElements.php:235-238`), published by `system`'s `hook_theme()` (`SystemThemeHooks.php:20,137`). |
| Per-form opt-in to native validation? | **No.** `enable_html5_validation` is read once, globally, from `Settings` (`FormPreprocess.php:37`). There is no `#property`, no `#pre_render` hook and no per-form setting. Per-form *opt-out* (adding `novalidate`) does work; per-form *opt-in* does not. |
| Is the setting deprecated? | **Not a PHP deprecation.** No `@deprecated` anywhere; it is a documented, warning-flagged setting scheduled for removal in Drupal 13 (`SystemRequirementsHooks.php:1256-1264`, `default.settings.php:695-709`). |
| Do core tests exercise native validation? | Barely. **No core test at the base commit mentions `checkValidity`, `setCustomValidity`, `reportValidity`, `validationMessage` or `.validity`** (grep returns nothing). `novalidate` is asserted once, as a string in a Kernel layout test (`LayoutTest.php:74`). `required` attributes are asserted for textfield/password/textarea (`FormTest.php:929-935`) and for JS states on textfield/select/checkbox (`JavascriptStatesTest.php:174,210,256,406,417,431`, `SystemMenuBlockUiTest.php:62-79`) — **never for radios** until the MR adds `ElementTest::testRadiosRequired()`. |
| How is `#states` wired? | `FormHelper::processStates()` (`FormHelper.php:205-213`) attaches `core/drupal.states` and puts JSON in `#attributes` or `#wrapper_attributes`; `Drupal.behaviors.states` (`states.js:94-117`) builds a `states.Dependent` per state; the dependent element gets a `state:<name>` event (`states.js:280-297`); a document-level handler acts on `e.target` (`states.js:717-737`). |
| What gets `required` for radios at base? | The **`<fieldset>`**: `RenderElementBase::setAttributes()` sets `#attributes['required'] = 'required'` (`RenderElementBase.php:150-153`) and `preprocessFieldset()` calls it (`FormPreprocess.php:298`, attributes copied at `:299`). The `<input type="radio">`s get nothing. |
| Themes | `default_admin` and `starterkit_theme` override `fieldset` and `radios` templates; `stark` has none; **`claro` and `olivero` no longer exist in core at this commit** (removed 2026-09-21 / 2026-09-19). No `form-element--radios` template or `theme_suggestions_radios` exists. |

---

## 1. Exactly how a form gets `novalidate`

### 1.1 The only code path

`core/lib/Drupal/Core/Form/FormPreprocess.php:28-44` (class is `@internal`, `:14`):

```php
  public function preprocessForm(array &$variables): void {
    $element = $variables['element'];
    if (isset($element['#action'])) {
      $element['#attributes']['action'] = UrlHelper::stripDangerousProtocols($element['#action']);
    }
    Element::setAttributes($element, ['method', 'id']);
    if (empty($element['#attributes']['accept-charset'])) {
      $element['#attributes']['accept-charset'] = "UTF-8";
    }
    if (!Settings::get('enable_html5_validation', FALSE)) {
      // Prevent client-side HTML5 validation for usability and accessibility.
      // @see https://www.drupal.org/node/3537128
      $element['#attributes']['novalidate'] = TRUE;
    }
    $variables['attributes'] = $element['#attributes'];
    $variables['children'] = $element['#children'];
  }
```

Facts that matter for testing:

1. It is a **preprocess function**, not a `#pre_render` callback and not a render-array
   property. `$element` is a *copy* (`:29`), so the form's render array never contains
   `novalidate`; only `$variables['attributes']` does (`:41`). Code that inspects
   `$form['#attributes']` after build will not see it.
2. It is unconditional whenever the setting is falsy — including when the setting is absent
   (default `FALSE`).
3. It **overwrites** any `#attributes['novalidate']` the form set itself (assignment at `:40`
   happens after the copy at `:29`). So a form cannot use `#attributes` to *remove* it.
4. Output: the value is boolean `TRUE`, so `Attribute` renders the bare attribute
   (`AttributeBoolean::__toString()` returns the escaped name, `AttributeBoolean.php:39-41`);
   the DOM serializer then shows `novalidate=""` — which is what `LayoutTest.php:74` pins.
5. `core/modules/system/templates/form.html.twig:15` is the only consumer:
   `<form{{ attributes }}>`.

`Settings::get('enable_html5_validation', …)` appears in exactly two places in the whole tree
(grep over `core` excluding `core/assets/vendor`): `FormPreprocess.php:37` and
`SystemRequirementsHooks.php:1257`. The setting is documented in **two** files with identical
text: `core/assets/scaffold/files/default.settings.php:695-709` and
`sites/default/default.settings.php:695-709`.

### 1.2 Where `preprocessForm` is registered

`core/lib/Drupal/Core/Theme/ThemeCommonElements.php:235-238`:

```php
      'form' => [
        'render element' => 'element',
        'initial preprocess' => FormPreprocess::class . ':preprocessForm',
      ],
```

`radios` is registered the same way at `:227-230` (`preprocessRadios`), `fieldset` at
`:219-222` (`preprocessFieldset`), `form_element` at `:243-246`.

That array reaches the theme registry through `system`'s `hook_theme()`:
`core/modules/system/src/Hook/SystemThemeHooks.php:20` (`ThemeCommonElements::commonElements()`)
and `:137` (`return array_merge($themeCommonElements, $systemTheme);`). (`Registry.php:442`
does the same only for the `install` pseudo-extension.)

Ordering matters for the escape hatches below: `initial preprocess` runs **before**
`hook_preprocess_HOOK()`, per `core/lib/Drupal/Core/Render/theme.api.php:115-118`:

> `- initial preprocess: A callback set on the theme hook definition, to set up default variables.`
> `- MODULE_preprocess(&$variables, $hook): …`
> `- MODULE_preprocess_HOOK(&$variables): …`

### 1.3 Can `enable_html5_validation` be enabled per form? — no

Candidates checked, with verdicts:

| Mechanism | Verdict | Evidence |
|---|---|---|
| Per-form `#attributes['novalidate']` to opt **in** | **Does not work.** Overwritten when the setting is falsy. | `FormPreprocess.php:29` (copy) + `:37-40` (unconditional set) |
| Per-form `#attributes['novalidate']` to opt **out** | **Works**, but only in the other direction (setting `TRUE`, form adds `novalidate`). Core's own example: `FormTestMachineNameValidationForm.php:26-28` — `// Disable client-side validation so that we can test AJAX requests with invalid input.` | `FormPreprocess.php:37-40` + `FormTestMachineNameValidationForm.php:26-28` |
| `#attributes['novalidate'] = FALSE` while the setting is `TRUE` | Works (boolean `FALSE` renders nothing, `AttributeBoolean.php:40`), but is an opt-out, not an opt-in. | `AttributeBoolean.php:39-41` |
| `#pre_render` | **No.** `#pre_render` runs during rendering, but `preprocessForm` runs later (theme preprocess) and re-adds the attribute. There is no `#pre_render` in core that touches `novalidate`. | grep: `novalidate` appears only in `FormPreprocess.php:40`, `Button.php` (`formnovalidate`), one test module, one Kernel test |
| Submit-button `formnovalidate` | Per-**button** opt-out only, and core auto-adds it only when `#limit_validation_errors` is set: `Button.php:64-73` (`if (isset($element['#limit_validation_errors']) && $element['#limit_validation_errors'] !== FALSE) { $element['#attributes']['formnovalidate'] = 'formnovalidate'; }`). A form can also set `#attributes['formnovalidate']` on any button by hand (input.html.twig prints attributes). | `Button.php:64-73`, `JavascriptStatesTest`-adjacent proof in `ValidationTest.php:43-54` |
| A render-array property (`#novalidate`, `#html5_validation`, …) | **Does not exist.** No such property is read anywhere in core. | grep over `core/lib`, `core/modules`, `core/themes` |
| `hook_preprocess_form()` unsetting `$variables['attributes']['novalidate']` | **Technically works** (runs after `initial preprocess`, `theme.api.php:115-118`), but it is a module/theme-wide override of a specific form's variables, not a per-form API, and **no core module does it** (grep for `Hook('preprocess_form')` in `core/lib`, `core/modules`, `core/themes`: none). | `theme.api.php:115-118` |
| A `form__<form-id>` template override | A theme can target one form (`ThemeSuggestionHooks.php:38-41` in `default_admin` adds `form__<id>`), but the template would have to stop printing `{{ attributes }}`, which drops `action`/`method`/`id`/`accept-charset` too. Not an opt-in API. | `ThemeSuggestionHooks.php:38-41`, `form.html.twig:15` |

**Conclusion (Q1):** at `29b0a0b`, `enable_html5_validation` is **site-wide only**
(`$settings['enable_html5_validation'] = TRUE` in `settings.php`). There is **no supported
per-form opt-in**. The only per-form knobs are opt-*outs* (`novalidate` on the form,
`formnovalidate` on a button) and they are one-way. MR !15536 does **not** change this: its
diff touches `FormPreprocess::preprocessFieldset`, `Radios`, `states.js`, test fixtures, tests
and starterkit CSS, but not `preprocessForm` and not the setting (see §5.5 and the patch).

---

## 2. Is `enable_html5_validation` deprecated?

### 2.1 Not a PHP deprecation

- No `@deprecated` tag, no `trigger_error(..., E_USER_DEPRECATED)`, no entry in
  `core/lib/Drupal/Core/…` deprecation lists for this setting. `FormPreprocess.php:37` reads it
  as an ordinary setting; the class itself is only `@internal` (`:14`).
- There is no `enable_html5_validation` key in any `*.schema.yml`; it is a `settings.php` value,
  not configuration.

### 2.2 The stated plan (in code and docs, at this commit)

`core/modules/system/src/Hook/SystemRequirementsHooks.php:1256-1264`:

```php
      // Warn about HTML5 validation setting removal in Drupal 13.
      if (Settings::get('enable_html5_validation') === TRUE) {
        $requirements['enable_html5_validation'] = [
          'title' => $this->t('HTML5 validation'),
          'value' => $this->t('Enabled'),
          'severity' => RequirementSeverity::Warning,
          'description' => $this->t('The enable_html5_validation setting will be removed in Drupal 13, and HTML5 validation will be disabled on all forms.  Make sure your forms will still work the way you expect before upgrading by setting the value to FALSE in a test environment. See <a href=":url">the change record</a> for more information.', [':url' => 'https://www.drupal.org/node/3537128']),
        ];
      }
```

So the warning is shown **only when the setting is exactly `TRUE`** (`=== TRUE`, `:1257`) —
`/admin/reports/status` is silent by default. Note the mismatch worth knowing when configuring a
test site: the requirement check uses `=== TRUE`, while `preprocessForm` uses
`!Settings::get('enable_html5_validation', FALSE)` (`FormPreprocess.php:37`). A truthy non-`TRUE`
value (e.g. `1`, or the string `'1'`) therefore enables native validation **without** the status
warning.

The same plan in the settings documentation, `core/assets/scaffold/files/default.settings.php:695-709`
(identical at `sites/default/default.settings.php:695-709`):

```
/**
 * Enable HTML5 form validation.
 *
 * Drupal disables HTML5 form validation by default due to issues with
 * usability and accessibility.  Setting this to TRUE will allow user agents to
 * perform client-side HTML5 validation. This prevents Drupal's Form API (FAPI)
 * validation from executing, so FAPI validation error messages may not be
 * displayed including those for required elements.
 *
 * This setting will be removed in Drupal 13. HTML form validation will always
 * be disabled.
 *
 * @see https://www.drupal.org/node/3537128
 */
# $settings['enable_html5_validation'] = TRUE;
```

Plan as stated in the tree: default **off** now; **removed in Drupal 13**, after which HTML5
validation is disabled on all forms. Change record: <https://www.drupal.org/node/3537128>.

### 2.3 "Since when" — could not be established from this checkout

`envs/core.git` is shallow **at the commit under test**: `29b0a0b…` is listed in
`envs/core.git/shallow` (line 86), and `git log`/`rev-list --count` for that commit return a
single commit even though the parent object is present. History-based dating is therefore not
possible here.

For the record, the sibling documentation pass in this folder
([`DOCS.md`](DOCS.md) Q6) fetched the change record and reports it as *published 2026-04-28,
added in 11.4.x, defaults to `TRUE` in Drupal 11, `FALSE` in Drupal 12, removed in Drupal 13*.
That is a fetched-external-source claim from another document, **not** something I re-verified
in this pass; the only in-tree dates I can vouch for are "present and documented as
remove-in-13" at `29b0a0b` (2026-11-17).

---

## 3. How core's own tests exercise required radios and native validation

### 3.1 Inventory (base commit)

| Test | Kind | What it asserts | Native validation? |
|---|---|---|---|
| `core/modules/layout_discovery/tests/src/Kernel/LayoutTest.php:74` | Kernel | Expected markup of a rendered form starts `<form … accept-charset="UTF-8" novalidate="">` | String only |
| `core/modules/system/tests/src/Functional/Form/FormTest.php:929-935` | Functional | `required` attribute on `textfield`, `password`, `textarea` | Markup only |
| `FormTest.php:62-201` (`testRequiredFields`) | Functional | Server-side required validation for 12 element types incl. **radios**, plus a `js-form-required`/`form-required` marker regex (`:146`) | No |
| `FormTest.php:212-…` (`testRequiredCheckboxesRadio`) | Functional | Server-side "field is required." messages for textfield/checkboxes/select/**radios** | No |
| `core/modules/system/tests/src/Functional/Form/ElementTest.php:102-126` | Functional | Radios `#default_value` → exactly one `checked` | No |
| `ElementTest.php:131-140` | Functional | Radios/checkboxes wrapper ids: one `div#edit-radios` **and** one `fieldset#edit-radios--wrapper` | Structure only |
| `ElementTest.php:198-207` | Functional | `#required` on fieldset/details shows `span.form-required` / `summary.form-required` | No |
| `core/tests/Drupal/FunctionalJavascriptTests/Core/Form/JavascriptStatesTest.php` | FJ | `state:required` toggling `required` on **textfield** (`:174,210,256`) and **select** (`:406,417,431`); radios only as *trigger* (`:378-439`) | Markup only |
| `core/modules/system/tests/src/FunctionalJavascript/Block/SystemMenuBlockUiTest.php:45-79` | FJ | `#states` `required` toggling `required` on a **checkbox** | Markup only |
| `core/modules/system/tests/src/FunctionalJavascript/Form/ValidationTest.php:43-54` | FJ | `formnovalidate` present on `#limit_validation_errors` buttons, absent on the full button | Markup only |
| `core/tests/Drupal/Tests/Core/Form/FormHelperTest.php:90-130` | Unit | `processStates()` attaches `core/drupal.states` and writes JSON to `#attributes` (`date`) or `#wrapper_attributes` (`item` with `#markup=''`) | No |

**Gap:** grep over `core` (excluding `core/assets/vendor`) for
`checkValidity|setCustomValidity|reportValidity|validationMessage|\.validity` at `29b0a0b`
returns **no matches at all**. Core has no assertion about the browser's validity state before
MR !15536; the MR adds the first one (`…patch:345`).

### 3.2 `JavascriptStatesTest` (base) — required is only tested on non-composite elements

File: `core/tests/Drupal/FunctionalJavascriptTests/Core/Form/JavascriptStatesTest.php`
(`#[Group('javascript')]`, `#[Group('#slow')]`, theme `stark`, `:20-33`).

- `doCheckboxTriggerTests()` (`:84`) finds the dependent textfield (`:93`) and asserts, for the
  initial state, `assertFalse($textfield_required_element->hasAttribute('required'))` and
  `assertFalse(…hasAttribute('aria-required'))` (`:174-175`); after checking the trigger,
  `assertEquals('required', …getAttribute('required'))` and again `aria-required` absent
  (`:210-211`); after unchecking, absent again (`:256`).
- `doRadiosTriggerTests()` (`:378`) uses radios **as the trigger** for other elements. It asserts
  the same pattern on a select: `:406-407` (absent), `:417-418` (present, no `aria-required`),
  `:431-432` (absent).
- The form fixture `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php`
  has `required` states at `:160` (textfield), `:412` (select depending on
  `radios_trigger`), `:596` (textfield). **No radios element is ever the dependent of a
  `required` state at base** — grep for `radios_required` in that file returns nothing.

### 3.3 `ElementTest` (base, then MR)

Base file `core/modules/system/tests/src/Functional/Form/ElementTest.php`, theme
`starterkit_theme` (`:26`).

- `testWrapperIds()` (`:131-140`) is the cleanest structural evidence for §5:
  `elementsCount('xpath', "//div[@id='edit-{$type}']", 1)` and
  `elementsCount('xpath', "//fieldset[@id='edit-{$type}--wrapper']", 1)` for radios and
  checkboxes.
- `testRequiredFieldsetsAndDetails()` (`:198-207`) asserts the required marker is a
  `span.form-required` in the legend for required fieldsets — i.e. the visual marker is on the
  legend, not a `required` attribute on any control.
- `testRadiosChecked()` (`:102-126`) covers defaults only.

**After the MR** the same file gains `testRadiosRequired()` (`…patch:301-311`):

```php
  public function testRadiosRequired(): void {
    $this->drupalGet('form-test/radios-required');
    // Verify that required attributes are on the inputs, not the fieldset.
    $this->assertSession()->elementNotExists('css', 'fieldset[required]');
    $this->assertSession()->elementsCount('css', 'fieldset#edit-radios-required--wrapper input[required]', 3);
    $this->assertSession()->elementsCount('css', 'fieldset#edit-radios-required-with-default--wrapper input[required]', 3);
    $this->assertSession()->elementsCount('css', 'fieldset#edit-radios-not-required--wrapper input[required]', 0);
  }
```

### 3.4 `FormTest` (server-side, not native)

`core/modules/system/tests/src/Functional/Form/FormTest.php` (theme `starterkit_theme`, `:36`):

- `testRequiredFields()` (`:62`) builds each element type in isolation and submits empty values
  with `#required` both `TRUE` and `FALSE` (`:148-197`). The radios definition is `:100-110`;
  the marker regex is `:146` (`@<.*?class=".*?js-form-required.*form-required.*?">@`), used at
  `:175` (must match when required) and `:181` (must not match when optional). **After the MR**
  this radios definition gains `'#required' => TRUE` (`…patch:324`) so the marker assertion
  finally covers a radios group.
- `testRequiredCheckboxesRadio()` (`:212`) posts `/form-test/validate-required` and compares the
  rendered error list with the form's own `#required_error` values, including `radios` (`:223`).
- `testRequiredAttribute()` (`:929-935`) is the only base test that asserts the *attribute* by
  type: `foreach (['textfield', 'password', 'textarea'] as $type)` — radios and checkboxes are
  **not** covered.

### 3.5 `FormTestRadiosRequiredForm` — MR only

`git ls-tree -r --name-only 29b0a0b… | grep FormTestRadiosRequired` → no output. The class does
not exist at the base commit. The MR adds:

- route `form_test.radios_required` at `/form-test/radios-required` (`…patch:179-186`),
- `core/modules/system/tests/modules/form_test/src/Form/FormTestRadiosRequiredForm.php`
  (`…patch:190-267`) with three radios groups — required, required-with-default, not-required —
  and a JSON `submitForm()` so no server-side validation is involved,
- `#required => TRUE` on the two required groups (`…patch:232,242`).

### 3.6 The one `novalidate` assertion

`core/modules/layout_discovery/tests/src/Kernel/LayoutTest.php:56-83` renders a layout wrapped in
a form and compares exact HTML. Line `:74`:

```php
    array_unshift($html, '<form data-drupal-selector="the-form-id" action="/" method="post" id="the-form-id" accept-charset="UTF-8" novalidate="">');
```

This is an incidental fixture, not a test of the setting: it will fail if
`enable_html5_validation` is `TRUE` in the test environment, and it does not test behaviour.

### 3.7 `formnovalidate`

`core/modules/system/tests/src/FunctionalJavascript/Form/ValidationTest.php` — the class
docblock says it is FunctionalJavascript specifically "to use browser that supports HTML5
validation" (`:12-17`). `testValidateLimitErrors()` `:43-54`:

```php
    // Render the form, and verify that the buttons with limited server-side
    // validation have the proper 'formnovalidate' attribute (to prevent
    // client-side validation by the browser).
    …
      $this->assertSession()->elementExists('xpath', "//input[@id='edit-$type' and @formnovalidate='$expected']");
    …
    $this->assertSession()->elementExists('xpath', "//input[@id='edit-full' and not(@formnovalidate)]");
```

The rest of that test (`:60-92`) still asserts *server-side* messages, so it deliberately runs
with the browser's own validation bypassed per button.

### 3.8 What this means for our own tests

- To test native constraint validation in isolation you must (a) turn the setting on
  (`$settings['enable_html5_validation'] = TRUE`) so the `<form>` has no `novalidate`, and
  (b) avoid `#limit_validation_errors` buttons, which carry `formnovalidate` (`Button.php:64-73`).
  Assert with `checkValidity()` / `validity.valueMissing` / `validationMessage` or with an actual
  submit + `POST` count, not with `hasAttribute('required')` alone.
- To test Drupal's server-side validation in isolation, keep the default (no setting), or submit
  with a `formnovalidate` button; the browser will never block the POST.
- Radios are the interesting case: at base there is no `required` on any `<input>`, so
  `checkValidity()` is `true` even for an empty required group — that is the observable bug.

---

## 4. How Drupal's `#states` JS is attached and initialized

### 4.1 Server side: `data-drupal-states`

`core/lib/Drupal/Core/Form/FormHelper.php:205-213`:

```php
  public static function processStates(array &$elements) {
    $elements['#attached']['library'][] = 'core/drupal.states';
    // Elements that are actual form input elements, use '#attributes'.
    // In cases like 'item' that are not actual form input elements or
    // those like 'password_confirm' that have child elements,
    // use #wrapper_attributes.
    $key = (($elements['#markup'] ?? FALSE) === '' && ($elements['#input'] ?? FALSE) === TRUE) ? '#wrapper_attributes' : '#attributes';
    $elements[$key]['data-drupal-states'] = Json::encode($elements['#states']);
  }
```

- Called from the renderer, not the form builder: `core/lib/Drupal/Core/Render/Renderer.php:448-450`
  (`if (!empty($elements['#states'])) { FormHelper::processStates($elements); }`), i.e. at render
  time, after `#process`/`#pre_render` have built the element.
- **Radios choose `#attributes`**: a radios element has `#input => TRUE` (`Radios.php:46`) and no
  `#markup`, so `($elements['#markup'] ?? FALSE)` is `FALSE`, not `''`, and the ternary picks
  `#attributes`. (Unit-tested key selection: `FormHelperTest.php:90-130` — `date` → `#attributes`,
  `item` with `#markup => ''` → `#wrapper_attributes`.)
- `#attributes` on a radios element end up on the wrapping `<fieldset>` (§5), not on the inputs.
- The documented state list includes `required` (`FormHelper.php:156-166`, `required` at `:159`,
  `optional` at `:160`), and the docs require `value` for radios in remote conditions
  (`:188-197`).

There are two more manual attachments of the library in core, for forms that use states without
`#states` on an input: `core/modules/navigation/src/Form/SettingsForm.php:91` and
`core/modules/views_ui/src/ViewEditForm.php:126`.

### 4.2 The library

`core/core.libraries.yml:515-523`:

```yaml
drupal.states:
  version: VERSION
  js:
    misc/states.js: {}
  dependencies:
    - core/jquery
    - core/drupal
    - core/drupalSettings
    - core/once
```

### 4.3 `Drupal.behaviors.states`

`core/misc/states.js:94-117`:

```js
  Drupal.behaviors.states = {
    attach(context, settings) {
      // Uses once to avoid duplicates if attach is called multiple times.
      const elements = once('states', '[data-drupal-states]', context);
      const il = elements.length;
      for (let i = 0; i < il; i++) {
        const config = JSON.parse(
          elements[i].getAttribute('data-drupal-states'),
        );
        Object.keys(config || {}).forEach((state) => {
          new states.Dependent({
            element: $(elements[i]),
            state: states.State.sanitize(state),
            constraints: config[state],
          });
        });
      }

      // Execute all postponed functions now.
      while (states.postponed.length) {
        states.postponed.shift()();
      }
    },
  };
```

`once('states', …)` is why the lab's rendered fieldset carries `data-once="states"` (seen in the
recorded markup, §6). A radios group with `#states` is therefore initialised **once, on the
`<fieldset>`**.

### 4.4 Where the event target comes from

`states.Dependent` stores `element: $(elements[i])` (`states.js:105`). When a constraint result
changes, `Dependent.reevaluate()` fires the state event **on that element**:

`core/misc/states.js:280-297`:

```js
      let value = this.verifyConstraints(this.constraints);

      // Only invoke a state change event when the value actually changed.
      if (value !== this.oldValue) {
        …
        // By adding "trigger: true", we ensure that state changes don't go into
        // infinite loops.
        this.element.trigger({
          type: `state:${this.state}`,
          value,
          trigger: true,
        });
      }
```

- `e.target` in every `state:*` handler is therefore **the element that carries
  `data-drupal-states`**, and `e.trigger === true` identifies dependency-driven changes
  (document-level handlers ignore events without it).
- The dependee side is monitored by `states.Trigger` (`states.js:443-521`): `initialize()` binds
  `defaultTrigger()` for each trigger event, and `defaultTrigger()` also queues one initial
  "postponed" event (`:505-521`). `states.Trigger.states` has only `empty` (`:533`), `checked`
  (`:546`), `value` (`:564`), `collapsed` (`:583`); `value` handles multi-element radio groups by
  returning `this.filter(':checked').val() || false` (`:566-590`). So a `required` state is driven
  by the dependee's `value`/`checked` trigger.
- `State` name normalisation: `optional` is an alias for `!required` (`states.js:655`), with
  inversion handled in `states.State` (`:600-624`) and `sanitize()` (`:636-641`).

### 4.5 The base `state:required` handler (quoted verbatim)

`core/misc/states.js:717-737` (document-level; `const $document = $(document);` is `:691`):

```js
  $document.on('state:required', (e) => {
    if (e.trigger) {
      if (e.value) {
        const label = `label${e.target.id ? `[for=${e.target.id}]` : ''}`;
        const $label = $(e.target)
          .attr({ required: 'required' })
          .closest('.js-form-item, .js-form-wrapper')
          .find(label);
        // Avoids duplicate required markers on initialization.
        if (!$label.hasClass('js-form-required').length) {
          $label.addClass('js-form-required form-required');
        }
      } else {
        $(e.target)
          .removeAttr('required')
          .closest('.js-form-item, .js-form-wrapper')
          .find('label.js-form-required')
          .removeClass('js-form-required form-required');
      }
    }
  });
```

Base behaviour in words:

1. It puts `required="required"` on **`e.target` itself** — the element with
   `data-drupal-states`. For textfields, selects, checkboxes that is the input, and native
   validation works. For radios it is the `<fieldset>`, where the attribute is invalid and has
   no effect on constraint validation.
2. It looks for a marker label with `label[for=<id of e.target>]` inside the closest
   `.js-form-item`/`.js-form-wrapper`, and adds `js-form-required form-required` to it. For a
   radios group `e.target` is the fieldset, whose `id` is `<element-id>--wrapper`
   (`CompositeFormElementTrait.php:29`), so no `label[for=…--wrapper]` exists — the legend
   marker is *not* updated.
3. On removal it strips `required` from `e.target` and the marker class from
   `label.js-form-required` only — not from the legend span the PHP side marks
   (`fieldset.html.twig:41-45`, `default_admin` `fieldset.html.twig:48-54`).
4. Note the latent bug at `:726`: `if (!$label.hasClass('js-form-required').length)` — `.length`
   on a boolean is `undefined`, so the condition is always true. The MR fixes this to
   `if (!$label.hasClass('js-form-required'))` (`…patch:158-159`).

### 4.6 What the MR changes in `states.js`

The MR adds an early radios branch at the top of the same handler (`…patch:99-149`): if
`$(e.target).find('input[type="radio"]')` is non-empty it

- puts `required` on **all** the radio inputs (`…patch:112`),
- finds the legend label via `legend .fieldset__label, legend span` and toggles
  `js-form-required form-required` on it (`…patch:103-105,113-115,123`),
- hides/shows the `_none` option item when present without changing the selection
  (`…patch:117-120,125-127`),
- and for the `_none` case sets a custom validity message on the *first real option* via
  `option.setCustomValidity(message)` so a hidden-but-checked `_none` cannot make the group valid
  (`…patch:130-147`; `setCustomValidity()` at `:137`),

then `return`s, leaving the original code for all other elements. Removal also strips
`legend .js-form-required` (`…patch:167`).

---

## 5. Radios rendering path and markup

### 5.1 Pipeline

1. `Radios::getInfo()` — `core/lib/Drupal/Core/Render/Element/Radios.php:44-55`:
   `#input => TRUE`, `#process => [[Radios, 'processRadios']]`, `#theme_wrappers => ['radios']`
   (`:50`), `#pre_render => [[Radios, 'preRenderCompositeFormElement']]` (`:51-53`). The class uses
   `CompositeFormElementTrait` (`:39`).
2. `Radios::processRadios()` — `:60-100`: creates one `#type => 'radio'` child per `#options`
   entry (`:80-96`), with `'#attributes' => $child_attributes` copied from the parent
   (`:63, :89`) minus `aria-describedby` (`:64-69`), `#error_no_message => TRUE` (`:94`), and a
   unique id per option (`:91`, `edit-<parents>-<key>`).
3. `CompositeFormElementTrait::preRenderCompositeFormElement()` —
   `core/lib/Drupal/Core/Render/Element/CompositeFormElementTrait.php:18-35`: when `#title` or
   `#description` is set it appends the `fieldset` theme wrapper (`:30`), renames the element id
   to `#id . '--wrapper'` for the fieldset (`:29`) and adds `fieldgroup` / `form-composite`
   classes (`:31-32`). **If a radios element has neither `#title` nor `#description`, there is no
   fieldset at all** and `#attributes` have nowhere to go (see 5.2).
4. Rendering order is therefore: each child radio (`input__radio` inside `form_element`) →
   `radios` wrapper (`<div>`) → `fieldset` wrapper (`<fieldset>`).
5. `FormPreprocess::preprocessRadios()` — `core/lib/Drupal/Core/Form/FormPreprocess.php:386-397`:
   the `<div>` gets **only** `#id` and `#attributes['title']`; every other `#attributes` key is
   dropped here.
6. `FormPreprocess::preprocessFieldset()` — `:295-336`: `Element::setAttributes($element, ['id'])`
   (`:297`), `RenderElementBase::setAttributes($element)` (`:298`), then
   `$variables['attributes'] = $element['#attributes'] ?? []` (`:299`), `required` (`:304`),
   legend title (`:306-307`), legend attributes (`:310-317`), and `aria-describedby` for a
   description (`:319-331`).
7. `RenderElementBase::setAttributes()` — `core/lib/Drupal/Core/Render/Element/RenderElementBase.php:140-158`:
   adds the class `required` **and** `#attributes['required'] = 'required'` when `#required` is
   truthy (`:150-153`), and `error` + `aria-invalid="true"` on validation errors (`:154-157`).
   This is what puts `required` on the fieldset at base.
8. The child radio: `Radio::getInfo()` — `core/lib/Drupal/Core/Render/Element/Radio.php:23-37`:
   `#theme => 'input__radio'` (`:33`), `#theme_wrappers => ['form_element']` (`:34`),
   `#title_display => 'after'` (`:35`); `preRenderRadio()` adds `type="radio"`, id/name/value,
   `checked` and the `form-radio` class (`:52-73`).

### 5.2 Which element gets what (base commit)

Observed structure (also corroborated by the recorded render in §6):

```html
<form ... novalidate>                                   <!-- FormPreprocess.php:37-41 -->
  …
  <fieldset id="edit-NAME--wrapper"
            class="fieldgroup form-composite [required] js-form-item form-item js-form-wrapper form-wrapper"
            data-drupal-states='{…}'                     <!-- FormHelper.php:212 → #attributes -->
            [required="required"]                        <!-- RenderElementBase.php:150-153 -->
            [aria-describedby="edit-NAME--wrapper--description"]>  <!-- FormPreprocess.php:331 -->
    <legend><span class="fieldset-legend js-form-required form-required">TITLE</span></legend>
    <div class="fieldset-wrapper">
      <div id="edit-NAME" class="form-radios">            <!-- radios.html.twig:15 (id only) -->
        <div class="js-form-item form-item form-type-radio js-form-type-radio …">
          <input type="radio" id="edit-NAME-KEY" name="NAME" value="KEY" class="form-radio">
          <label for="edit-NAME-KEY" class="option">LABEL</label>   <!-- after: form-element.html.twig:84-86 -->
        </div>
        …
```

| Thing | Element at base | Evidence |
|---|---|---|
| `novalidate` | `<form>` | `FormPreprocess.php:37-41`, `form.html.twig:15` |
| `required` attribute (static `#required`) | **`<fieldset>`** (invalid HTML) | `RenderElementBase.php:150-153` called from `FormPreprocess.php:298`; `#attributes` copied at `:299` |
| `required` attribute (`#states['required']`) | **`<fieldset>`** | `FormHelper.php:212` puts `data-drupal-states` in `#attributes`; `states.js:720-722` sets `required` on `e.target` (the fieldset) |
| `data-drupal-states` + `data-once="states"` | `<fieldset>` | `FormHelper.php:207,212`; `states.js:97` |
| `role` | **none** at base | no `role` in `Radios.php`, `CompositeFormElementTrait`, or the templates |
| `aria-describedby` (description) | `<fieldset>` | `FormPreprocess.php:319-331` |
| required marker (`js-form-required form-required`) | `<span class="fieldset-legend">` inside `<legend>` | `FormPreprocess.php:304` → `fieldset.html.twig:41-45` (or `default_admin` `fieldset.html.twig:48-54`) |
| id of the group | `<div id="edit-NAME">` (radios wrapper) + `<fieldset id="edit-NAME--wrapper">` | `FormPreprocess.php:388-392`; `CompositeFormElementTrait.php:29`; tested by `ElementTest.php:131-140` |
| classes `fieldgroup form-composite` | `<fieldset>` | `CompositeFormElementTrait.php:31-32` → `#attributes` → fieldset |
| classes `form-radios` | `<div>` | `radios.html.twig:15` / theme overrides |
| classes `form-type-radio`, `form-item-NAME` | per-option `<div>` | `form-element.html.twig:49-61` |
| `checked` | the selected `<input>` | `Radio.php:64-69` |

**Consequence for `#states` and required:** because the group's `data-drupal-states` and the
PHP-side `#attributes['required']` both land on the `<fieldset>`, native constraint validation
for a radio group is impossible at base: `<fieldset>` is not a form control, browsers do not
apply `required` to it, and no `<input type="radio">` ever gets `required`. The empty required
group reports `checkValidity() === true`. (The W3C-invalid `required` on `<fieldset>` is tracked
separately as [#3174459](https://www.drupal.org/project/drupal/issues/3174459).)

**Edge case (source-level, not executed):** for a radios element with **no `#title` and no
`#description`** there is no fieldset (`CompositeFormElementTrait.php:28-33`), and
`preprocessRadios()` (`FormPreprocess.php:386-397`) copies only `#id`/`#title` — so
`#attributes` (including `data-drupal-states` and any classes) are not output at all. A states
dependency on an untitled radios group therefore has no JS hook.

### 5.3 Theme implementations

Available themes at this commit: `git ls-tree --name-only <sha>:core/themes` →
**`default_admin`, `stark`, `starterkit_theme`** only.

- **`claro` and `olivero` do not exist at `29b0a0b`.** They were deprecated and removed in
  September 2026:
  `8eaf82d7b4 task: #3584639 Remove the Claro theme` (2026-09-21),
  `8d87e80272 task: #3595089 Remove the Olivero theme` (2026-09-19); deprecations:
  `2aa15117fb #3576670` (2026-09-18, Claro), `44cfb16574 #3595083` (2026-09-17, Olivero).
  There is nothing to inspect for either theme, and any statement about "Claro renders radios
  differently" is about an older core.
- **`system` (base for `stark`)** — `core/modules/system/templates/`:
  - `fieldset.html.twig:39-71`: `<fieldset{{ attributes.addClass(classes) }}>` with
    `js-form-item form-item js-form-wrapper form-wrapper` (`:31-38`), legend span classes
    `fieldset-legend`, `required ? 'js-form-required'`, `required ? 'form-required'`
    (`:41-45`), hard-coded `<div class="fieldset-wrapper">` (`:51`).
  - `radios.html.twig:15`: `<div{{ attributes }}>{{ children }}</div>`.
  - `form-element.html.twig:49-97`: per-option `<div>` with `form-type-radio`,
    `js-form-type-radio`, `form-item-NAME` (`:49-61`), label after children for radios
    (`:84-86`).
  - `stark` has **no** templates at all (`core/themes/stark/` contains only info/breakpoints/
    schema/README/logo/screenshot), so it renders exactly these.
- **`starterkit_theme`** (also the default theme of `ElementTest` and `FormTest`):
  - `templates/form/fieldset.html.twig:37-69` — same legend contract (`fieldset-legend`,
    `required ? 'js-form-required'`/`'form-required'` at `:40-42`), hard-coded
    `fieldset-wrapper` div at `:49`.
  - `templates/form/radios.html.twig:13` — `<div{{ attributes.addClass('form-radios') }}>`
    (adds only `form-radios`; no fieldset of its own).
- **`default_admin`** (the admin theme; what the lab's 2026-11-06 run rendered):
  - `templates/form/fieldset.html.twig:69-114` — `<fieldset{{ attributes.addClass(classes) }}>`
    with `fieldset`, `fieldset--group` when it has `fieldgroup`,
    `js-form-item form-item js-form-wrapper form-wrapper`
    (`:30-40`); legend `<legend{{ legend.attributes.addClass(legend_classes) }}>` (`:75`) with
    `<span class="fieldset__label … [js-form-required form-required]">` (`:48-54`, `:76`); inner
    wrapper is `<div{{ content_attributes.addClass(wrapper_classes) }}>` (`:86`) — note
    `content_attributes`, not `attributes`, so the group's `#attributes` are **not** duplicated
    on the inner div (`content_attributes` is initialised for every template by
    `ThemeManager.php:359`).
  - `templates/form/radios.html.twig:13` — `<div{{ attributes.addClass('form-radios', 'form-boolean-group') }}>`.
  - `src/Hook/PreprocessHooks.php:398-428` (`preprocess_fieldset`): for `checkboxes`/`radios`
    with child errors it adds `has-error` to the **legend span** (`:403-405`), and handles
    `#disabled` (`:407-413`).
  - `src/Hook/ThemeSuggestionHooks.php`: `form__<id>` suggestion for forms (`:38-41`) and
    `form_element__<type>` for form elements (`:46-51`), i.e. `form_element__radio` for each
    **child** radio. There is no `form_element__radios` in practice because the radios group
    does not use the `form_element` hook.
- **`umami`** (demo profile, classy-derived) is the only other radio/fieldset markup in core:
  `core/profiles/demo_umami/themes/umami/templates/classy/form/radios.html.twig:13`
  (`<div{{ attributes.addClass('form-radios') }}>`) and
  `…/classy/form/fieldset.html.twig:36-47` (`fieldset-legend`, `required ? 'form-required'`).
  It renders radios the same way as starterkit (div inside fieldset).

**No theme renders radios without a fieldset when a title/description is present** — the
`fieldset` wrapper is added in PHP (`CompositeFormElementTrait.php:30`), not in a template, so a
theme cannot remove it without overriding `#theme_wrappers`. The only "different" renderings are
class-name differences (`fieldset-legend` vs `fieldset__label`, `form-radios` vs
`form-radios form-boolean-group`) and the admin theme's `content_attributes` inner div.

### 5.4 Theme suggestions / `form-element--radios`

- `git ls-tree -r … | grep form-element--` → only
  `core/modules/field_ui/templates/form-element--new-storage-type.html.twig`,
  `core/themes/default_admin/templates/form/form-element--password.html.twig` and
  `…--password-confirm.html.twig`. **There is no `form-element--radios` template and no
  `form-element--checkboxes` template.**
- `grep theme_suggestions_form_element|theme_suggestions_radios` → only
  `core/themes/default_admin/src/Hook/ThemeSuggestionHooks.php:46`
  (`theme_suggestions_form_element_alter`). **There is no `theme_suggestions_radios` hook**, so
  "which radios template is used" is decided purely by `#theme_wrappers => ['radios']`
  (`Radios.php:50`) plus normal theme/template resolution for the `radios` hook.

### 5.5 What MR !15536 changes (for contrast)

`reports/issues/2951317/branches/2951317-mr-c76e9244.patch`:

- `FormPreprocess::preprocessFieldset`: `required` becomes `$elementRequired || $hasRequiredChildren`
  (`…patch:10-14`).
- `Radios`: new `setAttributes()` override (`…patch:26-48`); `preRenderRadiosFormElement()`
  adds `#attributes['role'] = 'radiogroup'`, records `#has_required_children`, sets
  `#required = FALSE` (`…patch:75-86`); `processRadios` adds `required` to each child input
  (`…patch:64-69`).
- `states.js`: radios branch in `state:required` + `hasClass` bug fix (`…patch:95-153`).
- `form_test`: new route (`…patch:171-186`) and `FormTestRadiosRequiredForm` (`…patch:190-267`), new radios group in
  `JavascriptStatesForm` (`…patch:268-292`).
- Tests: `ElementTest::testRadiosRequired` (`…patch:301-311`), `FormTest` radios gains
  `#required` (`…patch:324`), `JavascriptStatesTest` radios assertions incl.
  `document.getElementById(…).checkValidity()` (`…patch:328-410`).
- `starterkit_theme/css/components/form.css`: adds
  `.form-item:has(input[required]) > legend .fieldset-legend::after` to the `.form-required::after`
  rule (`…patch:415-424`).

**Observation (source reading, not executed):** the MR's new `Radios::setAttributes()` override
looks unreferenced. `preprocessFieldset()` calls `RenderElementBase::setAttributes($element)`
with the class name hard-coded (`FormPreprocess.php:298`), `processRadios()` never calls
`static::setAttributes()`, and no other core code calls `Radios::setAttributes()` (grep
`::setAttributes(` over `core/lib` shows `Element::setAttributes` — which is a plain
property→attribute mapper, `core/lib/Drupal/Core/Render/Element.php:173-184` — and
`static::setAttributes` only inside `preRender*` methods of other element classes). The visible
effect (no `required`/`error` on the fieldset) is produced by
`preRenderRadiosFormElement()` setting `#required = FALSE` before the fieldset preprocess runs.
Worth confirming with a real render before anyone reports it as dead code.

---

## 6. Corroboration from the lab's recorded render (secondary, different commit)

The lab already recorded a real browser render for this issue:
`reports/issues/2951317/playwright/2026-11-06T16-47-09-912Z-chromium-light-1280x900/results.json`
(core `ad11ba71c0f09b856e45dfdb8db155b5a588712d`, "12.0-dev", theme `default_admin`,
`enable_html5_validation` on for both sides). It agrees with the source reading:

| | base (`sides.before.states.initial`) | after MR (`sides.after.states.initial`) |
|---|---|---|
| `static_required` | `fieldsetRequired: true`, `required: 0` inputs, `valid: true` | `fieldsetRequired: false`, `required: 2`, `valid: false` |
| fieldset markup | `<fieldset … class="… required …" required="required">`, no `role` | `<fieldset … role="radiogroup">`, no `required` |
| `dynamic` (`#states['required']`) | `data-drupal-states="…"` + `data-once="states"` **on the `<fieldset>`**, no `role` | same place, plus `role="radiogroup"` |
| submit | `postCount: 1`, `invalidBefore: false` (browser let the empty group through) | `postCount: 0`, `invalidBefore: true`, focus moved to the first radio |

Caveat: that run used a different commit (`ad11ba71c0`, 2026-10-15) and the lab's own fixture
forms, and I did not re-run it (no DDEV, no browser). It is corroboration, not proof at
`29b0a0b`; the two commits differ by about a month of core changes.

---

## 7. What I could not establish

1. **"Since when" for `enable_html5_validation`.** `envs/core.git` is shallow at the commit under
   test (`envs/core.git/shallow` line 86 lists `29b0a0b…`), so `git log` on it returns one commit
   and no `-S` history is available. The change-record dates quoted in §2.3 come from
   [`DOCS.md`](DOCS.md) Q6 (a fetch done by another pass), not from this checkout.
2. **The text of change record #3537128.** Not fetched here (no network was used). In-tree
   evidence is limited to the URL and the "removed in Drupal 13" statements at
   `default.settings.php:704-707` and `SystemRequirementsHooks.php:1260-1262`.
3. **Browser behaviour.** I did not run a browser, so I did not observe that `required` on a
   `<fieldset>` is ignored, that `novalidate` on the form suppresses constraint validation, or
   that `checkValidity()` is `true` for an empty required radios group. Those are consequences of
   the markup plus the HTML spec; the lab's 2026-11-06 run (§6) shows them at a nearby commit.
   The HTML spec/MDN text for `required` on `fieldset` was not fetched.
4. **No core test asserts native validity.** I checked by grep at `29b0a0b`
   (`checkValidity|setCustomValidity|reportValidity|validationMessage|\.validity` over `core`
   excluding `core/assets/vendor`: zero matches). `JavascriptStatesTest` after the MR would be the
   first, and I have only read that in the patch, not run it.
5. **Whether MR `Radios::setAttributes()` is truly dead code.** Source-level reading says it is
   unreferenced (§5.5), but I did not execute anything, so this is a review question, not a
   finding.
6. **Whether `#states` on an untitled radios group really emits nothing.** §5.2's edge case is
   derived from `preprocessRadios()` + `CompositeFormElementTrait` only; not rendered or tested.
7. **`claro`/`olivero` behaviour.** I can only state that the themes are absent at this commit
   (removal commits cited in §5.3). I did not inspect any older tag to describe their radios
   markup.

---

## Appendix: commands used (all read-only)

```bash
git --git-dir=envs/core.git show 29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8:core/lib/Drupal/Core/Form/FormPreprocess.php
git --git-dir=envs/core.git show <sha>:core/misc/states.js
git --git-dir=envs/core.git show <sha>:core/lib/Drupal/Core/Form/FormHelper.php
git --git-dir=envs/core.git show <sha>:core/lib/Drupal/Core/Render/Element/Radios.php
git --git-dir=envs/core.git show <sha>:core/lib/Drupal/Core/Render/Element/CompositeFormElementTrait.php
git --git-dir=envs/core.git show <sha>:core/lib/Drupal/Core/Render/Element/RenderElementBase.php
git --git-dir=envs/core.git show <sha>:core/themes/default_admin/templates/form/fieldset.html.twig
git --git-dir=envs/core.git grep -ni "novalidate" <sha> -- core/lib core/modules core/themes core/profiles core/tests core/assets/scaffold sites/default
git --git-dir=envs/core.git grep -nE "checkValidity|setCustomValidity|reportValidity|validationMessage|\.validity" <sha> -- core ':!core/assets/vendor' ':!*.min.js'
git --git-dir=envs/core.git ls-tree -r --name-only <sha> -- core/themes
git --git-dir=envs/core.git log --oneline -3 <sha> -- core/themes/claro
```
