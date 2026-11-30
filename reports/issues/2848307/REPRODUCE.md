# Reproduce #2848307

Issue: https://www.drupal.org/project/drupal/issues/2848307
Current comparison: **`2848307-mr17981`**. Historical comparison: `2848307-latest` (kept for the
2026-11-26 evidence; see the bottom of this page).

## Current pair: `2848307-mr17981`

Registered in the root `tools/compare/variants.json`.

    node scripts/doctor.mjs 2848307-mr17981
    node tools/compare/setup.mjs 2848307-mr17981
    node scripts/lab-env.mjs start 2848307-mr17981 --browser

- Before `baseline-2848307-mr17981`: core `7208feae113a1a3d06e6385772efadb8a90a4a39` plus
  [the test-only fixture](branches/2848307-tests-only.patch).
- After `issue-2848307-mr17981`: the same core plus
  [the exact MR !17981 diff](branches/2848307-mr17981.patch) (head `6b32368ac0db`).
- Recipe `repro_2848307` installs `inline_form_errors` and `form_test`; `testExtensions` is on so the
  test module can be installed.

The Before fixture and the After patch both carry the same `form_test` routes. Do not apply the
test-only fixture to After as well: the MR diff already contains those files, and applying both fails.

## Pages to try

1. `/admin/modules/uninstall`, submit **Uninstall** with nothing selected.
2. `/form-test/table-error/table`, submit.
3. `/form-test/table-error/tableselect-checkboxes`, submit.
4. `/form-test/table-error/tableselect-radios`, submit.
5. `/form-test/table-error/table-tableselect`, submit.
6. `/form-test/table-error/child-error`, submit.
7. `/form-test/table-error/details-table`, submit (the details owns the error; the table must not
   repeat it).
8. `/form-test/table-error/no-ife`, submit (inline errors disabled).
9. `/form-test/table-error/no-error` (an ordinary data table; it must not be wrapped).

## Tests

In the After environment:

    cd envs/issue-2848307-mr17981
    ddev phpunit core/modules/inline_form_errors/tests/src
    ddev phpunit core/modules/system/tests/src/Functional/Module/UninstallTest.php
    ddev phpunit core/modules/system/tests/src/Functional/Form/ElementsTableSelectTest.php
    ddev phpunit core/modules/system/tests/src/FunctionalJavascript/Form/ElementsTableSelectTest.php
    ddev phpunit core/modules/system/tests/src/FunctionalJavascript/ModuleUninstallFilterTest.php

The same test files exist on Before (fixture only); the new tests and the uninstall assertions are
expected to fail there.

Lint:

    node scripts/lint.mjs 2848307-mr17981

## Weakness fixtures (Lab-only, not in the variant)

The two suspected defects are exercised by a Lab-only module that the variant does not list, so a
plain rebuild does not include it. Apply it to both checkouts after setup:

    P="$PWD/reports/issues/2848307/branches/2848307-lab-weakness-fixture.patch"
    git -C envs/baseline-2848307-mr17981 apply "$P"
    git -C envs/issue-2848307-mr17981 apply "$P"
    cd envs/issue-2848307-mr17981
    ddev exec php core/scripts/dr en lab_2848307_fixture -y
    ddev exec php core/scripts/dr cr
    cd ../baseline-2848307-mr17981
    ddev exec php core/scripts/dr en lab_2848307_fixture -y
    ddev exec php core/scripts/dr cr

Then probe both sides:

    node tools/playwright/probe-2848307-weaknesses.mjs 2848307-mr17981
    node tools/playwright/probe-2848307-weaknesses.mjs 2848307-mr17981 --before

Results go to `reports/issues/2848307/lab/<stamp>-weaknesses/`. The four routes are
`/lab-2848307/child-own-error-same`, `-different`, `/lab-2848307/nested-container` and
`/lab-2848307/nested-container-tree`.

## Rendered evidence

    node tools/playwright/evaluate-2848307.mjs 2848307-mr17981

Writes `reports/issues/2848307/lab/<stamp>/` with `results.json`, `SUMMARY.md` and light/dark/forced
colours screenshots. The Guidepup virtual screen reader is synthetic; no real VoiceOver or NVDA run is
made by this script.

## Patches

| File | Applies to | Purpose |
|---|---|---|
| `branches/2848307-updated-full.patch` | `d559a2ede5` | **Current stack**: MR + B + A + the fixtures moved into `form_test` (`f2331154…`). |
| `branches/2848307-fixtures-interdiff.patch` | MR + B + A tree on `d559a2ed` | Only the fixture move (`b574e05c…`). |
| `branches/2848307-mr17981.patch` | `7208feae113` | The exact MR !17981 diff, saved unmodified (`a4c7c991…`). Previous base. |
| `branches/2848307-tests-only.patch` | `0387fb94` and `7208feae` | Fixture only, for the Before side (`d7dc0f08…`). |
| `branches/2848307-table-inline-errors.patch` | `0387fb94` | Historical consolidated patch (`76eb82ba…`); same tree as the MR change commit. |
| `branches/2848307-interdiff-experimental-to-consolidated.patch` | experimental patch tree | Historical only; **not** an interdiff from !16355 or against !17981. |

Check the equivalence without building anything (uses a temporary index, changes no checkout):

    export GIT_INDEX_FILE="$PWD/.lab-cache/tmp/idx"
    git -C envs/core.git read-tree 0387fb948f786bc344a5cc54aa0d98b8f552e378
    git -C envs/core.git apply --cached "$PWD/reports/issues/2848307/branches/2848307-table-inline-errors.patch"
    git -C envs/core.git write-tree

The result is `8c37c5865ffd147c31e5435ef8648d22a0d98609`, the tree of `f0189f2c5896`.

## Historical reproduction: `2848307-latest` (2026-11-26)

Kept in [variants.json](variants.json) and in the report, not in the root variants file.

- Before `baseline-2848307`: core `0387fb94` + test-only fixture.
- After `issue-2848307`: core `0387fb94` + the consolidated patch.
- Results: [EVIDENCE.md](EVIDENCE.md#historical-results-2026-11-26).

Its environments no longer exist, and `~/drupal-2848307-review` was removed; both are rebuilt by
`node tools/compare/setup.mjs 2848307-latest` after adding that variant to the root file, or by
applying the two patches to a worktree of `envs/core.git` at `0387fb94`.
