# Verification run, 2026-11-29: #3604037 November 27 corrections

Status: **DRAFT.** Everything here was run locally on this machine. It is not a substitute for a person's keyboard and
screen-reader review, and it is not a green upstream pipeline.

## Environment

| | |
|---|---|
| Registered comparison | `3604037-review-fixes` |
| Core base | `1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833` |
| Before | `baseline-3604037-review-fixes` — the reviewed MR, reconstructed from its merge base |
| After | `issue-3604037-review-fixes` — the same MR plus the corrective interdiff |
| Candidate commit | `39cde2b11cb7b662b9effe19cff9869608963ee5` |
| Recipe | `repro_3604037` (Article content type, `form_test`), Farsi added, test extensions enabled |
| Host | macOS, PHP 8.5, Node 22, Chromium 159.0.8154.6, viewport 1000x900 |
| Container | DDEV PHP 8.5.7, PHPUnit 12.5.44, `selenium/standalone-chromium:143.0.7499.169` |

Both sides applied the identical MR reconstruction patch. Only After applied
`3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch`. No fixture patch was applied: both are already in the MR.

The DDEV hostnames were not in `/etc/hosts` (adding them needs `sudo`), so the host browser mapped `*.ddev.site` to
`127.0.0.1` with Chromium's `--host-resolver-rules`. The router routed by Host header. This changes nothing in either
checkout.

## Vertical tab states (the review's blocker 2 and should-fix 4)

`node tools/playwright/evaluate-3604037.mjs 3604037-review-fixes --modes=tabstates`
Run: `playwright/2026-11-29T11-54-53-802Z-evaluate/`.

Four combinations were captured per side in light, dark, forced colours and forced colours dark, plus rest, hover,
keyboard focus and pointer-down on the active error tab in light mode.

| State | Before (reviewed MR) | After (corrected) |
|---|---|---|
| Active tab border, light | `rgb(212, 212, 216)` = `#d4d4d8` (general border, gray-200) | `rgb(142, 146, 156)` = `#8e929c` (input border, gray-500) |
| Active tab border, dark | `rgb(67, 69, 74)` = `#43454a` (general border) | `rgb(153, 153, 153)` = `#999` (input border) |
| Active tab border, forced light | `rgb(0, 0, 159)` | `rgb(0, 0, 159)` (unchanged) |
| Active tab border, forced dark | `rgb(255, 255, 0)` | `rgb(255, 255, 0)` (unchanged) |
| Error tab name | `First group element(contains error)` | `First group element (contains error)` |
| Indicator text | `"(contains error)"` | `" (contains error)"` |
| Error icon on both tabs | present | present |
| `data-child-error-count` | `1` on each tab's details | `1` on each tab's details |
| Focus outline on the active error tab | `solid 4px rgb(0, 125, 250)` | `solid 4px rgb(0, 125, 250)` |

This verifies, in a browser:

- R27-02: the approved input border colour is restored and reaches the rendered active tab in light and dark mode. It
  applies to active tabs **without** errors as well, which is intentional.
- R27-04: the tab name separates the title and the indicator with one space. The space is inside the indicator span.
- Active and inactive error tabs stay distinguishable: both carry the bar and the icon, and the active one keeps the
  border and the focus ring.
- Forced colours are unchanged by the correction, so no experimental forced-colours proposal was introduced.

Screenshots: `compare-tabstates-<colour>-no-errors.png`, `compare-tabstates-<colour>-errors.png`, and
`tabstates-interaction-after-active-error-<state>.png`.

## Error indicators and contrast in the other layouts

`node tools/playwright/evaluate-3604037.mjs 3604037-review-fixes --modes=light,dark,forced,forced-dark`
Run: `playwright/2026-11-29T12-34-19-642Z-evaluate/` (0 measurement errors).

| Case | Measured |
|---|---|
| Error summary text on its background, light, rest | `#cc3d3d` on `#ffffff`, 4.88:1, pass |
| Error tab label, light, rest | `#cc3d3d` on `#ffffff`, 4.88:1, pass |
| Error summary, light, hover (closed details) | `#1256e7` on `#d9e7ff`, 4.79:1, pass |
| Error summary, light, hover, accordion and narrow tabs | `#015efe` on `#d9e7ff`, **4.17:1, fail** |
| Same rows, forced colours | `#015efe` on `#d9e7ff`, **4.17:1, fail** |
| Error summary, dark, rest | `#d67a7a` on dark surface, 3.30:1, **fail** |

