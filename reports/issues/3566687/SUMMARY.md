# #3566687: Add scope attributes to table render element header cells

**DRAFT. Prepared by the Lab. Nothing was posted to drupal.org.** Owner review required before any comment.
Evaluated 2026-11-27 on Drupal core main `bd6c80ae0bed` (2026-11-26).

- Issue: https://www.drupal.org/project/drupal/issues/3566687 - **Needs work (13)**, Normal, theme system, last changed 2026-10-21
- MR: [!14474](https://git.drupalcode.org/project/drupal/-/merge_requests/14474) `3566687-scope-fix`, head `3f333cb183de`, opened
- Historical MRs: !14451 and !14473, both closed 2026-01-27 (diffs saved in `branches/`)
- Lab comparisons registered: `3566687-col-only` (pinned Drupal 12 development core) and `3566687-col-only-latest` (current `main`). Both use the same recipe-backed 19-case Drupal fixture; the After stack contains only the column-scope proposal.
- The 2026-11-27 intake snapshot contains 24 comments. The live issue now has comment #25 with the column-only / row-follow-up proposal. That comment is not yet in `intake/`.

## Headline

The issue summary says WCAG 1.3.1 requires `scope` on table header cells. That is not what the standard says.
H63, the `scope` technique the summary cites, says that for simple tables "it is sufficient to simply use the
`th` elements without `scope`". F91, the failure technique, lists `th` alone as one of four acceptable
mechanisms. The HTML table processing model classifies header cells when `scope` is absent, and HTML-AAM maps
those classifications to `columnheader`/`rowheader` without requiring the attribute.

In this lab, the reported problem **did not reproduce as a role-mapping failure** in Chromium 159, Google
Chrome 157 or Firefox 161: unscoped `th` cells were exposed with the intended roles in every normal fixture
case. `scope="col"` changed no role in either engine. The MR's row rule changed three cells in both engines -
all-header sub-heading rows and full-width section headings - from `columnheader` to `rowheader`, which is a
worse answer for those cells. axe-core found no difference.

The Safari claim in comment #21 could **not** be tested here (Safari remote automation is off; the macOS
accessibility API is not trusted for this process; Playwright's WebKit has no platform tree). Real VoiceOver
and NVDA passes were not run. Those gaps are the difference between "no problem found" and "no problem exists".

This distinguishes a **robustness improvement** (the column half, consistent with what Views has done for
years and low risk) from a **confirmed bug fix** (not established). The row half needs a narrower boundary or
it should wait.

## Files

- [EVIDENCE.md](EVIDENCE.md) - everything that was run, with revisions, raw data and the blocked items
- [MR-ASSESSMENT.md](MR-ASSESSMENT.md) - the actual diff, test review, compatibility, performance, options and the recommended boundary
- [STANDARDS.md](STANDARDS.md) - normative WCAG vs techniques vs recommended practice vs browser behaviour
- [BROWSER-MATRIX.md](BROWSER-MATRIX.md) - per-cell roles in Chromium/Chrome/Firefox, scope counts, axe, Safari gap
- [INTENDED.md](fixtures/standalone/INTENDED.md) - hand-written intended relationship for every fixture cell
- [SCREEN-READER.md](SCREEN-READER.md) - VoiceOver/NVDA procedure and the one Safari setting that would close the gap
- [ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md) - draft reply to Alex ua's comment #24
- [ISSUE-SUMMARY-DRAFT.md](ISSUE-SUMMARY-DRAFT.md) - replacement text for the issue summary
- [CHANGE-RECORD-DRAFT.md](CHANGE-RECORD-DRAFT.md) - draft change record for the output change
- [REPRODUCE.md](REPRODUCE.md) - exact build, patch stack and re-run instructions
- [variants.json](variants.json) - pinned and latest recipe-backed Before/After comparisons
- [`evaluate-3566687.mjs`](../../../tools/playwright/evaluate-3566687.mjs) - per-table screenshots, browser accessibility snapshots, Guidepup virtual phrases and axe results
- [CLOSE-OUT.md](CLOSE-OUT.md) - end-of-session state, why a repo-wide commit was not run, and the owner's finish list
- `branches/` - the exact MR snapshot, the two historical MR diffs, the fixture patch and the two local alternatives
- `fixtures/` - the shared case model, the standalone HTML editions, the Drupal fixture module source, the measurement and report scripts
- `browser/raw/` - raw JSON; `drupal/` - captured Drupal HTML; `tests-proposal/` - the proposed structural test
- `intake/` - issue/MR snapshot, comment index, related-issue states

## Barrier, task and expected outcome

Reported barrier: a table with header cells but no `scope` can leave a screen-reader user without row or
column context, because some browsers/AT may not infer the relationship. Reported consequence: Drupal's table
render element forces every module and theme to add `scope` manually; the Commerce payment list builder issue
#3566386 is the cited example.

What this evaluation found: for ordinary one-header-row Drupal tables (the majority of core admin tables:
entity list builders, the modules page, permissions, tabledrag lists), Chromium and Firefox already expose
the header cells correctly. Views tables already carry `scope="col"`. The cases where inference can be wrong
are the unusual ones - all-header sub-heading rows, full-width section headings, mid-row header cells, and
tables where the row header is not the first cell. Those are exactly the cases the MR's row rule guesses at.

## Reproduction status

| Question | Status |
|---|---|
| Does the MR change rendered output as described? | **Yes** - verified on the render element with kernel tests (20/20 pass on After; 11 failures on pristine when the MR's tests are run there) |
| Does an unscoped `th` lose its role in current Chromium/Chrome/Firefox? | **No** in the 19-case fixture; every normal case had the intended role pristine |
| Does the MR improve a role in those engines? | **No** for `scope="col"`; the row rule only changes negative/ambiguous cells, for the worse |
| Does it reproduce in Safari? | **Not tested** - outstanding |
| Does a real screen reader lose context? | **Not tested** - outstanding |
| Does the MR preserve explicit scope/headers/id? | **Yes** - kernel tests and fixture output |
| Is the existing MR's test suite sound? | Partly: it proves the attribute is printed; it has no negative coverage for the cases the row rule over-reaches; assertions are serialized-HTML |
| Is the Drupal-rendered column-only comparison registered? | **Yes** - pinned and latest variants use the recipe on both sides; live capture has not run |

## Not verified

- Real Safari / WebKit platform accessibility. One setting ("Allow Remote Automation") plus
  `fixtures/standalone/safari-computed-role.mjs` would measure it.
- Real VoiceOver and NVDA announcements (lab policy: no real AT run without the owner asking).
- The MR's current GitLab pipeline and review threads (anonymous API HTTP 401).
- The historical After DDEV site was installed only by a manual path (bind mount after Mutagen stalls; the recipe
  validator rejected the test module, so it was enabled with `core/scripts/dr pm:enable`). Its rendered HTML was
  captured and matches the standalone MR edition per table, but its platform AX roles were not measured. The new
  registered recipe-backed `3566687-col-only` comparison has not been set up or run yet.
- Contrib tests that compare serialized `<th>` markup: impact inferred, not enumerated.

## Next actions

1. After resource preflight and when the other Lab session is clear, set up `3566687-col-only` and run `node tools/playwright/evaluate-3566687.mjs 3566687-col-only`.
2. Repeat on `3566687-col-only-latest` to verify patch applicability and behavior on the current Drupal 12 development revision.
3. A person reviews the output and performs the VoiceOver/NVDA procedure in [SCREEN-READER.md](SCREEN-READER.md); virtual speech is not a real AT pass.
4. Resolve comment #25's scope-list contradiction: keep this issue to column scope, and move row-scope rules, including selection-column heuristics, to a follow-up issue.

## Acceptance and verification

User-facing outcome for the column rule: a table rendered by the table element carries explicit column
direction without changing what AT already receives in current browsers. For the row rule: a row header is
labelled only when the developer marked it as a header at the start of a row with data cells; sub-heading
rows and full-width section headings are not relabelled. Verification is the proposed `TableScopeTest`
(23 structural assertions): pristine fails 11, the MR fails 4 (the over-broad row cases), the narrow rule
passes 23. A person's AT pass is the remaining acceptance evidence.

## Sources

- Issue and 24 comments: `intake/`, fetched 2026-11-27 (`intake/BRIEF.md` lists the sources and gaps).
- MR !14474 diff: `branches/mr-14474-head.diff` (sha256 `de6e4311`), head `3f333cb183de1d713f16f19681976e0f0b6521ac`.
- Historical MR diffs: `branches/mr-14451.diff`, `branches/mr-14473.diff`.
- Related issues (state on 2026-11-27): #1645308 Closed (works as designed), #864006 and #1831162 Closed (cannot reproduce), #893530 Needs work, #2962585 Active, #2770835 Needs work, #3566386 Active (Commerce), #3612047 Needs work, #2974071 Active (META). See `intake/related-states.txt`.
- Standards: WCAG 2.2 SC 1.3.1; techniques H51, H63, H43, F91; WAI Tables tutorial; HTML Standard 4.9.12; HTML-AAM 1.0. Links in [STANDARDS.md](STANDARDS.md).
