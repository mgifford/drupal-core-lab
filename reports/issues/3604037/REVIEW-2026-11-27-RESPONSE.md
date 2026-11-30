# Response to the November 27, 2026 review of MR !17947

Issue: [#3604037](https://www.drupal.org/project/drupal/issues/3604037)
Review: [2026-11-27-12-30-summary.md](https://www.drupal.org/files/issues/2026-11-27/2026-11-27-12-30-summary.md)
Reviewed revision: `18339ce7ded3f27c42f69a895090da06f82334ac` (tree `2909b874376103458c0821041ed5499df37d9019`)
Correction branch: `review/3604037-nov27-fixes` in the Lab worktree `envs/3604037-review`
Candidate commit: `39cde2b11cb7b662b9effe19cff9869608963ee5` (tree `abd8943c92f84bd1373cdd50048e281c24e2dde7`)
Corrective interdiff: [`branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch`](branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch)

Status: **DRAFT.** No DDEV environment was built for this session, so browser, functional-JavaScript, Umami performance and
manual accessibility verification are recorded as blockers, not as passes. Everything that can run without a database was run.

## Tracking mechanism

Every item below also appears in [REVIEW-2026-11-27-FINDINGS.json](REVIEW-2026-11-27-FINDINGS.json) with the same ids,
the reviewed revision, the correction, the files, the test, the before and after observations, the status and the remaining
uncertainty.

The Lab's own feedback registry (`scripts/feedback.mjs`) could not be used: it ties each item to an evaluator run folder, and
this session produced no run because there is no DDEV environment. `feedback.json` therefore stays empty. The JSON file above
is the structured equivalent and can be imported into the registry once a run exists.

## Disposition summary

| Id | Review item | Disposition | Evidence |
|---|---|---|---|
| R27-01 | Performance baseline reverted | Corrected, measurement blocked | [details](#r27-01) |
| R27-02 | UX-approved border colour reverted | Corrected, visual check blocked | [details](#r27-02) |
| R27-03 | "Details" fallback title in core | Corrected, verified by tests | [details](#r27-03) |
| R27-04 | Missing space in the vertical tab name | Corrected, markup verified, browser name blocked | [details](#r27-04) |
| R27-05 | Dead `::after` rule | Corrected, computed-style check blocked | [details](#r27-05) |
| R27-06 | `child_error_count` computed twice, from the attribute | Corrected, verified by tests | [details](#r27-06) |
| R27-07 | Meaning of `data-child-error-count` | Documented, behaviour retained | [details](#r27-07) |
| R27-NIT-01 | Duplicate `testVerticalTabWithoutChildErrorIndicator` | Retained, justified | [details](#r27-nit-01) |
| R27-NIT-02 | JSDoc marks the indicator required | Corrected | [details](#r27-nit-02) |
| R27-NIT-03 | Unconditional icon padding | Retained, needs a visual pass | [details](#r27-nit-03) |
| R27-NIT-04 | `.details.error` styled twice | Corrected by cascade proof, computed check blocked | [details](#r27-nit-04) |
| R27-NIT-05 | "(child error)" versus "(contains error)" | Corrected in drafts, upstream summary not edited | [details](#r27-nit-05) |
| R27-CR-01 | Change record shows `childErrorIndicator.length` | Corrected in the draft | [details](#r27-cr-01) |
| R27-CR-02 | Change record omits `child_error_count` | Corrected in the draft | [details](#r27-cr-02) |
| R27-CR-03 | Theme overrides must print the indicator | Corrected in core, documented | [details](#r27-cr-03) |
| R27-X-01 | Core main keeps two dead `::after` rules | Recorded, out of scope | [details](#r27-x-01) |
| R27-X-02 | Untitled details element has no accessible name | Recorded, out of scope | [details](#r27-x-02) |
| R27-X-03 | A title of `"0"` renders no summary | Recorded, out of scope | [details](#r27-x-03) |
| R27-X-04 | Six light-mode hover contrasts near 4.17:1 | Attributed statically, not measured | [details](#r27-x-04) |

## Verification status

Run on 2026-11-29 with the registered `3604037-review-fixes` pair on core `1196ce0d2ef`; full results in
[VERIFICATION-2026-11-29.md](VERIFICATION-2026-11-29.md).

| Was blocked | Now |
|---|---|
| Browser evidence, all modes | **Run.** Four vertical tab states in light, dark, forced light and forced dark, plus hover, keyboard focus and pointer-down; details, tabs, accordion and narrow layouts in four colour modes. 0 measurement errors. |
| Functional JavaScript tests | **Run.** Core `testVerticalTabValidationVisibility` passes with 10 assertions and fails on the reviewed MR; the new independent-groups test passes with 10; the Default Admin indicator test passes with 11 and fails on the reviewed MR. |
| `NodeEditFormTest`, `ElementsVerticalTabsTest` | **Run.** 4 tests / 112 assertions and 3 tests / 23 assertions, pass. |

## Remaining blockers

| Blocker | Why | What closes it |
|---|---|---|
| Umami `MultipleRequestsPerformanceTest` | Functional JavaScript performance test, needs APCu, a site and a browser. | Run it in CI or a DDEV environment; see R27-01. |
| Real Windows High Contrast | Not available. Playwright forced-colours emulation is not the same thing. | A person on Windows with High Contrast. |
| Real screen reader | The lab does not run VoiceOver/NVDA unless asked. | A person with VoiceOver or NVDA; instructions below. |
| Narrow (480 px, 320 px) and `/fa/` right-to-left browser runs | The tab-state and colour runs used 1000x900 and LTR. | Add `--viewport=480x900` and a `/fa/` run. |
| Complete `FormGroupingElementsTest` in one pass | One earlier attempt hit a Selenium `InvalidSessionID`; the methods were then run individually. | Re-run the file once. |

## Findings

### R27-01

**Original concern.** `7d4d38092b2` set `umamiNodeAddEditor.yml` back to `StylesheetBytes: 1075075`; the later merge took
`926958` from main. Pipeline 1068160 measured `931549`, above the allowed `928958`.

**Exact correction.** `core/profiles/demo_umami/tests/src/FunctionalJavascript/MultipleRequestsPerformanceTestAssertions/umamiNodeAddEditor.yml`:
`StylesheetBytes: 926958` becomes `931549`. No other metric changes, and the tolerance (`min(bytes * 0.2, 2000)`, so ±2000)
is unchanged.

**Before evidence.** Reviewed MR value `926958`; pipeline measurement `931549`; assertion range `924958`–`928958`.

**After evidence.** The only stylesheet files this correction changes are three Default Admin files. Their generated byte
counts change by +6 (`variables-components.css`), −260 (`details.css`) and +16 (`vertical-tabs.css`) against the reviewed MR,
so the corrected tree should measure **238 bytes less** than `931549`. That is well inside ±2000, so `931549` is safe for the
corrected tree as well.

**Regression test.** The performance test itself (group `Performance`, `@slow`, requires APCu).

**Status.** Corrected using the only measured value available. It is a pipeline measurement of the reviewed MR, not a
measurement of the corrected tree.

**Remaining uncertainty.** The corrected tree's exact byte count is not measured. If CI disagrees, set the value from
`PERF_TEST_UPDATE=1` on the corrected branch rather than guessing.

---

### R27-02

**Original concern.** `7d4d38092b2` fully reverted `76350c2fb34` ("Use input border color for active vertical tab"), which
was an approved UX decision. The MR title and description still describe the reverted change.

**Exact correction.** Re-applied `76350c2fb34` to the four files. The patch still applied cleanly (one hunk at offset 43):
`--vertical-tabs-border-color: var(--admin-color-border-input)` in `variables-components.pcss.css` and its generated `.css`,
and `border-color: var(--vertical-tabs-border-color)` in the two `.dark-mode` blocks of `vertical-tabs.pcss.css` and its
generated `.css`. Nothing else from `7d4d38092b2` was reverted.

**Before evidence.** Reviewed MR: `--vertical-tabs-border-color: var(--admin-color-border)`, and both dark-mode rules used
`var(--admin-color-border)`.

**After evidence.** `--admin-color-border` is gray-200 in light mode and `#43454a` in dark mode; `--admin-color-border-input`
is gray-500 in light mode and `#999` in dark mode. The selected tab uses `border-block-color: var(--vertical-tabs-border-color)`,
so the active tab now uses the darker input border in both schemas. Property values are read from
`variables-color-semantic.pcss.css`; generated CSS was rebuilt with core's own build script.

**Regression test.** The registered variant check "The active tab border uses the input border colour" compares the selected
tab's computed `border-block-start-color` with a probe element coloured `var(--admin-color-border-input)`.

**Status.** Corrected and verified in a browser. The rendered active tab border measures `#8e929c` (light) and `#999`
(dark) on After, against `#d4d4d8` and `#43454a` on Before. Forced colours are unchanged. The change intentionally affects
active tabs without errors, as the review and the issue summary say.

**Remaining uncertainty.** None for the colour wiring. The earlier Lab decision to revert this change was wrong; see
[SUMMARY.md](SUMMARY.md).

---

### R27-03

**Original concern.** `Details::preRenderDetails()` replaced an absent, empty or `"0"` title with a translatable `"Details"`,
which only appears after validation fails and which discards a legitimate title of `"0"`. The `TypeError` that motivated it
was already fixed by moving the indicator markup into Twig.

**Exact correction.** Removed the fallback and the now-unused `TranslatableMarkup` import from
`core/lib/Drupal/Core/Render/Element/Details.php`. The docblock now says `#title` is optional instead of claiming a default.
The `error` class and `data-child-error-count` attribute are still added. No new global title requirement was added.

**Before evidence.** On the reviewed MR the new `DetailsTest` fails 3 of 8 tests: an absent `#title` gains a
`TranslatableMarkup`, an empty title becomes `"Details"`, and `"0"` becomes `"Details"`. The kernel test fails 7 of 7 for
the same reason on every theme: an untitled details element renders a summary containing `Details`.

**After evidence.** `DetailsTest`: 8 tests, 24 assertions, pass. Kernel test: 7 tests, 41 assertions, pass. Logs:
`phpunit/2026-11-27-nov27-reviewed-mr-details-unit.log`, `phpunit/2026-11-27-nov27-after-details-unit.log`, and the two
`...-details-kernel.log` files.

**Regression test.** `core/tests/Drupal/Tests/Core/Render/Element/DetailsTest.php` covers absent `#title`, empty string,
`"0"`, an ordinary string and a `TranslatableMarkup`; it also distinguishes an absent key from an empty value, and asserts no
error attributes and no `open` attribute when there are no child errors.
`DetailsIndicatorTemplateTest::testUntitledDetailsGetsNoFallbackTitle()` covers rendering.

**Status.** Corrected and verified by tests that fail on the reviewed MR and pass on the correction.

**Remaining uncertainty.** An untitled details element still has no accessible name (R27-X-02). That is pre-existing and not
expanded here.

---

### R27-04

**Original concern.** In both Default Admin details templates the separating space sat outside the indicator span.
`vertical-tabs.js` copies `$summary[0].firstChild.textContent` as the title and then moves the indicator span, so the tab name
became `Second group element(contains error)`. Stark only worked because its title text node ended with the space.

**Exact correction.** Moved the space inside the indicator span in both Default Admin templates:
`<span class="visually-hidden child-error-indicator"> {{ '(contains error)'|t }}</span>`. The space was moved the same way in
`core/modules/system/templates/details.html.twig` so the result no longer depends on a trailing space inside a text node. The
string stays independently translatable and contains no HTML.

**Before evidence.** Reviewed MR: the indicator span text is `(contains error)` with no leading space, and the kernel test
fails on all three reachable themes (`assertSame(' (contains error)', …)`). `DetailsTest` and the kernel test logs are above.

**After evidence.** Kernel test asserts, per theme, that the indicator span's text is exactly `' (contains error)'`, that the
summary's first child does not end in a space, and that
`firstChild.textContent . indicator.textContent === 'Second group element (contains error)'` — the name
`vertical-tabs.js` produces. Passes for Stark, Default Admin and Starterkit.

**Regression test.** `DetailsIndicatorTemplateTest::testIndicatorSpaceIsInsideTheSpan()`. Functional JavaScript assertions
were added to `core/tests/Drupal/FunctionalJavascriptTests/Core/Form/FormGroupingElementsTest.php` (raw `textContent` of the
indicator, and the joined tab name) and to the Default Admin
`core/themes/default_admin/tests/src/FunctionalJavascript/FormGroupingElementsTest.php` (both tab names).

**Status.** Corrected and verified in a browser after `vertical-tabs.js` has run. In the tab list the rendered name is now
`Second group element (contains error)` on both Default Admin and Stark; on the reviewed MR it is
`Second group element(contains error)`. The tab anchors have no `aria-label`, so the accessible name is their text content;
the test reads `textContent`, not `getText()`, so it is not subject to WebDriver whitespace normalisation.

**Remaining uncertainty.** The name was read from the DOM, not from a real screen reader. A person's VoiceOver or NVDA pass
is still outstanding.

---

### R27-05

**Original concern.** `.details.error` kept
`&[open] > .details__summary--vertical-tabs-item:not(:focus, :active)::after { border-inline-start-width: 0; }`, but no rule
gives a details `summary::after` any `content`, so the pseudo-element is never generated.

**Exact correction.** Removed the rule from `core/themes/default_admin/css/components/details.pcss.css` and rebuilt
`details.css` with core's own PostCSS build. This removed 9 lines from each file (260 bytes of generated CSS).

**Before evidence.** No `content` declaration exists for `.details__summary::after` anywhere in `core/themes/default_admin/css`;
the only `summary::after` with `content` is `.package-listing .details__summary::after`. Rule text confirmed in the reviewed
MR source.

**After evidence.** The rule is absent from both the authored and generated file; `node scripts/css/postcss-build.js --check`
reports no stale generated CSS in core.

**Regression test.** No automated test; a computed-style assertion needs a browser, and the rule produced no box.

**Status.** Corrected. The visual result cannot change, because the pseudo-element had no box to style.

**Remaining uncertainty.** Computed-style confirmation is blocked (no browser). Core main still carries two similar dead
`::after` rules; see R27-X-01.

---

### R27-06

**Original concern.** `FormPreprocess::preprocessDetails()` is the `initial preprocess` for `details`, so the identical
assignment in Default Admin's `PreprocessHooks::preprocessDetails()` is redundant, and both read the value back from
`#attributes['data-child-error-count']` instead of from the source.

**Exact correction.** `FormPreprocess::preprocessDetails()` now sets
`$variables['child_error_count'] = count($element['#children_errors'] ?? []);` and its docblock lists `#children_errors` as a
used property. The duplicate two lines were removed from `PreprocessHooks::preprocessDetails()`. The attribute remains on the
rendered element for JavaScript and for tests, but is no longer the source of the template variable.

**Before/after evidence.** `#children_errors` is an array keyed by `implode('][', $element['#array_parents'])`, filled by
`FormErrorHandler::setElementErrorsFromFormState()` during the rebuild after validation errors. `count()` of it is exactly the
number of entries written to `data-child-error-count` by `Details::preRenderDetails()`. The kernel test renders under Stark
(no Default Admin preprocessing) and still gets `child_error_count`; it fails on the reviewed MR for
`starterkit_theme` and passes for all themes after the correction.

**Regression test.** `DetailsIndicatorTemplateTest` renders with `#children_errors` set and no `data-child-error-count`
attribute, which only produces an indicator if the variable is derived from the source.

**Status.** Corrected and verified by tests.

**Remaining uncertainty.** None for the data path.

---

### R27-07

**Original concern.** One invalid date produces `data-child-error-count="3"`; the issue summary and change record describe
the number as the number of invalid children.

**Exact correction.** Behaviour retained on purpose. The code comment in `Details::preRenderDetails()`, the
`FormPreprocess::preprocessDetails()` comment, the unit test and the drafts now say: the number of **descendant elements
flagged with an error**, which is not necessarily the number of invalid fields or of unique error messages. No deduplication
architecture was added.

**Evidence.** `FormErrorHandler::setElementErrorsFromFormState()` records an entry for each descendant with its own
`#errors`, and inherits entries from children. A composite date element flags its sub-elements, which is why one invalid date
counts three.

**Regression test.** `DetailsTest::testChildErrorCountCountsDescendantElements()` pins a three-entry `#children_errors` to
`3`, with the three keys shaped like a date element's month, day and year.

**Status.** Documented, and the existing `NodeEditFormTest` assertion (`data-child-error-count="3"`) is unchanged.

**Remaining uncertainty.** If the count semantics need changing for the UI, that is a separate issue.

---

### R27-NIT-01

**Original concern.** `testVerticalTabWithoutChildErrorIndicator` exists in both the Core and the Default Admin
FunctionalJavascript test classes, costing two site installs.

**Exact correction.** None. Both are retained.

**Justification.** The two tests exercise two different implementations of the same guard. `Drupal.theme.verticalTab` in
`core/misc/vertical-tabs.js` and the override in `core/themes/default_admin/js/vertical-tabs.js` each contain their own
`settings.childErrorIndicator?.length` check. On a Stark page only the core function runs; on a Default Admin page only the
override runs. Deleting either test would leave one of the two guards uncovered.

**Status.** Intentionally retained with justification.

---

### R27-NIT-02

**Original concern.** The JSDoc for `Drupal.theme.verticalTab` marks `settings.childErrorIndicator` as required while
`Drupal.verticalTab` marks it optional.

**Exact correction.** `@param {jQuery} [settings.childErrorIndicator]` in `core/misc/vertical-tabs.js`. The Default Admin
override already had the optional form. The `?.` guard is unchanged in both files.

**Status.** Corrected.

---

### R27-NIT-03

**Original concern.** `.form-wrapper > .details__summary--accordion`, the accordion-item variant and the vertical-tabs item
variant add icon padding to every summary, with or without an error.

**Exact correction.** None. The declaration is retained.

**Justification.** The declaration reserves inline space for the error icon and for the required mark in the same summary
box. Removing it changes the inline content box of every accordion and vertical-tab summary, including groups without
errors. The review's own instruction is not to change approved visual alignment just because the space exists on non-error
groups, and this session has no browser to show that no wrapping or alignment change follows.

**Status.** Intentionally retained. Needs a visual pass with computed inline sizes before any change.

---

### R27-NIT-04

**Original concern.** `.details.error` is styled twice in `details.pcss.css`: inside `.details` near the top and again at the
end of the file.

**Exact correction.** Removed the earlier block (`&.error { border: 1px solid var(--admin-color-error); }`). The later
`.details.error` block already sets `border-color` and is the last matching declaration.

**Why this is provably equivalent.** Both selectors compile to `.details.error`, the same specificity. The later block sets
`border-color`, so the earlier colour is always discarded. The earlier block's only surviving longhands are `border-width:
1px` and `border-style: solid`; the base `.details` rule already sets `border: var(--details-border-size) solid …`, and
`--details-border-size` is `1px`. No other rule can win between them for the same element.

**Evidence.** `details.css` lost 4 lines in the build; `node scripts/css/postcss-build.js --check` passes.

**Status.** Corrected by cascade proof. Computed-style confirmation is blocked (no browser).

---

### R27-NIT-05

**Original concern.** The proposed resolution says "(child error)"; the code and the "User interface changes" section say
"(contains error)".

**Exact correction.** The drafts in this package, and the change record draft, use `(contains error)` consistently. The
upstream issue summary is **not** edited: the task says not to modify issue or MR metadata automatically.

**Status.** Corrected in the drafts. The upstream wording stays the owner's decision.

---

### R27-CR-01

**Original concern.** The change record code sample uses `settings.childErrorIndicator.length`; the MR uses `?.length`.

**Exact correction.** [CHANGE-RECORD-DRAFT.md](CHANGE-RECORD-DRAFT.md) shows the optional-chaining form and explains what
happens when the setting is absent.

**Status.** Corrected in the draft. Not published.

---

### R27-CR-02

**Original concern.** The change record does not mention the new `child_error_count` template variable.

**Exact correction.** The draft documents the variable, where it is calculated
(`FormPreprocess::preprocessDetails()`), what it counts, and that it is available to every theme.

**Status.** Corrected in the draft. Not published.

---

### R27-CR-03

**Original concern.** The change record does not say that themes overriding `details.html.twig` must print the indicator, and
the Umami and Starterkit templates in core did not.

**Exact correction.** Both core templates now render the indicator with the space inside the span:
`core/profiles/demo_umami/themes/umami/templates/classy/form/details.html.twig` and
`core/themes/starterkit_theme/templates/form/details.html.twig`. The change record draft states the requirement for existing
contributed and custom theme overrides.

**Verification.** Starterkit is covered by the kernel test. **Umami is not**: its template ships in the `demo_umami` profile,
and a kernel test cannot activate a theme from a profile that is not installed, so any kernel test silently falls back to
Stark. That fallback was detected by a theme-identification assertion, and Umami was removed from the kernel matrix rather
than left as a false pass.

**Remaining uncertainty.** Umami needs a functional test with the demo_umami profile (CI) or a manual check. Both templates
use the plain `visually-hidden` class, which core's global `base` library provides, so no Default Admin CSS is required.

**Status.** Corrected; Starterkit verified, Umami unverified.

---

### R27-X-01

**Original concern (found during this work).** Core main, before this MR, already contains two `::after` rules for a details
summary that can never generate a box:
`[open] > .details__summary--vertical-tabs-item:not(:focus, :active)::after` in `vertical-tabs.pcss.css` and the
accordion-item equivalent in `details.pcss.css`. Both were introduced by commit `448cc516b3`.

**Disposition.** Out of scope. They are not part of this MR and are not touched. Recorded so the reviewer's observation is
complete and so a follow-up can remove them together with their generated CSS.

---

### R27-X-02

**Original concern (found during this work).** A details element with no title renders no `<summary>`, so it has no
accessible name for its disclosure control.

**Disposition.** Pre-existing and out of scope. The fallback title that R27-03 removes did give it a name, but only after
validation failed, and at the cost of changing every theme's output. A separate issue should decide how an untitled group is
named. Recorded, not fixed.

---

### R27-X-03

**Original concern (found during this work).** A title of `"0"` renders no summary at all, because Twig treats the string
`"0"` as empty in `{% if title %}`.

**Disposition.** Pre-existing and out of scope. The correction restores that behaviour instead of replacing the title with
`Details`. Recorded, not fixed.

---

### R27-X-04

**Original concern.** The November 17 evaluation reported six light-mode hover text contrast measurements near `4.17:1`,
with attribution unresolved.

**What was measured on 2026-11-29.** The registered pair was run in a browser. The six `4.17:1` rows reproduce exactly:
accordion and narrow-tab summaries, in light and in forced colours, on **both** Before and After. The foreground is
`#015efe` on `#d9e7ff`. `#015efe` is `--admin-color-primary`, not the error colour (`#cc3d3d`), and this change never sets
that variable.

A control measured a summary **without** an error on the same page: `4.79:1` (`#1256e7` on `#d9e7ff`), also identical on
both sides. The difference between the two is which Default Admin rule wins: `.details__summary:hover` sets
`--admin-color-primary-hover` (`#1256e7`), and `[open] .details__summary--accordion` sets `--admin-color-primary`
(`#015efe`) later in `details.pcss.css`. The control did not confirm that reading, so the exact rule selection is still
open.

**Attribution.** Not introduced, and not corrected, by the November 27 work: the values are identical before and after, and
the failing colour is a pre-existing theme variable. It is an existing Default Admin hover contrast problem that the change
makes easier to reach, because a group that contains an error opens automatically and is then hovered.

**Disposition.** Not fixed in this MR. It is not a regression from the correction, and changing the theme's primary or hover
background colours is a design decision. File it separately, with the numbers above, against the Default Admin colour
follow-ups ([#3625458](https://www.drupal.org/project/drupal/issues/3625458),
[#3631335](https://www.drupal.org/project/drupal/issues/3631335)).

**Also observed.** Dark-mode rest state on a marked summary measures `3.30:1` (`#d67a7a`), on both sides. That is the same
dark-mode error contrast tracked in #3625458, not a new regression.

## What is different in the produced tree

Files changed by the corrective interdiff (20 files, 408 insertions, 57 deletions):

- `core/lib/Drupal/Core/Form/FormPreprocess.php`
- `core/lib/Drupal/Core/Render/Element/Details.php`
- `core/misc/vertical-tabs.js`
- `core/modules/system/templates/details.html.twig`
- `core/profiles/demo_umami/tests/src/FunctionalJavascript/MultipleRequestsPerformanceTestAssertions/umamiNodeAddEditor.yml`
- `core/profiles/demo_umami/themes/umami/templates/classy/form/details.html.twig`
- `core/tests/Drupal/FunctionalJavascriptTests/Core/Form/FormGroupingElementsTest.php`
- `core/tests/Drupal/KernelTests/Core/Render/Element/DetailsIndicatorTemplateTest.php` (new)
- `core/tests/Drupal/Tests/Core/Render/Element/DetailsTest.php`
- `core/themes/default_admin/css/_variables/variables-components.css`
- `core/themes/default_admin/css/_variables/variables-components.pcss.css`
- `core/themes/default_admin/css/components/details.css`
- `core/themes/default_admin/css/components/details.pcss.css`
- `core/themes/default_admin/css/components/vertical-tabs.css`
- `core/themes/default_admin/css/components/vertical-tabs.pcss.css`
- `core/themes/default_admin/src/Hook/PreprocessHooks.php`
- `core/themes/default_admin/templates/form/details.html.twig`
- `core/themes/default_admin/templates/navigation/details--vertical-tabs.html.twig`
- `core/themes/default_admin/tests/src/FunctionalJavascript/FormGroupingElementsTest.php`
- `core/themes/starterkit_theme/templates/form/details.html.twig`

No Lab fixture patch is included: both historical fixture changes are already inside the MR, and applying them again would
conflict (verified: base + each fixture patch produces exactly the MR blob for both `form_test` forms).

## Manual VoiceOver and NVDA instructions

Default Admin, vertical tabs page, after submitting an invalid value:

1. Start VoiceOver (macOS, `Cmd+F5`) or NVDA (Windows, `Ctrl+Alt+N`).
2. Navigate by form controls to the vertical tab list. Each tab is a link.
3. Listen to the name of the tab that contains the error. Expected: "Second group element (contains error)", with the
   title and the parenthesis separated by one word space.
4. Confirm a tab without errors is announced with its title only.
5. Activate the errored tab, Tab into the group, and confirm the invalid field's message is announced once.
6. In a standard details section, confirm the summary is announced as "Meta (contains error), collapsed/expanded".
7. In forced-colours mode, confirm the same names and that errors are still identifiable without colour.

These are instructions only. No screen reader was run in this session.
