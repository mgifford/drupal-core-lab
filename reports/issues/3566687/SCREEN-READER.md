# Manual screen-reader procedure for #3566687

Draft, 2026-11-27. **Not run.** The lab does not run real VoiceOver or NVDA passes unless the owner asks
(AGENTS.md rule 7; docs/TESTING-TOOLS.md). This is the procedure, with the exact cells to compare and a
recording table, so a person can do it in about 20 minutes per browser.

Why it matters: the platform accessibility trees measured in [BROWSER-MATRIX.md](BROWSER-MATRIX.md) prove
the *roles* the browser gives assistive technology. They do not prove which header cells the screen reader
announces for a data cell, because that list is computed inside the AT. Only a real AT pass answers the
original user question: does a screen reader announce the row and column context that the visual table
conveys?

## Before starting

1. Use the After site for MR behaviour (baseline for comparison):
   - Before: `https://repro-baseline-3566687.ddev.site/repro-3566687`
   - After: `https://repro-issue-3566687.ddev.site/repro-3566687`
   (Or the standalone files `fixtures/standalone/baseline.html` and `mr.html` if the sites are not running.)
2. Log in as `admin` / `admin` for the Drupal pages; the fixture page itself is public.
3. Tell the person whether they are testing Before or After first, and do not tell them which cells are
   expected to fail: a blind comparison is better evidence.
4. Safari: table header announcement behaviour depends on VoiceOver Utility > Verbosity (the "Table
   headers" / "Speak row and column headers" preference). Record the settings. NVDA: NVDA menu > Preferences
   > Settings > Browse Mode, and record whether "Speak table headers" is on.
5. Record browser and OS versions in the results table.

## Safari with VoiceOver (macOS)

- Turn VoiceOver on with **Cmd+F5** (or Touch ID triple-click if configured).
- Open the page in Safari. Use **VO+U** (rotor) > **Tables** to list tables, and **VO+Right** to move to one.
- Interact with the web area: **VO+Shift+Down**. In a table, use **VO+Right / VO+Left** to move cell by cell
  and **VO+Up / VO+Down** to move by row. **VO+Shift+Up** stops interacting.
- For each cell below, note the full announcement, including any "row X of Y, column A of B" and every
  header spoken. If the table is announced as "layout table" or the cells as plain text, record that.
- VoiceOver has an "Actions" rotor item for tables on some versions (VO+Command+Space); note if used.

## NVDA with Firefox or Chromium (Windows)

- Use **T** to jump to the next table, **Shift+T** for the previous one.
- Move between cells with **Ctrl+Alt+Arrow** (NVDA+Alt+Arrow on newer versions), and use **NVDA+Space** to
  leave/enter focus mode if browsing stops working.
- Record the announcement exactly, including row/column header names and any "row X column Y" text.
- Also try **Insert+F7** (elements list) > Tables to reach a table directly.

## Cells to compare (same keys in the standalone files)

| # | Case / cell | Cell text | Intended contextual headers | What would show a problem |
|---|---|---|---|---|
| 1 | `simple-columns:r0c1` | Editor | `Role` | "Editor" announced with no header, or wrong header |
| 2 | `simple-row-headers:r0c1` | 100 | `Revenue`, `Q1` | Row context missing |
| 3 | `both-headers:r0c2` | 20 | `North`, `Q2` | Either context missing or swapped |
| 4 | `offset-row-header:r0c1` | Prepare report | `Task` (and no row header) | — |
| 5 | `offset-row-header:r0c2` | Ana | `Prepare report`, `Owner` | The offset row header missing |
| 6 | `ambiguous-values:r0c2` | 118 | `Blood pressure`, `Treatment` | Number announced without its two headers |
| 7 | `all-header-row:r2c1` | 8 | `Value` (the sub-heading `Fruit totals` is a section label, not a row header) | "Fruit totals" announced as a row header in MR |
| 8 | `full-width-section:r2c1` | 8 | `Value`; `Fruit` is a group heading | `Fruit` announced as a row header in MR |
| 9 | `footer-totals:f0c1` | 30 | `Total`, `Amount` | Footer header context missing |
| 10 | `explicit-headers-id:r0c1` | 34 | `Age`, `Ana` | Explicit `headers` ignored |
| 11 | `colspan-rowspan:r1c1` | 21 | `Group A`, `Scores` | The rowspan/colspan context missing |
| 12 | `tableselect:r0c2` | Ana | `Owner` | Selection column breaks the header mapping |

Run 1-12 in the pristine edition, then 1-12 in the MR edition, and note any announcement that **changes**.
A change from "Role, Editor" to "Role, Editor" is no effect. A change from "Value, 8" to "Fruit totals,
Value, 8" in the MR edition is a **regression** (false row header). A change from "8" to "Value, 8" would be
the benefit the MR claims.

Also test the two real Drupal admin tables, because they are what users actually meet:
- `/admin/structure/types` (entity list builder; unscoped `th` in `thead`, no row headers)
- `/admin/people` (Views table; already has `scope="col"`)
Record whether the department/name header and the row content are announced as expected in both editions.

## Recording table

| Browser + version | OS | SR + version | Edition | Cell | Announcement (verbatim) | Row context? | Column context? | Wrong/duplicate context? |
|---|---|---|---|---|---|---|---|---|
| Safari 27.2 | macOS 27.2 | VoiceOver | A pristine | `simple-row-headers:r0c1` | | | | |
| Safari 27.2 | macOS 27.2 | VoiceOver | B MR | `simple-row-headers:r0c1` | | | | |
| ... | | | | | | | | |

## Result states

- **Confirmed benefit**: a cell that lacked context in A gains the intended context in B, with no new
  context elsewhere.
- **No observable effect**: A and B announce the same for every cell.
- **Regression**: B announces a header that the design does not have (most likely the all-header row and the
  full-width section heading) or replaces a correct explicit association.
- **Inconclusive**: the AT announces the cell contents but no header context in either edition; record the
  AT settings and stop.

## If the test cannot be run

Mark the AT row **outstanding** in `SUMMARY.md` and `COVERAGE.md`. Do not write "verified in VoiceOver" for a
virtual screen reader run; Guidepup's virtual screen reader is DOM-level and is evidence only (see
`docs/TESTING-TOOLS.md`).

## Safari automation (the other outstanding Safari evidence)

If the owner can enable **Safari > Settings > Advanced > Show features for web developers**, then
**Develop > Allow Remote Automation** (or run `sudo safaridriver --enable`), this command measures WebKit's
computed roles without VoiceOver:

    node reports/issues/3566687/fixtures/standalone/safari-computed-role.mjs

It writes `browser/raw/safari-all.json`; `node fixtures/standalone/report.mjs` then fills the Safari row in
`BROWSER-MATRIX.md`. Nothing in this repository changes the Safari setting by itself.
