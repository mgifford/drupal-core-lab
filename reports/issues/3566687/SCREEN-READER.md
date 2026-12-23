# Manual screen-reader procedure for #3566687

Draft. **Real VoiceOver and NVDA have not been run.** The Lab comparison captures Drupal-rendered table cases with Chromium accessibility snapshots and Guidepup's virtual screen reader. Those runs provide repeatable semantics evidence; a person using real AT still needs to verify actual header announcements.

Why it matters: the platform accessibility trees measured in [BROWSER-MATRIX.md](BROWSER-MATRIX.md) prove
the *roles* the browser gives assistive technology. They do not prove which header cells the screen reader
announces for a data cell, because that list is computed inside the AT. Only a real AT pass answers the
original user question: does a screen reader announce the row and column context that the visual table
conveys?

## Automated Drupal-rendered capture

After the `3566687-col-only` recipe pair is running, execute:

```bash
node tools/playwright/evaluate-3566687.mjs 3566687-col-only
```

The replay records 19 Drupal-rendered table configurations, one screenshot per case on each side, Chromium accessibility snapshots, Guidepup virtual phrases, exact header attributes and axe results. Use `--browser=firefox` or `--browser=webkit` to repeat the browser capture. Each run is written under `reports/issues/3566687/playwright/`.

Guidepup virtual speech operates on a jsdom snapshot. It does not exercise browser speech, table navigation commands, live announcements or platform accessibility APIs. A screenshot cannot verify a screen-reader announcement. Treat changes in these artifacts as pointers for review, not a conformance verdict.

## Before a person-led pass

1. Use the recipe-backed column-only pair:
   - Before: `https://repro-baseline-3566687-col-only.ddev.site/repro-3566687`
   - After: `https://repro-issue-3566687-col-only.ddev.site/repro-3566687`
   The standalone editions remain available for a DDEV-free check, but do not represent Drupal-rendered output.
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
| 7 | `all-header-row:r2c1` | 8 | `Value` (the sub-heading `Fruit totals` is a section label, not a row header) | A row-scope alternative announces `Fruit totals` as a row header |
| 8 | `full-width-section:r2c1` | 8 | `Value`; `Fruit` is a group heading | A row-scope alternative announces `Fruit` as a row header |
| 9 | `footer-totals:f0c1` | 30 | `Total`, `Amount` | Footer header context missing |
| 10 | `explicit-headers-id:r0c1` | 34 | `Age`, `Ana` | Explicit `headers` ignored |
| 11 | `colspan-rowspan:r1c1` | 21 | `Group A`, `Scores` | The rowspan/colspan context missing |
| 12 | `tableselect:r0c2` | Ana | `Owner` | Selection column breaks the header mapping |

Run 1-12 in Before and After and note any announcement that **changes**. The column-only proposal should not
change body or footer row-header announcements. For the simple header-row case, a newly explicit column header
may change how an AT names the column; record the exact announcement and AT settings. A new false row-header
announcement or a lost explicit association is a regression.

For the pinned comparison, you can also test these real Drupal admin tables after authenticating to each side:
- `/admin/structure/types` (entity list builder; unscoped `th` in `thead`, no row headers)
- `/admin/people` (Views table; already has `scope="col"`)
Record whether the label and row context are announced as expected. These admin-page checks are supplementary; the automated recipe currently covers the fixture route.

## Recording table

| Browser + version | OS | SR + version | Edition | Cell | Announcement (verbatim) | Row context? | Column context? | Wrong/duplicate context? |
|---|---|---|---|---|---|---|---|---|
| Safari | macOS | VoiceOver | Before | `simple-row-headers:r0c1` | | | | |
| Safari | macOS | VoiceOver | After column-only | `simple-row-headers:r0c1` | | | | |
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
