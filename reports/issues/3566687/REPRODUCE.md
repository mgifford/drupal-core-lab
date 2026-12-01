# Reproduce #3566687: automatic table header scope (MR !14474)

Draft. Setup and evidence; the barrier/report status is in [SUMMARY.md](SUMMARY.md) and [EVIDENCE.md](EVIDENCE.md).
Re-verify after any core or MR move before reusing a result.

## Identity

| | |
|---|---|
| Pinned variant | `3566687-pinned` |
| Latest variant | `3566687-latest` (registered; pinned commit is current main at fetch time, so it was not built separately) |
| Before environment | `baseline-3566687` |
| After environment | `issue-3566687` |
| Core | `bd6c80ae0bed8acf4208883b54615071b1387ff3` (2026-11-26) on both sides |
| Recipe | `recipes/repro_3566687` |
| Before patches (order) | 1. `reports/issues/3566687/branches/3566687-fixture.patch` (sha256 `9de46f1b9b418df1`, 16,448 bytes) |
| After patches (order) | 1. fixture (same file) 2. `reports/issues/3566687/branches/3566687-scope-fix.patch` (sha256 `84619985a58dc7a4`, 16,376 bytes) |
| Fixture module | test-support `core/modules/system/tests/modules/table_scope_fixture`, enabled by the recipe; same on both sides, not code under test |
| Pages | `/repro-3566687` (public fixture, 19 tables), `/admin/structure/types`, `/admin/people`, `/admin/content`, `/admin/modules` |
| Test extensions | `"testExtensions": true` in the variant, so the test module can be installed |

The MR patch is `git diff e010767481e3..3f333cb183de` from the issue fork, byte-for-byte the MR's own change
(`branches/mr-14474-head.diff`, sha256 `de6e4311`, is the GitLab `.diff` captured on 2026-11-27). It is not
rebased. The two files the MR edits and the two `#header`/row code paths exist unchanged between `e0107674`
and `bd6c80ae0b`, which is why it applies cleanly to the pinned commit.

## Build

Run from the Lab repository root. Docker and DDEV must be available, and no other Lab session may be building
(the script refuses a second concurrent setup):

```bash
node tools/compare/setup.mjs 3566687-pinned --check-patches
node tools/compare/setup.mjs 3566687-pinned
node scripts/lab-env.mjs start 3566687-pinned
```

`--check-patches` must print "applies cleanly" for the fixture on both sides and for the MR patch on After.
Open https://drupal-compare.ddev.site (or http://localhost:8100), log in both frames as `admin` / `admin`.

If the pair was already built and only the recipe or patches changed, re-run `setup.mjs 3566687-pinned`; it is
resumable. A concurrent Lab session on another issue produces "Another setup is already running" or a DDEV
router error: wait for it, do not start a second build.

## What to look at

1. **`/repro-3566687`** in both sides. It holds 19 tables built with `#type => 'table'` (plus a
   tableselect/tabledrag form), each with a caption and a stable `id="t-<case>"`. The cases are the same as
   `fixtures/standalone/*.html`; open those first if the sites are not running.
   - Open the page source and compare `th` cells: Before has no automatic scope; After adds `scope="col"` to
     every unscoped `#header` cell and `scope="row"` to every unscoped `#header => TRUE` cell in
     `#rows`/`#footer`.
   - Look specifically at `#t-all-header-row` ("Fruit totals"/"See below"), `#t-full-width-section` ("Fruit")
     and `#t-offset-row-header`. The MR adds `scope="row"` to all of them; the proposed boundary does not.
2. **`/admin/structure/types`** and **`/admin/structure/taxonomy`** (entity list builders): header cells are
   `th` with no `scope` before and with `scope="col"` after.
3. **`/admin/people`** and **`/admin/content`** (Views): already `scope="col"` before; unchanged after.
4. **`/admin/modules`**, **`/admin/people/permissions`**, **`/admin/structure/block`**: form tables with
   `thead` `th` and no body `th`; only the column rule applies.

Expected Before: no automatic scope. Expected After: the attributes described above; explicit `scope`,
`headers` and `id` values unchanged; no `td` gets a scope.

## Capture the rendered HTML and platform roles

The public fixture page needs no login:

