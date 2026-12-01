# Draft issue summary revision for #3566687

<!-- DRAFT. Written for a person to review, rewrite in their own words and post. It replaces the current
"Problem/Motivation" assertion that WCAG requires scope on every header cell. Check the evidence links and
remove this comment before posting. -->

## Problem/Motivation

Header cells and data cells in a table have relationships: a data cell usually belongs to a column under one
header and sometimes to a row beside another header. WCAG 2.2 SC 1.3.1 requires those relationships to be
programmatically determinable. It does not name an attribute.

For simple tables whose headers are in the first row or column, marking the header cells with `<th>` is
sufficient (WCAG technique H63 says so explicitly). The HTML table processing model classifies such cells as
column or row headers, and HTML-AAM maps them to `columnheader`/`rowheader`. `scope` is recommended for tables
with both row and column headers, and for irregular or multi-level tables, where the direction is ambiguous.
The current summary overstates this as a universal requirement.

Drupal's table render element supports one header row. Its `th` cells in `#header` are classifiable without
`scope`; explicit row headers exist only where a developer sets `header => TRUE`. Views table templates already
set `scope="col"`. The gap is consistency: a module or theme that wants an explicit `scope` today must add it to
every cell, and a table with both header directions relies on browser inference.

Browser inference is not wrong everywhere. In this lab's measurements, Chromium, Chrome and Firefox exposed
the intended roles for unscoped header cells in ordinary tables. The cases where inference differs are unusual:
a row of only header cells used as a sub-heading, a full-width section heading, a header cell in the middle of
a data row, and a row header that is not the first cell. A blanket `scope="row"` on every body header cell
changes the first two from column headers to row headers, which is incorrect. The reported Safari behaviour
(unscoped `th` exposed as a cell) was not reproducible here because Safari remote automation could not be
enabled; that remains open.

## Proposed resolution

Add automatic scope conservatively and document the boundary:

- Add `scope="col"` to an unscoped `th` in `#header`. This matches Views and is low risk.
- Add `scope="row"` to an unscoped `th` in `#rows`/`#footer` only when it is the first cell of a row that also
  has data cells.
- Never replace an explicit `scope` (`row`, `col`, `rowgroup`, `colgroup`) or an explicit `headers`/`id` graph.
- Leave multi-level headers, section headings, non-first-cell header cells and `headers`/`id` wiring to the
  developer; state this in the Table element documentation and in a change record.
- Add structural tests for the boundary, including the cases that must **not** get automatic row scope, and
  update the four core functional tests that compare serialized `<th>` markup.

If the accessibility maintainers prefer one step, land the column half first and decide the row question
separately.

## Remaining tasks

- Accessibility maintainer sign-off on the boundary (comment #24 asked for this before further implementation).
- Update the MR: narrow the row rule or split the change; add the negative tests; document the Table element;
  add a change record.
- Confirm the current GitLab pipeline, which was not readable to this evaluation.
- Real Safari and real screen-reader verification; both are outstanding here (see the evidence links below).
- Re-run on current main after the change is rebased.

## User interface changes

None visible. Tables rendered by the table render element gain `scope` attributes on header cells.

## API changes

None. Existing explicit `scope`, `headers` and `id` values continue to work; no new API.

## Data model changes

None.

## Release notes snippet

Tables rendered with the `#type => 'table'` render element now include `scope="col"` on column header cells and
`scope="row"` on a first-cell row header that has data cells beside it. Explicit scope, headers and id values
are preserved. Complex tables, multi-level headers and section headings remain the developer's responsibility.

## Related issues

- #1645308 (closed 2015, works as designed): the underlying request against `theme_table()`.
- #864006 and #1831162 (closed, cannot reproduce): earlier table/Views semantics reports.
- #2962585: treat the entity label as a row-level header in entity list tables (would give developers the
  `header => TRUE` cells this change scopes).
- #2770835: two-header Views tables.
- #893530: multi-row header support in the table render element (not addressed here).
- #3566386 (Commerce): payment list builder missing `scope="col"`.
- #3612047: empty table header on the People admin page (unrelated output, same tables).
- #2974071: META, improve context in admin UI tables.

## Evidence from this evaluation (draft, not part of the summary)

- `reports/issues/3566687/STANDARDS.md`, `BROWSER-MATRIX.md`, `MR-ASSESSMENT.md`, `EVIDENCE.md`.
- Chromium 159, Chrome 157, Firefox 161: unscoped header cells already received the intended roles in every
  normal fixture case; `scope="col"` changed no role; `scope="row"` on every body header changed only
  sub-heading rows, full-width headings and one ambiguous two-header row.
- axe-core: identical before and after.
- Kernel tests: the MR's `TableTest` passes on the MR code and fails 11 times when applied to pristine; a
  proposed structural test passes under the narrow rule, fails 4 boundary cases under the MR, and fails 11
  cases on pristine.
- Not verified: real Safari, real VoiceOver/NVDA, current pipeline.
