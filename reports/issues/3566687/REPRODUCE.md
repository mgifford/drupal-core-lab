# Reproduce #3566687: Drupal table scope cases

Draft. The comparison is recipe-backed and uses Drupal's `#type => 'table'` render element on both sides. Evidence status and limits are in [SUMMARY.md](SUMMARY.md) and [EVIDENCE.md](EVIDENCE.md).

## Registered comparisons

| | Pinned comparison | Latest comparison |
|---|---|---|
| Variant | `3566687-col-only` | `3566687-col-only-latest` |
| Core | `bd6c80ae0bed8acf4208883b54615071b1387ff3` (2026-11-26) | `main`, pinned by setup |
| Before | `baseline-3566687-col-only` | `baseline-3566687-col-only-latest` |
| After | `issue-3566687-col-only` | `issue-3566687-col-only-latest` |
| Before patches | `3566687-fixture.patch` | same fixture patch |
| After patches | fixture + `3566687-col-only.patch` | same stack |
| Recipe | `repro_3566687` | same recipe |
| Route | `/repro-3566687` | same route |

Patch hashes at registration:

- Fixture, applied to both sides: `9de46f1b9b418df1c124901e098386f02a33c1f13635be278cd2f948912ec62a`
- Column-only proposal, After only: `531965183c4ca0a9a6bab5e91bc4dffb91e01098af15c7608363fb11047c23a9`

The fixture patch installs the `table_scope_fixture` test module on each side. The module is not code under test. The proposed After change adds `scope="col"` to unscoped header cells and does not infer row scope.

## Build the Drupal pair

Run only after resource preflight and when no other Lab setup is running. The new environment names keep this comparison separate from existing issue sessions.

```bash
node tools/compare/setup.mjs 3566687-col-only --check-patches
node tools/compare/setup.mjs 3566687-col-only
node scripts/lab-env.mjs start 3566687-col-only
```

The check must show the fixture patch applies to both sides and the column-only proposal applies to After. The recipe enables the module, which renders 19 Drupal-built table cases: simple column and row headers, combined headers, checkbox-offset headers, ambiguous/mixed cells, body section headings, footer totals, `colspan`/`rowspan`, explicit `scope`, explicit `headers`/`id`, empty state, sortable and responsive tables, `tableselect`, and `tabledrag`.

For current Drupal 12 development core, use the `latest` variant after the pinned pair is understood:

```bash
node tools/compare/setup.mjs 3566687-col-only-latest --check-patches
node tools/compare/setup.mjs 3566687-col-only-latest
node scripts/lab-env.mjs start 3566687-col-only-latest
```

Patch applicability is checked against the exact core revision selected by setup. Do not treat the latest comparison as tested until its revision and patch checks are recorded.

## Capture screenshots and accessibility evidence

With the pair running, replay all 19 tables in Chromium:

```bash
node tools/playwright/evaluate-3566687.mjs 3566687-col-only
```

The script writes a dated run under the issue report's `playwright` output folder with one Before and one After screenshot for every table, the Chromium accessibility snapshot, the exact scope/id/headers map, Guidepup virtual phrases and an axe scan for each side. To repeat with another Playwright engine, pass `--browser=firefox` or `--browser=webkit`.

The expected difference is limited to `scope="col"` on unscoped `thead th` cells. Body and footer cells, explicit scope values, captions, ids, `headers` links and cell content should match. Compare the negative controls and `tableselect` cases in the run output as carefully as the simple tables.

Screenshots make the table structures easy to inspect but the scope attribute itself is not visible. Guidepup virtual speech is a jsdom semantics check; it is not a real VoiceOver or NVDA pass. axe results are supplementary and do not prove correct table-header announcements. Use [SCREEN-READER.md](SCREEN-READER.md) for the person-led follow-up.

## Static fixture checks without Drupal

The same `CASES` module generates the standalone editions and the Drupal fixture module:

```bash
node reports/issues/3566687/fixtures/standalone/build.mjs
node reports/issues/3566687/fixtures/standalone/measure-chromium.mjs
node reports/issues/3566687/fixtures/standalone/measure-firefox.mjs
node reports/issues/3566687/fixtures/standalone/scan-axe.mjs
node reports/issues/3566687/fixtures/standalone/report.mjs
```

These runs help check browser role mapping without DDEV. They do not replace the recipe-backed Drupal comparison.

## Core test follow-up

Run the core `TableTest` on the pinned After environment and confirm the baseline remains clean. Prefer structural assertions for the new scope values; avoid relying on serialized attribute order. The proposal must also update any core test that asserts literal `<th>` markup and include a change record because rendered HTML changes.

## Re-pin

Before reusing evidence, check the live issue and MR head. For a new Drupal 12 main revision, run the `latest` variant's patch check, record the resulting core commit, then rerun the screenshots and accessibility checks. A changed patch or recipe makes earlier evidence stale.
