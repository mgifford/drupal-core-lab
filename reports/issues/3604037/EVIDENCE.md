# Evidence: issue 3604037 (Indicate that grouping elements have child element errors)

Status: **DRAFT.** The November 27 correction was built and checked with tests that need no database, code checks and a CSS
build. No DDEV environment was created in this session, so browser, FunctionalJavascript, performance and manual evidence
is missing. Historical runs below do not verify the current candidate.

## Identity of the November 27 candidate

| Item | Value |
|---|---|
| Issue | [#3604037](https://www.drupal.org/project/drupal/issues/3604037) |
| Reviewed MR | !17947, tip `18339ce7ded3f27c42f69a895090da06f82334ac` |
| Reviewed MR tree | `2909b874376103458c0821041ed5499df37d9019` |
| Core merge base (verified) | `1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833` |
| Candidate commit | `c3ff0043cf8465cdd526911e7760877015492370` |
| Candidate tree | `e15075bea046f9e38dccce0df24749a0bcac6290` |
| Local branch | `review/3604037-nov27-fixes` (worktree `envs/3604037-review`) |
| MR reconstruction patch | `branches/3604037-mr17947-18339ce7.patch`, SHA-256 `f02b49bcec5b81637c49addd1274e79bd2001670e3958719f884b7bc15366a7e` |
| Corrective interdiff (primary) | `branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch`, SHA-256 `232a78d7b7be91d7185d9bc0822cd123bdff111ee4acbf8824105bca72b232b1` |
| Standalone patch from the merge base | `branches/3604037-nov27-standalone-vs-1196ce0d.patch`, SHA-256 `3130e0792741dae7fe4bf847264ca279f643412ca2997cc2dc32de1025ec4413` |
| Fixture patches applied | none: both historical fixture patches are already in the MR |

The merge base was verified, not assumed: `1196ce0d2ef` is a direct parent of the reviewed merge commit, so the reviewed MR
tree is exactly `1196ce0d2ef` plus the MR patch.

### Tree identity checks (isolated Git indexes, no site touched)

| Stack | Result | Expected | Verdict |
|---|---|---|---|
| `1196ce0d2ef` + MR reconstruction patch | `2909b874376103458c0821041ed5499df37d9019` | reviewed MR tree | MATCH |
| `1196ce0d2ef` + standalone patch | `e15075bea046f9e38dccce0df24749a0bcac6290` | candidate tree | MATCH |
| `18339ce7de` + corrective interdiff | `e15075bea046f9e38dccce0df24749a0bcac6290` | candidate tree | MATCH |

`git diff --check 18339ce7de..c3ff0043cf` reports no whitespace errors. The interdiff applies cleanly to the reviewed MR.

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

- Every browser check: the four vertical tab combinations, light, dark, forced colours and RTL. No site exists for this
  variant.
- Browser-computed accessible names, and the whole manual keyboard pass.
- `FormGroupingElementsTest` (Core and Default Admin), `NodeEditFormTest` and `ElementsVerticalTabsTest`. The new JavaScript
  assertions in those files were written but not executed.
- The Umami performance measurement on the corrected tree.
- Real VoiceOver, NVDA or JAWS testing; real Windows High Contrast testing.
- Firefox and WebKit.
- 480 px and 320 px layouts, real zoom, and the Farsi locale.
- Whether removing the summary icon padding would change alignment (deliberately not changed).
- The value of `data-child-error-count` beyond the unit test's synthetic case; `NodeEditFormTest`'s `3` assertion was not
  run.

No evidence here is ready to post until a person reviews it.