```bash
curl -k https://repro-baseline-3566687.ddev.site/repro-3566687 -o reports/issues/3566687/drupal/baseline-repro-3566687.html
curl -k https://repro-issue-3566687.ddev.site/repro-3566687 -o reports/issues/3566687/drupal/after-repro-3566687.html
node reports/issues/3566687/fixtures/measure-drupal.mjs --url=https://repro-baseline-3566687.ddev.site/repro-3566687 --edition=baseline
node reports/issues/3566687/fixtures/measure-drupal.mjs --url=https://repro-issue-3566687.ddev.site/repro-3566687 --edition=after
```

For the authenticated admin pages, `ddev drupal login` prints a one-time reset URL. Append `/login` to log in
directly; without it the URL opens the "Set password" form. Keep the cookie jar in a temporary file:

```bash
cd envs/baseline-3566687
LINK=$(ddev drupal login | grep -o 'https://[^[:space:]]*' | head -1)
curl -k -L -c /tmp/jar -b /tmp/jar "${LINK}/login" -o /dev/null
curl -k -b /tmp/jar https://repro-baseline-3566687.ddev.site/admin/people -o reports/issues/3566687/drupal/baseline-admin-people.html
```

Repeat for After with its own link and host. Delete `/tmp/jar` afterwards; no credentials are stored in the
repository.

The standalone fixture needs no Drupal at all:

```bash
node reports/issues/3566687/fixtures/standalone/build.mjs
node reports/issues/3566687/fixtures/standalone/measure-chromium.mjs
node reports/issues/3566687/fixtures/standalone/measure-chromium.mjs --chrome
node reports/issues/3566687/fixtures/standalone/measure-firefox.mjs
node reports/issues/3566687/fixtures/standalone/scan-axe.mjs
node reports/issues/3566687/fixtures/standalone/report.mjs
```

`measure-firefox.mjs` drives the real Firefox application through Marionette with
`MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1` and its content sandbox disabled (the harness sandbox forbids
`sandbox_init()`). Those are test-harness settings; the accessibility mapping is Firefox's.

## Kernel tests

The render element is tested without a site. Host PHP 8.5 works if `vendor/` exists in the checkout:

```bash
cd envs/issue-3566687
cp core/phpunit.xml.dist core/phpunit.xml
mkdir -p sites/default/files sites/simpletest/browser_output
SIMPLETEST_DB='sqlite://localhost/sites/default/files/db.sqlite' SIMPLETEST_BASE_URL='http://localhost' php -d memory_limit=-1 vendor/bin/phpunit -c core core/tests/Drupal/KernelTests/Core/Render/Element/TableTest.php
```

To see the new assertions fail on pristine core, copy the After `TableTest.php` into
`envs/baseline-3566687/core/tests/Drupal/KernelTests/Core/Render/Element/`, run the same command there, then
`git checkout --` the file and confirm `git status` is clean. The proposed structural test lives in
`tests-proposal/core/tests/Drupal/KernelTests/Core/Render/Element/TableScopeTest.php`; copy it into a checkout,
run it, and remove it again.

## Evaluate alternatives C and D without a third stack

`3566687-col-only` and `3566687-narrow-row` reuse the After environment and replace its patch stack. Their
patches apply to the same core and are listed in `variants.json`. The setup script stops on a patch-list
mismatch; refresh deliberately, then restore the MR stack afterwards:

```bash
node tools/compare/setup.mjs 3566687-col-only --refresh-patches
node tools/compare/setup.mjs 3566687-col-only --check-patches
node tools/compare/setup.mjs 3566687-narrow-row --refresh-patches
node tools/compare/setup.mjs 3566687-pinned --refresh-patches
```

A run recorded before a switch describes the patch stack that was on disk then; `scripts/coverage.mjs` marks
it stale when the variant's patch hash changes. The browser evidence for C and D in `BROWSER-MATRIX.md` comes
from the standalone fixture, which does not depend on the site at all.

## Re-pin after a core or MR move

1. `node scripts/issue-status.mjs 3566687` - is the MR head newer than the tested patch?
2. If the MR moved: `node scripts/new-issue.mjs 3566687 --branch 3566687-scope-fix --refresh`, then
   `setup.mjs 3566687-pinned --refresh-patches`; rerun the tests and the captures; runs recorded against the old
   hash are stale.
3. If core moved and the patch still applies: set `core.commit` on `3566687-pinned` to the new commit, rebuild,
   and keep the old evidence with its own commit in `EVIDENCE.md`.
4. Do not silently change the MR patch. A change to a file under `branches/` needs
   `node scripts/patch-change.mjs record`.
