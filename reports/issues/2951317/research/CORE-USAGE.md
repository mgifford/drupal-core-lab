# Core usage of `#states['required']`, radios and `_none` at the MR !15536 merge base

Read-only research for [#2951317 Radios element missing "required" attribute](https://www.drupal.org/project/drupal/issues/2951317) / MR [!15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536).

- **Core under test:** `envs/core.git`, commit **`29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8`**
  (`task: #3638074 Update to Symfony 8.2.0-BETA2`, 2026-11-17 13:36:03 +0000).
- **Merge-base check:** the MR patch's pre-image for `core/misc/states.js` is blob
  `113c9083df8d413a39b4f8c3aed2ab3102cf87a3`; `git rev-parse 29b0a0b:core/misc/states.js` returns
  the same hash, so this tree is the base the MR was generated against.
- **Method:** only `git --git-dir=envs/core.git grep` / `show` at the commit above. No checkout,
  no worktree, no DDEV, no network, no browser. `scripts/code-map.mjs` was not needed.
- **Scope:** every `#states` occurrence in `core/` (about 250 textual hits, including docblocks
  and tests) was read at the level of the array that owns the `#states` key, plus every
  incremental `['#states'] = …` assignment. Docblock examples and test expectation arrays are
  excluded from the counts and marked where they appear.
- **What "affected" means below:** the MR adds, at the top of the `state:required` handler
  (`core/misc/states.js:717`, MR hunk `…patch:99-149`):

  ```js
  const $radios = $(e.target).find('input[type="radio"]');
  if ($radios.length) { … radio-group handling … return; }
  ```

  So an element is **affected** at this commit only if (a) it has a `required` state (or
  `optional`, which aliases to `!required`: `states.js:655`), and (b) its rendered DOM contains
  descendant `input[type="radio"]`. `$(e.target)` is the element carrying
  `data-drupal-states`, not the trigger.

**Headline result: at this commit there is no production Core form whose `#states` makes the new
branch run.** All 16 Core `required` states are on textfields, a textarea, checkboxes, a checkbox
and a select; none of them renders a descendant radio. The radios groups that do carry `#states`
all use `visible`/`invisible`/`disabled`/`checked`, never `required`/`optional`. The only radios
with a `required` state are added by MR !15536 itself, in the `form_test` test module.

---

## 1. Every `required` key inside a Core `#states` array

Sixteen occurrences: 12 literal `'required' => …` keys in element array definitions, plus 2
incremental assignments in `LanguageAddForm` and 2 in `LinkWidget`. Line numbers are the line of
the `#states` key/assignment.

| # | file:line | element (`#type`, form key) | `#states` snippet / trigger | class | affected |
|---|---|---|---|---|---|
| 1 | `core/lib/Drupal/Core/Database/Install/Tasks.php:274` | `textfield`, `$form['database']` (name `database`) | `:input[name=driver]` `value` = `$driver` (driver machine name) | (b) non-radio | **No** — textfield, no radio descendants |
| 2 | `core/lib/Drupal/Core/Database/Install/Tasks.php:287` | `textfield`, `$form['username']` (name `username`) | same `:input[name=driver]` `value` = `$driver` | (b) non-radio | **No** |
| 3 | `core/modules/config/src/Form/ConfigSingleImportForm.php:146` | `textfield`, `$form['config_name']` (name `config_name`) | `:input[name="config_type"]` `value` = `system.simple` (also `visible` on the same condition) | (b) non-radio | **No** |
| 4 | `core/modules/language/src/Form/LanguageAddForm.php:67` | `textfield`, `$form['custom_language']['langcode']` | `select#edit-predefined-langcode` `value` = `custom` (`$custom_language_states_conditions`) | (b) non-radio | **No** — sibling of the `direction` radios, not its ancestor |
| 5 | `core/modules/language/src/Form/LanguageAddForm.php:70` | `textfield`, `$form['custom_language']['label']` | same `select#edit-predefined-langcode` `value` = `custom` | (b) non-radio | **No** |
| 6 | `core/modules/responsive_image/src/ResponsiveImageStyleForm.php:159` | `textarea`, `$form['keyed_styles'][<breakpoint>][<multiplier>]['sizes']` | radios `:input[name="keyed_styles[<breakpoint>][<multiplier>][image_mapping_type]"]` `value` = `sizes` | (b) non-radio | **No** — the *trigger* is a radios group, the dependent is a textarea |
| 7 | `core/modules/responsive_image/src/ResponsiveImageStyleForm.php:174` | `checkboxes`, `…['sizes_image_styles']` | same radios trigger, `value` = `sizes` | (b) non-radio (composite checkbox group) | **No** — the element renders `input[type=checkbox]`, not radios |
| 8 | `core/modules/system/src/Plugin/Block/SystemMenuBlock.php:121` | `checkbox`, `$form['menu_levels']['add_active_trail_class']` | `$state_conditions`: `:input[name="settings[level]"]` `!value` `1`, **or** (`input[name="settings[expand_all_items]"]` `checked` FALSE **and** `:input[name="settings[depth]"]` `!value` `1`) | (b) non-radio | **No** |
| 9 | `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:159` | `textfield`, `textfield_required_when_checkbox_trigger_checked` | `:input[name="checkbox_trigger"]` `checked` TRUE | (b) non-radio (test module) | **No** |
| 10 | `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:411` | `select`, `select_required_when_radios_trigger_has_value2` | `:input[name="radios_trigger"]` `value` = `value2` | (b) non-radio (test module) | **No** — radios is the trigger; the select has no radio descendants (see the note below on `Select::processSelect()`) |
| 11 | `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:595` | `textfield`, `textfield_required_when_textfield_trigger_filled` | `:input[name="textfield_trigger"]` `filled` TRUE | (b) non-radio (test module) | **No** |
| 12 | `core/modules/user/src/AccountSettingsForm.php:277` | `textfield`, `$form['email_activated']['settings']['user_mail_status_activated_subject']` | `input[name="user_mail_status_activated_notify"]` `checked` TRUE | (b) non-radio | **No** |
| 13 | `core/modules/user/src/AccountSettingsForm.php:315` | `textfield`, `…['email_blocked']['settings']['user_mail_status_blocked_subject']` | `input[name="user_mail_status_blocked_notify"]` `checked` TRUE | (b) non-radio | **No** |
| 14 | `core/modules/user/src/AccountSettingsForm.php:373` | `textfield`, `…['email_canceled']['settings']['user_mail_status_canceled_subject']` | `input[name="user_mail_status_canceled_subject"]` `checked` TRUE (as written; it targets a textfield, not the `…_notify` checkbox) | (b) non-radio | **No** |
| 15 | `core/modules/link/src/Plugin/Field/FieldWidget/LinkWidget.php:279` | `textfield`, `$element['uri']` (name `<field>[<delta>][uri]`) | `:input[name="<field>[<delta>][title]"]` `filled` TRUE | (b) non-radio | **No** |
| 16 | `core/modules/link/src/Plugin/Field/FieldWidget/LinkWidget.php:309` | `textfield`, `$element['title']` (name `<field>[<delta>][title]`) | `:input[name="<field>[<delta>][uri]"]` `filled` TRUE | (b) non-radio | **No** |

Counts by class: **(a) radios element = 0, (b) non-radio element = 16, (c)
fieldset/container/details wrapping radios = 0.**

Notes on the search:

- None of the elements in the table sets an explicit `#id`; ids are generated from the element
  name in the usual `edit-<name>` form, so only the form key/name is statically knowable.
- No Core `#states` array uses an `optional` key. `grep` for `'optional' =>` finds only Views
  filter option definitions (`FilterPluginBase.php:199,976`) and Migrate dependency arrays — not
  `#states`. `optional` would still matter because `states.js:655` aliases it to `!required`.
- The `'required' => TRUE` at `core/lib/Drupal/Core/Installer/Form/SiteSettingsForm.php:247,252,268`
  is **not** a `#states` key; it is `settings.php` metadata (`(object) ['value' => …, 'required' => TRUE]`).
  It is a false positive of a bare `required` grep.
- `FilterPluginBase.php:174,964` (`'required' => ['default' => FALSE]`, `'required' => FALSE`) are
  Views filter option definitions, not states. Same for `'optional'`.
- `Select::processSelect()` treats `isset($element['#states']['required'])` as "required" at render
  time and prepends an empty option with `#empty_value => ''`
  (`core/lib/Drupal/Core/Render/Element/Select.php:143-157`). This is a second, server-side
  consumer of the key, but it is not the MR's JS branch. `JavascriptStatesForm.php:411` is the only
  Core element that exercises it.
- No `#states` array in Core is assigned from a variable (`'#states' => $var` / `['#states'] = $var`
  both return nothing), so there is no hidden `required` state behind an indirection.

---

## 2. Core `#type => 'radios'` elements that also have `#states`

Eleven radios elements (the whole element, not one of its child radios) carry a state. **None of
them uses `required` or `optional`.**

| # | file:line | radios element | state / snippet | trigger | affected by broad selector |
|---|---|---|---|---|---|
| 1 | `core/lib/Drupal/Core/Field/Plugin/Field/FieldFormatter/StringFormatter.php:98` | `$form['link_rel']` ("Link destination", only `#access` with a link template) | `visible` | `input[name="fields[<field>][settings_edit_form][settings][link_to_entity]"]` `checked` TRUE | **No** — state is `visible`, not `required` |
| 2 | `core/modules/editor/src/EditorImageUploadSettings.php:74` | `$form['scheme']` ("File storage") | `visible` | `:input[data-editor-image-upload="status"]` `checked` TRUE | **No** — `visible` |
| 3 | `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:328` (element at `:322`) | `radios_all_disabled_when_checkbox_trigger_checked` | `disabled` | `:input[name="checkbox_trigger"]` `checked` TRUE | **No** — `disabled` (test module) |
| 4 | `core/modules/taxonomy/src/Plugin/views/argument_default/Tid.php:132` | `$form['anyall']` ("Multiple-value handling") | `visible` | `:input[name="options[argument_default][taxonomy_tid][node]"]` `checked` TRUE | **No** — `visible` |
| 5 | `core/modules/user/src/AccountForm.php:216` | `$form['account']['status']` ("Status") | `invisible` | `:input[name="notify"]` `checked` TRUE | **No** — `invisible` |
| 6 | `core/modules/views/src/Plugin/views/argument/ArgumentPluginBase.php:732` | `$form['summary']['sort_order']` | `visible` | `:input[name="options[default_action]"]` `value` = `summary` | **No** — `visible` |
| 7 | `core/modules/views/src/Plugin/views/argument/ArgumentPluginBase.php:746` | `$form['summary']['number_of_records']` | `visible` | same | **No** — `visible` |
| 8 | `core/modules/views/src/Plugin/views/argument/ArgumentPluginBase.php:758` | `$form['summary']['format']` | `visible` | same | **No** — `visible` |
| 9 | `core/modules/views/src/Plugin/views/argument_validator/Entity.php:111` | `$form['operation']` | `visible` | `:input[name="options[validate][options][<id>][access]"]` `checked` TRUE | **No** — `visible` |
| 10 | `core/modules/views/src/Plugin/views/field/EntityField.php:550` | `$form['multi_type']` | `visible` | `:input[name="options[group_rows]"]` `checked` TRUE | **No** — `visible` |
| 11 | `core/modules/views_ui/src/Form/BasicSettingsForm.php:101` | `$form['live_preview']['options']['ui_show_sql_query_where']` | `visible` | `:input[name="ui_show_sql_query_enabled"]` `checked` TRUE | **No** — `visible` |

Closely related but **not** `#type => 'radios'` element states: the following put `#states` on the
generated child `#type => 'radio'` options of a radios element (so they are individual radio
inputs, not the group wrapper):

| file:line | child element | state |
|---|---|---|
| `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:52` | option `0` of `radios_opposite1` | `checked` |
| `…/JavascriptStatesForm.php:59` | option `1` of `radios_opposite1` | `checked` |
| `…/JavascriptStatesForm.php:75` | option `0` of `radios_opposite2` | `checked` |
| `…/JavascriptStatesForm.php:82` | option `1` of `radios_opposite2` | `checked` |
| `…/JavascriptStatesForm.php:314` | option `value1` of `radios_checked_when_checkbox_trigger_checked` | `checked` |
| `…/JavascriptStatesForm.php:342` | option `value1` of `radios_some_disabled_when_checkbox_trigger_checked` | `disabled` |

No production Core radios element combines `#type => 'radios'` with `#states['required']` or
`#states['optional']`. The MR's own test addition
`radios_required_when_checkbox_trigger_checked` (in `…patch:276-289`, with a `_none` option and
`#states['required']`) is the first such element, and it exists only in `form_test`.

---

## 3. The literal option value `_none`

`_none` is not defined in one place; it is a string convention with several independent owners.
The table lists every non-test occurrence under `core/` (test expectations omitted except where
they document the convention).

| location | use | owner / meaning |
|---|---|---|
| `core/lib/Drupal/Core/Field/Plugin/Field/FieldWidget/OptionsWidgetBase.php:148` | `$options = ['_none' => $empty_label] + $options;` | **Options module field widgets.** The empty option added to an options list before it is rendered as radios, checkboxes or a select. |
| `core/lib/Drupal/Core/Field/Plugin/Field/FieldWidget/OptionsWidgetBase.php:93` | `if ($element['#required'] && $element['#value'] == '_none')` → required error | Same: `_none` is the "nothing chosen" sentinel on submit. |
| `core/lib/Drupal/Core/Field/Plugin/Field/FieldWidget/OptionsWidgetBase.php:116` | `array_search('_none', $values, TRUE)` then `unset()` | Same: strips the sentinel from submitted values. |
| `core/lib/Drupal/Core/Field/Plugin/Field/FieldWidget/OptionsSelectWidget.php:40,44` | adds `'_none' => $this->t('- Select a value -')` when a required single select has no selection | Same convention, select variant. |
| `core/lib/Drupal/Core/Field/Plugin/Field/FieldWidget/OptionsButtonsWidget.php:65-69` | `getEmptyLabel()` returns `N/A` for optional single-valued widgets | Same convention, radios/checkboxes variant; label is `N/A`, not `- None -`. |
| `core/lib/Drupal/Core/Form/FormSelectOptions.php:84` | `$empty_choice = $empty_value && $key === '_none';` | **Form API select rendering.** For an empty multiple select, the option whose value is `_none` is marked selected. Only meaningful when an options widget put `_none` into `#options`. |
| `core/lib/Drupal/Core/Entity/Plugin/EntityReferenceSelection/DefaultSelection.php:99,201,232,449` | default `sort.field = '_none'`; `#empty_value => '_none'`; `!value => '_none'`; skips sorting when `_none` | **Entity-reference selection plugin's own sentinel** for "no sort field". Independent of the options-widget `_none`; it is a select value in the field-settings form. |
| `core/modules/user/src/Plugin/EntityReferenceSelection/UserSelection.php:77,101` | default `filter.type = '_none'`; `'_none' => '- None -'` in the "Filter by" select | The user-reference selection plugin's own sentinel. |
| `core/modules/media/src/MediaSourceInterface.php:75` | `const METADATA_FIELD_EMPTY = '_none';` | Media's own "empty metadata" sentinel; unrelated to options widgets. |
| `core/modules/comment/src/CommentTypeForm.php:112` | `'#empty_value' => '_none'` on the "Target entity type" select | Reuses the literal as a select empty value. |
| `core/modules/responsive_image/src/ResponsiveImageStyleForm.php:137,139,185` | `_none` is an ordinary radio option value ("Do not use this breakpoint.") and the default | Plain domain value, not the options-widget sentinel. |
| `core/modules/options/options.api.php:36` | documentation example: `$options['_none'] = t('== Empty ==');` | Documents that "an empty option (`_none`) might have been added" by the field widgets and may be relabelled by `hook_options_list_alter()`. |
| `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:115` | `'#empty_value' => '_none'` on the select trigger | Test-only select value. |

Who owns it: **the Options module's field widgets** (`OptionsWidgetBase` and its two subclasses),
which are used by the `boolean`, `entity_reference`, `list_integer`, `list_float` and
`list_string` field types (`OptionsButtonsWidget` attribute, `OptionsButtonsWidget.php:13-24`;
`OptionsSelectWidget` attribute, `OptionsSelectWidget.php:13-22`). The `_none` key is added in
`OptionsWidgetBase::getOptions()` and stripped in `OptionsWidgetBase::validateElement()`; the
Form API additionally recognises it in `FormSelectOptions::process()`.

**Is it entity-reference specific? No.** It is an options-widget convention shared by boolean,
list and entity-reference fields. Entity reference is one consumer of the widget convention, and
entity-reference *selection plugins* separately use `_none` as their own sentinel in their
settings forms. Media, Comment and Responsive Image reuse the same literal for unrelated purposes.

For the MR's radios branch, `_none` matters because `OptionsButtonsWidget` (radios) generates an
`_none` radio labelled `N/A` for an optional single-valued list/boolean/entity-reference field.
The MR's test fixture adds one explicitly (`…patch:276-289`, `'_none' => '- None -'`). No Core
production radios element hard-codes a `_none` option except Responsive Image's
`image_mapping_type` radios.

---

## 4. `#states` on `fieldset`, `container`, `details` (and composite elements)

All 34 wrapper occurrences found through literal `#states` arrays, plus two incremental
assignments (`SiteSettingsForm.php:127` container and `FieldConfigEditForm.php:225` details), are
listed. None uses `required` or
`optional`; all are `visible`, `invisible` or `expanded`. Therefore **none is affected** by the
new branch, including the four definite cases that contain radios (plus one widget-dependent
case, #36).

| # | file:line | type | state / snippet / trigger | contains radios? | affected |
|---|---|---|---|---|---|
| 1 | `core/modules/system/src/Form/DevelopmentSettingsForm.php:84` | `fieldset` `$form['twig_development']` | `visible` when `$twig_development_state_conditions` (`twig_development_mode` checkbox) | No — two checkboxes (`twig_debug`, `twig_cache_disable`) | **No** (not required) |
| 2 | `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:384` | `fieldset` | `visible` radios_trigger = value2 | No — one textfield | **No** (test module) |
| 3 | `core/modules/views/src/Plugin/Block/ViewsBlockBase.php:167` | `fieldset` `$form['views_label_fieldset']` | `visible` `settings[views_label_checkbox]` checked | No — receives the `views_label` textfield via `#fieldset` | **No** |
| 4 | `core/modules/views/src/Plugin/views/filter/EntityReference.php:205` | `fieldset` `$subform` (one per reference type) | `visible` `select[name="options[sub_handler]"]` = handler | No — core selection-handler forms (`DefaultSelection`, `UserSelection`, `ViewsSelection`) contain no `#type => radios` | **No** |
| 5 | `core/themes/default_admin/src/Settings.php:260` | `fieldset` `$form['accent_group']` | `visible` `:input[name="preset_accent_color"]` = `custom` | No — a `color` element; the `preset_accent_color` radios and `accent_color` textfield are siblings/`#group`ed, not radios inside | **No** |
| 6 | `core/themes/default_admin/src/Settings.php:314` | `fieldset` `$form['focus_group']` | `visible` `:input[name="preset_focus_color"]` = `custom` | No — a `color` element | **No** |
| 7 | `core/lib/Drupal/Core/Installer/Form/SiteSettingsForm.php:127` | `container` `$form['settings'][<driver>]` | `visible` `:input[name=driver]` = driver key | No — database textfields/number/details; the `driver` radios is a sibling | **No** |
| 8 | `core/modules/language/src/Form/LanguageAddForm.php:62` | `container` `$form['custom_language']` | `visible` `select#edit-predefined-langcode` = `custom` | **Yes** — `commonForm()` adds `$form['direction']`, a `radios` (`LanguageFormBase.php:65-77`) | **No** — state is `visible`; would enter the new branch only if it carried `required` |
| 9 | `core/modules/menu_ui/src/Hook/MenuUiHooks.php:191` | `container` `$form['menu']['link']` | `invisible` `menu[enabled]` unchecked | No — title/description textfields, parent select, weight number | **No** |
| 10 | `core/modules/navigation/src/Form/SettingsForm.php:110` | `container` `$form['logo']['custom']` | `visible` `:input[name="logo_provider"]` = `custom` | No — logo_path textfield + file; the `logo_provider` radios is a sibling | **No** |
| 11 | `core/modules/system/src/Form/ThemeSettingsForm.php:207` | `container` `$form['logo']['settings']` | `invisible` `default_logo` checked | No — textfield + file | **No** |
| 12 | `core/modules/system/src/Form/ThemeSettingsForm.php:252` | `container` `$form['favicon']['settings']` | `invisible` `default_favicon` checked | No — textfield + file | **No** |
| 13 | `core/modules/user/src/AccountSettingsForm.php:266` | `container` `$form['email_activated']['settings']` | `invisible` `user_mail_status_activated_notify` unchecked | No — subject textfield + body textarea | **No** |
| 14 | `core/modules/user/src/AccountSettingsForm.php:304` | `container` `$form['email_blocked']['settings']` | `invisible` `user_mail_status_blocked_notify` unchecked | No — subject + body | **No** |
| 15 | `core/modules/user/src/AccountSettingsForm.php:362` | `container` `$form['email_canceled']['settings']` | `invisible` `user_mail_status_canceled_notify` unchecked | No — subject + body | **No** |
| 16 | `core/modules/user/src/Hook/UserHooks.php:300` | `container` `$form['timezone']['configurable_timezones_wrapper']` | `invisible` `configurable_timezones` unchecked | **Yes** — `user_default_timezone` is a `radios` (`UserHooks.php:317`) | **No** — `invisible` |
| 17 | `core/modules/views/src/Plugin/views/wizard/WizardPluginBase.php:253` | `container` `$form['displays']['page']['options']` | `visible` `page[create]` checked | No — textfields, selects, checkboxes, nested fieldset; no `radios` occurs in `WizardPluginBase.php` | **No** |
| 18 | `core/modules/views/src/Plugin/views/wizard/WizardPluginBase.php:312` | `container` `…['link_properties']` | `visible` `page[link]` checked | No — parent select + link-text textfield | **No** |
| 19 | `core/modules/views/src/Plugin/views/wizard/WizardPluginBase.php:337` | `container` `…['feed_properties']` | `visible` `page[feed]` checked | No — feed path textfield | **No** |
| 20 | `core/modules/views/src/Plugin/views/wizard/WizardPluginBase.php:390` | `container` `$form['displays']['block']['options']` | `visible` `block[create]` checked | No — textfield, select, number, checkbox | **No** |
| 21 | `core/modules/views/src/Plugin/views/wizard/WizardPluginBase.php:462` | `container` `$form['displays']['rest_export']['options']` | `visible` `rest_export[create]` checked | No — path textfield etc. | **No** |
| 22 | `core/modules/views_ui/src/Form/BasicSettingsForm.php:86` | `container` `$form['live_preview']['options']` | `visible` `ui_show_preview_information` checked | **Yes** — `ui_show_sql_query_where` is a `radios` (`BasicSettingsForm.php:100`) | **No** — `visible` |
| 23 | `core/themes/default_admin/src/Hook/FormHooks.php:453` | `container` `$form['admin_theme_settings']['user_settings']` | `visible` `enable_user_settings` checked | **Yes** — `Settings::getSettingsForm()` is added with `+` and contains `enable_dark_mode`, `preset_accent_color`, `layout_density` radios (`Settings.php:231,248,357`) | **No** — `visible` |
| 24 | `core/modules/language/src/Form/ContentLanguageSettingsForm.php:137` | `details` `$form['settings'][<entity type>]` | `visible` `entity_types[<type>]` checked | No — a `select` (`langcode`) + `checkbox` (`language_alterable`) per bundle (`LanguageConfiguration.php:52-63`) | **No** |
| 25 | `core/modules/language/src/Form/NegotiationUrlForm.php:90` | `details` `$form['prefix']` | `visible` `language_negotiation_url_part` = path prefix | No — one textfield per language | **No** |
| 26 | `core/modules/language/src/Form/NegotiationUrlForm.php:104` | `details` `$form['domain']` | `visible` `language_negotiation_url_part` = domain | No — one textfield per language | **No** |
| 27 | `core/modules/locale/src/Form/ExportForm.php:72` | `details` `$form['content_options']` | `invisible` `langcode` = `LANGCODE_SYSTEM` | No — three checkboxes | **No** |
| 28 | `core/modules/system/src/Form/ImageToolkitForm.php:90` | `details` `$form['image_toolkit_settings'][<toolkit>]` | `visible` `:radio[name="image_toolkit"]` = toolkit id (trigger is a radios; the details is a sibling) | No — core GD toolkit adds a `number` (`GDToolkit.php:126-134`) | **No** |
| 29 | `core/modules/system/src/Form/ThemeSettingsForm.php:237` | `details` `$form['favicon']` | `invisible` `toggle_favicon` unchecked | No — checkbox + container | **No** |
| 30 | `core/modules/system/tests/modules/form_test/src/Form/JavascriptStatesForm.php:186` | `details` | `expanded` `checkbox_trigger` checked | No — textfield inside | **No** (test module) |
| 31 | `…/JavascriptStatesForm.php:438` | `details` | `expanded` radios_trigger = value3 | No — textfield inside | **No** (test module) |
| 32 | `…/JavascriptStatesForm.php:604` | `details` | `expanded` textfield_trigger filled | No — textfield inside | **No** (test module) |
| 33 | `core/modules/views/src/Plugin/views/area/TokenizeAreaPluginBase.php:69` | `details` `$form['tokens']` | `visible` `options[tokenize]` checked | No — markup/items | **No** |
| 34 | `core/modules/views/src/Plugin/views/argument/ArgumentPluginBase.php:356` | `details` `$form['token_help']` | `visible` `options[title_enable]` / `options[exception][title_enable]` | No — `#value` markup | **No** |
| 35 | `core/modules/views/src/Plugin/views/field/FieldPluginBase.php:981` | `details` `$form['alter']['help']` | `visible` alter checkboxes | No — `#value` markup | **No** |
| 36 | `core/modules/field_ui/src/Form/FieldConfigEditForm.php:225` | `details` `$form['default_value']` (`$element['#states']`, incremental on an element whose `#type` is set to `details` at `:216`) | `invisible` `set_default_value` unchecked (only when the field has no required elements) | **Yes for some fields** — the details contains `FieldItemList::defaultValuesForm()`, which renders the widget configured for the `default` form display (`FieldItemList.php:351-398`); for list/boolean fields with `options_buttons` that is a radios element | **No** — `invisible`; contents are widget-dependent |

Counts: 6 fieldsets, 17 containers and 13 details (36 rows): 34 from literal `#states` arrays
(6 fieldsets, 16 containers, 12 details), plus the `SiteSettingsForm.php:127` container and the
`FieldConfigEditForm.php:225` details, which are assigned incrementally. Of these, **4 contain radios** (#8, #16, #22, #23) and one more
(#36) can contain radios depending on the field's widget. None of them has a `required` or
`optional` state, so none is affected at this commit.

Composite elements (`CompositeFormElementTrait`):
`git grep -l CompositeFormElementTrait` finds only `Radios` and `Checkboxes` (plus doc/preprocess
references). Both are `#input => TRUE` composite elements and both add a `fieldset` theme wrapper
when a title or description is present (`CompositeFormElementTrait.php:28-33`).

- **Radios** composite elements with `#states`: the 11 in §2. They contain radios by definition,
  but none has a `required` state.
- **Checkboxes** composite elements with `#states`: the only `required`-state one is
  `ResponsiveImageStyleForm.php:174` (`sizes_image_styles`); it renders `input[type=checkbox]`, so
  the new branch does not run. The rest are `visible`/`disabled`.
- No other Core element uses the trait.

Docblock-only occurrences excluded from all tables: `core/lib/Drupal/Core/Render/Element/Container.php:32`,
`core/lib/Drupal/Core/Form/FormHelper.php:147,191`; test expectation arrays:
`core/tests/Drupal/Tests/Core/Form/FormHelperTest.php:109,120`.

---

## 5. Where `data-drupal-states` is attached and which DOM element receives it

### 5.1 The only attach points

1. `FormHelper::processStates()` — `core/lib/Drupal/Core/Form/FormHelper.php:205-213`:
   attaches `core/drupal.states` and writes JSON into `#wrapper_attributes` when
   `#markup === '' && #input === TRUE`, otherwise into `#attributes`.
2. `Renderer::doRender()` — `core/lib/Drupal/Core/Render/Renderer.php:448-450` — calls it at render
   time for any element with `#states`, after `#process` and `#pre_render`.
3. `Link::preRenderLink()` — `core/lib/Drupal/Core/Render/Element/Link.php:60-64` — calls it early
   because a link is rendered during `#pre_render`.
4. `core/misc/states.js:97` reads `[data-drupal-states]`; `:101` parses the JSON. `e.target` is the
   element that carries the attribute (`states.Dependent` stores `element: $(elements[i])`,
   `states.js:105`).

`FormBuilder` does not call `processStates()`. No Twig template hard-codes
`data-drupal-states`; the attribute is printed through the element's `attributes` variable.
`git grep data-drupal-states` returns only `FormHelper.php:212`, `states.js:97,101` and
`FormHelperTest.php:98`.

### 5.2 DOM element that receives it

| element with `#states` | `processStates()` key | rendered on | evidence |
|---|---|---|---|
| `radios` | `#attributes` (`#input => TRUE`, no `#markup`) | the composite **`<fieldset>`** wrapper (`id="edit-NAME--wrapper"`), **not** the inner `<div class="form-radios">`. If the radios has neither `#title` nor `#description`, no fieldset is added and `preprocessRadios()` rebuilds `attributes` from `#id`/`title` only, so the attribute is **not output at all** | `Radios.php:46`; `CompositeFormElementTrait.php:28-33`; `FormPreprocess.php:386-397`; `radios.html.twig:15`; `fieldset.html.twig:39`. Lab render (2026-10-17 run) shows `<fieldset … data-drupal-states='…' data-once="states">` and a `.form-radios` div without it |
| `fieldset` | `#attributes` | `<fieldset>` | `Fieldset.php` getInfo (no `#input`); `FormPreprocess.php:295-299`; `fieldset.html.twig:39`: `<fieldset{{ attributes.addClass(classes) }}>` |
| `container` | `#attributes` | the wrapper `<div>` | `Container.php`; `ThemePreprocess::preprocessContainer()` (`ThemePreprocess.php:53-68`) copies `#attributes`; `container.html.twig:30`: `<div{{ attributes.addClass(classes) }}>` |
| `details` | `#attributes` | `<details>` | `Details.php`; `FormPreprocess.php:349-352`; `details.html.twig:20`: `<details{{ attributes }}>` |

Why `radios` lands on the fieldset: `preRenderCompositeFormElement()` runs as `#pre_render`
before `processStates()`; it appends `fieldset` to `#theme_wrappers` and sets
`#attributes['id'] = <id>--wrapper` (`CompositeFormElementTrait.php:28-33`). `processStates()` then
adds `data-drupal-states` to the same `#attributes`. The `radios` theme wrapper
(`radios.html.twig`) uses `attributes`, but `FormPreprocess::preprocessRadios()` **replaces** the
attributes array with only `#id` and `title`; the outer `fieldset` wrapper uses the full
`#attributes`, so that is where the data attribute survives. The lab's recorded markup
(`reports/issues/2951317/playwright/2026-10-17T15-27-15-492Z-chromium-light-1280x900/results.json:190`)
confirms it for the same render pipeline:

```html
<fieldset … id="edit-dynamic--wrapper" …
          data-drupal-states="{&quot;required&quot;:{&quot;:input[name=\u0022require_dynamic\u0022]&quot;:{&quot;checked&quot;:true}}}"
          data-once="states">
  …
  <div id="edit-dynamic" class="form-radios form-boolean-group">
```

For a `fieldset` / `container` / `details` the element's own template prints the attribute on its
root tag; unlike `radios`, those elements do not have a preprocess that rebuilds `attributes`.

The `#wrapper_attributes` branch (`#markup === '' && #input === TRUE`) applies to elements such as
`PasswordConfirm` (`PasswordConfirm.php:36-38`) and `Item` (`Item.php:28-29`); both have
`#input => TRUE` and `#markup => ''`. For those, the JSON lands on the `form_element` wrapper
`<div>` (`form-element.html.twig:68`), not on the input.

---

## 6. Conclusions

1. **No production Core form is affected by the MR's broad selector at commit
   `29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8`.** The new branch only runs for
   `state:required`/`state:optional`; all 16 Core `required` states are on textfields (12), a
   textarea (1), checkboxes (1), a checkbox (1) and a select (1); none has a radio descendant.
2. **Eleven Core radios elements have `#states`, none with `required`/`optional`.** Their states
   are `visible` (9), `invisible` (1) and `disabled` (1), plus six `checked`/`disabled` states on
   individual child `#type => radio` options. Without a `required` state the new branch is not
   entered.
3. **Four Core `#states` wrappers contain radios** — `LanguageAddForm::$form['custom_language']`
   (container, `visible`), `UserHooks::$form['timezone']['configurable_timezones_wrapper']`
   (container, `invisible`), `views_ui\BasicSettingsForm::$form['live_preview']['options']`
   (container, `visible`) and `default_admin\FormHooks::$form['admin_theme_settings']['user_settings']`
   (container, `visible`) — and one more, `FieldConfigEditForm::$form['default_value']` (details,
   `invisible`), can contain radios depending on the field's default-value widget. All are
   non-required states, so none is affected now; they are the places that would enter the new
   branch if a `required` state were added to them.
4. **`_none` is an Options-module field-widget convention, not an entity-reference convention.**
   `OptionsWidgetBase` adds `'_none' => $empty_label` and strips it on submit; the same widgets
   serve boolean, list and entity-reference fields. Entity-reference *selection* plugins
   (`DefaultSelection`, `UserSelection`), Media (`METADATA_FIELD_EMPTY`), Comment and Responsive
   Image use the same literal for their own purposes. In radios, `_none` normally arrives as the
   `N/A` empty option generated for optional single-valued fields; the only production radios
   element that hard-codes `_none` is Responsive Image's `image_mapping_type`.
5. **`data-drupal-states` is attached once, in `FormHelper::processStates()`**, called by
   `Renderer::doRender()` (and by `Link::preRenderLink()`), and read once, by
   `Drupal.behaviors.states` (`states.js:97`). For `radios` it lands on the composite
   `<fieldset>` (`…--wrapper`), for `fieldset` on `<fieldset>`, for `container` on its `<div>`, and
   for `details` on `<details>`.
6. **The only `radios` + `#states['required']` combination in the tree after the MR is test-only**:
   `JavascriptStatesForm::radios_required_when_checkbox_trigger_checked` (`…patch:276-289`) plus
   the plain-`#required` `FormTestRadiosRequiredForm` (`…patch:190-266`). At the base commit
   `git grep radios_required` returns nothing, and `JavascriptStatesTest` exercises radios only as
   the *trigger*, never as the dependent of a `required` state.

### Negative results (explicit)

- No Core `#states` use of `optional` (only `optional: '!required'` in `states.js:655`).
- No Core `#states` array assigned from a variable, so no hidden `required` state.
- No production Core `fieldset`, `container` or `details` with a `required`/`optional` state.
- No production Core `radios` element with a `required`/`optional` state.
- No `data-drupal-states` in any Twig template or in `FormBuilder`; the only `Element` class that
  calls `processStates()` is `Link` (the attribute itself is written by `FormHelper`).
- `_none` does not appear in `core/lib/Drupal/Core/Render/Element/Radio.php`, `Radios.php` or
  `Select.php`; it is injected by the options widgets/`FormSelectOptions`, not by the elements.
