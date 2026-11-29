> **DRAFT — do not publish as-is.** The operator should rewrite this in their own words before posting to
> https://www.drupal.org/node/3626215. This draft is a factual scaffold, not publishable prose.

# Change record draft: grouping elements indicate child errors

Project: Drupal Core. Component: forms system, Default Admin, Umami, Starterkit.
Issue: https://www.drupal.org/project/drupal/issues/3604037

## What changed

A details element that contains a descendant element with a validation error now:

- has the class `error`;
- has a `data-child-error-count` attribute;
- opens automatically;
- renders a visually hidden "(contains error)" indicator in its summary.

Vertical tabs use the same details element, so a tab that contains an error is marked in the tab list. The tab name becomes
"Group title (contains error)".

## The `child_error_count` template variable

`FormPreprocess::preprocessDetails()` sets `child_error_count` for every `details` element, so every theme receives it:

```php
$variables['child_error_count'] = count($element['#children_errors'] ?? []);
```

It is also available as `attributes['data-child-error-count']` to JavaScript and to tests.

### What the number means

The number is the number of **descendant elements flagged with an error**. It is not the number of invalid fields and not
the number of unique error messages. One invalid composite element can flag several descendants: an invalid date produces
`data-child-error-count="3"`.

Do not present the number to users as a count of problems.

## Theme overrides

A theme that overrides `details.html.twig` must render the indicator. Core's template does it like this:

```twig
<summary{{ summary_attributes.addClass(summary_classes) }}>{{ title }}{% if child_error_count %}<span class="visually-hidden child-error-indicator"> {{ '(contains error)'|t }}</span>{% endif %}</summary>
```

Three details matter:

- The **space belongs inside the span**. `core/misc/vertical-tabs.js` copies the summary's first child node as the tab title
  and then moves the indicator span into the tab. A space outside the span is lost, and the tab name becomes
  "Group title(contains error)".
- The span needs a class that hides it visually but not from assistive technology. Core provides `visually-hidden` in the
  global `base` library, so no theme-specific CSS is required.
- The string stays independently translatable and must not contain HTML.

Core's own templates were updated: `core/modules/system/templates/details.html.twig`,
`core/themes/default_admin/templates/form/details.html.twig`,
`core/themes/default_admin/templates/navigation/details--vertical-tabs.html.twig`,
`core/themes/starterkit_theme/templates/form/details.html.twig`, and
`core/profiles/demo_umami/themes/umami/templates/classy/form/details.html.twig`.

Existing contributed and custom themes that override `details.html.twig` should add the indicator. Themes generated from
Starterkit inherit the updated template.

## JavaScript compatibility

Both vertical tab theme functions read the indicator optionally:

```js
if (settings.childErrorIndicator?.length) {
  tab.item.addClass('error');
  tab.title.append(settings.childErrorIndicator);
}
```

The optional chaining is what keeps a custom theme, or a details element without the indicator, from throwing. A vertical
tab implementation that passes `childErrorIndicator` keeps working; one that omits it gets a tab without the `error` class.

`Drupal.theme.verticalTab` is documented as `@param {jQuery} [settings.childErrorIndicator]` — optional, consistently with
`Drupal.verticalTab`.

## Terminology

The user-facing string is "(contains error)", in code, templates, tests and documentation. Not "(child error)".

## Accessibility notes

- The active vertical tab uses the input border colour, so an active tab that contains an error remains distinguishable from
  an inactive tab that contains an error.
- The error border uses logical properties (`border-inline-start`), so it follows the writing direction.
- Forced-colours mode uses system colours for the icon and border.
- Keyboard focus keeps its outline on a marked summary and tab.

## Testing

- `core/tests/Drupal/Tests/Core/Render/Element/DetailsTest.php`
- `core/tests/Drupal/KernelTests/Core/Render/Element/DetailsIndicatorTemplateTest.php`
- `core/tests/Drupal/FunctionalJavascriptTests/Core/Form/FormGroupingElementsTest.php`
- `core/themes/default_admin/tests/src/FunctionalJavascript/FormGroupingElementsTest.php`
- `core/modules/node/tests/src/Functional/NodeEditFormTest.php`
- `core/modules/system/tests/src/Functional/Form/ElementsVerticalTabsTest.php`
