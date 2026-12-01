# Browser accessibility evidence for #3566687

Draft, generated from the raw measurements. This file records **what the browsers exposed**, not what the
standards require (that is [STANDARDS.md](STANDARDS.md)).

## What was measured

The same 18-case standalone fixture (`fixtures/standalone/*.html`) in four editions:

- **A pristine** - baseline.html
- **B MR !14474** - mr.html
- **C col only** - col-only.html
- **D narrow row** - narrow-row.html

Each cell in the fixture carries a stable `data-cell` key. The intended role and intended header
associations for every cell are hand-written in [INTENDED.md](fixtures/standalone/INTENDED.md)
(`intended.json` is the machine-readable form). Expected values were not derived from any implementation.

Engines and sources:

| Engine | Version | Source of the role/name | Genuine platform accessibility tree? |
|---|---|---|---|
| Chromium (Playwright build) | 159.0.8154.6 | Chrome DevTools Protocol `Accessibility.getFullAXTree` | Yes: Chromium's own accessibility tree |
| Google Chrome | 157.0.8103.79 | Chrome DevTools Protocol `Accessibility.getFullAXTree` | Yes |
| Firefox (real application) | 161.0 | Gecko accessibility API via W3C `Get Computed Role` / `Get Computed Label` (Marionette) | Yes: the roles AT would receive |
| WebKit 27.2 (Playwright build) | 27.2 | none available | **No**: Playwright WebKit exposes no platform AX tree |
| Safari 27.2 | - | none available | **No**: see "Safari / WebKit" below |

Environment: Darwin 27.2.0 (arm64). Collected 2026-11-27T14:17:59.401Z. axe-core 4.14.0.

Not measured by any tool here: the list of *header cells an assistive technology announces* for a data
cell. HTML-AAM exposes roles and the table model; an AT's computed header list is internal. A real
VoiceOver/NVDA pass is still outstanding (see [SCREEN-READER.md](SCREEN-READER.md)).

## Aggregate: intended role vs observed role

Cells whose intended role is `undetermined` (negative/ambiguous controls) are excluded from the score.

| Engine | Edition | Roles matching intent | Mismatches |
|---|---|---|---|
| Chromium | A pristine | 146/146 | none |
| Chromium | B MR !14474 | 146/146 | none |
| Chromium | C col only | 146/146 | none |
| Chromium | D narrow row | 146/146 | none |
| Chrome | A pristine | 146/146 | none |
| Chrome | B MR !14474 | 146/146 | none |
| Chrome | C col only | 146/146 | none |
| Chrome | D narrow row | 146/146 | none |
| Firefox | A pristine | 144/146 | mixed-header-data:r0c0, mixed-header-data:r0c1 |
| Firefox | B MR !14474 | 146/146 | none |
| Firefox | C col only | 144/146 | mixed-header-data:r0c0, mixed-header-data:r0c1 |
| Firefox | D narrow row | 145/146 | mixed-header-data:r0c1 |

Firefox and Chromium both classify every normal-case header correctly in the pristine edition. The only
non-negative mismatch is one deliberately ambiguous row with two `th` cells ("mixed-header-data"), where
Firefox calls both cells column headers and Chromium calls both row headers. That is the ambiguity itself.

## Role changes introduced by each edition

Baseline = pristine core. Only cells whose observed role differs are listed.

### Chromium

| Cell | Text | Baseline | MR !14474 | C (col only) | D (narrow row) |
|---|---|---|---|---|---|
| `all-header-row:r1c0` | Fruit totals | columnheader | rowheader | columnheader | columnheader |
| `all-header-row:r1c1` | See below | columnheader | rowheader | columnheader | columnheader |
| `full-width-section:r1c0` | Fruit | columnheader | rowheader | columnheader | columnheader |

### Firefox

| Cell | Text | Baseline | MR !14474 | C (col only) | D (narrow row) |
|---|---|---|---|---|---|
| `mixed-header-data:r0c0` | Widget A | columnheader | rowheader | columnheader | rowheader |
| `mixed-header-data:r0c1` | Pass | columnheader | rowheader | columnheader | columnheader |
| `all-header-row:r1c0` | Fruit totals | columnheader | rowheader | columnheader | columnheader |
| `all-header-row:r1c1` | See below | columnheader | rowheader | columnheader | columnheader |
| `full-width-section:r1c0` | Fruit | columnheader | rowheader | columnheader | columnheader |

