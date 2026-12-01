# Intended header relationships for the #3566687 fixture

Hand-written from the visual/semantic design of each table, before and independently of any implementation
under test. `role` is what assistive technology should receive for that cell. For data (`cell`) rows the two
association columns name the header cells a correct header graph must provide. `undetermined` means the markup
is deliberately a negative or ambiguous control: there is no single correct automatic answer, and an
implementation must not guess.

Generated 2026-11-27 by `fixtures/standalone/build.mjs`; source of truth: `fixtures/cases.mjs`.

## simple-columns: Simple column headers

One header row and ordinary data cells. The most common core table.

_Intended reading:_ No row headers. Every data cell is associated with the column header above it and with no row header.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `simple-columns:h0` | Name | columnheader | — | — |
| `simple-columns:h1` | Role | columnheader | — | — |
| `simple-columns:h2` | Score | columnheader | — | — |
| `simple-columns:r0c0` | Ana | cell | — | Name |
| `simple-columns:r0c1` | Editor | cell | — | Role |
| `simple-columns:r0c2` | 92 | cell | — | Score |
| `simple-columns:r1c0` | Ben | cell | — | Name |
| `simple-columns:r1c1` | Viewer | cell | — | Role |
| `simple-columns:r1c2` | 78 | cell | — | Score |

## simple-row-headers: Simple row headers

The first cell of each body row is a header (header => TRUE), the rest are data.

_Intended reading:_ The first-column header labels its row. "100" and "120" need both "Revenue" and their quarter.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `simple-row-headers:h0` | Metric | columnheader | — | — |
| `simple-row-headers:h1` | Q1 | columnheader | — | — |
| `simple-row-headers:h2` | Q2 | columnheader | — | — |
| `simple-row-headers:r0c0` | Revenue | rowheader | — | — |
| `simple-row-headers:r0c1` | 100 | cell | Revenue | Q1 |
| `simple-row-headers:r0c2` | 120 | cell | Revenue | Q2 |
| `simple-row-headers:r1c0` | Costs | rowheader | — | — |
| `simple-row-headers:r1c1` | 60 | cell | Costs | Q1 |
| `simple-row-headers:r1c2` | 70 | cell | Costs | Q2 |

## both-headers: Both row and column headers

A cross-tab: region row headers and quarter column headers. Values are meaningless without both.

_Intended reading:_ Every numeric data cell is associated with one row header and one column header.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `both-headers:h0` | Region | columnheader | — | — |
| `both-headers:h1` | Q1 | columnheader | — | — |
| `both-headers:h2` | Q2 | columnheader | — | — |
| `both-headers:r0c0` | North | rowheader | — | — |
| `both-headers:r0c1` | 10 | cell | North | Q1 |
| `both-headers:r0c2` | 20 | cell | North | Q2 |
| `both-headers:r1c0` | South | rowheader | — | — |
| `both-headers:r1c1` | 30 | cell | South | Q1 |
| `both-headers:r1c2` | 40 | cell | South | Q2 |

## ambiguous-values: Ambiguous values that require header context

Bare numbers and short labels whose meaning depends entirely on the row and column headers.

_Intended reading:_ "118" alone conveys nothing: a reader must receive "Treatment" and "Blood pressure".

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `ambiguous-values:h0` | Measure | columnheader | — | — |
| `ambiguous-values:h1` | Control | columnheader | — | — |
| `ambiguous-values:h2` | Treatment | columnheader | — | — |
| `ambiguous-values:r0c0` | Blood pressure | rowheader | — | — |
| `ambiguous-values:r0c1` | 120 | cell | Blood pressure | Control |
| `ambiguous-values:r0c2` | 118 | cell | Blood pressure | Treatment |
| `ambiguous-values:r1c0` | Heart rate | rowheader | — | — |
| `ambiguous-values:r1c1` | 72 | cell | Heart rate | Control |
| `ambiguous-values:r1c2` | 70 | cell | Heart rate | Treatment |

## offset-row-header: Offset row header after a checkbox column

A selection column precedes the row header, as with #type => tableselect. The row header is not the first cell.

