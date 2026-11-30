# Evidence for #3566687: automatic table header scope

Draft, 2026-11-27. Evidence only; interpretation and recommendations are in [MR-ASSESSMENT.md](MR-ASSESSMENT.md),
standards in [STANDARDS.md](STANDARDS.md), browser detail in [BROWSER-MATRIX.md](BROWSER-MATRIX.md). Nothing here
was posted to drupal.org.

## Identity and revisions

| | |
|---|---|
| Issue | https://www.drupal.org/project/drupal/issues/3566687 - **Needs work (13)**, Normal, theme system, last changed 2026-10-21 |
| MR reviewed | !14474 `3566687-scope-fix` into `main`, head `3f333cb183de1d713f16f19681976e0f0b6521ac`, opened |
| MR diff captured | `branches/mr-14474-head.diff`, 16,318 bytes, sha256 `de6e4311`, fetched 2026-11-27 |
| Historical MRs | !14451 `branches/mr-14451.diff` (1,491 bytes), !14473 `branches/mr-14473.diff` (1,634,711 bytes) - both closed 2026-01-27, refs no longer on the remote, diffs saved |
| Core base for the Lab | `bd6c80ae0bed8acf4208883b54615071b1387ff3` (2026-11-26, current main at fetch) |
| Lab patch | `branches/3566687-scope-fix.patch` = git diff `e010767481e3` (2026-10-20 merge base)..`3f333cb1` |
| Patch application | `setup.mjs 3566687-pinned --check-patches`: fixture patch applies to both sides; MR patch applies after it |
| Test-support fixture | `branches/3566687-fixture.patch`, module `table_scope_fixture`, applied to **both** sides via `before.patches` and `after.patches`; not code under test |
| Local alternatives | `branches/3566687-col-only.patch` and `branches/3566687-narrow-row.patch`, both apply to `bd6c80ae0b`; not approved production code |

Review threads: the GitLab discussions API answered HTTP 401 to the read-only fetch, so the MR's review threads
were **not read**; the issue comments are the record used. Pipeline status could not be read for the same reason.

## What was run, and where the raw files are