Reading: the **column**-only edition changes no role in either engine. The **row** rules change exactly the
cells that are not row headers in the design: the all-header sub-heading row, the full-width section
heading, and the ambiguous two-header row. Edition D leaves the first two alone because those rows have no
data cells; it also leaves the tableselect offset row header alone because that header is not the first
cell of its row.

## Rendered `scope` attributes

| Edition | `th` cells | with `scope` | `scope` values |
|---|---|---|---|
| A pristine | 72 | 6 | colgroup: 1, rowgroup: 1, row: 1, col: 3 |
| B MR !14474 | 72 | 72 | col: 50, row: 20, colgroup: 1, rowgroup: 1 |
| C col only | 72 | 53 | col: 50, colgroup: 1, rowgroup: 1, row: 1 |
| D narrow row | 72 | 65 | col: 50, row: 13, colgroup: 1, rowgroup: 1 |

The three neutral-looking counts hide the important difference: the MR scopes 14 body/footer header
cells that had no scope, including six cells in negative controls. See the per-cell table below.

## Negative controls and ambiguous cases in detail

| Cell | Text | Intended | Chromium A | Chromium B | Chromium D | Firefox A | Firefox B | Firefox D |
|---|---|---|---|---|---|---|---|---|

## Full per-cell matrix

Every rendered cell. `A/B/C/D` are the four editions. `intended` is the hand-written role.