_Intended reading:_ The first column has no name (select all in Drupal). The row header sits in column 2. A rule that only looks at "the first cell of the row" does not reach it.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `offset-row-header:h0` | — | columnheader | — | — |
| `offset-row-header:h1` | Task | columnheader | — | — |
| `offset-row-header:h2` | Owner | columnheader | — | — |
| `offset-row-header:r0c0` | — | cell | Prepare report | — |
| `offset-row-header:r0c1` | Prepare report | rowheader | — | — |
| `offset-row-header:r0c2` | Ana | cell | Prepare report | Owner |
| `offset-row-header:r1c0` | — | cell | Review report | — |
| `offset-row-header:r1c1` | Review report | rowheader | — | — |
| `offset-row-header:r1c2` | Ben | cell | Review report | Owner |

## mixed-header-data: Mixed header and data cells in one row

One row has two header cells and one data cell. A header cell can in principle label the row and the cell beside it.

_Intended reading:_ Two header cells in the same row cannot both be the row header. "Pass" is a value that happens to be marked header; an automatic rule has no way to know. Ambiguous by design.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `mixed-header-data:h0` | Item | columnheader | — | — |
| `mixed-header-data:h1` | Result | columnheader | — | — |
| `mixed-header-data:h2` | Notes | columnheader | — | — |
| `mixed-header-data:r0c0` | Widget A | rowheader | — | — |
| `mixed-header-data:r0c1` | Pass | rowheader | — | — |
| `mixed-header-data:r0c2` | Checked twice | cell | Widget A | Notes |
| `mixed-header-data:r1c0` | Widget B | rowheader | — | — |
| `mixed-header-data:r1c1` | Fail | cell | Widget B | Result |
| `mixed-header-data:r1c2` | Retest | cell | Widget B | Notes |

## all-header-row: All-header row used as a sub-heading inside tbody

A whole row of <th> in the middle of the body acts as a section label, not as row headers.

_Intended reading:_ The middle row is a sub-heading for the rows that follow. It has no data cells of its own. Adding scope=row to both cells claims they label that row, which is false. Negative control.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `all-header-row:h0` | Item | columnheader | — | — |
| `all-header-row:h1` | Value | columnheader | — | — |
| `all-header-row:r0c0` | Apples | cell | — | Item |
| `all-header-row:r0c1` | 5 | cell | — | Value |
| `all-header-row:r1c0` | Fruit totals | undetermined | — | — |
| `all-header-row:r1c1` | See below | undetermined | — | — |
| `all-header-row:r2c0` | Pears | cell | — | Item |
| `all-header-row:r2c1` | 8 | cell | — | Value |

## full-width-section: Full-width section heading inside tbody

A single header cell with colspan covering the table labels the following rows.

_Intended reading:_ The full-width heading labels the group below it (a rowgroup heading), not its own row. scope=row on it is wrong. Negative control.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `full-width-section:h0` | Item | columnheader | — | — |
| `full-width-section:h1` | Value | columnheader | — | — |
| `full-width-section:r0c0` | Apples | cell | — | Item |
| `full-width-section:r0c1` | 5 | cell | — | Value |
| `full-width-section:r1c0` | Fruit | undetermined | — | — |
| `full-width-section:r2c0` | Pears | cell | — | Item |
| `full-width-section:r2c1` | 8 | cell | — | Value |

## middle-header: Header cell in the middle of a data row

A <th> appears after two data cells. Whatever it labels, it is not the row header at the start of the row.

_Intended reading:_ A header cell in the middle of a row is valid HTML but its purpose is the developer's decision. scope=row would say it labels the row; that is a guess. Negative control.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `middle-header:h0` | Item | columnheader | — | — |
| `middle-header:h1` | Status | columnheader | — | — |
| `middle-header:h2` | Notes | columnheader | — | — |
| `middle-header:r0c0` | Widget A | cell | — | Item |
| `middle-header:r0c1` | Approved | undetermined | — | — |
| `middle-header:r0c2` | Checked | cell | — | Notes |
| `middle-header:r1c0` | Widget B | cell | — | Item |
| `middle-header:r1c1` | Rejected | cell | — | Status |
| `middle-header:r1c2` | Retest | cell | — | Notes |

## footer-totals: Footer totals

