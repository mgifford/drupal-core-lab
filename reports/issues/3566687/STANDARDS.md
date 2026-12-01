# Standards basis for #3566687: does a table header cell need `scope`?

Draft, 2026-11-27. Written for the Drupal accessibility maintainers so that a decision can be made about
automatic `scope` in the table render element. Standards interpretation is kept separate from the browser
observations, which are in [BROWSER-MATRIX.md](BROWSER-MATRIX.md) and [EVIDENCE.md](EVIDENCE.md).

The question: **is a `th` without `scope` a WCAG 1.3.1 failure?** The short answer is no, not by itself. The
long answer separates five different things that the issue thread has been treating as one.

## 1. What WCAG actually requires

WCAG 2.2 SC 1.3.1 (Level A) is normative and says, in full:

> Information, structure, and relationships conveyed through presentation can be programmatically
> determined or are available in text.

"Programmatically determined" means "determined by software from author-supplied data provided in a way that
different user agents, including assistive technologies, can extract and present this information to users
in different modalities". Example 1: "Determined in a markup language from elements and attributes that are
accessed directly by commonly available assistive technology."

The criterion is about the *relationship* being recoverable, not about a particular attribute. There is no
normative text anywhere in WCAG 2.2 that requires the `scope` attribute on every `<th>`, or on any `<th>` in
particular.

- [Understanding SC 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)
  ("Informative explanations, not required to meet WCAG"; the Techniques section calls each item "sufficient"
  and says "There may be other ways of meeting the criterion not covered by these techniques.")

## 2. Techniques are examples, not requirements

Every WCAG technique page carries the same banner: "Techniques are examples of ways to meet Web Content
Accessibility Guidelines (WCAG). They are **not required** to meet WCAG. Content can satisfy the normative
requirements of WCAG even if it does not use any of the documented techniques."

### H63 (`scope`) explicitly says `th` alone is enough for simple tables