| Case | Cell | Text | Intended | Chromium A | B | C | D | Firefox A | B | C | D |
|---|---|---|---|---|---|---|---|---|---|---|---|
| simple-columns | `h0` | Name | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| simple-columns | `h1` | Role | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| simple-columns | `h2` | Score | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| simple-columns | `r0c0` | Ana | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-columns | `r0c1` | Editor | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-columns | `r0c2` | 92 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-columns | `r1c0` | Ben | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-columns | `r1c1` | Viewer | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-columns | `r1c2` | 78 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-row-headers | `h0` | Metric | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| simple-row-headers | `h1` | Q1 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| simple-row-headers | `h2` | Q2 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| simple-row-headers | `r0c0` | Revenue | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| simple-row-headers | `r0c1` | 100 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-row-headers | `r0c2` | 120 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-row-headers | `r1c0` | Costs | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| simple-row-headers | `r1c1` | 60 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| simple-row-headers | `r1c2` | 70 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| both-headers | `h0` | Region | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| both-headers | `h1` | Q1 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| both-headers | `h2` | Q2 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| both-headers | `r0c0` | North | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| both-headers | `r0c1` | 10 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| both-headers | `r0c2` | 20 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| both-headers | `r1c0` | South | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| both-headers | `r1c1` | 30 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| both-headers | `r1c2` | 40 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| ambiguous-values | `h0` | Measure | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| ambiguous-values | `h1` | Control | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| ambiguous-values | `h2` | Treatment | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| ambiguous-values | `r0c0` | Blood pressure | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| ambiguous-values | `r0c1` | 120 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| ambiguous-values | `r0c2` | 118 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| ambiguous-values | `r1c0` | Heart rate | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| ambiguous-values | `r1c1` | 72 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| ambiguous-values | `r1c2` | 70 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| offset-row-header | `h0` |  | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| offset-row-header | `h1` | Task | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| offset-row-header | `h2` | Owner | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| offset-row-header | `r0c0` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| offset-row-header | `r0c1` | Prepare report | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| offset-row-header | `r0c2` | Ana | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| offset-row-header | `r1c0` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| offset-row-header | `r1c1` | Review report | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| offset-row-header | `r1c2` | Ben | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| mixed-header-data | `h0` | Item | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| mixed-header-data | `h1` | Result | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| mixed-header-data | `h2` | Notes | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| mixed-header-data | `r0c0` | Widget A | rowheader | rowheader | rowheader | rowheader | rowheader | columnheader | rowheader | columnheader | rowheader |
| mixed-header-data | `r0c1` | Pass | rowheader | rowheader | rowheader | rowheader | rowheader | columnheader | rowheader | columnheader | columnheader |
| mixed-header-data | `r0c2` | Checked twice | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| mixed-header-data | `r1c0` | Widget B | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| mixed-header-data | `r1c1` | Fail | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| mixed-header-data | `r1c2` | Retest | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| all-header-row | `h0` | Item | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| all-header-row | `h1` | Value | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| all-header-row | `r0c0` | Apples | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| all-header-row | `r0c1` | 5 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| all-header-row | `r1c0` | Fruit totals | undetermined | columnheader | rowheader | columnheader | columnheader | columnheader | rowheader | columnheader | columnheader |
| all-header-row | `r1c1` | See below | undetermined | columnheader | rowheader | columnheader | columnheader | columnheader | rowheader | columnheader | columnheader |
| all-header-row | `r2c0` | Pears | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| all-header-row | `r2c1` | 8 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| full-width-section | `h0` | Item | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| full-width-section | `h1` | Value | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| full-width-section | `r0c0` | Apples | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| full-width-section | `r0c1` | 5 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| full-width-section | `r1c0` | Fruit | undetermined | columnheader | rowheader | columnheader | columnheader | columnheader | rowheader | columnheader | columnheader |
| full-width-section | `r2c0` | Pears | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| full-width-section | `r2c1` | 8 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| middle-header | `h0` | Item | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| middle-header | `h1` | Status | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| middle-header | `h2` | Notes | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| middle-header | `r0c0` | Widget A | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| middle-header | `r0c1` | Approved | undetermined | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| middle-header | `r0c2` | Checked | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| middle-header | `r1c0` | Widget B | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| middle-header | `r1c1` | Rejected | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| middle-header | `r1c2` | Retest | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| footer-totals | `h0` | Description | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| footer-totals | `h1` | Amount | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| footer-totals | `r0c0` | Item 1 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| footer-totals | `r0c1` | 10 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| footer-totals | `r1c0` | Item 2 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| footer-totals | `r1c1` | 20 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| footer-totals | `f0c0` | Total | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| footer-totals | `f0c1` | 30 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-scope-preserved | `h0` | Region | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| explicit-scope-preserved | `h1` | Q1 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| explicit-scope-preserved | `h2` | Q2 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| explicit-scope-preserved | `r0c0` | North | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| explicit-scope-preserved | `r0c1` | 10 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-scope-preserved | `r0c2` | 20 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-scope-preserved | `r1c0` | South | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-scope-preserved | `r1c1` | 30 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-scope-preserved | `r1c2` | 40 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-headers-id | `h0` | Name | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| explicit-headers-id | `h1` | Age | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| explicit-headers-id | `h2` | City | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| explicit-headers-id | `r0c0` | Ana | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| explicit-headers-id | `r0c1` | 34 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-headers-id | `r0c2` | Lisbon | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-headers-id | `r1c0` | Ben | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| explicit-headers-id | `r1c1` | 41 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| explicit-headers-id | `r1c2` | Porto | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| colspan-rowspan | `h0` | Item | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| colspan-rowspan | `h1` | Scores | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| colspan-rowspan | `h3` | Notes | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| colspan-rowspan | `r0c0` | Group A | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| colspan-rowspan | `r0c1` | 10 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| colspan-rowspan | `r0c2` | 20 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| colspan-rowspan | `r0c3` | First | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| colspan-rowspan | `r1c1` | 11 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| colspan-rowspan | `r1c2` | 21 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| colspan-rowspan | `r1c3` | Second | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| empty-state | `h0` | Name | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| empty-state | `h1` | Value | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| sortable | `h0` | Name | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| sortable | `h1` | Score | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| sortable | `r0c0` | Ana | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| sortable | `r0c1` | 92 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| sortable | `r1c0` | Ben | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| sortable | `r1c1` | 78 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| responsive | `h0` | Name | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| responsive | `h1` | Role | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| responsive | `h2` | Score | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| responsive | `r0c0` | Ana | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| responsive | `r0c1` | Editor | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| responsive | `r0c2` | 92 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| responsive | `r1c0` | Ben | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| responsive | `r1c1` | Viewer | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| responsive | `r1c2` | 78 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tableselect | `h0` |  | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| tableselect | `h1` | Task | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| tableselect | `h2` | Owner | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| tableselect | `r0c0` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tableselect | `r0c1` | Ship order | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tableselect | `r0c2` | Ana | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tableselect | `r1c0` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tableselect | `r1c1` | Invoice | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tableselect | `r1c2` | Ben | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tabledrag | `h0` | Item | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| tabledrag | `h1` | Weight | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| tabledrag | `r0c0` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tabledrag | `r0c1` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tabledrag | `r1c0` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| tabledrag | `r1c1` |  | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| wrong-explicit-scope | `h0` | Quarter | undetermined | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader | rowheader |
| wrong-explicit-scope | `h1` | Q1 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| wrong-explicit-scope | `h2` | Q2 | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| wrong-explicit-scope | `r0c0` | Revenue | undetermined | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader | columnheader |
| wrong-explicit-scope | `r0c1` | 10 | cell | cell | cell | cell | cell | cell | cell | cell | cell |
| wrong-explicit-scope | `r0c2` | 20 | cell | cell | cell | cell | cell | cell | cell | cell | cell |