A tfoot row whose first cell is a header ("Total") and whose second cell is a total value.

_Intended reading:_ The footer header labels the totals row. "30" needs "Total" and "Amount".

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `footer-totals:h0` | Description | columnheader | — | — |
| `footer-totals:h1` | Amount | columnheader | — | — |
| `footer-totals:r0c0` | Item 1 | cell | — | Description |
| `footer-totals:r0c1` | 10 | cell | — | Amount |
| `footer-totals:r1c0` | Item 2 | cell | — | Description |
| `footer-totals:r1c1` | 20 | cell | — | Amount |
| `footer-totals:f0c0` | Total | rowheader | — | — |
| `footer-totals:f0c1` | 30 | cell | Total | Amount |

## explicit-scope-preserved: Explicit rowgroup and colgroup scope

Developer-provided scope values plus explicit colgroup attributes must survive any automatic rule.

_Intended reading:_ scope=colgroup and scope=rowgroup are developer statements and must not be replaced. Negative-ish control for override behaviour.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `explicit-scope-preserved:h0` | Region | columnheader | — | — |
| `explicit-scope-preserved:h1` | Q1 | columnheader | — | — |
| `explicit-scope-preserved:h2` | Q2 | columnheader | — | — |
| `explicit-scope-preserved:r0c0` | North | rowheader | — | — |
| `explicit-scope-preserved:r0c1` | 10 | cell | North | Q1 |
| `explicit-scope-preserved:r0c2` | 20 | cell | North | Q2 |
| `explicit-scope-preserved:r1c0` | South | cell | — | Region |
| `explicit-scope-preserved:r1c1` | 30 | cell | — | Q1 |
| `explicit-scope-preserved:r1c2` | 40 | cell | — | Q2 |

## explicit-headers-id: Explicit headers and id associations

Header cells carry ids; data cells name them in headers=. The explicit graph must be left alone.

_Intended reading:_ The headers= values are the authoritative association: 34 -> "Age" + "Ana". An automatic scope must extend, not replace, this graph.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `explicit-headers-id:h0` | Name | columnheader | — | — |
| `explicit-headers-id:h1` | Age | columnheader | — | — |
| `explicit-headers-id:h2` | City | columnheader | — | — |
| `explicit-headers-id:r0c0` | Ana | rowheader | — | — |
| `explicit-headers-id:r0c1` | 34 | cell | Ana | Age |
| `explicit-headers-id:r0c2` | Lisbon | cell | Ana | City |
| `explicit-headers-id:r1c0` | Ben | rowheader | — | — |
| `explicit-headers-id:r1c1` | 41 | cell | Ben | Age |
| `explicit-headers-id:r1c2` | Porto | cell | Ben | City |

## colspan-rowspan: Colspan and rowspan

A spanning row header labels two rows; a spanning column header covers two columns.

_Intended reading:_ Group A spans rows 1-2, so it is the row header for both rows. Only the first two data columns are under "Scores".

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `colspan-rowspan:h0` | Item | columnheader | — | — |
| `colspan-rowspan:h1` | Scores | columnheader | — | — |
| `colspan-rowspan:h3` | Notes | columnheader | — | — |
| `colspan-rowspan:r0c0` | Group A | rowheader | — | — |
| `colspan-rowspan:r0c1` | 10 | cell | Group A | Scores |
| `colspan-rowspan:r0c2` | 20 | cell | Group A | Scores |
| `colspan-rowspan:r0c3` | First | cell | Group A | Notes |
| `colspan-rowspan:r1c1` | 11 | cell | Group A | Scores |
| `colspan-rowspan:r1c2` | 21 | cell | Group A | Scores |
| `colspan-rowspan:r1c3` | Second | cell | Group A | Notes |

## empty-state: Empty table

A header row and no data rows; the empty message is one cell spanning all columns.

_Intended reading:_ The empty message is not a data cell and has no header association. It must not get scope.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `empty-state:h0` | Name | columnheader | — | — |
| `empty-state:h1` | Value | columnheader | — | — |

## sortable: Sortable columns

Header cells are sort links with aria-sort on the active column, as Drupal table sorting renders them.

