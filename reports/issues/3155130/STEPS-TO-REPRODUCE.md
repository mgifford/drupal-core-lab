# Steps to reproduce #3155130

Paste-ready steps for the `text_with_summary` issue and MR, with the lab recipe that produces the same setup.

- Upstream issue (core): https://www.drupal.org/project/drupal/issues/3155130
- Project: https://www.drupal.org/project/text_with_summary
- Lab variant: `3155130-contrib` in [variants.json](variants.json)
- Recipe: [`recipes/repro_3155130_contrib`](../../../recipes/repro_3155130_contrib)
- Evidence that the steps show the problem, and the fix: [SUMMARY.md](SUMMARY.md)

## Copy-paste for the project issue

Title:

```
"Edit summary" toggle is not an accessible disclosure
```

Body:

```markdown
## Problem

On `text_with_summary` 2.0.x the "Edit summary" / "Hide summary" control:

- sits inside the Body label, then inside the Summary label after activation
- is removed and replaced when used, so focus falls to the page body
- has no `aria-expanded` or `aria-controls`
- gives every summary textarea the name "Summary", including multi-value rows
- loses `Drupal.theme.textEditSummaryButton()` override content on the first auto-collapse
- stays hidden when an empty summary has a validation error

## Steps to reproduce

Needs Drupal 11.5 or 12, `text_with_summary` 2.0.x, and Claro or Default Admin.

1. Install and enable `text_with_summary`:

   `composer require drupal/text_with_summary:2.0.x-dev`

2. Add three fields to Basic page at /admin/structure/types/manage/page/fields (or create a content type
   first if the install has none). All three use the field type "Long text with summary", the widget
   "Text area with a summary", 3 summary rows, and "Always show the summary field" unticked:
   - Body: one value, "Summary input" ticked
   - Notes: three values, "Summary input" ticked
   - Required summary: one value, "Summary input" ticked, "Require summary" ticked

3. Open /node/add/page.

4. Collapsed. The "Edit summary" button is inside the "Body" label. With the browser accessibility
   inspector the Body textarea is named "Body (Edit summary)". No toggle has `aria-expanded` or
   `aria-controls`.

5. Press Enter on the focused "Edit summary" button (not a scripted click). The button is removed. A new
   "Hide summary" button appears inside the "Summary" label, the summary textarea is revealed above the
   Body textarea, and focus moves to the page body.

6. The Notes field shows three identical "Edit summary" buttons and three identical "Summary" labels,
   with no field or row context.

7. The Required summary field has no toggle, which is correct, but its textarea is also named only
   "Summary".

8. Type a summary, Save, then Edit. The summary is kept and the submitted name is
   `field_body[0][summary]`.

9. Optional, for the last two problems: copy the module's `tests/modules/text_summary_test` directory into
   `modules/custom/` (test extensions are not discovered on a normal site) and enable it. Its hidden
   "Custom override:" prefix is lost after the first auto-collapse. A test-only validator puts an error on
   an empty optional summary when the title is `trigger-empty-summary-error`; that summary stays
   collapsed, so the error text is hidden.

The lab recipe `repro_3155130_contrib` creates this setup. Link:
https://github.com/mgifford/drupal-core-lab/tree/main/recipes/repro_3155130_contrib

## Expected

One button per optional summary, outside every label and immediately before the content it controls. It
has `aria-expanded` and `aria-controls`, keeps focus after Enter and Space, and carries the field and row
in its name, for example "Summary for Notes (three values) (value 2)". The summary keeps its name and
value. A summary with a validation error is expanded.

## Proposed fix

One persistent native button per optional summary. It is created once, placed immediately before the
summary wrapper and outside every label, and never moved or replaced. The widget attaches the library for
every summary textarea. Submitted names and the Form API structure are unchanged. No new dependency and no
CSS change.

## Evidence

Ten FunctionalJavascript tests fail on 2.0.x and pass with the patch (156 assertions). Chromium coverage:
Default Admin and Claro, light, dark, forced colours, 480 px, simulated RTL, 200% root font. No real screen
reader or human keyboard pass yet.

Lab report: https://github.com/mgifford/drupal-core-lab/tree/main/reports/issues/3155130

Generated with the help of an LLM.
```

## The same setup as a recipe

The lab recipe is `recipes/repro_3155130_contrib`. It installs `node`, `field_ui`, `text`,
`text_with_summary` and `claro`, then imports the content type and the three fields from its `config/`
directory.

`recipe.yml`:

```yaml
name: 'Repro: #3155130 Edit summary disclosure (contrib text_with_summary)'
description: 'Standard install plus a Basic page content type with a single-value field, a three-value field, and a field whose summary is required. All use the contributed text_with_summary 2.0.x widget.'
type: 'Testing'
install:
  - node
  - field_ui
  - text
  - text_with_summary
  - claro
```

What it creates, which is what the steps above ask for:

| Field | Cardinality | Field settings | Widget settings |
|---|---|---|---|
| Body (`field_body`) | 1 | Summary input on, Require summary off | 9 body rows, 3 summary rows, always show summary off |
| Notes (`field_notes`) | 3 | Summary input on, Require summary off | 5 body rows, 3 summary rows, always show summary off |
| Required summary (`field_required_summary`) | 1 | Summary input on, **Require summary on** | 5 body rows, 3 summary rows, always show summary off |

The field settings live in `recipes/repro_3155130_contrib/config/field.field.node.page.*.yml`; the storage
cardinality is in `config/field.storage.node.field_*.yml`. The config sits in `config/`, not `config/install/`,
because Drupal imports that directory itself when it applies the recipe.

Apply it to a lab site:

```sh
node scripts/lab-site.sh apply issue-3155130-contrib repro_3155130_contrib
```

Or inside a core checkout that has the recipe in its web root:

```sh
ddev exec php core/scripts/dr recipe:apply recipes/repro_3155130_contrib
```

On a site without the lab, copy `recipes/repro_3155130_contrib` into the site's `recipes/` directory and
run the same `recipe:apply` command. The recipe needs `text_with_summary` to be present in
`modules/contrib`, which `composer require drupal/text_with_summary:2.0.x-dev` provides.

## Rebuild the comparison

```sh
node tools/compare/setup.mjs 3155130-contrib
node scripts/lab-env.mjs start 3155130-contrib --browser
node tools/playwright/evaluate-3155130-contrib.mjs 3155130-contrib
```

The Before site is pristine `2.0.x`; the After site applies
[branches/3155130-persistent-disclosure.patch](branches/3155130-persistent-disclosure.patch). The tests are
a separate patch so the same test file can run against both sides; see [REPRODUCE.md](REPRODUCE.md) for the
full sequence and the expected results.

## What these steps do not show

- A screen reader. The names above come from the browser accessibility tree, not speech.
- Firefox or WebKit. The recorded runs are Chromium only.
- A real RTL language or real browser zoom. Both are simulated in the browser runs.
- A person's keyboard pass. The lab uses real Playwright key presses, which is not the same as a person
  reviewing the form.
