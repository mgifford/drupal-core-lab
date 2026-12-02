# Reproduce these results

Shared by all four issue reports. One baseline environment, sequential candidates — not four
Drupal installations.

## 1. Environment

`envs/form-error-base` was created by cloning the pristine `envs/baseline-3083103`
(SQLite is file-backed, so the clone serves immediately) and renaming the DDEV project.

| | |
|---|---|
| Core | `0387fb948f7` (2026-11-25), Drupal 12.0-dev |
| PHP / PHPUnit | 8.5.7 / 12.5.44 |
| Theme | `default_admin` |
| Fixture | `3083103-fixture.patch` (v1) + `fixture/fixture-v2.patch` (this investigation) |
| Driver | Functional tests (Mink + Goutte). **No browser.** |

If the environment is gone, rebuild it:

```bash
cp -a envs/baseline-3083103 envs/form-error-base
rm -rf envs/form-error-base/.ddev/mutagen
# set name: form-error-base and performance_mode: none in envs/form-error-base/.ddev/config.yaml
cd envs/form-error-base
ddev start
git apply ../../reports/issues/3083103/branches/3083103-fixture.patch
git apply ../../reports/investigations/form-error-association/fixture/fixture-v2.patch
```

`ddev start` needs to write `~/.ddev/project_list.yaml`; outside the workspace sandbox this may
need approval.

## 2. Place the tests

The test files live in this directory under a core-shaped path:

```bash
cd envs/form-error-base
cp ../../reports/investigations/form-error-association/tests/core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php \
   core/modules/system/tests/src/Functional/Form/
cp ../../reports/investigations/form-error-association/tests/core/modules/inline_form_errors/tests/src/Unit/FormErrorHandlerIdSourceTest.php \
   core/modules/inline_form_errors/tests/src/Unit/
```

## 3. Run one scenario

Use `ddev phpunit` (it sources `core/.env` for `SIMPLETEST_BASE_URL`). A bare
`vendor/bin/phpunit` fails with "You must provide a SIMPLETEST_BASE_URL environment variable".

```bash
ddev phpunit core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php --filter=testTextareaWidgetSummaryLink
ddev phpunit core/modules/inline_form_errors/tests/src/Unit/FormErrorHandlerIdSourceTest.php
```

`--filter` takes one name with `=`; a `|`-separated list is not passed through by `ddev`.

Run the whole contract (about four minutes, ten site installs):

```bash
ddev phpunit core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php
```

## 4. Apply a candidate, run, reverse

Each candidate was applied to the same checkout and then reverse-applied.

```bash
cd envs/form-error-base

# #3635418
git apply /tmp/mrdiffs/17698.diff
ddev phpunit core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php
git apply -R /tmp/mrdiffs/17698.diff

# #3557245
git apply /tmp/mrdiffs/16520.diff
ddev phpunit core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php
ddev phpunit core/modules/inline_form_errors/tests/src/Unit/FormErrorHandlerIdSourceTest.php
git apply -R /tmp/mrdiffs/16520.diff
```

Fetch the MR diffs with:

```bash
curl -sL -o /tmp/mrdiffs/17698.diff https://git.drupalcode.org/project/drupal/-/merge_requests/17698.diff
```

Exact heads and merge bases are in `EVIDENCE.json`.

## 5. #3589057: a lab port, not the MR

`!16017` does **not** apply to `0387fb948f7`. The port in
`patches/3589057-mr16017-ported-0387fb948f7.patch` resolves one conflict and restores the
`['value' => …]` wrapper around each summary item. Applying the raw MR with `git apply -3`
instead leaves every summary item as an empty `<li>`.

```bash
git apply ../../reports/investigations/form-error-association/patches/3589057-mr16017-ported-0387fb948f7.patch
ddev phpunit core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php
git apply -R ../../reports/investigations/form-error-association/patches/3589057-mr16017-ported-0387fb948f7.patch
```

## 6. The #3083103 recursion, bounded

```bash
git apply ../../reports/issues/3083103/branches/3083103-aria-error-association-main.patch
timeout 180 ddev phpunit core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php --filter=testGroupedFormCompletes
echo "exit=$?"   # 124 means it did not finish
git apply -R ../../reports/issues/3083103/branches/3083103-aria-error-association-main.patch
```

A memory limit on the CLI process does **not** stop it: the traversal runs in the web request.

## 7. Clean up

```bash
cd envs/form-error-base
git status --short        # should show only the two fixture patches
rm -f core/modules/system/tests/src/Functional/Form/FormErrorSummaryLinkTest.php \
      core/modules/inline_form_errors/tests/src/Unit/FormErrorHandlerIdSourceTest.php
ddev stop
```

The baseline must show only the fixture changes. If it shows anything else, a candidate was not
fully reversed and the next comparison is contaminated.