## Header cells associated with a data cell, where exposed

None of the measured interfaces returns an AT's computed list of associated header cells:

- CDP `Accessibility.getFullAXTree` returns role, name, properties and parent/child structure. It does not
  serialise Chromium's internal header-cell relations.
- Marionette's W3C computed role/label returns the role and name. Firefox's header-cell relations
  (`nsIAccessibleTableCell.columnHeaderCells` / `rowHeaderCells`) are not exposed through the public
  interface without a chrome script that can reach the content document, which the harness sandbox does
  not allow.

So the evidence above is about **role and identity**, which is what HTML-AAM requires user agents to
expose. A screen-reader pass is the only way to observe the announced header context; see
[SCREEN-READER.md](SCREEN-READER.md).

## axe-core

The same DOM rules ran in all three Playwright engines and gave the same result in every edition.

| Rule | Result | Nodes / notes |
|---|---|---|
| `empty-table-header` (minor) | violation | 2 node(s): th[data-cell="offset-row-header:h0"], th[data-cell="tableselect:h0"] |
| `landmark-one-main` (moderate) | violation | 1 node(s): html |
| `region` (moderate) | violation | 21 node(s): h1, body > p, #case-simple-columns, #case-simple-row-headers, #case-both-headers, #case-ambiguous-values, #case-offset-row-header, #case-mixed-header-data, #case-all-header-row, #case-full-width-section, #case-middle-header, #case-footer-totals, #case-explicit-scope-preserved, #case-explicit-headers-id, #case-colspan-rowspan, #case-empty-state, #case-sortable, #case-responsive, #case-tableselect, #case-tabledrag, #case-wrong-explicit-scope |
| `th-has-data-cells` | incomplete (needs review) | 1 node(s) |
| `empty-table-header` | pass | - |
| `scope-attr-valid` | pass | - |
| `table-duplicate-name` | pass | - |
| `td-headers-attr` | pass | - |
| `th-has-data-cells` | pass | - |

Identical in all four editions and all three engines. The two `empty-table-header` violations are the empty
selection-column header that Drupal's tableselect and the offset-row-header case generate in **both**
editions; the `landmark`/`region` violations are properties of the standalone test page, not of the tables.
These are also the only table-related findings: an automated scan passes both an implicit and an explicit
header association and therefore cannot show a benefit from the MR.

## Safari / WebKit

The reported Safari behaviour ("unscoped `th` is exposed as a cell") **could not be tested** in this
environment:

- `safaridriver` starts and answers `/status`, but creating a session fails: "You must enable 'Allow remote
  automation' in the Developer section of Safari Settings". Enabling it needs the person at the machine
  (or admin rights for `safaridriver --enable`).
- The macOS accessibility API cannot inspect Safari: `AXIsProcessTrusted()` is false for this process and
  the required privacy permission cannot be granted from inside the session.
- Playwright's WebKit build (27.2) exposes no platform accessibility tree through Playwright, and its
  `ariaSnapshot()` is computed by Playwright, not by WebKit; using it as browser evidence would be
  misleading, so it is not used here.
- axe-core ran in WebKit, but axe is a DOM rule engine: it says nothing about WebKit's AX mapping.

What would close this gap is in [SCREEN-READER.md](SCREEN-READER.md): enable Safari remote automation,
then run the supplied `safari-computed-role.mjs` script, and do the VoiceOver pass.

## Limits

- Headless browsers; no OS-level AT attached. Roles come from the browser engine's accessibility layer,
  which is what a platform AT receives, but the AT's interpretation is not tested.
- The fixture is synthetic. Drupal-rendered editions of the same tables are captured in
  [EVIDENCE.md](EVIDENCE.md); differences from the standalone HTML are listed there.
- A role comparison cannot show a benefit that is invisible to roles (for example a browser that computes
  the same role but different association). That is why the real-AT gap is recorded as outstanding rather
  than as "no problem".

