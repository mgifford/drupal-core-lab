# Assessment of MR !14474 and the safe boundary for automatic `scope`

Draft, 2026-11-27. This reviews the merge request's actual diff, not the issue summary. Standards
interpretation is in [STANDARDS.md](STANDARDS.md); measured browser behaviour is in
[BROWSER-MATRIX.md](BROWSER-MATRIX.md).

## Provenance

| | |
|---|---|
| Issue | [#3566687](https://www.drupal.org/project/drupal/issues/3566687), status **Needs work (13)**, priority Normal, component theme system, last changed 2026-10-21 |
| MR | [!14474](https://git.drupalcode.org/project/drupal/-/merge_requests/14474), branch `3566687-scope-fix`, target `main`, **opened**, head `3f333cb183de1d713f16f19681976e0f0b6521ac` (2026-10-21) |
| MR diff captured | `branches/mr-14474-head.diff` (16,318 bytes, sha256 `de6e4311`), fetched 2026-11-27 from `.diff` |
| Laboratory patch | `branches/3566687-scope-fix.patch` (5 files) - `git diff` of merge-base `e010767481e3` (2026-10-20) to the branch tip; byte-for-byte the MR's own changes |
| Base used for the Lab build | core main `bd6c80ae0bed` (2026-11-26). The patched files are unchanged between `e0107674` and `bd6c80ae`; the patch applies cleanly (checked with `setup.mjs --check-patches`) |
| Historical MRs | !14451 (`3566687-scope-fix` first attempt, closed 2026-01-27; diff saved as `branches/mr-14451.diff`) and !14473 (`3566687-table-scope-attributes`, closed 2026-01-27; diff saved as `branches/mr-14473.diff`, 1.6 MB because it also carries unrelated `composer.json`/dependency changes). Neither ref still exists on the remote; the saved `.diff` files are the provenance |

The MR has **not** been rebased or modified by the lab. The two local alternatives below are separate
patches, derived from the same base, and are explicitly not approved production code.

## What the diff does

`core/lib/Drupal/Core/Theme/ThemePreprocess.php`, two hunks in `preprocessTable()`:

1. **Column rule** (header loop): for every `#header` cell whose element is `th` and whose attributes do
   not already contain `scope`, set `scope="col"`.
2. **Row rule** (the shared `$sections = ['rows', 'footer']` cell loop): for every column cell whose element
   is `th` and whose attributes do not already contain `scope`, set `scope="row"`.

Both rules use `isset($cell_attributes['scope'])` on an `Attribute` object; `Attribute::offsetExists()` is
`isset($this->storage[$name])`, so any non-null explicit value is preserved, including `rowgroup` and
`colgroup`. A `header => FALSE` cell renders as `td` and gets nothing. `headers`, `id`, `colspan`,
`rowspan` and classes are untouched.

### Column rule: low risk, and consistent with current core

- It only runs for `#header` cells, which the table render element supports as a **single header row** (the
  template docblocks say so; multi-row headers are #893530). In that row every `th` is a column header by the
  HTML table model unless the row also contains data cells.
- Views tables already do exactly this: `views-view-table.html.twig` (and the default_admin/starterkit
  overrides) call `setAttribute('scope', 'col')` on every header cell, for years. The MR makes the generic
  table element match that long-standing core behaviour.
- It cannot overwrite an explicit `colgroup`/`rowgroup`/`row`/`col` value.
- Measured: in Chromium and Firefox it changes **no observed role** in any of the 18 fixture cases (the
  header cells were already exposed as `columnheader`). Its value is defensiveness and interoperability, not
  a currently observable role fix in those engines.

### Row rule: over-broad, and observed to change correct semantics

It applies to **every** unscoped `th` in `#rows` and `#footer`, regardless of position in the row or of what
the row contains. The fixture has four negative/ambiguous cases that exercise this; the measured roles:

| Case (standalone fixture) | Pristine | MR !14474 | Effect |
|---|---|---|---|
| All-header row used as a sub-heading inside `tbody` (`all-header-row`) | `columnheader` (Chromium/Firefox) | `rowheader` | Changes a correct classification to a false row header |
| Full-width section heading (`colspan` = all columns, `full-width-section`) | `columnheader` | `rowheader` | Same |
| Two `th` cells in one data row (`mixed-header-data`) | Chromium `rowheader`/`rowheader`; Firefox `columnheader`/`columnheader` | both `rowheader` | One engine's guess is written into the markup; the ambiguity remains |
| `th` in the middle of a data row (`middle-header`) | `rowheader` | `rowheader` | No change |
| `th` first cell with data cells (`simple-row-headers`, `both-headers`, footer total) | `rowheader` | `rowheader` | No role change; only the attribute is new |
| Offset row header after a checkbox (`offset-row-header`) | `rowheader` | `rowheader` | No role change |

The three changed cases are exactly the "complex tables" cwilcox808 warned about in comment #21 and Alex
narrowed in #24. A **row scope is a claim that the cell labels the rest of its row**; a sub-heading row and a
full-width section heading have no data cells to label.

Because `scope` wins over the automatic classification, this rule does not merely add robustness: it
overrides the user agent's conforming mapping and can make a screen reader announce a heading as a row header.

### Preservation: correct

- Explicit `scope` is preserved (all four values).
- Explicit `headers`/`id` graphs are preserved; the MR does not add or rewrite them.
- No `td` gets a `scope`; the `header => FALSE` case is covered by the new test.
- A theme override that prints `cell.attributes` (all core table templates do, including the default_admin
  sticky duplicate) receives the new attribute automatically. A custom template that hard-codes `<th>` and
  ignores `cell.attributes` behaves exactly as it does today.

## Test changes

The MR adds one data-provider kernel test with 7 cases and updates four existing assertions, plus three
Configuration Translation functional tests switched from `responseContains('<th>Language</th>')` to
`elementExists('xpath', '//th[text()="Language"]')`.

What is good:
- One kernel test with a provider, not five separate kernel installs (comment #13 asked for this).
- The xpath replacement still requires a `th` and its text, so it is not a weakened assertion; it removes a
  dependency on serialized attribute order that the change necessarily breaks.
- Only four core files contain literal `<th` strings, and the MR updates exactly those four; the in-core test
  blast radius is small and accounted for.

What is weak or missing:
- The kernel assertions use `assertRaw()` with serialized HTML including attribute order, e.g.
  `<th class="priority-medium" scope="col">1</th>`. That is fragile and does not read as a structural claim.
  A `Crawler`/XPath assertion on `th[scope="col"]` and `th[scope="row"]` would be stronger and shorter.
- Not covered: associative `#header` keys; explicit `headers`/`id` preservation; explicit `scope` on a
  `header => FALSE` cell; empty table; sortable header attributes (`field`/`sort`, `aria-sort`); tableselect
  and tabledrag tables; an all-header row or full-width section (the cases where the row rule is risky);
  rowspan; the `#colgroups` path.
- The MR does not add a change record, does not document the boundary in the Table element docblock, and does
  not say which output changes users/contrib can expect. Comment #24 lists these as remaining work.
- No new assertion distinguishes an intended output change from an accessibility improvement. The tests can
  only prove "the attribute is printed".

## Pipeline and thread state

- GitLab's review-thread API returned HTTP 401 to the lab's read-only fetch, so the MR's review threads could
  not be read (recorded as a gap in `intake/BRIEF.md`). The issue comments are the record used here.
- Current pipeline status could not be read for the same reason. Alex's comment #24 (2026-10-21) says the
  branch was merged with main, is mergeable again, `TableTest` passes and phpcs is clean. Earlier comments
  #13, #15 and #23 record failing pipelines and "the fix to the tests was just to force the tests to pass".
  **Pipeline status is therefore unverified, not green.**
- smustgrave's #17 is the blocking process point: the accessibility team has not agreed that `scope` needs to
  be added "every time", and Alex #24 asks for sign-off on the rule before touching the MR again.

## Compatibility

| Area | Effect |
|---|---|
| Core themes (`default_admin`, `starterkit_theme`) | They print `cell.attributes`; both the visible table and default_admin's hidden sticky-header duplicate get the attribute. No template change needed. |
| Custom theme overrides | Any override that prints attributes inherits the change; an override that hard-codes `<th>` is unaffected. No core CSS selector matches `[scope]` (checked; the only `[scope]` hits are in `node_modules`), so styling does not change. |
| Contributed modules | Output-only change. Tests that compare serialized `<th>` markup (the same kind that broke the four core functional tests) will need updating. This is the main predictable contrib impact and belongs in a change record. |
| Entity list builders | `EntityListBuilder::buildHeader()` returns plain strings; list tables get `scope="col"` on their header cells. Row headers are not created: entity labels are data cells today (#2962585 is the open issue for that). The MR does not change that. |
| Form tables | Tables built from `#type => 'table'` children get header scope; no row scope unless a cell is explicitly `header => TRUE`. |
| Configuration translation | Three functional tests modified; the pages' output is the same apart from the attribute. |
| Responsive tables | Header `priority-*` classes still copied to body cells; scope is added alongside. No JS selector depends on scope. |
| Sorting | TableSort's link/`is-active`/`aria-sort` output is untouched; scope is added next to it. |
| Tableselect / tabledrag | Tableselect's select-all header cell is an empty `th` and gets `scope="col"` (already an empty header: axe `empty-table-header`, related open issue #3612047). Tabledrag row cells are form controls, not `th`, so the row rule does not touch them. |
| Existing `headers`/`id` users | Preserved. |

## Performance

Two `isset()` checks per cell and one string assignment; no graph analysis, no extra loops, no cache
changes. The cost is negligible (a boolean lookup per cell). Any future "read the `headers` attribute and
strengthen it" proposal (Alex #22) would be more expensive and is not in this MR; it should not be added
without a demonstrated accessibility benefit.

## The options, and the boundary this evidence supports

| Option | What it does | Benefit demonstrated here | Risk |
|---|---|---|---|
| **A** pristine | nothing | - | - |
| **B** MR !14474 | col on header cells + row on **every** body/footer header cell | col: none measured in Chromium/Firefox; defensive only. row: none for normal tables, and changes three ambiguous/negative cases for the worse | Medium for complex tables; supersedes the HTML model's correct classification |
| **C** col only (`branches/3566687-col-only.patch`) | col on header cells, preserve everything | Same as B's col half; matches Views; no row regressions | Low. A `thead` `th` that is really a row header/group label is not fixed (developer sets scope) |
| **D** narrow row (`branches/3566687-narrow-row.patch`) | col, plus row only when the unscoped `th` is the **first cell** of a row that **contains data cells** | Keeps the footer `Total` and first-column row-header improvements; leaves all-header rows, full-width headings and mid-row headers alone; no change to the measured negative controls except the ambiguous two-header row | Low-medium. Does not reach an offset row header after a checkbox (tableselect-style) because it is not the first cell; those developers still set `scope`/`headers`. First-cell form controls (tabledrag) are `td`, so unaffected |

**Recommended boundary for automatic inference:**

1. Add `scope="col"` to unscoped `#header` `th` cells (the column half). Low risk, consistent with Views.
2. Add `scope="row"` only to an unscoped `th` that is the first cell of a row which also has data cells
   (option D), and never to a row of only header cells or to a `th` that is not at the start of its row.
3. Never replace an explicit `scope`, `headers` or `id` value.
4. Document in the Table element docblock that multi-level headers, section headings and `headers`/`id`
   wiring remain the developer's responsibility, and add a change record (output change; serialized-markup
   tests in contrib may need updating).
5. If the accessibility maintainers prefer one step, land the column half first (Alex #24 offers the split);
   it is independently defensible and the row question can be settled separately.

## What would change this assessment

- A reproducible current-Safari failure in which an unscoped, correctly classified column header is exposed
  as a cell. That would raise the column half from "defensive" to "fixes a real interoperability bug"; it
  would still not justify the blanket row rule. See [SCREEN-READER.md](SCREEN-READER.md) for the two missing
  measurements.
- A real AT pass in which an unscoped normal table loses header context in an engine the fixture covers.
  The platform trees measured here say the roles are correct; only the AT's announced header list is not
  observable to these tools.
- Evidence that the all-header-row and full-width-heading patterns do not occur in core/contrib tables. The
  fixture and #893530 show they do occur, so the safer default is to leave them to the developer.

## Patch provenance

| File | Origin | Base | Note |
|---|---|---|---|
| `branches/3566687-scope-fix.patch` | MR !14474 branch `3566687-scope-fix` | `e010767481e3` | Original, unchanged |
| `branches/mr-14474-head.diff` | GitLab MR `.diff` | - | Exact 2026-10-21 MR diff |
| `branches/mr-14451.diff` | GitLab MR !14451 `.diff` | - | Closed; first attempt |
| `branches/mr-14473.diff` | GitLab MR !14473 `.diff` | - | Closed; includes unrelated composer changes |
| `branches/3566687-fixture.patch` | Lab test-support module | `bd6c80ae0bed` | Applied to both sides, not under test |
| `branches/3566687-col-only.patch` | Lab alternative C | `bd6c80ae0bed` | Derived from the MR's first hunk only |
| `branches/3566687-narrow-row.patch` | Lab alternative D | `bd6c80ae0bed` | Derived from the MR plus the first-cell rule |