[H63](https://www.w3.org/WAI/WCAG22/Techniques/html/H63) is the technique the issue summary relies on. Its
own description contains the sentence that settles the question for ordinary tables:

> For simple tables that have the headers in the first row or column, it is sufficient to simply use the
> `th` elements without `scope`.

H63's test procedure ("Check that all `th` elements have a `scope` attribute") is the test for *this
technique*. It is not a test for SC 1.3.1. A page that fails H63's procedure can still conform, because it
may meet the criterion another way — for example through H51 (table markup), through the HTML table
processing model's automatic header classification, or through `headers`/`id`.

### H51 says the `table`/`tr`/`th`/`td` elements make relationships perceivable

[H51](https://www.w3.org/WAI/WCAG22/Techniques/html/H51): "Using the `table` element with the child elements
`tr`, `th`, and `td` makes these relationships perceivable." Its procedure only checks that the markup is
used. No `scope`.

### H43 is for the cases that actually need explicit wiring

[H43](https://www.w3.org/WAI/WCAG22/Techniques/html/H43) (`id`/`headers`) is "used when data cells are
associated with more than one row and/or one column header ... when the relationships are too complex to be
identified using the `th` element alone or the `th` element with the `scope` attribute."

### F91 is the failure technique, and `th` alone satisfies it

[F91](https://www.w3.org/WAI/WCAG22/Techniques/failures/F91) ("Failure ... for not correctly marking up table
headers") lists four alternative mechanisms. Any one of them avoids the failure:

1. headers marked up with table header (`th`) elements;
2. `scope` attributes on `th` for tables with more than a single row or column of table headers;
3. `headers`/`id` associations;
4. ARIA `rowheader`/`columnheader` roles.

So a table whose headers are `th` elements does not fail F91 merely because `scope` is absent. The second
item is about *tables with more than a single row or column of headers*, which is exactly the boundary the
thread has been circling.

### The WAI tutorial is best practice, graded by table type

- [Tables with one header](https://www.w3.org/WAI/tutorials/tables/one-header/): mark up header cells with
  `<th>`; no `scope` is required.
- [Tables with two headers](https://www.w3.org/WAI/tutorials/tables/two-headers/): "the relationship between
  the headers and data cells becomes quickly ambiguous. For such tables, use the `<th>` element ... and the
  `scope` attribute to declare the direction of each header." It includes an "offset column of header cells"
  example (the header is in the second column) - the same situation as a tableselect row header after a
  checkbox column.
- [Irregular headers](https://www.w3.org/WAI/tutorials/tables/irregular/) and
  [multi-level headers](https://www.w3.org/WAI/tutorials/tables/multi-level/): `rowgroup`/`colgroup`, and
  `id`/`headers` for multi-level headers.

This is recommendation, not conformance. It supports deliberate `scope` for genuinely two-dimensional tables;
it does not support adding `scope` to every header cell.

## 3. The HTML table processing model classifies headers without `scope`

The HTML Standard defines a *column header* and a *row header* algorithmically. The `scope` attribute has an
**Auto** state (absent or invalid), and the algorithm uses it:

> A header cell anchored at the slot with coordinate (x, y) with width *width* and height *height* is said to
> be a **column header** if any of the following are true: the cell's `scope` attribute is in the Column state;
> or the cell's `scope` attribute is in the Auto state, and there are no data cells in any of the cells covering
> slots with y-coordinates y .. y+height-1.
>
> ... is said to be a **row header** if any of the following are true: the cell's `scope` attribute is in the
> Row state; or the cell's `scope` attribute is in the Auto state, the cell is not a column header, and there
> are no data cells in any of the cells covering slots with x-coordinates x .. x+width-1.

- [HTML Standard, Forming relationships between data cells and header cells](https://html.spec.whatwg.org/multipage/tables.html#header-and-data-cell-semantics)

This matters twice:

1. **It is the mechanism that already works without `scope`.** A `thead` `th` whose row contains no data
   cells is a column header. A first-column `th` whose row contains data cells and whose column contains no
   data cells is a row header. That is most Drupal tables. `scope="col"`/`scope="row"` in those cases states
   what the processing model already derives; it does not add information.
2. **It shows where automatic inference is a guess.** A whole row of `th` cells inside `tbody` has no data
   cells in its own row, so each cell is a *column header* by the model. A full-width `th` section heading has
   no data cells in its row, so it is a *column header*. Inserting a full-width `th` in a data row is neither.
   Whether a `th` in the middle of a data row is a row header is exactly the case where the model and the
   browsers disagree (see section 6).

## 4. HTML-AAM: the role must follow the classification, with or without `scope`

HTML Accessibility API Mappings 1.0 maps `th` by the model's classification:

- `th` that "is a column header or column group header" -> `columnheader` role.
- `th` that "is a row header or row group header" -> `rowheader` role.
- `th` that "is not a column header, row header, column group header or row group header" (in a table) ->
  `cell` role.

Source: [HTML-AAM 1.0, th element mappings](https://w3c.github.io/html-aam/#el-th); latest published draft
[TR/html-aam-1.0](https://www.w3.org/TR/html-aam-1.0/). This is a mapping requirement for user agents, not an
authoring rule; the authoring rule is the HTML table model in section 3.

Consequence: a conforming browser is *required* to expose a `th` that the table model classifies as a column
header as `columnheader`, whether or not `scope` is present. A browser that exposes it as `cell` is diverging
from HTML-AAM (the claim reported for Safari). If that divergence is still reproducible, the interoperable
fix can be either `scope` or a user-agent fix; which one is preferable is a Chromium/Firefox/WebKit
interoperability question, not a WCAG requirement.

## 5. Where `scope` genuinely helps

- **Two-header tables** where the direction of a header is not obvious from position alone (the WAI tutorial's
  case), including an offset row-header column and row headers that are not in the first column.
- **Irregular and multi-level tables**, where `colgroup`/`rowgroup` or `id`/`headers` express grouping that
  the auto-classification cannot.
- **Defensive interoperability**: `scope` makes the author's intent explicit in the markup, so a browser or
  AT whose inference is weak, old or divergent does not have to guess.
- **Tables where the automatic model picks the wrong classification** and the developer knows better.

## 6. Where an automatic `scope` rule can make things worse

The MR's current second rule (`scope="row"` on every unscoped `header => TRUE` cell in `#rows`/`#footer`)
overrides the model even when the model was right:

- **A row of all-`th` cells used as a sub-heading inside `tbody`**: the model says column header (no data cells
  in that row). Adding `scope="row"` to each cell says each one labels *its row* — false; there are no data
  cells to label.
- **A full-width `th` section heading (`colspan` = all columns)**: the model says column header. Adding
  `scope="row"` makes it a row header for a row that has no data cells.
- **A `th` in the middle of a data row**: whether it is a row header is a judgement call. The model tends to
  say "neither"; browsers guess differently. A framework-wide `scope="row"` bakes one guess in for every
  developer.
- **Explicit developer intent**: an automatic rule that only checks "is scope set?" is fine, but a rule that
  later grows "helpful" inference risks replacing a deliberate `rowgroup`, `colgroup` or `headers` graph.

## 7. What this lab measured (summary; details in BROWSER-MATRIX.md)

Standalone fixture, same 18 cases in four editions (pristine / MR / column-only / narrow row rule), measured
in the platform accessibility trees:

| | Chromium 159 (CDP AX tree) | Google Chrome 157 | Firefox 161 (Gecko AX) |
|---|---|---|---|
| Intended roles correct in the **pristine** edition, normal cases | 18/18 cases | same | same (one genuine ambiguity: two `th` in one row) |
| Role changes caused by **column** `scope` | none | none | none |
| Role changes caused by **row** `scope` | only the negative-control cells (all-header row, full-width heading, two-header row) | same | same |
| axe-core result | identical before/after | identical | identical |

In other words: in the two engines this lab could measure at the platform level, **the reported problem does
not reproduce as a role-mapping failure**. The column rule adds no observable role change; the row rule only
changes cells where the table model or the developer should decide.

That does not disprove the Safari report (real Safari platform accessibility could not be inspected here; see
"Not verified" below), and it does not measure which *header cells* an AT announces (HTML-AAM exposes roles;
the associated-header list is AT-internal). It does mean that "tables without `scope` fail WCAG 1.3.1" is not
supportable, and that a row-scope rule needs a narrower boundary than the current MR.

## 8. The five distinctions the thread has been mixing

| Kind | Example | Status here |
|---|---|---|
| Normative WCAG requirement | SC 1.3.1: relationships programmatically determined | No attribute named; `th` + the HTML model can satisfy it |
| Sufficient technique | H51, H63, H43 | Sufficient, not required; H63 itself says `th` is enough for simple tables |
| Failure technique | F91 | `th` is one of the four acceptable mechanisms |
| Recommended practice | WAI tutorial: use `scope` for two-header tables | Recommended, table-type dependent |
| Browser implementation difference | Safari reportedly exposes unscoped `th` as `cell` | Not reproducible here (no Safari AX); Chromium and Firefox classify correctly |
| AT interoperability | Which headers spoken on navigation | Depends on roles + model; not directly measured without a real AT |
| Incorrect/ambiguous inferred semantics | All-`th` sub-heading row, mid-row `th`, offset row header | The reason a blanket automatic row rule is unsafe |

## 9. Defensible statement for the issue summary

> WCAG 1.3.1 requires that header/data relationships be programmatically determinable. Marking header cells
> with `<th>` and using the table structure is sufficient for simple tables (H63 says so explicitly). `scope`
> is recommended where a table has both row and column headers or irregular/multi-level headers, and it makes
> the intended direction explicit for browsers and assistive technologies whose inference differs. It is not
> required on every header cell, and adding it automatically to every `th` in a body can change correct
> inferred semantics into incorrect ones.

## Not verified

- Real Safari and WebKit platform accessibility behaviour. `safaridriver` cannot create a session because
  "Allow Remote Automation" is off in Safari settings; the macOS accessibility API is not trusted for this
  process; Playwright's WebKit build does not expose its platform accessibility tree. The Safari claim is
  therefore **not confirmed or refuted** here. [SCREEN-READER.md](SCREEN-READER.md) gives the exact procedure
  and the one setting needed.
- Real VoiceOver/NVDA announcements (no real AT run; owner approval required by the lab policy).
- Header-cell *association* lists as exposed by an AT (the platform trees measured here expose role, name and
  position, not the AT's computed header list).