The six `4.17:1` rows are the November 17 finding, reproduced exactly, and they are **identical on Before and After**.
The foreground is `#015efe`, which is `--admin-color-primary`, not the error colour.

## Hover contrast attribution (the review's open question)

`node tools/playwright/contrast-hover-3604037.mjs 3604037-review-fixes`
Run: `hover-contrast/2026-11-29T14-10-58-418Z/`.

| Side | Colour mode | Summary with an error, hovered | Summary without an error, hovered |
|---|---|---|---|
| before | light | 4.17:1 (`#015efe` on `#d9e7ff`) | 4.79:1 (`#1256e7` on `#d9e7ff`) |
| after | light | 4.17:1 (`#015efe` on `#d9e7ff`) | 4.79:1 (`#1256e7` on `#d9e7ff`) |
| before | dark | 9.48:1 (`#c4d1ff` on `#2a2a2d`) | 6.80:1 (`#cbd5ff` on `#41434c`) |
| after | dark | 9.48:1 (`#c4d1ff` on `#2a2a2d`) | 6.80:1 (`#cbd5ff` on `#41434c`) |

Conclusion: the `4.17:1` pair is identical before and after, so the correction neither introduces nor fixes it. The
failing foreground is the theme's primary colour, which this change never sets. The unmarked control measured `4.79:1`,
so the exact rule that selects `#015efe` on a marked summary rather than `#1256e7` is **not fully isolated**; the
plausible explanation is source order in `details.pcss.css` (`[open] .details__summary--accordion` sets
`--admin-color-primary` after `.details__summary:hover` sets `--admin-color-primary-hover`), but the control did not
confirm it.

Two further contrast observations, both present on Before and After:

- Dark mode rest state on a marked summary measures 3.30:1 (`#d67a7a`). This matches the existing follow-up
  [#3625458](https://www.drupal.org/project/drupal/issues/3625458) for dark-mode error text contrast.
- Neither is a regression from the November 27 correction.

## Functional and FunctionalJavascript tests

All runs used `ddev phpunit <path>` inside `envs/issue-3604037-review-fixes` (After) and
`envs/baseline-3604037-review-fixes` (Before). Logs are in `phpunit/2026-11-29-*`.

| Test | After | Reviewed MR |
|---|---|---|
| `FunctionalJavascriptTests/Core/Form/FormGroupingElementsTest::testVerticalTabValidationVisibility` | pass, 1 test, 10 assertions | **fail**: expected `' (contains error)'`, got `'(contains error)'` |
| `...::testVerticalTabErrorGroupsAreIndependent` (new) | pass, 1 test, 10 assertions | not present; the assertion is introduced by the correction |
| `...::testDetailsContainsRequiredTextfield` and `...AjaxForm` | pass, 2 tests, 32 assertions | not run |
| `default_admin/FunctionalJavascript/FormGroupingElementsTest::testVerticalTabsIndicateTabChildErrors` | pass, 1 test, 11 assertions | **fail** on the tab-name assertion |
| `core/modules/node/tests/src/Functional/NodeEditFormTest.php` | pass, 4 tests, 112 assertions | not run |
| `core/modules/system/tests/src/Functional/Form/ElementsVerticalTabsTest.php` | pass, 3 tests, 23 assertions | not run |

The Before results were produced by copying the After test files into the Before checkout, running the two methods, and
restoring those two files from the reviewed MR commit. The Before checkout was then checked: 18 modified files and 2 added
files, which is exactly the MR's 20-file change. Nothing else was left behind.

One earlier full-file run hit `WebDriver\Exception\InvalidSessionID` (a Selenium session error, infrastructure) and one
failure from a first version of the new assertion, which called `evaluateScript()` with a `const` statement; Mink
prepends `return` unless the script starts with one. The assertion is now a single expression and the methods above pass.
The complete file was not re-run in one pass after that fix.

## Not verified

- A person's keyboard pass, VoiceOver, NVDA and JAWS. The lab does not run these unless asked.
- Real Windows High Contrast. Playwright forced-colours emulation is not the same thing.
- Firefox and WebKit.
- 480 px and 320 px layouts, real text zoom, and the Farsi / `/fa/` RTL pages. The `tabstates` mode ran at 1000x900 only.
- The Umami `MultipleRequestsPerformanceTest`. `StylesheetBytes` remains the pipeline value `931549`; the corrected
  tree's generated CSS is 238 bytes smaller than the reviewed MR.
- The complete `FormGroupingElementsTest` file in one pass, as described above.

Generated with the help of an LLM.