_Intended reading:_ Sortable header cells are still column headers. The sort link is the cell content, not its role.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `sortable:h0` | Name | columnheader | — | — |
| `sortable:h1` | Score | columnheader | — | — |
| `sortable:r0c0` | Ana | cell | — | Name |
| `sortable:r0c1` | 92 | cell | — | Score |
| `sortable:r1c0` | Ben | cell | — | Name |
| `sortable:r1c1` | 78 | cell | — | Score |

## responsive: Responsive columns

Header cells carry priority classes that Drupal copies onto the body cells and hides at narrow widths.

_Intended reading:_ Priority classes are presentation only. At narrow widths hidden cells are removed from the visual table; the header relationships that remain must still hold.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `responsive:h0` | Name | columnheader | — | — |
| `responsive:h1` | Role | columnheader | — | — |
| `responsive:h2` | Score | columnheader | — | — |
| `responsive:r0c0` | Ana | cell | — | Name |
| `responsive:r0c1` | Editor | cell | — | Role |
| `responsive:r0c2` | 92 | cell | — | Score |
| `responsive:r1c0` | Ben | cell | — | Name |
| `responsive:r1c1` | Viewer | cell | — | Role |
| `responsive:r1c2` | 78 | cell | — | Score |

## tableselect: Tableselect with a selection column

The selection column is added before the developer headers and row cells, exactly as Table::processTable does.

_Intended reading:_ No row headers here: the task name is data, not a header. The select-all cell is a column header with no name. The checkbox controls get their names from aria-label.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `tableselect:h0` | — | columnheader | — | — |
| `tableselect:h1` | Task | columnheader | — | — |
| `tableselect:h2` | Owner | columnheader | — | — |
| `tableselect:r0c0` | — | cell | — | — |
| `tableselect:r0c1` | Ship order | cell | — | Task |
| `tableselect:r0c2` | Ana | cell | — | Owner |
| `tableselect:r1c0` | — | cell | — | — |
| `tableselect:r1c1` | Invoice | cell | — | Task |
| `tableselect:r1c2` | Ben | cell | — | Owner |

## tabledrag: Tabledrag rows

A draggable row: drag handle cell, weight field, label. Header cells describe columns only.

_Intended reading:_ Tabledrag row cells are form controls and data, never row headers. A rule that treats the first cell as a row header would be wrong here.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `tabledrag:h0` | Item | columnheader | — | — |
| `tabledrag:h1` | Weight | columnheader | — | — |
| `tabledrag:r0c0` | — | cell | — | Item |
| `tabledrag:r0c1` | — | cell | — | Weight |
| `tabledrag:r1c0` | — | cell | — | Item |
| `tabledrag:r1c1` | — | cell | — | Weight |

## wrong-explicit-scope: Deliberately wrong explicit scope (negative control)

Explicit scope values contradict the visual table. Tests must not silently "fix" developer intent, and AT output should be wrong.

_Intended reading:_ Negative control: HTML is valid but the explicit scope is wrong (a column header marked row, a row header marked col). An automatic rule must preserve it; AT will report the wrong thing. Do not treat observed role as a bug in the automatic rule.

| Cell | Text | Intended role | Row header(s) | Column header(s) |
|---|---|---|---|---|
| `wrong-explicit-scope:h0` | Quarter | undetermined | — | — |
| `wrong-explicit-scope:h1` | Q1 | columnheader | — | — |
| `wrong-explicit-scope:h2` | Q2 | columnheader | — | — |
| `wrong-explicit-scope:r0c0` | Revenue | undetermined | — | — |
| `wrong-explicit-scope:r0c1` | 10 | cell | Revenue | Q1 |
| `wrong-explicit-scope:r0c2` | 20 | cell | Revenue | Q2 |

## Notes that are not per-cell

- A `th` element's scope is a statement about which cells it labels; it does not change the header cell's own content.
- Where a column header spans columns (`Scores`), both covered columns share that header.
- `Group A` spans two rows, so it is the row header for both; a row header is not necessarily one row deep.
- Rows used as sub-headings (all-header rows, full-width sections) have no data cells of their own.
- `tableselect`/`tabledrag` rows contain form controls; their cell content is not a table header.