| Run | Result | Raw output |
|---|---|---|
| Standalone fixture, 4 editions, Chromium 159.0.8154.6 | 146/146 intended roles in every edition; only the negative controls change | `browser/raw/chromium-*.json` |
| Standalone fixture, 4 editions, Google Chrome 157.0.8103.79 | same roles and changes as Chromium | `browser/raw/chrome-*.json` |
| Standalone fixture, 4 editions, Firefox 161.0 (real app, Gecko AX) | pristine: 144/146 (one ambiguous row); MR: 146/146; the same negative controls change | `browser/raw/firefox-all.json` |
| axe-core 4.14.0, Chromium + Firefox + WebKit, 4 editions | identical in every edition: 2 `empty-table-header`, `landmark-one-main`, `region`; `th-has-data-cells` incomplete | `browser/raw/axe-all.json` |
| Drupal-rendered fixture, **baseline** site, Chromium CDP | 153 cells / 19 tables; only explicit scopes (6 cells); roles match the standalone pristine edition for all normal cases | `browser/raw/drupal-baseline.json` |
| Drupal-rendered fixture, **After** site | rendered HTML captured: 72 scoped cells (`col` 50, `row` 20, plus the explicit `colgroup`/`rowgroup`); per-table scope counts match the standalone MR edition exactly | `drupal/after-repro-3566687.html` (platform AX roles **not** measured on After; see below) |
| Core `TableTest` (the MR's version) on After code, host PHP 8.5 | **OK (20 tests, 42 assertions)** | log: `/tmp` only, command below |
| Core `TableTest` (the MR's version) copied onto pristine baseline, host PHP | **11 failures** (20 tests, 24 assertions) - the new/updated assertions genuinely fail without the change; baseline file restored and verified unchanged | log: `/tmp` only |
| Proposed structural `TableScopeTest`, After code (MR) | 19/23 pass; **4 fail**: all-header row, full-width section, middle header cell, offset row header all wrongly get `scope="row"` | `tests-proposal/` |
| Proposed structural `TableScopeTest`, pristine baseline | 12/23 pass; 11 fail (no column scope, no row scope) | |
| Proposed structural `TableScopeTest`, narrow-row code (option D applied temporarily to the After checkout) | **OK (23 tests, 38 assertions)**; MR state restored byte-for-byte afterwards | |

Reproduce the kernel runs from a checkout with `vendor/` and host PHP:

```bash
cd envs/issue-3566687
cp core/phpunit.xml.dist core/phpunit.xml
mkdir -p sites/default/files sites/simpletest/browser_output
SIMPLETEST_DB='sqlite://localhost/sites/default/files/db.sqlite' SIMPLETEST_BASE_URL='http://localhost' php -d memory_limit=-1 vendor/bin/phpunit -c core core/tests/Drupal/KernelTests/Core/Render/Element/TableTest.php
```

The proposed test is copied into a checkout temporarily and removed afterwards; a copy left in place would
make the baseline differ from what its variant declares.

## Browser evidence, in one paragraph per engine

**Chromium 159 and Google Chrome 157 (CDP `Accessibility.getFullAXTree`, genuine platform tree).** In the
pristine edition every unscoped header cell in a normal table is exposed as `columnheader` (thead) or
`rowheader` (first-column body header, and also the offset row header after a checkbox column). Adding
`scope="col"` changes no role. Adding `scope="row"` to every body header cell changes exactly three cells:
both cells of the all-header sub-heading row and the full-width section heading go from `columnheader` to
`rowheader`. axe sees no difference.

**Firefox 161 (real application; W3C `Get Computed Role`/`Get Computed Label` through Marionette, which reads
Gecko's accessibility API).** Same pattern. One additional genuine ambiguity: in a row with two `th` cells,
Firefox calls both `columnheader` while Chromium calls both `rowheader`; the HTML table model calls the second
one neither. The MR forces both to `rowheader`, which is one engine's guess written into the markup.

**WebKit 27.2 / Safari 27.2.** Not measured. `safaridriver` cannot create a session because Safari's
"Allow Remote Automation" is off; `AXIsProcessTrusted()` is false, so the macOS accessibility API cannot
inspect Safari; Playwright's WebKit exposes no platform accessibility tree (its `ariaSnapshot()` is computed
by Playwright and would be misleading as browser evidence). axe-core ran in WebKit but is DOM-only. The
Safari claim in comment #21 is **not confirmed or refuted**; [SCREEN-READER.md](SCREEN-READER.md) has the
script and the one setting needed.

## Drupal-rendered output

The baseline site (`reports/issues/3566687/drupal/baseline-repro-3566687.html`, 43,241 bytes captured) renders
all 19 fixture cases through `#type => 'table'` and the tableselect/tabledrag form. Scope attributes present in
the pristine output: `colgroup` 1, `rowgroup` 1, `row` 1, `col` 3 - all of them **explicit** values from the
negative/override cases; no header scope was added by core. The platform roles of the Drupal-rendered fixture
match the standalone pristine fixture for every normal case (145/153 cell roles align after mapping the header
row and footer; the 8 differences are the footer key, the rowspan/colspan cell indexing, the deliberately
different tabledrag form markup, and TableSort's "Sort descending" link text).

### Drupal After output (captured from the running After site)

`drupal/after-repro-3566687.html` (38,067 bytes) has 50 `scope="col"` and 20 `scope="row"` cells. Per table, the
counts are **identical to the standalone MR edition** for all 19 cases. The 20 row scopes include the risky
cases: `all-header-row` 2, `full-width-section` 1, `middle-header` 1, `offset-row-header` 2 - the cells the
proposed structural test says must not be row scoped. Explicit `colgroup`/`rowgroup`/`row`/`col` values and the
`headers`/`id` attributes are unchanged.

The After site was installed with `ddev drupal install standard` and the fixture module enabled with
`core/scripts/dr pm:enable table_scope_fixture`. The recipe could not be applied: its validation rejected
`table_scope_fixture` as "not a known module or theme" even after `drupal test:extensions-enable` wrote
`$settings['extension_discovery_scan_tests'] = TRUE` (the module exists and is discoverable by the site; the
recipe validator's extension list did not see it). The module was enabled directly instead. This is an
environment/tooling deviation from the variant's declared recipe; the render-element behaviour under test is
unaffected, but `env-state` may report the recipe as not applied on this environment.

### Real Drupal administration pages (baseline, logged in as admin)

| Page | Table | Header cells | With `scope` | Notes |
|---|---|---|---|---|
| `/admin/people` | Views table | 7 | 7 (`col`) | `views-view-table.html.twig` already adds `scope="col"` |
| `/admin/content` | Views table (plus sticky duplicate) | 7 + 7 | 7 + 7 (`col`) | same |
| `/admin/structure/types` | Entity list builder | 3 | **0** | `th` in `thead` only; entity labels are `td` |
| `/admin/structure/taxonomy` | Entity list builder | 3 | **0** | same |
| `/admin/modules` | 7 package tables | 3 each (21) | **0** | form tables; `th` in `thead` only |
| `/admin/people/permissions` | permissions table (plus sticky duplicate) | 5 + 5 | **0** | form table; role columns are `th` in `thead` |
| `/admin/structure/block` | tabledrag table | 5 | **0** | form table; no body `th` |
| `/admin/structure/menu/manage/main` | tabledrag table | 4 | **0** | form table; no body `th` |

No `th` in a `tbody` was found on these pages: the row rule has no effect on them; the column rule does. This
also shows what the failure claim would have to be about: Views tables are already scoped and the other core
admin tables are simple one-header-row tables whose `th` cells the HTML table model classifies as column
headers without `scope`.

## Tests: what fails where

| Test set | Pristine (no change) | MR !14474 | Narrow row (D) |
|---|---|---|---|
| Core `TableTest`, MR version (20 tests) | **11 failures** | **OK, 42 assertions** | not run as a set (the MR's test file is unchanged by D) |
| Proposed structural `TableScopeTest` (23 tests) | 11 failures | 19 pass, **4 fail** (all-header row, full-width heading, middle header, offset row header) | **OK, 38 assertions** |

The four MR failures are the tests that protect the boundary: those cells must not receive `scope="row"`.
The four tests that the MR adds are useful and pass; the weakness is the missing negative coverage for the
cases the row rule over-reaches, plus serialized-HTML assertions where structural ones are available.

## Blocked and outstanding

- **After DDEV site setup path**: the site was installed and captured, but only manually. `setup.mjs` could not
  finish it while three other Lab workspace sessions used the shared DDEV router and setup lock (`3636987`,
  `3534229`, `3545814` and later `3466040`); Mutagen sync also stalled repeatedly, so this one project was
  switched to `performance_mode: "none"` (bind mount) after the other attempts. `setup.mjs 3566687-pinned`
  should be re-run on a quiet workspace to reproduce the pair the documented way and to apply the recipe
  through the supported path. The After code itself is verified: host PHPUnit on the same checkout, plus the
  captured rendered HTML, plus the standalone MR edition.
- The recipe's install validation rejected the test module; see above. The fixture module was enabled directly.
- **Real Safari / WebKit platform accessibility**: outstanding, reasons above.
- **Real VoiceOver / NVDA**: not run (lab policy; owner approval required). Procedure in
  [SCREEN-READER.md](SCREEN-READER.md).
- **MR review threads and current pipeline**: unreadable (GitLab API HTTP 401 for anonymous requests).
- **Config Translation functional tests**: not run (Functional tests need the DDEV web server). The MR changes
  three of them; the xpath change itself was reviewed statically and is not a weakened assertion.
- **`smallcore`/contrib tests with literal `<th>` assertions**: not enumerated beyond the 4 core files found by
  search; contrib impact is inferred, not measured.

## Environment

- macOS (Darwin 27.2.0, arm64), 16 GB RAM, Docker 29.8.2, DDEV 1.25.3, Node 22.23.5, PHP 8.5.9 (host).
- Playwright 1.65.1 (`tools/playwright`), Chromium 159.0.8154.6, WebKit 27.2, Firefox Playwright 159 used only
  for axe; real Firefox 161.0 for the Gecko role measurement. Google Chrome 157.0.8103.79.
- axe-core 4.14.0, Guidepup 0.40.0 available but not used as evidence here.
- Baseline site: `repro-baseline-3566687.ddev.site`, core `bd6c80ae0b` + fixture patch, Standard install
  (admin/admin), recipe `repro_3566687`.
- Drupal 12 development version (`Drupal 12 (https://www.drupal.org)` in the rendered pages).
