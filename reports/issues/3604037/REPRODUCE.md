# Reproduce #3604037: Indicate that grouping elements have child element errors

Issue: https://www.drupal.org/project/drupal/issues/3604037

Reviewed merge request: !17947, tip `18339ce7ded3f27c42f69a895090da06f82334ac`

Recipe: [`recipes/repro_3604037/`](../../../recipes/repro_3604037/)

Comparison for the November 27 review: `3604037-review-fixes`

## Current patch stacks (November 27 correction)

Both sides use the same core base and the same MR reconstruction, so the only production difference is the correction.

- **Core base:** `1196ce0d2ef` — verified merge base of the reviewed MR, and the commit the review diffed against.
- **Before:** `branches/3604037-mr17947-18339ce7.patch` (the reviewed MR, reconstructed).
- **After:** the same patch, then
  `branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch` (the correction).

No Lab fixture patch is applied. Both historical `support-fixture-*.patch` files are already inside the MR; applying them
again conflicts. See [`BRANCHES.md`](BRANCHES.md) for hashes and tree-identity checks.

| Artifact | SHA-256 |
|---|---|
| MR reconstruction | `f02b49bcec5b81637c49addd1274e79bd2001670e3958719f884b7bc15366a7e` |
| Corrective interdiff | `232a78d7b7be91d7185d9bc0822cd123bdff111ee4acbf8824105bca72b2321b` |

## Build and run

These commands were **not** run in the session that produced the correction; there was no DDEV environment. They are the
next step.

    node scripts/doctor.mjs 3604037-review-fixes
    node tools/compare/setup.mjs 3604037-review-fixes
    node tools/compare/setup.mjs 3604037-review-fixes --check-patches
    node scripts/lab-env.mjs start 3604037-review-fixes --browser

Expect two DDEV projects: `baseline-3604037-review-fixes` and `issue-3604037-review-fixes`, both on core `1196ce0d2ef`, with
the `repro_3604037` recipe (Article content type, `form_test`) and the Farsi locale.

Then:

    node tools/playwright/evaluate-3604037.mjs 3604037-review-fixes --modes=tabstates
    node tools/playwright/evaluate-3604037.mjs 3604037-review-fixes --modes=light,dark,forced,forced-dark
    node scripts/css-build.mjs 3604037-review-fixes --check
    node scripts/lint.mjs 3604037-review-fixes
    node scripts/coverage.mjs 3604037

The evaluator now accepts `--browser=chromium|firefox|webkit` and `--viewport=WxH`. `--modes=tabstates` records the four
vertical tab combinations (active or not, contains errors or not) in light, dark, forced colours and forced colours dark,
plus hover, keyboard focus and pointer-down, and writes patch hashes and the core commits into `results.json`.

## What to look at in the viewer

1. `/form-test/group-vertical-tabs`: type `bad` in the field of each tab, press Save. Both tabs are marked. In Default
   Admin, After reads "First group element (contains error)"; Before reads "First group element(contains error)".
2. The same page: compare an active error tab with an inactive error tab. Both keep the error bar and icon; the active tab
   is still distinguishable.
3. `/admin/config/people/accounts`: clear a required field, save, then select a tab without an error. After uses the input
   border colour for the active tab; Before uses the general border colour. Repeat in dark mode, where the difference is
   larger (`#999` versus `#43454a`).
4. `/form_test/details-contains-required-fields`: submit empty. All three sections are marked with their own counts (2, 1, 1).
   No element other than `details` carries `data-child-error-count`.
5. Forced colours, narrow width (480 px and 320 px), and `/fa/...` for right-to-left.

## Tests for the correction

| Test | What it covers | Needs a site |
|---|---|---|
| `core/tests/Drupal/Tests/Core/Render/Element/DetailsTest.php` | title preservation, counts, no error attributes without errors | No |
| `core/tests/Drupal/KernelTests/Core/Render/Element/DetailsIndicatorTemplateTest.php` | Stark, Default Admin and Starterkit templates; indicator space; no fallback title | No (SQLite is enough) |
| `core/tests/Drupal/FunctionalJavascriptTests/Core/Form/FormGroupingElementsTest.php` | tab name after JavaScript; independent error groups | Yes |
| `core/themes/default_admin/tests/src/FunctionalJavascript/FormGroupingElementsTest.php` | both Default Admin tab names after JavaScript | Yes |
| `core/modules/node/tests/src/Functional/NodeEditFormTest.php` | `data-child-error-count="3"` for one invalid date | Yes |
| `core/modules/system/tests/src/Functional/Form/ElementsVerticalTabsTest.php` | vertical tabs behaviour | Yes |

The two database-free tests were run in the correction session against both the reviewed MR and the correction:

    php vendor/bin/phpunit -c core core/tests/Drupal/Tests/Core/Render/Element/DetailsTest.php
    SIMPLETEST_DB="sqlite://localhost/sites/default/files/.ht.sqlite-test" php vendor/bin/phpunit -c core core/tests/Drupal/KernelTests/Core/Render/Element/DetailsIndicatorTemplateTest.php

From the DDEV environment, run the rest with the project's PHPUnit, or with:

    node scripts/try-tests.mjs 3604037-review-fixes core/tests/Drupal/FunctionalJavascriptTests/Core/Form/FormGroupingElementsTest.php

## Historical comparisons

`3604037-pinned` and `3604037-latest` are kept unchanged.

- `3604037-pinned`: core `c321043bb82d`, original MR snapshot, historical fixture patch.
- `3604037-latest`: core `29b0a0b2256e`, Lab port of !17078 at `c3c52b00`, two historical fixture patches.

Their patches are imported history. Do not reapply `3604037-comment61-current-main.patch`,
`3604037-comment61-standalone.patch` or `3604037-comment61-vs-mr17078-c3c52b00.interdiff.patch` to the current MR: those
changes are already in it.

## Evidence gaps

- No browser, functional-JavaScript, performance or manual evidence for this correction yet.
- Umami's template cannot be covered by a kernel test; it needs a functional test with the `demo_umami` profile or a manual
  check.
- The Umami `StylesheetBytes` value is the pipeline measurement of the reviewed MR, 238 bytes above the projected corrected
  tree.
- No human keyboard or real screen-reader review; no real Windows High Contrast; no Firefox or WebKit.

All results remain DRAFT until a person reviews them. Do not post or push without approval.

Generated with the help of an LLM.
