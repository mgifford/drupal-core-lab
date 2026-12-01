# Evidence: issue 3604037 (Indicate that grouping elements have child element errors)

Status: **DRAFT.** The November 27 correction was verified with database-free tests, code checks, a CSS build, a browser
evaluation of the four vertical tab states, and Functional and FunctionalJavascript tests. The Umami performance test,
narrow and RTL browser runs, real screen readers and real Windows High Contrast are still missing. Historical runs below do
not verify the current candidate.

## Identity of the November 27 candidate

| Item | Value |
|---|---|
| Issue | [#3604037](https://www.drupal.org/project/drupal/issues/3604037) |
| Reviewed MR | !17947, tip `18339ce7ded3f27c42f69a895090da06f82334ac` |
| Reviewed MR tree | `2909b874376103458c0821041ed5499df37d9019` |
| Core merge base (verified) | `1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833` |
| Candidate commit | `39cde2b11cb7b662b9effe19cff9869608963ee5` |
| Candidate tree | `abd8943c92f84bd1373cdd50048e281c24e2dde7` |
| Local branch | `review/3604037-nov27-fixes` (worktree `envs/3604037-review`) |
| MR reconstruction patch | `branches/3604037-mr17947-18339ce7.patch`, SHA-256 `f02b49bcec5b81637c49addd1274e79bd2001670e3958719f884b7bc15366a7e` |
| Corrective interdiff (primary) | `branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch`, SHA-256 `54279c8a603162a9f9ce472c77fa28c5f60155f7e307ebe947a5203f0eb6f67e` |
| Standalone patch from the merge base | `branches/3604037-nov27-standalone-vs-1196ce0d.patch`, SHA-256 `e39ad04046a82247bac13309f08f747bd0e432f9eb7e26440f464d819bd5f1a3` |
| Fixture patches applied | none: both historical fixture patches are already in the MR |

The merge base was verified, not assumed: `1196ce0d2ef` is a direct parent of the reviewed merge commit, so the reviewed MR
tree is exactly `1196ce0d2ef` plus the MR patch.

### Tree identity checks (isolated Git indexes, no site touched)

| Stack | Result | Expected | Verdict |
|---|---|---|---|
| `1196ce0d2ef` + MR reconstruction patch | `2909b874376103458c0821041ed5499df37d9019` | reviewed MR tree | MATCH |
| `1196ce0d2ef` + standalone patch | `abd8943c92f84bd1373cdd50048e281c24e2dde7` | candidate tree | MATCH |
| `18339ce7de` + corrective interdiff | `abd8943c92f84bd1373cdd50048e281c24e2dde7` | candidate tree | MATCH |

`git diff --check 18339ce7de..39cde2b1` reports no whitespace errors. The interdiff applies cleanly to the reviewed MR.

### Fixture equivalence

| Fixture patch | Applies to `1196ce0d2ef` | Blob it produces | MR blob | Verdict |
|---|---|---|---|---|
| `support-fixture-two-required-fields.patch` | Yes | `4dbc8e950a23e99c66faf6f1e9408fd14ebc3c59` | `4dbc8e950a23e99c66faf6f1e9408fd14ebc3c59` | Already in the MR |
| `support-fixture-multiple-vertical-tab-errors.patch` | Yes | `957cc3fdc5b1c5d38e1575e422414a551ade8f46` | `957cc3fdc5b1c5d38e1575e422414a551ade8f46` | Already in the MR |

Both patch files themselves apply cleanly to `1196ce0d2ef`, but the MR already carries those exact changes. Applying them a
second time to a tree that already contains them is therefore not part of the Before or After stack. This is the reason the
historical stacks looked different: the original MR supplied part of the fixtures itself.

## What was run

| Check | Command | Result |
|---|---|---|
| Details unit test, corrected | `php vendor/bin/phpunit -c core core/tests/Drupal/Tests/Core/Render/Element/DetailsTest.php` | 8 tests, 24 assertions, pass |
| Details unit test, reviewed MR | same, production files reset to `18339ce7de` | 8 tests, 24 assertions, **3 failures** |
| Template kernel test, corrected | `SIMPLETEST_DB=sqlite://localhost/… php vendor/bin/phpunit -c core …/DetailsIndicatorTemplateTest.php` | 7 tests, 41 assertions, pass |
| Template kernel test, reviewed MR | same | 7 tests, 33 assertions, **7 failures** |
| PHPCS | `vendor/bin/phpcs --standard=core/phpcs.xml.dist` on 7 changed PHP files | pass, exit 0 |
| Stylelint | 3 changed `.pcss.css` files | pass, exit 0 |
| ESLint | 2 changed JS files | pass, exit 0 (pre-existing jQuery warnings only) |
| CSS build | `node scripts/css/postcss-build.js --file …` | only the 3 generated counterparts changed |
| CSS check, whole of core | `node scripts/css/postcss-build.js --check` | pass, exit 0, nothing stale |
| Evaluator syntax | `node --check tools/playwright/evaluate-3604037.mjs` | pass |

Logs: [phpunit/2026-11-27-nov27-*](phpunit/), [lint/2026-11-27-3604037-review-fixes.md](lint/2026-11-27-3604037-review-fixes.md).

Environment for all of the above: macOS host, PHP 8.5.9, Node 22.23.5, PHPUnit 12.5.44, SQLite via `pdo_sqlite`. `vendor/`
and `core/node_modules/` are hard-linked from `envs/issue-3534229-3637246`; nothing was reinstalled and no DDEV project was
started. The kernel tests need `#[RunTestsInSeparateProcesses]`, which the new test declares.

### Why the kernel test covers three themes, not four

Umami's `details.html.twig` ships in the `demo_umami` profile. `KernelTestBase` cannot activate a theme that belongs to a
profile other than the installed one: `ThemeInitialization::getActiveThemeByName()` silently returns the `core` theme, and
`ExtensionDiscovery` does not list the profile theme. The kernel test therefore asserts, per theme, that the theme's own
template was used (core's template has no `.details-wrapper`, the three overriding templates do). That assertion caught a
false pass in the first draft, where Umami was silently rendering with Stark. Umami was removed from the matrix rather than
left as a false pass; it needs a functional test with the `demo_umami` profile.

## November 29 browser and functional verification

The registered pair was built on core `1196ce0d2ef` — Before is the reviewed MR, After is the same MR plus the corrective
interdiff. Details and limitations: [VERIFICATION-2026-11-29.md](VERIFICATION-2026-11-29.md).

| Check | Result |
|---|---|
| Four vertical tab states (active x contains errors), light, dark, forced light, forced dark | captured; 0 run errors; `playwright/2026-11-29T11-54-53-802Z-evaluate/` |
| Active tab border | Before `#d4d4d8` / `#43454a`; After `#8e929c` / `#999` (the input border colour) |
| Error tab name | Before `Second group element(contains error)`; After `Second group element (contains error)` |
| Details, tabs, accordion and narrow layouts in four colour modes | 0 measurement errors; `playwright/2026-11-29T12-34-19-642Z-evaluate/` |
| Hover contrast, marked versus unmarked summary | identical before and after; 4.17:1 against 4.79:1; `hover-contrast/2026-11-29T14-10-58-418Z/` |
| Core `FormGroupingElementsTest::testVerticalTabValidationVisibility` | After pass (10 assertions); reviewed MR fails on the missing space |
| Core `FormGroupingElementsTest::testVerticalTabErrorGroupsAreIndependent` (new) | After pass (10 assertions) |
| Default Admin `FormGroupingElementsTest::testVerticalTabsIndicateTabChildErrors` | After pass (11 assertions); reviewed MR fails |
| `NodeEditFormTest` | After pass, 4 tests, 112 assertions |
| `ElementsVerticalTabsTest` | After pass, 3 tests, 23 assertions |

The Before-side failures were produced by copying the After test files into the Before checkout, running the two methods,
then restoring those files from the reviewed MR commit; the Before checkout then held exactly the MR's 18 modified and 2
added files and nothing else.

## Performance baseline

`umamiNodeAddEditor.yml` now says `StylesheetBytes: 931549`, the value measured in pipeline 1068160 for the reviewed MR.
The tolerance is `min(bytes * 0.2, 2000)`, so ±2000.

The only stylesheet files this correction changes are three Default Admin files. Their generated sizes change by +6,
−260 and +16 bytes against the reviewed MR, so the corrected tree should measure 238 bytes less than `931549`. That is
well inside the tolerance.

This is **not** a measurement of the corrected tree. The Umami performance test needs APCu, a site and a browser. Re-confirm
in CI, for example with `PERF_TEST_UPDATE=1` on the corrected branch.

## Historical evidence (not evidence for the current candidate)

| Env | Directory | Core commit | MR / patches |
|---|---|---|---|
| Baseline | `envs/baseline-3604037-latest` | `8cd44d484e3c` (2026-10-01) | upstream `main` |
| Patched | `envs/issue-3604037-latest` | `8cd44d484e3c` (2026-10-01) | MR !17078, tip `e8b2e166be8` |
| November 17 pair | (deleted) | `29b0a0b2256e` | Lab port of !17078 at `c3c52b00` |

The November 17 evaluation is [here](playwright/2026-11-17T23-46-32-155Z-evaluate/SUMMARY.md). It reported six light-mode
hover text contrast measurements at 4.17:1. That number is retained as-is; the November 27 static attribution is in
[REVIEW-2026-11-27-RESPONSE.md](REVIEW-2026-11-27-RESPONSE.md#r27-x-04).

Historical measurements, screenshots, test logs and lint results are linked from [SUMMARY.md](SUMMARY.md) and
[EVALUATION-2026-10-01.md](EVALUATION-2026-10-01.md). They describe older core and patch revisions.

## Not verified for the current candidate

- The whole manual keyboard pass, and browser-computed accessible names read with a screen reader.
- The complete `FormGroupingElementsTest` file in one pass: one earlier attempt hit a Selenium `InvalidSessionID`.
- Narrow (480 px, 320 px) and `/fa/` right-to-left browser runs; the tab-state run used 1000x900 only.
- The Umami performance measurement on the corrected tree.
- Real VoiceOver, NVDA or JAWS testing; real Windows High Contrast testing.
- Firefox and WebKit.
- 480 px and 320 px layouts, real zoom, and the Farsi locale.
- Whether removing the summary icon padding would change alignment (deliberately not changed).
- The value of `data-child-error-count` beyond the unit test's synthetic case; `NodeEditFormTest`'s `3` assertion was not
  run.

No evidence here is ready to post until a person reviews it.
